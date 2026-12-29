/*
 * 휴대폰 알림이 쓸 카카오 토큰을 받아 저장소에 넣는 스크립트.(docs/plan/admin/notifications/README.md 「휴대폰 알림」)
 * 실행: pnpm kakao-connect
 * 알림이 2개월 동안 1건도 없으면 갱신 토큰이 끝난다. 그때 다시 실행한다.
 *
 * - .env.local 의 KAKAO_REST_API_KEY 와 KAKAO_CLIENT_SECRET 을 읽는다
 * - 브라우저에서 카카오 로그인과 「카카오톡 메시지 전송」 동의를 받는다
 * - 받은 토큰을 Firestore 의 kakaoToken/admin 에 넣고, 확인 메시지 1건을 보낸다
 *
 * 카카오 개발자 콘솔의 REST API 키에 리다이렉트 URI http://localhost:4567/callback 이 있어야 한다.
 * 컬렉션과 문서의 이름은 src/shared/util/kakaoMemo.ts 와 같다. 함께 고친다.
 */
import { exec } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import http from 'node:http';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const PORT = 4567;
const REDIRECT_URI = `http://localhost:${PORT}/callback`;
const TOKEN_COLLECTION = 'kakaoToken';
const TOKEN_DOC = 'admin';
/** 이 실행이 보낸 로그인 요청만 받으려고 함께 보내는 값 */
const state = randomUUID();

const restApiKey = process.env.KAKAO_REST_API_KEY;
const clientSecret = process.env.KAKAO_CLIENT_SECRET;

/** 진행 상황을 터미널에 적는다 */
function log(...parts) {
    process.stdout.write(`${parts.map(String).join(' ')}\n`);
}

if (!restApiKey) {
    console.error('.env.local 에 KAKAO_REST_API_KEY 가 없다.');
    process.exit(1);
}

initializeApp({
    credential: cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY.replaceAll('\\n', '\n'),
    }),
});
const db = getFirestore();

const authorizeUrl = `https://kauth.kakao.com/oauth/authorize?${new URLSearchParams({
    client_id: restApiKey,
    redirect_uri: REDIRECT_URI,
    response_type: 'code',
    scope: 'talk_message',
    state,
})}`;

/** 폼으로 보내고 응답의 상태와 JSON 을 낸다 */
async function postForm(url, body, accessToken) {
    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8',
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: new URLSearchParams(body),
    });
    return { status: response.status, json: await response.json().catch(() => ({})) };
}

/**
 * 인가 코드를 토큰으로 바꿔 저장하고 확인 메시지를 보낸다
 * @returns 화면과 터미널에 적을 결과
 */
async function connect(code) {
    const now = Date.now();
    const token = await postForm('https://kauth.kakao.com/oauth/token', {
        grant_type: 'authorization_code',
        client_id: restApiKey,
        redirect_uri: REDIRECT_URI,
        code,
        ...(clientSecret ? { client_secret: clientSecret } : {}),
    });
    if (!token.json.access_token || !token.json.refresh_token) {
        return {
            isDone: false,
            text: `토큰을 받지 못했다 (${token.status}): ${JSON.stringify(token.json)}`,
        };
    }
    await db
        .collection(TOKEN_COLLECTION)
        .doc(TOKEN_DOC)
        .set({
            accessToken: token.json.access_token,
            accessExpiresAt: now + token.json.expires_in * 1000,
            refreshToken: token.json.refresh_token,
        });

    const sent = await postForm(
        'https://kapi.kakao.com/v2/api/talk/memo/default/send',
        {
            template_object: JSON.stringify({
                object_type: 'text',
                text: '[포트폴리오] 휴대폰 알림을 연결했습니다.',
                link: {},
            }),
        },
        token.json.access_token,
    );
    if (sent.json.result_code !== 0) {
        return {
            isDone: false,
            text: `토큰은 저장했지만 확인 메시지를 보내지 못했다 (${sent.status}): ${JSON.stringify(sent.json)}`,
        };
    }
    const days = Math.floor(token.json.refresh_token_expires_in / 86400);
    return {
        isDone: true,
        text: `연결했다. 갱신 토큰은 ${days}일 뒤에 끝난다. 카카오톡의 확인 메시지를 본다.`,
    };
}

const server = http.createServer(async (request, response) => {
    const url = new URL(request.url, `http://localhost:${PORT}`);
    if (url.pathname !== '/callback') {
        response.writeHead(404).end();
        return;
    }
    if (url.searchParams.get('state') !== state) {
        response.writeHead(400).end();
        return;
    }
    const code = url.searchParams.get('code');
    let result;
    try {
        result = code
            ? await connect(code)
            : {
                  isDone: false,
                  text: `동의를 받지 못했다: ${url.searchParams.get('error_description') ?? url.search}`,
              };
    } catch (error) {
        result = {
            isDone: false,
            text: `실패했다: ${error instanceof Error ? error.message : String(error)}`,
        };
    }
    response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }).end(result.text);
    log(result.text);
    server.close();
    process.exit(result.isDone ? 0 : 1);
});

// 이 컴퓨터의 브라우저만 콜백을 보낸다. 바깥에서 오는 요청은 받지 않는다
server.listen(PORT, '127.0.0.1', () => {
    log('브라우저에서 카카오 로그인과 동의를 진행한다.');
    log(authorizeUrl);
    exec(`open "${authorizeUrl}"`);
});
