import type { SessionRepository } from '../../repositories/session.repositories';
import { createAdminSession, toLoginDestination, verifyAdminSession } from '../session.services';

const repository = vi.hoisted(() => ({
    signIn: vi.fn<SessionRepository['signIn']>(),
    createSessionCookie: vi.fn<SessionRepository['createSessionCookie']>(),
    verifySessionCookie: vi.fn<SessionRepository['verifySessionCookie']>(),
}));

vi.mock('@/shared/util/serverEnv', () => ({
    getServerEnv: () => ({ ADMIN_UID: 'admin-uid' }),
}));

vi.mock('../../repositories/session.repositories', () => ({ sessionRepository: repository }));

beforeEach(() => {
    vi.resetAllMocks();
});

describe('createAdminSession', () => {
    it('관리자 계정이면 세션 쿠키 값을 만든다', async () => {
        repository.signIn.mockResolvedValue({ uid: 'admin-uid', idToken: 'token' });
        repository.createSessionCookie.mockResolvedValue('cookie');

        await expect(createAdminSession('a@example.com', 'pw')).resolves.toBe('cookie');
        expect(repository.createSessionCookie).toHaveBeenCalledWith('token');
    });

    it('계정이나 비밀번호가 틀리면 세션을 만들지 않는다', async () => {
        repository.signIn.mockResolvedValue(null);

        await expect(createAdminSession('a@example.com', 'pw')).resolves.toBeNull();
        expect(repository.createSessionCookie).not.toHaveBeenCalled();
    });

    it('Firebase Auth 에 있는 계정이어도 관리자가 아니면 세션을 만들지 않는다', async () => {
        repository.signIn.mockResolvedValue({ uid: 'someone-else', idToken: 'token' });

        await expect(createAdminSession('b@example.com', 'pw')).resolves.toBeNull();
        expect(repository.createSessionCookie).not.toHaveBeenCalled();
    });
});

describe('toLoginDestination', () => {
    it('관리 화면의 주소는 주소에 붙은 값까지 그대로 받는다', () => {
        expect(toLoginDestination('/admin/notifications')).toBe('/admin/notifications');
        expect(toLoginDestination('/admin/guestbook?status=hidden')).toBe(
            '/admin/guestbook?status=hidden',
        );
    });

    it('풀어 본 경로로 보낸다', () => {
        expect(toLoginDestination('/admin/posts/../guestbook?status=held')).toBe(
            '/admin/guestbook?status=held',
        );
    });

    it.each([
        ['값이 없으면', null],
        ['여러 개가 오면', ['/admin/posts', '/admin/projects']],
        ['관리 화면이 아니면', '/blog'],
        ['바깥 주소면', 'https://example.com/admin/posts'],
        ['슬래시 2개로 시작하는 바깥 주소면', '//example.com/admin/posts'],
        ['역슬래시가 있으면', '/admin/\\example.com'],
        ['/admin 이면', '/admin'],
        ['풀면 관리 화면 밖이면', '/admin/../blog'],
        ['풀면 로그인 화면이면', '/admin/./login'],
        ['풀면 권한을 내주는 라우트면', '/admin/posts/../api/post-images'],
        ['로그인 화면이면', '/admin/login?next=/admin/posts'],
        ['권한을 내주는 라우트면', '/admin/api/project-images'],
    ])('%s 대시보드로 보낸다', (_label, next) => {
        expect(toLoginDestination(next)).toBe('/admin/dashboard');
    });
});

describe('verifyAdminSession', () => {
    it('쿠키가 없으면 검증하지 않고 세션이 없다고 본다', async () => {
        await expect(verifyAdminSession(undefined)).resolves.toBeNull();
        expect(repository.verifySessionCookie).not.toHaveBeenCalled();
    });

    it('검증에 실패하면 세션이 없다고 본다', async () => {
        repository.verifySessionCookie.mockResolvedValue(null);

        await expect(verifyAdminSession('cookie')).resolves.toBeNull();
    });

    it('관리자가 아닌 계정의 쿠키는 받지 않는다', async () => {
        repository.verifySessionCookie.mockResolvedValue({ uid: 'someone-else' });

        await expect(verifyAdminSession('cookie')).resolves.toBeNull();
    });

    it('관리자의 쿠키면 세션을 돌려준다', async () => {
        repository.verifySessionCookie.mockResolvedValue({ uid: 'admin-uid' });

        await expect(verifyAdminSession('cookie')).resolves.toEqual({ uid: 'admin-uid' });
    });
});
