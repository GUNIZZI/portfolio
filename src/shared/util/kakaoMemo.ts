import 'server-only';

import { after } from 'next/server';

import { z } from 'zod';

import { SITE_URL } from '@/config/site';

import { getFirestoreDb } from './firebaseAdmin';
import { getServerEnv } from './serverEnv';

/**
 * 카카오 토큰을 두는 Firestore 컬렉션과 문서. 문서는 관리자의 것 1개다.
 * 연결 스크립트가 같은 곳에 쓴다. 함께 고친다.(scripts/connect-kakao.mjs)
 */
export const KAKAO_TOKEN_COLLECTION = 'kakaoToken';
export const KAKAO_TOKEN_DOC = 'admin';

const KAKAO_TOKEN_URL = 'https://kauth.kakao.com/oauth/token';
const KAKAO_MEMO_URL = 'https://kapi.kakao.com/v2/api/talk/memo/default/send';

/** 카카오의 응답을 기다리는 시간(ms) */
const KAKAO_TIMEOUT_MS = 5000;
/** 접근 토큰이 끝나기 이만큼 전부터 새로 받는다(ms) */
const TOKEN_MARGIN_MS = 60 * 1000;
/** 텍스트 메시지에 실을 수 있는 글자 수. 카카오가 정한 한도다 */
const MEMO_TEXT_MAX = 200;
/** 메시지의 버튼이 여는 관리 화면의 주소.(src/features/notificationCenter/model/notificationCenter.constants.ts 의 NOTIFICATION_ROUTE) */
const MEMO_LINK_PATH = '/admin/notifications';
const MEMO_BUTTON_TITLE = '알림 보기';

/** 저장해 두는 카카오 토큰 */
export interface KakaoTokenData {
    accessToken: string;
    /** 접근 토큰이 끝나는 시각(ms) */
    accessExpiresAt: number;
    refreshToken: string;
}

/** 관리자에게 보내는 메시지 1건 */
export interface AdminMemoData {
    /** 생긴 곳과 갈래. `방명록 · 보류된 낙서` */
    title: string;
    /** 남긴 사람의 이름 */
    name: string;
    message: string;
}

const KakaoTokenSchema = z.object({
    accessToken: z.string().min(1),
    accessExpiresAt: z.number(),
    refreshToken: z.string().min(1),
});

/** 토큰을 새로 받을 때의 응답. 갱신 토큰은 남은 기간이 1개월보다 짧을 때만 함께 온다 */
const KakaoRefreshSchema = z.object({
    access_token: z.string().min(1),
    expires_in: z.number(),
    refresh_token: z.string().min(1).optional(),
});
type KakaoRefreshType = z.infer<typeof KakaoRefreshSchema>;

/** 메시지를 보낸 결과. 보냈으면 `result_code` 가 0 이다 */
const KakaoMemoResultSchema = z.object({ result_code: z.number() });

/**
 * 메시지에 실을 글. 한도를 넘으면 뒤를 자르고 말줄임표를 붙인다
 * @returns `[방명록 · 보류된 낙서]` 다음 줄에 `이름: 글`
 */
export function toAdminMemoText(memo: AdminMemoData): string {
    const text = `[${memo.title}]\n${memo.name}: ${memo.message}`;
    return text.length > MEMO_TEXT_MAX ? `${text.slice(0, MEMO_TEXT_MAX - 1)}…` : text;
}

/** 접근 토큰을 아직 쓸 수 있는가 */
export function isKakaoTokenFresh(token: KakaoTokenData, now: number): boolean {
    return token.accessExpiresAt - now > TOKEN_MARGIN_MS;
}

/**
 * 새로 받은 응답으로 저장할 토큰을 만든다. 갱신 토큰이 오지 않았으면 쓰던 것을 남긴다
 * @param now - 지금 시각(ms)
 */
export function toNextKakaoToken(
    saved: KakaoTokenData,
    refreshed: KakaoRefreshType,
    now: number,
): KakaoTokenData {
    return {
        accessToken: refreshed.access_token,
        accessExpiresAt: now + refreshed.expires_in * 1000,
        refreshToken: refreshed.refresh_token ?? saved.refreshToken,
    };
}

function getTokenDoc() {
    return getFirestoreDb().collection(KAKAO_TOKEN_COLLECTION).doc(KAKAO_TOKEN_DOC);
}

async function postForm(url: string, body: Record<string, string>, accessToken?: string) {
    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8',
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: new URLSearchParams(body),
        cache: 'no-store',
        signal: AbortSignal.timeout(KAKAO_TIMEOUT_MS),
    });
    if (!response.ok) {
        throw new Error(
            `카카오가 요청을 받지 않았다 (${response.status}): ${await response.text()}`,
        );
    }
    const data: unknown = await response.json();
    return data;
}

/**
 * 쓸 수 있는 접근 토큰을 낸다. 끝났으면 갱신 토큰으로 새로 받아 저장한다
 * @returns 연결 스크립트를 실행한 적이 없으면 null
 */
async function getAccessToken(
    restApiKey: string,
    clientSecret: string | undefined,
    now: number,
): Promise<string | null> {
    const doc = getTokenDoc();
    const saved = KakaoTokenSchema.safeParse((await doc.get()).data());
    if (!saved.success) {
        return null;
    }
    if (isKakaoTokenFresh(saved.data, now)) {
        return saved.data.accessToken;
    }
    const refreshed = KakaoRefreshSchema.parse(
        await postForm(KAKAO_TOKEN_URL, {
            grant_type: 'refresh_token',
            client_id: restApiKey,
            refresh_token: saved.data.refreshToken,
            ...(clientSecret ? { client_secret: clientSecret } : {}),
        }),
    );
    // 다른 요청이 그 사이에 갱신 토큰을 바꿨을 수 있다. 저장된 것을 다시 읽어 옛 값으로 덮어쓰지 않는다
    const next = await getFirestoreDb().runTransaction(async (transaction) => {
        const latest = KakaoTokenSchema.safeParse((await transaction.get(doc)).data());
        const token = toNextKakaoToken(latest.success ? latest.data : saved.data, refreshed, now);
        transaction.set(doc, token);
        return token;
    });
    return next.accessToken;
}

/**
 * 카카오톡 나에게 보내기로 관리자에게 메시지 1건을 보낸다.
 * 환경 변수 KAKAO_REST_API_KEY 가 없거나 토큰을 받아 둔 적이 없으면 보내지 않는다.
 * (docs/plan/admin/notifications/README.md 「휴대폰 알림」)
 * @param now - 지금 시각(ms)
 * @returns 보냈으면 true
 * @throws 카카오가 응답하지 않거나 요청을 받지 않았을 때, 메시지를 보내지 못했을 때
 */
export async function sendAdminMemo(memo: AdminMemoData, now: number): Promise<boolean> {
    const env = getServerEnv();
    if (!env.KAKAO_REST_API_KEY) {
        return false;
    }
    const accessToken = await getAccessToken(env.KAKAO_REST_API_KEY, env.KAKAO_CLIENT_SECRET, now);
    if (!accessToken) {
        return false;
    }
    const url = `${SITE_URL}${MEMO_LINK_PATH}`;
    const sent = KakaoMemoResultSchema.safeParse(
        await postForm(
            KAKAO_MEMO_URL,
            {
                template_object: JSON.stringify({
                    object_type: 'text',
                    text: toAdminMemoText(memo),
                    link: { web_url: url, mobile_web_url: url },
                    button_title: MEMO_BUTTON_TITLE,
                }),
            },
            accessToken,
        ),
    );
    // 받은 요청도 보내지 못했을 수 있다. 결과의 값이 0 일 때만 보낸 것이다
    if (sent.data?.result_code !== 0) {
        throw new Error('카카오가 메시지를 보내지 못했다');
    }
    return true;
}

/**
 * 응답을 보낸 뒤에 관리자에게 메시지 1건을 보낸다. 방명록과 댓글이 함께 쓴다.
 * 방문자를 기다리게 하지 않고, 보내지 못해도 낙서와 댓글의 저장은 그대로 끝난다.
 * @param memo - 보낼 메시지. 저장소를 읽어야 만들 수 있으면 함수로 넘긴다. null 을 내면 보내지 않는다
 */
export function notifyAdmin(memo: AdminMemoData | (() => Promise<AdminMemoData | null>)): void {
    after(async () => {
        try {
            const resolved = typeof memo === 'function' ? await memo() : memo;
            if (resolved) {
                await sendAdminMemo(resolved, Date.now());
            }
        } catch (error) {
            console.error(error);
        }
    });
}
