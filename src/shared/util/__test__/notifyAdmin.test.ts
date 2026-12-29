import { sendAdminMemo } from '../notifyAdmin';

const sendKakaoMemo = vi.hoisted(() => vi.fn<() => Promise<boolean>>());
const sendTelegramMemo = vi.hoisted(() => vi.fn<() => Promise<boolean>>());

vi.mock('next/server', () => ({ after: vi.fn() }));
vi.mock('../kakaoMemo', () => ({ sendKakaoMemo }));
vi.mock('../telegramMemo', () => ({ sendTelegramMemo }));

const NOW = Date.parse('2026-12-29T03:00:00.000Z');
const MEMO = { title: '방명록 · 새 낙서', name: '지나가던 개발자', message: '반가워요!' };

beforeEach(() => {
    vi.clearAllMocks();
    sendKakaoMemo.mockResolvedValue(true);
    sendTelegramMemo.mockResolvedValue(true);
});

describe('sendAdminMemo', () => {
    it('카카오톡과 텔레그램에 모두 보낸다', async () => {
        await sendAdminMemo(MEMO, NOW);

        expect(sendKakaoMemo).toHaveBeenCalledWith(MEMO, NOW);
        expect(sendTelegramMemo).toHaveBeenCalledWith(MEMO);
    });

    it('한 곳에 보내지 못해도 다른 곳에는 보내고, 오류만 기록한다', async () => {
        const error = new Error('카카오가 메시지를 보내지 못했다');
        const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        sendKakaoMemo.mockRejectedValue(error);

        await expect(sendAdminMemo(MEMO, NOW)).resolves.toBeUndefined();

        expect(sendTelegramMemo).toHaveBeenCalledTimes(1);
        expect(logged).toHaveBeenCalledWith(error);
    });
});
