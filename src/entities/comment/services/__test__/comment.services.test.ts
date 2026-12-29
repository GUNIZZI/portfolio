import { HOLD_REASON } from '@/shared/util/aiModeration';

import {
    COMMENT_PASSWORD_RATE,
    COMMENT_STATUS,
    COMMENT_TARGET,
} from '../../model/comment.constants';
import {
    COMMENT_CHANGE_STATUS,
    COMMENT_DELETE_STATUS,
    COMMENT_REMOVED,
    COMMENT_SUBMIT_REASON,
    COMMENT_SUBMIT_STATUS,
    type CommentResponse,
    type CommentUsage,
} from '../../model/comment.types';
import type {
    CommentModerationRepository,
    CommentRepository,
} from '../../repositories/comment.repositories';
import {
    deleteComment,
    deleteCommentByAdmin,
    getCommentAdminCounts,
    getCommentCounts,
    getCommentRecentList,
    isPasswordMatch,
    reportComment,
    setCommentStatus,
    submitAdminReply,
    submitComment,
    toCommentAdminThread,
    toCommentThread,
    toPasswordHash,
} from '../comment.services';

const repository = vi.hoisted(() => ({
    getTargetList: vi.fn<CommentRepository['getTargetList']>(),
    getTypeList: vi.fn<CommentRepository['getTypeList']>(),
    getRecentList: vi.fn<CommentRepository['getRecentList']>(),
    getReportHiddenList: vi.fn<CommentRepository['getReportHiddenList']>(),
    getComment: vi.fn<CommentRepository['getComment']>(),
    getPasswordHash: vi.fn<CommentRepository['getPasswordHash']>(),
    hasReplies: vi.fn<CommentRepository['hasReplies']>(),
    createComment: vi.fn<CommentRepository['createComment']>(),
    updateStatus: vi.fn<CommentRepository['updateStatus']>(),
    deleteComment: vi.fn<CommentRepository['deleteComment']>(),
    markDeleted: vi.fn<CommentRepository['markDeleted']>(),
    deleteTargetList: vi.fn<CommentRepository['deleteTargetList']>(),
    addReport: vi.fn<CommentRepository['addReport']>(),
    updateUsage: vi.fn<CommentRepository['updateUsage']>(),
}));
const notifyAdmin = vi.hoisted(() => vi.fn());
const moderation = vi.hoisted(() => ({
    getVerdict: vi.fn<CommentModerationRepository['getVerdict']>(),
}));
const env = vi.hoisted(
    (): {
        GUESTBOOK_IP_SALT: string | undefined;
        GUESTBOOK_SKIP_RATE_LIMIT?: 'true' | 'false';
    } => ({
        GUESTBOOK_IP_SALT: 'test-salt-0123456789',
    }),
);

vi.mock('../../repositories/comment.repositories', () => ({
    commentRepository: repository,
    commentModerationRepository: moderation,
}));
vi.mock('next/cache', () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock('@/shared/util/notifyAdmin', () => ({ notifyAdmin }));
vi.mock('@/shared/util/serverEnv', () => ({ getServerEnv: () => env }));

const NOW = Date.parse('2026-12-16T03:00:00.000Z');
const IP = '203.0.113.7';
const TARGET = { targetType: COMMENT_TARGET.POST, targetId: 'post-1' };
const EMPTY_USAGE: CommentUsage = {
    visitor: { postTimes: [], aiTimes: [], messageHashes: [], passwordTimes: [] },
    daily: { posts: 0, aiCalls: 0 },
};
const SUBMISSION = {
    ...TARGET,
    parentId: null,
    name: '지나가던 개발자',
    password: 'pass1234',
    message: '잘 읽었습니다.',
    website: '',
    elapsedMs: 5000,
};

function toComment(overrides: Partial<CommentResponse> = {}): CommentResponse {
    return {
        id: 'c1',
        ...TARGET,
        parentId: null,
        name: '지나가던 개발자',
        message: '잘 읽었습니다.',
        status: COMMENT_STATUS.PUBLIC,
        isAdmin: false,
        isDeleted: false,
        reportCount: 0,
        createdAt: '2026-12-16T03:00:00.000Z',
        reportHiddenAt: null,
        holdReason: null,
        ...overrides,
    };
}

/** 도배 기록을 정해 두고 decide 가 낸 값을 그대로 쓴다 */
function useUsage(usage: CommentUsage) {
    repository.updateUsage.mockImplementation((_ipHash, _dayKey, decide) =>
        Promise.resolve(decide(usage) !== null),
    );
}

beforeEach(() => {
    vi.clearAllMocks();
    env.GUESTBOOK_IP_SALT = 'test-salt-0123456789';
    delete env.GUESTBOOK_SKIP_RATE_LIMIT;
    useUsage(EMPTY_USAGE);
    repository.createComment.mockImplementation((comment) =>
        Promise.resolve(toComment({ name: comment.name, message: comment.message })),
    );
    repository.hasReplies.mockResolvedValue(false);
    repository.deleteComment.mockResolvedValue(true);
    repository.markDeleted.mockResolvedValue(true);
    repository.updateStatus.mockResolvedValue(true);
    moderation.getVerdict.mockResolvedValue({ verdict: 'allow', reason: '평범한 인사다' });
});

describe('toPasswordHash · isPasswordMatch', () => {
    it('같은 비밀번호만 맞다고 본다', () => {
        const hash = toPasswordHash('pass1234');
        expect(hash).not.toContain('pass1234');
        expect(isPasswordMatch('pass1234', hash)).toBe(true);
        expect(isPasswordMatch('pass12345', hash)).toBe(false);
    });

    it('같은 비밀번호도 댓글마다 다른 값으로 저장한다', () => {
        expect(toPasswordHash('pass1234')).not.toBe(toPasswordHash('pass1234'));
    });

    it('모양이 틀린 값은 맞지 않다고 본다', () => {
        expect(isPasswordMatch('pass1234', '')).toBe(false);
        expect(isPasswordMatch('pass1234', 'abc')).toBe(false);
    });
});

describe('toCommentThread', () => {
    it('맨 위의 댓글은 최근 것부터, 답글은 오래된 것부터 놓는다', () => {
        const thread = toCommentThread([
            toComment({ id: 'a', createdAt: '2026-12-01T00:00:00.000Z' }),
            toComment({ id: 'b', createdAt: '2026-12-02T00:00:00.000Z' }),
            toComment({ id: 'a2', parentId: 'a', createdAt: '2026-12-04T00:00:00.000Z' }),
            toComment({ id: 'a1', parentId: 'a', createdAt: '2026-12-03T00:00:00.000Z' }),
        ]);
        expect(thread.count).toBe(4);
        expect(thread.comments.map((node) => node.id)).toEqual(['b', 'a']);
        expect(thread.comments[1]?.replies.map((node) => node.id)).toEqual(['a1', 'a2']);
    });

    it('보류한 댓글과 그 답글은 내보내지 않는다', () => {
        const thread = toCommentThread([
            toComment({ id: 'a', status: COMMENT_STATUS.HELD }),
            toComment({ id: 'a1', parentId: 'a' }),
        ]);
        expect(thread.comments).toEqual([]);
    });

    it('지운 댓글과 숨긴 댓글은 보이는 답글이 있을 때만 곳을 남기고 이름과 글을 비운다', () => {
        const thread = toCommentThread([
            toComment({ id: 'a', isDeleted: true, name: '', message: '' }),
            toComment({ id: 'a1', parentId: 'a' }),
            toComment({ id: 'b', status: COMMENT_STATUS.HIDDEN, message: '숨긴 글' }),
            toComment({ id: 'b1', parentId: 'b' }),
            toComment({ id: 'c', status: COMMENT_STATUS.HIDDEN }),
        ]);
        expect(thread.count).toBe(2);
        const byId = new Map(thread.comments.map((node) => [node.id, node]));
        expect(byId.get('a')?.removed).toBe(COMMENT_REMOVED.DELETED);
        expect(byId.get('b')?.removed).toBe(COMMENT_REMOVED.HIDDEN);
        expect(byId.get('b')?.message).toBe('');
        expect(byId.get('b')?.name).toBe('');
        expect(byId.has('c')).toBe(false);
    });

    it('들여쓰기가 더 깊어지지 않는 답글에만 답글을 단 댓글의 이름을 붙인다', () => {
        const chain = ['d0', 'd1', 'd2', 'd3', 'd4'].map((id, index, ids) =>
            toComment({
                id,
                name: `이름${index}`,
                parentId: index === 0 ? null : (ids[index - 1] ?? null),
                createdAt: `2026-12-0${index + 1}T00:00:00.000Z`,
            }),
        );
        let node = toCommentThread(chain).comments[0];
        const replyTos: (string | null)[] = [];
        while (node) {
            replyTos.push(node.replyTo);
            node = node.replies[0];
        }
        expect(replyTos).toEqual([null, null, null, null, '이름3']);
    });
});

describe('toCommentAdminThread', () => {
    it('보류와 숨김을 함께 싣고 수를 센다', () => {
        const thread = toCommentAdminThread(
            [
                toComment({ id: 'a' }),
                toComment({ id: 'b', status: COMMENT_STATUS.HELD }),
                toComment({ id: 'c', status: COMMENT_STATUS.HIDDEN }),
                toComment({ id: 'd', isDeleted: true }),
            ],
            NOW,
        );
        expect(thread).toMatchObject({ total: 3, held: 1, hidden: 1 });
        expect(thread.comments.map((node) => node.id).toSorted()).toEqual(['a', 'b', 'c']);
    });

    it('남긴 지 24시간이 지나지 않은 댓글만 신규다. 지운 댓글은 신규가 아니다', () => {
        const thread = toCommentAdminThread(
            [
                toComment({ id: 'old', createdAt: '2026-12-15T03:00:00.000Z' }),
                toComment({ id: 'new', createdAt: '2026-12-15T03:00:00.001Z' }),
                toComment({ id: 'gone', isDeleted: true }),
                toComment({ id: 'reply', parentId: 'gone' }),
                toComment({ id: 'unknown', createdAt: null }),
            ],
            NOW,
        );
        const nodes = thread.comments.flatMap((node) => [node, ...node.replies]);
        expect(Object.fromEntries(nodes.map((node) => [node.id, node.isNew]))).toEqual({
            old: false,
            new: true,
            gone: false,
            reply: true,
            unknown: false,
        });
    });
});

describe('getCommentCounts · getCommentAdminCounts', () => {
    beforeEach(() => {
        repository.getTypeList.mockResolvedValue([
            toComment({ id: 'a' }),
            toComment({ id: 'b', status: COMMENT_STATUS.HELD }),
            toComment({ id: 'c', status: COMMENT_STATUS.HIDDEN }),
            toComment({ id: 'd', targetId: 'post-2' }),
            toComment({ id: 'e', status: COMMENT_STATUS.HIDDEN, isDeleted: true }),
        ]);
    });

    it('공개 화면에는 대상마다 공개한 댓글만 센다', async () => {
        await expect(getCommentCounts(COMMENT_TARGET.POST)).resolves.toEqual({
            'post-1': 1,
            'post-2': 1,
        });
    });

    it('관리 화면에는 전체와 확인할 댓글을 센다. 지운 댓글은 세지 않는다', async () => {
        await expect(getCommentAdminCounts(COMMENT_TARGET.POST)).resolves.toEqual({
            'post-1': { total: 3, pending: 2 },
            'post-2': { total: 1, pending: 0 },
        });
    });
});

describe('submitComment', () => {
    it('검수를 통과하면 공개로 남기고 비밀번호는 해시로만 넘긴다', async () => {
        const { result, target } = await submitComment(SUBMISSION, IP, NOW);
        expect(result.status).toBe(COMMENT_SUBMIT_STATUS.PUBLISHED);
        expect(target).toEqual(TARGET);
        const created = repository.createComment.mock.calls[0]?.[0];
        expect(created?.status).toBe(COMMENT_STATUS.PUBLIC);
        expect(created?.passwordHash).not.toContain(SUBMISSION.password);
        expect(isPasswordMatch(SUBMISSION.password, created?.passwordHash ?? '')).toBe(true);
        expect(moderation.getVerdict).toHaveBeenCalledWith({
            name: SUBMISSION.name,
            message: SUBMISSION.message,
        });
        expect(notifyAdmin).toHaveBeenCalledWith({
            title: '블로그 · 새 댓글',
            name: SUBMISSION.name,
            message: SUBMISSION.message,
        });
    });

    it('형식이 틀리면 입력란마다 문구를 낸다', async () => {
        const { result } = await submitComment({ ...SUBMISSION, name: '', password: '1' }, IP, NOW);
        expect(result.status).toBe(COMMENT_SUBMIT_STATUS.INVALID);
        expect(Object.keys(result.fieldErrors ?? {}).toSorted()).toEqual(['name', 'password']);
        expect(repository.createComment).not.toHaveBeenCalled();
    });

    it('대상의 값이 틀리면 폼이 보낸 요청이 아니라고 본다', async () => {
        const { result } = await submitComment({ ...SUBMISSION, targetId: '../x' }, IP, NOW);
        expect(result.status).toBe(COMMENT_SUBMIT_STATUS.FAILED);
    });

    it.each([
        ['숨긴 입력란을 채웠을 때', { ...SUBMISSION, website: 'http://spam.example' }, IP],
        ['너무 빨리 보냈을 때', { ...SUBMISSION, elapsedMs: 500 }, IP],
        ['IP 를 알 수 없을 때', SUBMISSION, null],
    ])('%s 받지 않는다', async (_name, submission, ip) => {
        const { result } = await submitComment(submission, ip, NOW);
        expect(result.status).toBe(COMMENT_SUBMIT_STATUS.FAILED);
        expect(repository.updateUsage).not.toHaveBeenCalled();
    });

    it('연락처가 있으면 AI 를 부르지 않고 거부한다', async () => {
        const { result } = await submitComment(
            { ...SUBMISSION, message: '연락 주세요 010-1234-5678' },
            IP,
            NOW,
        );
        expect(result).toEqual({
            status: COMMENT_SUBMIT_STATUS.REJECTED,
            reason: COMMENT_SUBMIT_REASON.CONTACT,
        });
        expect(moderation.getVerdict).not.toHaveBeenCalled();
    });

    it('금칙어가 있으면 걸린 낱말을 함께 알리고 거부한다', async () => {
        const { result } = await submitComment(
            { ...SUBMISSION, message: '텔-레-그램 봇 테스트' },
            IP,
            NOW,
        );
        expect(result).toEqual({
            status: COMMENT_SUBMIT_STATUS.REJECTED,
            reason: COMMENT_SUBMIT_REASON.BANNED_WORD,
            bannedWord: '텔레그램',
        });
        expect(moderation.getVerdict).not.toHaveBeenCalled();
    });

    it('답글을 달 댓글이 없어졌으면 받지 않고 그 대상의 캐시를 지우게 한다', async () => {
        repository.getComment.mockResolvedValue(null);
        const { result, target } = await submitComment(
            { ...SUBMISSION, parentId: 'gone' },
            IP,
            NOW,
        );
        expect(result).toEqual({
            status: COMMENT_SUBMIT_STATUS.REJECTED,
            reason: COMMENT_SUBMIT_REASON.PARENT_GONE,
        });
        expect(target).toEqual(TARGET);
    });

    it('다른 대상의 댓글에는 답글을 받지 않는다', async () => {
        repository.getComment.mockResolvedValue(toComment({ id: 'p', targetId: 'post-2' }));
        const { result } = await submitComment({ ...SUBMISSION, parentId: 'p' }, IP, NOW);
        expect(result.status).toBe(COMMENT_SUBMIT_STATUS.REJECTED);
        expect(repository.createComment).not.toHaveBeenCalled();
    });

    it('방금 남겼으면 한도에 걸린다. 한도를 끄면 받는다', async () => {
        useUsage({
            ...EMPTY_USAGE,
            visitor: { ...EMPTY_USAGE.visitor, postTimes: [NOW - 60_000] },
        });
        const limited = await submitComment(SUBMISSION, IP, NOW);
        expect(limited.result.status).toBe(COMMENT_SUBMIT_STATUS.RATE_LIMITED);
        expect(moderation.getVerdict).not.toHaveBeenCalled();

        env.GUESTBOOK_SKIP_RATE_LIMIT = 'true';
        const allowed = await submitComment(SUBMISSION, IP, NOW);
        expect(allowed.result.status).toBe(COMMENT_SUBMIT_STATUS.PUBLISHED);
    });

    it('AI 가 거부하면 저장하지 않는다', async () => {
        moderation.getVerdict.mockResolvedValue({ verdict: 'reject', reason: '광고다' });
        const { result } = await submitComment(SUBMISSION, IP, NOW);
        expect(result).toEqual({
            status: COMMENT_SUBMIT_STATUS.REJECTED,
            reason: COMMENT_SUBMIT_REASON.AI,
        });
        expect(repository.createComment).not.toHaveBeenCalled();
    });

    it.each([
        [
            '판정하지 못했을 때',
            () =>
                moderation.getVerdict.mockResolvedValue({
                    verdict: 'unsure',
                    reason: '비꼬는 말인지 가리기 어렵다',
                }),
            '비꼬는 말인지 가리기 어렵다',
        ],
        [
            'API 키가 없을 때',
            () => moderation.getVerdict.mockResolvedValue(null),
            HOLD_REASON.NO_KEY,
        ],
        [
            '응답이 없을 때',
            () => moderation.getVerdict.mockRejectedValue(new Error('timeout')),
            HOLD_REASON.NO_ANSWER,
        ],
    ])('%s 보류한 이유와 함께 남기고 캐시는 지우지 않는다', async (_name, arrange, holdReason) => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        arrange();
        const { result, target } = await submitComment(SUBMISSION, IP, NOW);
        expect(result.status).toBe(COMMENT_SUBMIT_STATUS.HELD);
        expect(target).toBeNull();
        expect(repository.createComment.mock.calls[0]?.[0]).toMatchObject({
            status: COMMENT_STATUS.HELD,
            holdReason,
        });
        expect(notifyAdmin).toHaveBeenCalledWith(expect.objectContaining({ reason: holdReason }));
    });

    it('비밀 값이 없으면 던진다', async () => {
        env.GUESTBOOK_IP_SALT = undefined;
        await expect(submitComment(SUBMISSION, IP, NOW)).rejects.toThrow();
    });
});

describe('deleteComment', () => {
    beforeEach(() => {
        repository.getComment.mockResolvedValue(toComment());
        repository.getPasswordHash.mockResolvedValue(toPasswordHash('pass1234'));
    });

    it('비밀번호가 같고 답글이 없으면 문서를 지운다', async () => {
        const { result, target } = await deleteComment('c1', 'pass1234', IP, NOW);
        expect(result.status).toBe(COMMENT_DELETE_STATUS.DELETED);
        expect(target).toEqual(TARGET);
        expect(repository.deleteComment).toHaveBeenCalledWith('c1');
        expect(repository.markDeleted).not.toHaveBeenCalled();
    });

    it('답글이 있으면 문서를 남기고 지운 댓글로 바꾼다', async () => {
        repository.hasReplies.mockResolvedValue(true);
        await deleteComment('c1', 'pass1234', IP, NOW);
        expect(repository.markDeleted).toHaveBeenCalledWith('c1');
        expect(repository.deleteComment).not.toHaveBeenCalled();
    });

    it('마지막 답글을 지우면 곳만 남아 있던 지운 댓글도 함께 지운다', async () => {
        repository.getComment.mockImplementation((id) =>
            Promise.resolve(
                id === 'c1'
                    ? toComment({ id: 'c1', parentId: 'p' })
                    : toComment({ id: 'p', isDeleted: true, name: '', message: '' }),
            ),
        );
        await deleteComment('c1', 'pass1234', IP, NOW);
        expect(repository.deleteComment.mock.calls).toEqual([['c1'], ['p']]);
    });

    it('비밀번호가 틀리면 지우지 않고 틀린 시각을 적는다', async () => {
        const written: CommentUsage[] = [];
        repository.updateUsage.mockImplementation((_ipHash, _dayKey, decide) => {
            const next = decide(EMPTY_USAGE);
            if (next) {
                written.push(next);
            }
            return Promise.resolve(next !== null);
        });
        const { result, target } = await deleteComment('c1', 'wrong-pass', IP, NOW);
        expect(result.status).toBe(COMMENT_DELETE_STATUS.WRONG_PASSWORD);
        expect(target).toBeNull();
        expect(repository.deleteComment).not.toHaveBeenCalled();
        expect(written[0]?.visitor.passwordTimes).toEqual([NOW]);
    });

    it('구간 안에 여러 번 틀렸으면 비밀번호를 견주지 않는다', async () => {
        const tries = Array.from(
            { length: COMMENT_PASSWORD_RATE.TRIES_PER_WINDOW },
            (_, index) => NOW - 60_000 * (index + 1),
        );
        useUsage({ ...EMPTY_USAGE, visitor: { ...EMPTY_USAGE.visitor, passwordTimes: tries } });
        const { result } = await deleteComment('c1', 'pass1234', IP, NOW);
        expect(result.status).toBe(COMMENT_DELETE_STATUS.TOO_MANY_TRIES);
        expect(result.waitMinutes).toBeGreaterThan(0);
        expect(repository.getPasswordHash).not.toHaveBeenCalled();
    });

    it('구간이 지난 시도는 세지 않는다', async () => {
        const old = NOW - COMMENT_PASSWORD_RATE.WINDOW_MS - 1;
        useUsage({
            ...EMPTY_USAGE,
            visitor: { ...EMPTY_USAGE.visitor, passwordTimes: [old, old, old, old, old] },
        });
        const { result } = await deleteComment('c1', 'pass1234', IP, NOW);
        expect(result.status).toBe(COMMENT_DELETE_STATUS.DELETED);
    });

    it.each([
        ['관리자의 답글', toComment({ isAdmin: true })],
        ['이미 지운 댓글', toComment({ isDeleted: true })],
        ['숨긴 댓글', toComment({ status: COMMENT_STATUS.HIDDEN })],
    ])('%s 은 방문자가 지울 수 없다', async (_name, comment) => {
        repository.getComment.mockResolvedValue(comment);
        const { result } = await deleteComment('c1', 'pass1234', IP, NOW);
        expect(result.status).toBe(COMMENT_DELETE_STATUS.NOT_FOUND);
        expect(repository.deleteComment).not.toHaveBeenCalled();
    });
});

describe('reportComment', () => {
    it('이 신고로 숨겼을 때만 그 대상의 캐시를 지우게 한다', async () => {
        repository.addReport.mockResolvedValue(false);
        await expect(reportComment('c1', IP)).resolves.toEqual({
            result: { isSent: true },
            target: null,
        });
        expect(notifyAdmin).not.toHaveBeenCalled();

        repository.addReport.mockResolvedValue(true);
        repository.getComment.mockResolvedValue(toComment({ status: COMMENT_STATUS.HIDDEN }));
        await expect(reportComment('c1', IP)).resolves.toEqual({
            result: { isSent: true },
            target: TARGET,
        });
        expect(notifyAdmin).toHaveBeenCalledWith({
            title: '블로그 · 신고로 숨겨진 댓글',
            name: '지나가던 개발자',
            message: '잘 읽었습니다.',
        });
    });
});

describe('관리자의 변경', () => {
    it('상태는 공개와 숨김으로만 바꾼다', async () => {
        repository.getComment.mockResolvedValue(toComment());
        await expect(setCommentStatus('c1', COMMENT_STATUS.HELD)).resolves.toMatchObject({
            result: COMMENT_CHANGE_STATUS.INVALID,
        });
        await expect(setCommentStatus('c1', COMMENT_STATUS.HIDDEN)).resolves.toEqual({
            result: COMMENT_CHANGE_STATUS.SAVED,
            target: TARGET,
        });
    });

    it('비밀번호 없이 지운다. 답글이 있으면 곳을 남긴다', async () => {
        repository.getComment.mockResolvedValue(toComment());
        repository.hasReplies.mockResolvedValue(true);
        await expect(deleteCommentByAdmin('c1')).resolves.toEqual({
            result: COMMENT_CHANGE_STATUS.SAVED,
            target: TARGET,
        });
        expect(repository.markDeleted).toHaveBeenCalledWith('c1');
    });

    it('답글은 검수 없이 공개로 남기고 관리자의 것으로 적는다', async () => {
        repository.getComment.mockResolvedValue(toComment({ id: 'p' }));
        const { result } = await submitAdminReply({ parentId: 'p', message: '고맙습니다.' });
        expect(result).toBe(COMMENT_CHANGE_STATUS.SAVED);
        expect(moderation.getVerdict).not.toHaveBeenCalled();
        expect(repository.createComment.mock.calls[0]?.[0]).toMatchObject({
            parentId: 'p',
            status: COMMENT_STATUS.PUBLIC,
            isAdmin: true,
            passwordHash: null,
            ipHash: null,
        });
    });

    it('보이지 않는 댓글에는 답글을 달지 않는다', async () => {
        repository.getComment.mockResolvedValue(toComment({ status: COMMENT_STATUS.HELD }));
        const { result } = await submitAdminReply({ parentId: 'p', message: '고맙습니다.' });
        expect(result).toBe(COMMENT_CHANGE_STATUS.NOT_FOUND);
    });
});

describe('getCommentRecentList', () => {
    it('최근에 남긴 댓글과 신고로 숨겨진 댓글을 한 번씩만 싣고, 관리자의 답글과 지운 댓글은 뺀다', async () => {
        const reported = toComment({
            id: 'c2',
            status: COMMENT_STATUS.HIDDEN,
            reportHiddenAt: '2026-12-17T03:00:00.000Z',
        });
        repository.getRecentList.mockResolvedValue([
            toComment(),
            reported,
            toComment({ id: 'c3', isAdmin: true }),
            toComment({ id: 'c4', isDeleted: true, name: '', message: '' }),
        ]);
        repository.getReportHiddenList.mockResolvedValue([reported]);

        const list = await getCommentRecentList(30);

        expect(repository.getRecentList).toHaveBeenCalledWith(30);
        expect(repository.getReportHiddenList).toHaveBeenCalledWith(30);
        expect(list.map((comment) => comment.id)).toEqual(['c1', 'c2']);
        expect(list[1]).toEqual({
            id: 'c2',
            ...TARGET,
            name: '지나가던 개발자',
            message: '잘 읽었습니다.',
            status: COMMENT_STATUS.HIDDEN,
            createdAt: '2026-12-16T03:00:00.000Z',
            reportHiddenAt: '2026-12-17T03:00:00.000Z',
            holdReason: null,
        });
    });
});
