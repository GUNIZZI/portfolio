import { z } from 'zod';

import { sendTelegramMemo, toTelegramLink } from '../telegramMemo';

const env = vi.hoisted((): { TELEGRAM_BOT_TOKEN?: string; TELEGRAM_CHAT_ID?: string } => ({}));

vi.mock('../serverEnv', () => ({ getServerEnv: () => env }));

const MEMO = { title: '블로그 · 새 댓글', name: '지나가던 개발자', message: '잘 읽었어요' };
const BodySchema = z.object({ chat_id: z.string(), text: z.string() });

const fetchMock = vi.fn<typeof fetch>();

function toJsonResponse(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), { status });
}

/** 보낸 요청의 본문 */
function getBody() {
    const body = fetchMock.mock.calls[0]?.[1]?.body;
    return BodySchema.parse(JSON.parse(typeof body === 'string' ? body : '{}'));
}

beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('fetch', fetchMock);
    env.TELEGRAM_BOT_TOKEN = 'bot-token';
    env.TELEGRAM_CHAT_ID = '12345';
    fetchMock.mockImplementation(() => Promise.resolve(toJsonResponse({ ok: true })));
});

describe('toTelegramLink', () => {
    it('localhost 만 127.0.0.1 로 바꾸고 다른 주소는 그대로 둔다', () => {
        expect(toTelegramLink('http://localhost:3000/admin/notifications')).toBe(
            'http://127.0.0.1:3000/admin/notifications',
        );
        expect(toTelegramLink('https://example.com/admin/notifications')).toBe(
            'https://example.com/admin/notifications',
        );
    });
});

describe('sendTelegramMemo', () => {
    it('봇 토큰이나 대화 id 가 없으면 보내지 않는다', async () => {
        delete env.TELEGRAM_CHAT_ID;
        await expect(sendTelegramMemo(MEMO)).resolves.toBe(false);

        env.TELEGRAM_CHAT_ID = '12345';
        delete env.TELEGRAM_BOT_TOKEN;
        await expect(sendTelegramMemo(MEMO)).resolves.toBe(false);

        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('대화 id 가 숫자가 아니면 보내지 않고 던진다', async () => {
        env.TELEGRAM_CHAT_ID = '@guni';

        await expect(sendTelegramMemo(MEMO)).rejects.toThrow('TELEGRAM_CHAT_ID');
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('글 아래에 알림 화면의 주소를 적어 1번 보낸다', async () => {
        await expect(sendTelegramMemo(MEMO)).resolves.toBe(true);

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock.mock.calls[0]?.[0]).toBe(
            'https://api.telegram.org/botbot-token/sendMessage',
        );
        expect(getBody()).toEqual({
            chat_id: '12345',
            text: '[블로그 · 새 댓글]\n지나가던 개발자: 잘 읽었어요\n\n알림 보기: http://127.0.0.1:3000/admin/notifications',
        });
    });

    it('긴 글은 텔레그램의 한도 안으로 자른다', async () => {
        await sendTelegramMemo({ ...MEMO, message: '가'.repeat(5000) });

        expect(getBody().text.length).toBeLessThanOrEqual(4096);
        expect(getBody().text).toContain('…\n\n알림 보기: ');
    });

    it('요청은 받았지만 보내지 못했다는 결과가 오면 던진다', async () => {
        fetchMock.mockResolvedValue(toJsonResponse({ ok: false }));

        await expect(sendTelegramMemo(MEMO)).rejects.toThrow('보내지 못했다');
    });

    it('텔레그램이 요청을 받지 않으면 던진다', async () => {
        fetchMock.mockResolvedValue(
            toJsonResponse({ ok: false, description: 'Unauthorized' }, 401),
        );

        await expect(sendTelegramMemo(MEMO)).rejects.toThrow('401');
    });
});
