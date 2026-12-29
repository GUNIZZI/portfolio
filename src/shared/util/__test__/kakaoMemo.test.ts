import {
    isKakaoTokenFresh,
    type KakaoTokenData,
    sendAdminMemo,
    toAdminMemoText,
    toNextKakaoToken,
} from '../kakaoMemo';

const env = vi.hoisted((): { KAKAO_REST_API_KEY?: string; KAKAO_CLIENT_SECRET?: string } => ({}));
const tokenDoc = vi.hoisted(() => ({
    get: vi.fn<() => Promise<{ data: () => unknown }>>(),
    set: vi.fn<(value: unknown) => void>(),
}));

vi.mock('next/server', () => ({ after: vi.fn() }));
vi.mock('../serverEnv', () => ({ getServerEnv: () => env }));
vi.mock('../firebaseAdmin', () => ({
    getFirestoreDb: () => ({
        collection: () => ({ doc: () => tokenDoc }),
        // 트랜잭션 안의 읽기와 쓰기를 같은 문서의 get · set 으로 보낸다
        runTransaction: (run: (transaction: unknown) => unknown) =>
            run({
                get: () => tokenDoc.get(),
                set: (_doc: unknown, value: unknown) => {
                    tokenDoc.set(value);
                },
            }),
    }),
}));

const NOW = Date.parse('2026-12-29T03:00:00.000Z');
const HOUR_MS = 60 * 60 * 1000;
const MEMO = { title: '방명록 · 새 낙서', name: '지나가던 개발자', message: '반가워요!' };
const SAVED: KakaoTokenData = {
    accessToken: 'access-old',
    accessExpiresAt: NOW + HOUR_MS,
    refreshToken: 'refresh-old',
};

const fetchMock = vi.fn<typeof fetch>();

function toJsonResponse(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), { status });
}

/** n 번째 요청이 보낸 폼의 값 */
function getForm(index: number): URLSearchParams {
    const body = fetchMock.mock.calls[index]?.[1]?.body;
    return body instanceof URLSearchParams ? body : new URLSearchParams();
}

beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('fetch', fetchMock);
    env.KAKAO_REST_API_KEY = 'rest-key';
    delete env.KAKAO_CLIENT_SECRET;
    tokenDoc.get.mockResolvedValue({ data: () => SAVED });
    fetchMock.mockImplementation(() => Promise.resolve(toJsonResponse({ result_code: 0 })));
});

describe('toAdminMemoText', () => {
    it('제목 다음 줄에 이름과 글을 적는다', () => {
        expect(toAdminMemoText(MEMO)).toBe('[방명록 · 새 낙서]\n지나가던 개발자: 반가워요!');
    });

    it('200자를 넘으면 뒤를 자르고 말줄임표를 붙인다', () => {
        const text = toAdminMemoText({ ...MEMO, message: '가'.repeat(300) });

        expect(text).toHaveLength(200);
        expect(text.endsWith('…')).toBe(true);
    });
});

describe('토큰', () => {
    it('끝나기 1분 전부터는 쓸 수 없는 것으로 본다', () => {
        expect(isKakaoTokenFresh(SAVED, NOW)).toBe(true);
        expect(isKakaoTokenFresh({ ...SAVED, accessExpiresAt: NOW + 30 * 1000 }, NOW)).toBe(false);
    });

    it('갱신 토큰이 오지 않으면 쓰던 것을 남기고, 오면 바꾼다', () => {
        const refreshed = { access_token: 'access-new', expires_in: 21599 };

        expect(toNextKakaoToken(SAVED, refreshed, NOW)).toEqual({
            accessToken: 'access-new',
            accessExpiresAt: NOW + 21599 * 1000,
            refreshToken: 'refresh-old',
        });
        expect(
            toNextKakaoToken(SAVED, { ...refreshed, refresh_token: 'refresh-new' }, NOW)
                .refreshToken,
        ).toBe('refresh-new');
    });
});

describe('sendAdminMemo', () => {
    it('REST API 키가 없으면 보내지 않는다', async () => {
        delete env.KAKAO_REST_API_KEY;

        await expect(sendAdminMemo(MEMO, NOW)).resolves.toBe(false);
        expect(tokenDoc.get).not.toHaveBeenCalled();
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('토큰을 받아 둔 적이 없으면 보내지 않는다', async () => {
        tokenDoc.get.mockResolvedValue({ data: () => undefined });

        await expect(sendAdminMemo(MEMO, NOW)).resolves.toBe(false);
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('접근 토큰을 쓸 수 있으면 그대로 1번 보낸다', async () => {
        await expect(sendAdminMemo(MEMO, NOW)).resolves.toBe(true);

        expect(fetchMock).toHaveBeenCalledTimes(1);
        const [url, init] = fetchMock.mock.calls[0] ?? [];
        expect(url).toBe('https://kapi.kakao.com/v2/api/talk/memo/default/send');
        expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer access-old');
        const template: unknown = JSON.parse(getForm(0).get('template_object') ?? '{}');
        expect(template).toMatchObject({
            object_type: 'text',
            text: '[방명록 · 새 낙서]\n지나가던 개발자: 반가워요!',
            link: { web_url: 'http://localhost:3000/admin/notifications' },
        });
        expect(tokenDoc.set).not.toHaveBeenCalled();
    });

    it('접근 토큰이 끝났으면 새로 받아 저장한 뒤에 보낸다', async () => {
        env.KAKAO_CLIENT_SECRET = 'secret';
        tokenDoc.get.mockResolvedValue({ data: () => ({ ...SAVED, accessExpiresAt: NOW - 1 }) });
        fetchMock.mockResolvedValueOnce(
            toJsonResponse({ access_token: 'access-new', expires_in: 21599 }),
        );

        await expect(sendAdminMemo(MEMO, NOW)).resolves.toBe(true);

        expect(fetchMock.mock.calls[0]?.[0]).toBe('https://kauth.kakao.com/oauth/token');
        expect(Object.fromEntries(getForm(0))).toEqual({
            grant_type: 'refresh_token',
            client_id: 'rest-key',
            refresh_token: 'refresh-old',
            client_secret: 'secret',
        });
        expect(tokenDoc.set).toHaveBeenCalledWith({
            accessToken: 'access-new',
            accessExpiresAt: NOW + 21599 * 1000,
            refreshToken: 'refresh-old',
        });
        const init = fetchMock.mock.calls[1]?.[1];
        expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer access-new');
    });

    it('다른 요청이 먼저 바꿔 둔 갱신 토큰을 옛 값으로 덮어쓰지 않는다', async () => {
        const expired = { ...SAVED, accessExpiresAt: NOW - 1 };
        tokenDoc.get
            .mockResolvedValueOnce({ data: () => expired })
            .mockResolvedValueOnce({ data: () => ({ ...expired, refreshToken: 'refresh-new' }) });
        fetchMock.mockResolvedValueOnce(
            toJsonResponse({ access_token: 'access-new', expires_in: 21599 }),
        );

        await sendAdminMemo(MEMO, NOW);

        expect(tokenDoc.set).toHaveBeenCalledWith(
            expect.objectContaining({ refreshToken: 'refresh-new' }),
        );
    });

    it('요청은 받았지만 보내지 못했다는 결과가 오면 던진다', async () => {
        fetchMock.mockResolvedValue(toJsonResponse({ result_code: -1 }));

        await expect(sendAdminMemo(MEMO, NOW)).rejects.toThrow('보내지 못했다');
    });

    it('카카오가 요청을 받지 않으면 던진다', async () => {
        fetchMock.mockResolvedValue(toJsonResponse({ msg: 'insufficient scopes' }, 403));

        await expect(sendAdminMemo(MEMO, NOW)).rejects.toThrow('403');
    });
});
