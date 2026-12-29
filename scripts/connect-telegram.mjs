/*
 * 휴대폰 알림이 쓸 텔레그램 대화 id 를 찾고, 확인 메시지를 보내는 스크립트.(docs/plan/admin/notifications/README.md 「휴대폰 알림」)
 * 실행: pnpm telegram-connect
 *
 * - .env.local 의 TELEGRAM_BOT_TOKEN 을 읽는다. 토큰은 텔레그램의 BotFather 에서 봇을 만들면 받는다
 * - TELEGRAM_CHAT_ID 가 없으면, 봇에게 말을 건 대화의 id 를 찾아 터미널에 적는다
 * - TELEGRAM_CHAT_ID 가 있으면, 그 대화로 확인 메시지 1건을 보낸다
 *
 * 먼저 텔레그램 앱에서 만든 봇의 대화를 열고 아무 말이나 1번 보내 둔다. 봇은 먼저 말을 건 사람에게만 보낼 수 있다.
 */
const API_URL = 'https://api.telegram.org';

const botToken = process.env.TELEGRAM_BOT_TOKEN;
const chatId = process.env.TELEGRAM_CHAT_ID;

/** 진행 상황을 터미널에 적는다 */
function log(...parts) {
    process.stdout.write(`${parts.map(String).join(' ')}\n`);
}

/** 봇 API 를 부른다. 오류에는 주소를 싣지 않는다. 주소에 봇 토큰이 들어 있다 */
async function call(method, body) {
    const response = await fetch(`${API_URL}/bot${botToken}/${method}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body ?? {}),
    });
    const data = await response.json();
    if (!data.ok) {
        throw new Error(
            `텔레그램이 ${method} 요청을 받지 않았다: ${data.description ?? response.status}`,
        );
    }
    return data.result;
}

if (!botToken) {
    console.error('.env.local 에 TELEGRAM_BOT_TOKEN 이 없다.');
    process.exit(1);
}

try {
    if (chatId) {
        await call('sendMessage', {
            chat_id: chatId,
            text: '포트폴리오의 알림을 이 대화로 보낸다.',
        });
        log('확인 메시지를 보냈다. 텔레그램에서 메시지와 푸시를 확인한다.');
    } else {
        const updates = await call('getUpdates');
        const chats = new Map();
        for (const update of updates) {
            const chat = update.message?.chat;
            if (chat?.type === 'private') {
                chats.set(chat.id, chat.username ?? chat.first_name ?? '');
            }
        }
        if (chats.size === 0) {
            log(
                '봇에게 말을 건 대화가 없다. 텔레그램 앱에서 봇에게 아무 말이나 보낸 뒤 다시 실행한다.',
            );
        } else {
            log('.env.local 에 아래 값을 넣고 다시 실행하면 확인 메시지를 보낸다.');
            for (const [id, name] of chats) {
                log(`TELEGRAM_CHAT_ID=${id}`, name ? `(${name})` : '');
            }
        }
    }
} catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
}
