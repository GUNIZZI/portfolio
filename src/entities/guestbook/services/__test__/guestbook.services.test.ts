import { HOLD_REASON } from '@/shared/util/aiModeration';

import { GUESTBOOK_RATE, GUESTBOOK_STATUS } from '../../model/guestbook.constants';
import { cleanGuestbookText } from '../../model/guestbook.schemas';
import {
    GUESTBOOK_SUBMIT_REASON,
    GUESTBOOK_SUBMIT_STATUS,
    type GuestbookResponse,
    type GuestbookUsage,
} from '../../model/guestbook.types';
import type {
    GuestbookModerationRepository,
    GuestbookRepository,
} from '../../repositories/guestbook.repositories';
import {
    addAiCall,
    addPost,
    getGuestbookPage,
    getGuestbookRecentList,
    hasBlockedContent,
    isWithinLimit,
    normalizeForBannedWords,
    parseGuestbookPage,
    parseGuestbookStatusFilter,
    reportGuestbook,
    setGuestbookStatus,
    submitGuestbook,
    toBlockedReason,
    toDateText,
    toDayKey,
    toIpHash,
    toLimitBlock,
} from '../guestbook.services';

const repository = vi.hoisted(() => ({
    getPublicList: vi.fn<GuestbookRepository['getPublicList']>(),
    getList: vi.fn<GuestbookRepository['getList']>(),
    getReportHiddenList: vi.fn<GuestbookRepository['getReportHiddenList']>(),
    getNote: vi.fn<GuestbookRepository['getNote']>(),
    createNote: vi.fn<GuestbookRepository['createNote']>(),
    updateStatus: vi.fn<GuestbookRepository['updateStatus']>(),
    addReport: vi.fn<GuestbookRepository['addReport']>(),
    updateUsage: vi.fn<GuestbookRepository['updateUsage']>(),
}));
const notifyAdmin = vi.hoisted(() => vi.fn<(memo: unknown) => void>());
const moderation = vi.hoisted(() => ({
    getVerdict: vi.fn<GuestbookModerationRepository['getVerdict']>(),
}));
const env = vi.hoisted(
    (): {
        GUESTBOOK_IP_SALT: string | undefined;
        GUESTBOOK_SKIP_RATE_LIMIT?: 'true' | 'false';
    } => ({
        GUESTBOOK_IP_SALT: 'test-salt-0123456789',
    }),
);

vi.mock('../../repositories/guestbook.repositories', () => ({
    guestbookRepository: repository,
    guestbookModerationRepository: moderation,
}));
vi.mock('next/cache', () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock('@/shared/util/notifyAdmin', () => ({ notifyAdmin }));
vi.mock('@/shared/util/serverEnv', () => ({ getServerEnv: () => env }));

const NOW = Date.parse('2026-12-01T03:00:00.000Z');
const EMPTY_USAGE: GuestbookUsage = {
    visitor: { postTimes: [], aiTimes: [], messageHashes: [] },
    daily: { posts: 0, aiCalls: 0 },
};
const SUBMISSION = { name: '지나가던 개발자', message: '반가워요!', website: '', elapsedMs: 5000 };

function toNote(overrides: Partial<GuestbookResponse> = {}): GuestbookResponse {
    return {
        id: 'note-1',
        name: '지나가던 개발자',
        message: '반가워요!',
        status: GUESTBOOK_STATUS.PUBLIC,
        reportCount: 0,
        createdAt: '2026-12-01T03:00:00.000Z',
        reportHiddenAt: null,
        holdReason: null,
        ...overrides,
    };
}

beforeEach(() => {
    vi.clearAllMocks();
    env.GUESTBOOK_IP_SALT = 'test-salt-0123456789';
    delete env.GUESTBOOK_SKIP_RATE_LIMIT;
    // 한도 안이라고 보고 decide 가 낸 값을 그대로 쓴다
    repository.updateUsage.mockImplementation((_ipHash, _dayKey, decide) =>
        Promise.resolve(decide(EMPTY_USAGE) !== null),
    );
    repository.createNote.mockImplementation((note) =>
        Promise.resolve(toNote({ name: note.name, message: note.message, status: note.status })),
    );
    moderation.getVerdict.mockResolvedValue({ verdict: 'allow', reason: '평범한 인사다' });
});

describe('글 정리', () => {
    it('제어 문자와 보이지 않는 문자를 지우고 공백을 하나로 줄인다', () => {
        expect(cleanGuestbookText('  반가​워요\n\n또  올게요\u0007 ')).toBe('반가 워요 또 올게요');
    });

    it('금칙어와 견줄 글은 기호와 되풀이한 글자를 정리한다', () => {
        expect(normalizeForBannedWords('시.발!!')).toBe('시발');
        expect(normalizeForBannedWords('FUUUCK you')).toBe('fuckyou');
    });
});

describe('금지한 내용', () => {
    it.each([
        ['금칙어', { name: '손님', message: '이런 시-발' }],
        ['이름의 금칙어', { name: '병 신', message: '안녕하세요' }],
        ['링크', { name: '손님', message: '여기로 오세요 example.com' }],
        ['메일 주소', { name: '손님', message: '연락 주세요 a@b.co' }],
        ['전화번호', { name: '손님', message: '010-1234-5678 연락 주세요' }],
    ])('%s 가 있으면 막는다', (_label, input) => {
        expect(hasBlockedContent(input)).toBe(true);
    });

    it('평범한 인사는 막지 않는다', () => {
        expect(hasBlockedContent({ name: '손님', message: '잘 보고 갑니다. 2026 화이팅!' })).toBe(
            false,
        );
    });
});

describe('받지 않은 이유', () => {
    it('링크 · 전화번호 · 메일 주소와 금칙어를 나눠 알린다', () => {
        expect(toBlockedReason({ name: '손님', message: '놀러 오세요 www.spam.kr' })).toBe(
            GUESTBOOK_SUBMIT_REASON.CONTACT,
        );
        expect(toBlockedReason({ name: '손님', message: '연락 주세요 010-1234-5678' })).toBe(
            GUESTBOOK_SUBMIT_REASON.CONTACT,
        );
        expect(toBlockedReason({ name: '손님', message: '잘 보고 갑니다' })).toBeNull();
    });

    it.each(['01012345678', '010 1234 5678', '02-123-4567', '+82 10-1234-5678', '1588-1234'])(
        '전화번호 %s 는 받지 않는다',
        (message) => {
            expect(toBlockedReason({ name: '손님', message })).toBe(
                GUESTBOOK_SUBMIT_REASON.CONTACT,
            );
        },
    );

    it.each(['123123123', '1234567890', '2026.12.03 다녀감', '100점 만점에 1000점'])(
        '전화번호가 아닌 숫자 %s 는 받는다',
        (message) => {
            expect(toBlockedReason({ name: '123123', message })).toBeNull();
        },
    );

    it('방금 남겼으면 남은 시간을 분으로 올림해 알린다', () => {
        const usage = addPost(EMPTY_USAGE, 'other', NOW - 3.5 * 60 * 1000);
        expect(toLimitBlock(usage, 'hash', NOW)).toEqual({
            reason: GUESTBOOK_SUBMIT_REASON.TOO_SOON,
            waitMinutes: 7,
        });
    });

    it('하루 한도 · 같은 글 · 전체 한도를 나눠 알린다', () => {
        const hour = 60 * 60 * 1000;
        const daily = [1, 2, 3, 4, 5].reduce(
            (current, index) => addPost(current, `hash-${index}`, NOW - index * hour),
            EMPTY_USAGE,
        );
        expect(toLimitBlock(daily, 'hash', NOW)?.reason).toBe(GUESTBOOK_SUBMIT_REASON.DAILY_LIMIT);

        const same = addPost(EMPTY_USAGE, 'hash', NOW - 2 * hour);
        expect(toLimitBlock(same, 'hash', NOW)?.reason).toBe(GUESTBOOK_SUBMIT_REASON.DUPLICATE);

        const full = { ...EMPTY_USAGE, daily: { posts: 200, aiCalls: 0 } };
        expect(toLimitBlock(full, 'hash', NOW)?.reason).toBe(GUESTBOOK_SUBMIT_REASON.WALL_FULL);
    });

    it('여러 번 시도했으면 가장 오래된 시도가 풀릴 때까지 남은 시간을 알린다', () => {
        const usage = [1, 2, 3, 4, 5].reduce(
            (current, index) => addAiCall(current, NOW - index * 60 * 1000),
            EMPTY_USAGE,
        );
        expect(toLimitBlock(usage, 'hash', NOW)).toEqual({
            reason: GUESTBOOK_SUBMIT_REASON.TOO_MANY_TRIES,
            waitMinutes: 5,
        });
    });
});

describe('도배 한도', () => {
    it('기록이 없으면 받는다', () => {
        expect(isWithinLimit(EMPTY_USAGE, 'hash', NOW)).toBe(true);
    });

    it('10분 안에 남긴 낙서가 있으면 받지 않는다', () => {
        const usage = addPost(EMPTY_USAGE, 'other', NOW - GUESTBOOK_RATE.POST_INTERVAL_MS + 1);
        expect(isWithinLimit(usage, 'hash', NOW)).toBe(false);
    });

    it('10분이 지나면 다시 받는다', () => {
        const usage = addPost(EMPTY_USAGE, 'other', NOW - GUESTBOOK_RATE.POST_INTERVAL_MS);
        expect(isWithinLimit(usage, 'hash', NOW)).toBe(true);
    });

    it('하루에 5장을 남겼으면 받지 않는다', () => {
        const hour = 60 * 60 * 1000;
        const usage = [1, 2, 3, 4, 5].reduce(
            (current, index) => addPost(current, `hash-${index}`, NOW - index * hour),
            EMPTY_USAGE,
        );
        expect(isWithinLimit(usage, 'hash', NOW)).toBe(false);
    });

    it('전체가 하루 200장을 넘으면 받지 않는다', () => {
        const usage = { ...EMPTY_USAGE, daily: { posts: 200, aiCalls: 0 } };
        expect(isWithinLimit(usage, 'hash', NOW)).toBe(false);
    });

    it('10분에 AI 검수를 5번 불렀으면 받지 않는다', () => {
        const usage = [1, 2, 3, 4, 5].reduce(
            (current, index) => addAiCall(current, NOW - index * 1000),
            EMPTY_USAGE,
        );
        expect(isWithinLimit(usage, 'hash', NOW)).toBe(false);
    });

    it('같은 글을 다시 남기면 받지 않는다', () => {
        const day = 24 * 60 * 60 * 1000;
        const usage = addPost(EMPTY_USAGE, 'hash', NOW - 2 * day);
        expect(isWithinLimit(usage, 'hash', NOW)).toBe(false);
    });
});

describe('날짜와 IP 해시', () => {
    it('남긴 날짜를 한국 날짜로 적는다', () => {
        expect(toDateText('2026-11-30T15:30:00.000Z')).toBe('2026.12.01');
        expect(toDayKey(Date.parse('2026-11-30T15:30:00.000Z'))).toBe('2026-12-01');
    });

    it('같은 IP 는 같은 해시가 되고, 비밀 값이 다르면 달라진다', () => {
        expect(toIpHash('1.2.3.4', 'salt-a')).toBe(toIpHash('1.2.3.4', 'salt-a'));
        expect(toIpHash('1.2.3.4', 'salt-a')).not.toBe(toIpHash('1.2.3.4', 'salt-b'));
        expect(toIpHash('1.2.3.4', 'salt-a')).not.toContain('1.2.3.4');
    });
});

describe('낙서 남기기', () => {
    it('AI 검수를 통과하면 공개로 저장하고 낙서를 돌려준다', async () => {
        const result = await submitGuestbook(SUBMISSION, '1.2.3.4', NOW);

        expect(result.status).toBe(GUESTBOOK_SUBMIT_STATUS.PUBLISHED);
        expect(result.note).toEqual({
            id: 'note-1',
            name: '지나가던 개발자',
            message: '반가워요!',
            dateText: '2026.12.01',
        });
        expect(repository.createNote).toHaveBeenCalledWith(
            expect.objectContaining({ status: GUESTBOOK_STATUS.PUBLIC, holdReason: null }),
        );
        // IP 는 저장하지 않고 해시만 넘긴다
        expect(repository.createNote.mock.calls[0]?.[0].ipHash).not.toContain('1.2.3.4');
    });

    it('형식이 틀리면 입력란마다 문구를 내고 저장하지 않는다', async () => {
        const result = await submitGuestbook(
            { ...SUBMISSION, name: '', message: 'ㄱ'.repeat(81) },
            '1.2.3.4',
            NOW,
        );

        expect(result.status).toBe(GUESTBOOK_SUBMIT_STATUS.INVALID);
        expect(Object.keys(result.fieldErrors ?? {})).toEqual(['name', 'message']);
        expect(repository.createNote).not.toHaveBeenCalled();
    });

    it.each([
        ['보이지 않는 입력란이 채워졌으면', { ...SUBMISSION, website: 'http://spam' }],
        ['3초 안에 보냈으면', { ...SUBMISSION, elapsedMs: 2999 }],
    ])('%s 자동 입력으로 보고 AI 를 부르지 않는다', async (_label, submission) => {
        const result = await submitGuestbook(submission, '1.2.3.4', NOW);

        expect(result.status).toBe(GUESTBOOK_SUBMIT_STATUS.FAILED);
        expect(moderation.getVerdict).not.toHaveBeenCalled();
    });

    it('금지한 내용이 있으면 AI 를 부르지 않고 거부한다', async () => {
        const result = await submitGuestbook(
            { ...SUBMISSION, message: '놀러 오세요 www.spam.kr' },
            '1.2.3.4',
            NOW,
        );

        expect(result.status).toBe(GUESTBOOK_SUBMIT_STATUS.REJECTED);
        expect(result.reason).toBe(GUESTBOOK_SUBMIT_REASON.CONTACT);
        expect(moderation.getVerdict).not.toHaveBeenCalled();
    });

    it('한도를 넘으면 AI 를 부르지 않고 이유와 함께 거부한다', async () => {
        const full = { ...EMPTY_USAGE, daily: { posts: 200, aiCalls: 0 } };
        repository.updateUsage.mockImplementation((_ipHash, _dayKey, decide) =>
            Promise.resolve(decide(full) !== null),
        );

        const result = await submitGuestbook(SUBMISSION, '1.2.3.4', NOW);

        expect(result.status).toBe(GUESTBOOK_SUBMIT_STATUS.RATE_LIMITED);
        expect(result.reason).toBe(GUESTBOOK_SUBMIT_REASON.WALL_FULL);
        expect(moderation.getVerdict).not.toHaveBeenCalled();
    });

    it('한도를 끄면 한도를 넘어도 받는다', async () => {
        env.GUESTBOOK_SKIP_RATE_LIMIT = 'true';
        const full = { ...EMPTY_USAGE, daily: { posts: 200, aiCalls: 0 } };
        repository.updateUsage.mockImplementation((_ipHash, _dayKey, decide) =>
            Promise.resolve(decide(full) !== null),
        );

        const result = await submitGuestbook(SUBMISSION, '1.2.3.4', NOW);

        expect(result.status).toBe(GUESTBOOK_SUBMIT_STATUS.PUBLISHED);
    });

    it('금칙어가 있으면 걸린 낱말을 함께 알리고 거부한다', async () => {
        const result = await submitGuestbook(
            { ...SUBMISSION, message: '텔-레-그램 봇 테스트' },
            '1.2.3.4',
            NOW,
        );

        expect(result).toEqual({
            status: GUESTBOOK_SUBMIT_STATUS.REJECTED,
            reason: GUESTBOOK_SUBMIT_REASON.BANNED_WORD,
            bannedWord: '텔레그램',
        });
    });

    it('AI 검수가 거부하면 저장하지 않는다', async () => {
        moderation.getVerdict.mockResolvedValue({ verdict: 'reject', reason: '광고다' });

        const result = await submitGuestbook(SUBMISSION, '1.2.3.4', NOW);

        expect(result.status).toBe(GUESTBOOK_SUBMIT_STATUS.REJECTED);
        expect(result.reason).toBe(GUESTBOOK_SUBMIT_REASON.AI);
        expect(repository.createNote).not.toHaveBeenCalled();
        expect(notifyAdmin).not.toHaveBeenCalled();
    });

    it.each([
        [
            '가리지 못하면',
            () =>
                moderation.getVerdict.mockResolvedValue({
                    verdict: 'unsure',
                    reason: '광고인지 인사인지 가리기 어렵다',
                }),
            '광고인지 인사인지 가리기 어렵다',
        ],
        [
            '이유 없이 가리지 못하면',
            () => moderation.getVerdict.mockResolvedValue({ verdict: 'unsure', reason: ' ' }),
            HOLD_REASON.UNSURE,
        ],
        [
            '답을 읽지 못하면',
            () => moderation.getVerdict.mockResolvedValue({ verdict: 'unsure', reason: null }),
            HOLD_REASON.UNREADABLE,
        ],
        [
            'API 키가 없으면',
            () => moderation.getVerdict.mockResolvedValue(null),
            HOLD_REASON.NO_KEY,
        ],
        [
            '응답이 없으면',
            () => moderation.getVerdict.mockRejectedValue(new Error('timeout')),
            HOLD_REASON.NO_ANSWER,
        ],
    ])('AI 검수가 %s 보류한 이유와 함께 저장하고 알린다', async (_label, arrange, holdReason) => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        arrange();

        const result = await submitGuestbook(SUBMISSION, '1.2.3.4', NOW);

        expect(result.status).toBe(GUESTBOOK_SUBMIT_STATUS.HELD);
        expect(result.note).toBeUndefined();
        expect(repository.createNote).toHaveBeenCalledWith(
            expect.objectContaining({ status: GUESTBOOK_STATUS.HELD, holdReason }),
        );
        expect(notifyAdmin).toHaveBeenCalledWith({
            title: '방명록 · 보류된 낙서',
            name: '지나가던 개발자',
            message: '반가워요!',
            reason: holdReason,
        });
    });

    it('공개로 저장하면 관리자에게 새 낙서를 알린다', async () => {
        await submitGuestbook(SUBMISSION, '1.2.3.4', NOW);

        expect(notifyAdmin).toHaveBeenCalledWith({
            title: '방명록 · 새 낙서',
            name: '지나가던 개발자',
            message: '반가워요!',
        });
    });

    it('IP 해시에 섞을 비밀 값이 없으면 던진다', async () => {
        env.GUESTBOOK_IP_SALT = undefined;

        await expect(submitGuestbook(SUBMISSION, '1.2.3.4', NOW)).rejects.toThrow();
    });
});

describe('낙서 벽과 신고', () => {
    it('24건을 넘게 읽히면 다음 묶음의 자리를 낸다', async () => {
        const list = Array.from({ length: 25 }, (_item, index) =>
            toNote({
                id: `note-${index}`,
                createdAt: `2026-12-01T03:00:${String(59 - index).padStart(2, '0')}.000Z`,
            }),
        );
        repository.getPublicList.mockResolvedValue(list);

        const page = await getGuestbookPage(null);

        expect(page.notes).toHaveLength(24);
        expect(page.nextCursor).toBe(list[23]?.createdAt);
    });

    it('더 없으면 다음 묶음의 자리가 없다', async () => {
        repository.getPublicList.mockResolvedValue([toNote()]);

        expect((await getGuestbookPage(null)).nextCursor).toBeNull();
    });

    it('신고는 IP 해시로 세고, 숨겼는지를 돌려준다', async () => {
        repository.addReport.mockResolvedValue(true);

        expect(await reportGuestbook('note-1', '1.2.3.4')).toEqual({
            isSent: true,
            isHidden: true,
        });
        expect(repository.addReport).toHaveBeenCalledWith(
            'note-1',
            toIpHash('1.2.3.4', 'test-salt-0123456789'),
            3,
        );
    });

    it('이 신고로 숨겼을 때만 관리자에게 알린다. 낙서는 알릴 때 읽는다', async () => {
        repository.addReport.mockResolvedValue(false);
        await reportGuestbook('note-1', '1.2.3.4');
        expect(notifyAdmin).not.toHaveBeenCalled();

        repository.addReport.mockResolvedValue(true);
        repository.getNote.mockResolvedValue(toNote({ status: GUESTBOOK_STATUS.HIDDEN }));
        await reportGuestbook('note-1', '1.2.3.4');

        const memo = notifyAdmin.mock.calls[0]?.[0] as () => Promise<unknown>;
        expect(await memo()).toEqual({
            title: '방명록 · 신고로 숨겨진 낙서',
            name: '지나가던 개발자',
            message: '반가워요!',
        });
    });
});

describe('관리 화면', () => {
    it('주소의 값을 탭과 페이지로 읽고, 틀린 값은 처음 값으로 본다', () => {
        expect(parseGuestbookStatusFilter('hidden')).toBe('hidden');
        expect(parseGuestbookStatusFilter('held')).toBe('held');
        expect(parseGuestbookStatusFilter('nope')).toBe('all');
        expect(parseGuestbookStatusFilter(undefined)).toBe('all');
        expect(parseGuestbookPage('3')).toBe(3);
        expect(parseGuestbookPage('0')).toBe(1);
        expect(parseGuestbookPage('1.5')).toBe(1);
        expect(parseGuestbookPage(['2'])).toBe(1);
    });

    it('관리자는 보류로 되돌리지 못한다', async () => {
        expect(await setGuestbookStatus('note-1', GUESTBOOK_STATUS.HELD)).toBe('FAILED');
        expect(repository.updateStatus).not.toHaveBeenCalled();
    });
});

describe('getGuestbookRecentList', () => {
    it('최근에 남긴 낙서와 신고로 숨겨진 낙서를 한 번씩만 싣는다', async () => {
        const reported = toNote({
            id: 'note-2',
            status: GUESTBOOK_STATUS.HIDDEN,
            reportCount: 3,
            reportHiddenAt: '2026-12-02T03:00:00.000Z',
        });
        repository.getList.mockResolvedValue([toNote(), reported]);
        repository.getReportHiddenList.mockResolvedValue([reported]);

        const list = await getGuestbookRecentList(30);

        expect(repository.getList).toHaveBeenCalledWith(null, 0, 30);
        expect(repository.getReportHiddenList).toHaveBeenCalledWith(30);
        expect(list).toEqual([
            {
                id: 'note-1',
                name: '지나가던 개발자',
                message: '반가워요!',
                status: GUESTBOOK_STATUS.PUBLIC,
                createdAt: '2026-12-01T03:00:00.000Z',
                reportHiddenAt: null,
                holdReason: null,
            },
            {
                id: 'note-2',
                name: '지나가던 개발자',
                message: '반가워요!',
                status: GUESTBOOK_STATUS.HIDDEN,
                createdAt: '2026-12-01T03:00:00.000Z',
                reportHiddenAt: '2026-12-02T03:00:00.000Z',
                holdReason: null,
            },
        ]);
    });
});
