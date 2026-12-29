import 'server-only';

import { z } from 'zod';

import { SITE_URL } from '@/config/site';

import { ADMIN_MEMO_LINK_PATH, type AdminMemoData, toAdminMemoText } from './adminMemo';
import { getServerEnv } from './serverEnv';

const TELEGRAM_API_URL = 'https://api.telegram.org';

/** 텔레그램의 응답을 기다리는 시간(ms) */
const TELEGRAM_TIMEOUT_MS = 5000;
/** 메시지에 실을 낙서와 댓글의 글자 수. 텔레그램의 한도 4096자 안에서 링크의 자리를 남긴다 */
const MEMO_TEXT_MAX = 3500;
const MEMO_LINK_LABEL = '알림 보기';
/** 대화 id 의 형식. 숫자이고, 모임의 대화는 음수다 */
const CHAT_ID_PATTERN = /^-?\d+$/;

/** 메시지를 보낸 결과. 보냈으면 `ok` 가 true 다 */
const TelegramResultSchema = z.object({ ok: z.boolean() });

/**
 * 텔레그램이 링크로 바꿔 주는 주소로 고친다.
 * 텔레그램은 localhost 를 버튼의 주소로 받지 않고, 글에 적어도 링크로 바꾸지 않는다. 127.0.0.1 은 링크로 바꾼다.
 * 개발 서버에서도 눌러서 열 수 있게, 주소를 버튼이 아닌 글에 적고 localhost 만 바꾼다.(2026-12-29 직접 보내 확인)
 */
export function toTelegramLink(url: string): string {
    const parsed = new URL(url);
    if (parsed.hostname !== 'localhost') {
        return url;
    }
    parsed.hostname = '127.0.0.1';
    return parsed.toString();
}

/**
 * 텔레그램 봇으로 관리자에게 메시지 1건을 보낸다.
 * 환경 변수 TELEGRAM_BOT_TOKEN 과 TELEGRAM_CHAT_ID 가 모두 있어야 보낸다.
 * (docs/plan/admin/notifications/README.md 「휴대폰 알림」)
 * @returns 보냈으면 true
 * @throws 대화 id 가 숫자가 아닐 때, 텔레그램이 응답하지 않거나 요청을 받지 않았을 때, 메시지를 보내지 못했을 때
 */
export async function sendTelegramMemo(memo: AdminMemoData): Promise<boolean> {
    const env = getServerEnv();
    if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) {
        return false;
    }
    if (!CHAT_ID_PATTERN.test(env.TELEGRAM_CHAT_ID)) {
        throw new Error('환경 변수 TELEGRAM_CHAT_ID 가 숫자가 아니다');
    }
    const text = `${toAdminMemoText(memo, MEMO_TEXT_MAX)}\n\n${MEMO_LINK_LABEL}: ${toTelegramLink(`${SITE_URL}${ADMIN_MEMO_LINK_PATH}`)}`;
    const response = await fetch(`${TELEGRAM_API_URL}/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            chat_id: env.TELEGRAM_CHAT_ID,
            text,
            link_preview_options: { is_disabled: true },
        }),
        cache: 'no-store',
        signal: AbortSignal.timeout(TELEGRAM_TIMEOUT_MS),
    });
    // 오류의 글에 주소를 싣지 않는다. 주소에 봇 토큰이 들어 있다
    if (!response.ok) {
        throw new Error(
            `텔레그램이 요청을 받지 않았다 (${response.status}): ${await response.text()}`,
        );
    }
    const sent = TelegramResultSchema.safeParse(await response.json());
    if (!sent.data?.ok) {
        throw new Error('텔레그램이 메시지를 보내지 못했다');
    }
    return true;
}
