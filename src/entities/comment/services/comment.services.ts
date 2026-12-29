import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';

import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

import { toModerationOutcome } from '@/shared/util/aiModeration';
import { toDateText, toDayKey, toUpdatedAtText } from '@/shared/util/dateText';
import {
    BLOCKED_CONTENT,
    findBannedWord,
    findBlockedContent,
    toIpHash,
    toTextHash,
} from '@/shared/util/moderation';
import { isInNewPeriod } from '@/shared/util/newPeriod';
import { notifyAdmin } from '@/shared/util/notifyAdmin';
import { getServerEnv } from '@/shared/util/serverEnv';
import {
    addUsageAiCall,
    addUsagePost,
    toUsageBlock,
    toWaitMinutes,
    type UsageBlock,
} from '@/shared/util/usageLimit';
import { SITE } from '@/config/site';

import {
    COMMENT_LIMIT,
    COMMENT_MEMO_KIND,
    COMMENT_MEMO_SOURCE,
    COMMENT_PASSWORD_RATE,
    COMMENT_RATE,
    COMMENT_STATUS,
    type CommentStatus,
    type CommentTarget,
    toCommentCacheTag,
    toCommentCountCacheTag,
} from '../model/comment.constants';
import {
    CommentAdminReplySchema,
    CommentSubmitSchema,
    type CommentTargetType,
} from '../model/comment.schemas';
import {
    COMMENT_CHANGE_STATUS,
    COMMENT_DELETE_STATUS,
    COMMENT_REMOVED,
    COMMENT_SUBMIT_REASON,
    COMMENT_SUBMIT_STATUS,
    type CommentAdminCountData,
    type CommentAdminNodeData,
    type CommentAdminThreadData,
    type CommentChangeData,
    type CommentChangeStatus,
    type CommentDeleteResult,
    type CommentNodeData,
    type CommentRecentData,
    type CommentRemoved,
    type CommentReportResult,
    type CommentResponse,
    type CommentSubmitResult,
    type CommentThreadData,
    type CommentUsage,
} from '../model/comment.types';
import {
    commentModerationRepository,
    commentRepository,
} from '../repositories/comment.repositories';

const PASSWORD_SALT_BYTES = 16;
const PASSWORD_KEY_BYTES = 32;

/**
 * 비밀번호를 저장할 값으로 바꾼다. 댓글마다 다른 값을 섞는다. 비밀번호는 저장하지 않는다
 * @returns `<섞은 값>:<해시>` 형식의 16진 문자열
 */
export function toPasswordHash(password: string): string {
    const salt = randomBytes(PASSWORD_SALT_BYTES);
    const key = scryptSync(password, salt, PASSWORD_KEY_BYTES);
    return `${salt.toString('hex')}:${key.toString('hex')}`;
}

/**
 * 적은 비밀번호가 저장한 값과 같은지 본다
 * @param password - 방문자가 적은 비밀번호
 * @param passwordHash - toPasswordHash 가 만든 값
 */
export function isPasswordMatch(password: string, passwordHash: string): boolean {
    const [saltHex, keyHex] = passwordHash.split(':');
    if (!saltHex || !keyHex) {
        return false;
    }
    const expected = Buffer.from(keyHex, 'hex');
    const actual = scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length || 1);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/** 남긴 시각이 이른 것부터 놓는다. 시각이 없는 것은 뒤로 보낸다 */
function byOldest(a: CommentResponse, b: CommentResponse): number {
    return (a.createdAt ?? '9').localeCompare(b.createdAt ?? '9');
}

/** 댓글을 답글을 단 댓글의 id 로 묶는다. 맨 위의 댓글은 null 에 묶인다. 묶음 안은 오래된 것부터다 */
function groupByParent(list: readonly CommentResponse[]): Map<string | null, CommentResponse[]> {
    const groups = new Map<string | null, CommentResponse[]>();
    for (const comment of list.toSorted(byOldest)) {
        const group = groups.get(comment.parentId) ?? [];
        group.push(comment);
        groups.set(comment.parentId, group);
    }
    return groups;
}

/** 댓글 영역에 그대로 보이는 댓글인가. 공개이고 지우지 않은 것이다 */
function isVisible(comment: CommentResponse): boolean {
    return comment.status === COMMENT_STATUS.PUBLIC && !comment.isDeleted;
}

/** 곳만 남은 댓글의 갈래. 지운 것이 숨긴 것보다 먼저다 */
function toRemoved(comment: CommentResponse): CommentRemoved {
    return comment.isDeleted ? COMMENT_REMOVED.DELETED : COMMENT_REMOVED.HIDDEN;
}

/**
 * 들여쓰기가 더 깊어지지 않는 답글에 붙일 이름. 답글을 단 댓글의 이름이다.
 * (docs/plan/comment/README.md 요구사항 9)
 * @returns 붙이지 않으면 null
 */
function toReplyTo(depth: number, parent: CommentResponse | null): string | null {
    return depth > COMMENT_LIMIT.INDENT_MAX && parent && parent.name !== '' ? parent.name : null;
}

/**
 * 대상 하나의 댓글을 댓글 영역의 모양으로 바꾼다. 맨 위의 댓글은 최근 것부터, 답글은 오래된 것부터 놓는다.
 * 보류한 댓글은 내보내지 않는다. 지운 댓글과 숨긴 댓글은 그 아래에 보이는 답글이 있을 때만 곳을 남기고,
 * 이름과 글은 내보내지 않는다.(docs/plan/comment/README.md 「삭제와 신고」)
 * @param list - 대상 하나의 댓글 전부. 순서는 상관없다
 */
export function toCommentThread(list: readonly CommentResponse[]): CommentThreadData {
    const groups = groupByParent(list);

    function toNode(
        comment: CommentResponse,
        depth: number,
        parent: CommentResponse | null,
    ): CommentNodeData | null {
        if (comment.status === COMMENT_STATUS.HELD) {
            return null;
        }
        const replies = (groups.get(comment.id) ?? [])
            .map((reply) => toNode(reply, depth + 1, comment))
            .filter((node) => node !== null);
        const isShown = isVisible(comment);
        if (!isShown && replies.length === 0) {
            return null;
        }
        return {
            id: comment.id,
            name: isShown ? comment.name : '',
            message: isShown ? comment.message : '',
            dateText: toDateText(comment.createdAt),
            dateTime: comment.createdAt,
            isAdmin: comment.isAdmin,
            removed: isShown ? null : toRemoved(comment),
            depth,
            replyTo: isShown ? toReplyTo(depth, parent && isVisible(parent) ? parent : null) : null,
            replies,
        };
    }

    const comments = (groups.get(null) ?? [])
        .toReversed()
        .map((comment) => toNode(comment, 0, null))
        .filter((node) => node !== null);
    return { count: list.filter(isVisible).length, comments };
}

/**
 * 대상 하나의 댓글을 관리 화면의 모양으로 바꾼다. 공개 · 보류 · 숨김을 모두 싣는다. 순서는 댓글 영역과 같다.
 * 지운 댓글은 답글이 있을 때만 곳을 남긴다. 남긴 지 24시간이 지나지 않은 댓글은 신규로 가린다
 * @param list - 대상 하나의 댓글 전부. 순서는 상관없다
 * @param now - 지금 시각(ms). 신규 댓글을 가린다
 */
export function toCommentAdminThread(
    list: readonly CommentResponse[],
    now: number,
): CommentAdminThreadData {
    const groups = groupByParent(list);

    function toNode(
        comment: CommentResponse,
        depth: number,
        parent: CommentResponse | null,
    ): CommentAdminNodeData | null {
        const replies = (groups.get(comment.id) ?? [])
            .map((reply) => toNode(reply, depth + 1, comment))
            .filter((node) => node !== null);
        if (comment.isDeleted && replies.length === 0) {
            return null;
        }
        return {
            id: comment.id,
            name: comment.name,
            message: comment.message,
            status: comment.status,
            isAdmin: comment.isAdmin,
            isDeleted: comment.isDeleted,
            reportCount: comment.reportCount,
            createdAtText: toUpdatedAtText(comment.createdAt),
            isNew: !comment.isDeleted && isInNewPeriod(comment.createdAt, now),
            holdReason: comment.isDeleted ? null : toHoldReason(comment),
            depth,
            replyTo: comment.isDeleted ? null : toReplyTo(depth, parent),
            replies,
        };
    }

    const kept = list.filter((comment) => !comment.isDeleted);
    return {
        total: kept.length,
        held: kept.filter((comment) => comment.status === COMMENT_STATUS.HELD).length,
        hidden: kept.filter((comment) => comment.status === COMMENT_STATUS.HIDDEN).length,
        comments: (groups.get(null) ?? [])
            .toReversed()
            .map((comment) => toNode(comment, 0, null))
            .filter((node) => node !== null),
    };
}

/**
 * 대상 하나의 댓글 영역. 결과를 캐시해 공개 화면이 요청마다 저장소를 부르지 않게 한다.
 * 댓글을 남기거나 지우거나 상태를 바꾸면 그 대상의 캐시만 지운다
 * @param targetType - 대상의 종류
 * @param targetId - 대상의 id
 */
export async function getCommentThread(
    targetType: CommentTarget,
    targetId: string,
): Promise<CommentThreadData> {
    'use cache';
    cacheTag(toCommentCacheTag(targetType, targetId));
    cacheLife('days');

    return toCommentThread(await commentRepository.getTargetList(targetType, targetId));
}

/**
 * 관리 화면의 댓글 구역. 캐시하지 않는다. 관리자는 지금의 상태를 본다
 * @param targetType - 대상의 종류
 * @param targetId - 대상의 id
 * @param now - 지금 시각(ms)
 */
export async function getCommentAdminThread(
    targetType: CommentTarget,
    targetId: string,
    now: number = Date.now(),
): Promise<CommentAdminThreadData> {
    return toCommentAdminThread(await commentRepository.getTargetList(targetType, targetId), now);
}

/**
 * 대상마다 공개한 댓글의 수. 공개 화면의 목록이 줄마다 보여 준다. 결과를 캐시한다
 * @param targetType - 대상의 종류
 * @returns 대상의 id 가 키인 수. 댓글이 없는 대상은 싣지 않는다
 */
export async function getCommentCounts(targetType: CommentTarget): Promise<Record<string, number>> {
    'use cache';
    cacheTag(toCommentCountCacheTag(targetType));
    cacheLife('days');

    const counts: Record<string, number> = {};
    for (const comment of await commentRepository.getTypeList(targetType)) {
        if (isVisible(comment)) {
            counts[comment.targetId] = (counts[comment.targetId] ?? 0) + 1;
        }
    }
    return counts;
}

/**
 * 대상별 전체 댓글 수와 관리자가 확인해야 할 댓글 수를 관리 목록의 각 행에 표시한다. 캐시하지 않는다
 * @param targetType - 대상의 종류
 * @returns 대상의 id 가 키인 수. 댓글이 없는 대상은 싣지 않는다
 */
export async function getCommentAdminCounts(
    targetType: CommentTarget,
): Promise<Record<string, CommentAdminCountData>> {
    const counts: Record<string, CommentAdminCountData> = {};
    for (const comment of await commentRepository.getTypeList(targetType)) {
        if (comment.isDeleted) {
            continue;
        }
        const count = (counts[comment.targetId] ??= { total: 0, pending: 0 });
        count.total += 1;
        if (comment.status !== COMMENT_STATUS.PUBLIC) {
            count.pending += 1;
        }
    }
    return counts;
}

/**
 * 관리 화면의 알림이 읽는 댓글. 최근에 남긴 것과 최근에 신고로 숨겨진 것을 한 번씩만 싣는다.
 * 관리자가 단 답글과 지운 댓글은 싣지 않는다. 캐시하지 않는다. 순서는 정하지 않는다
 * @param limit - 갈래마다 읽을 수
 */
export async function getCommentRecentList(limit: number): Promise<CommentRecentData[]> {
    const [created, reportHidden] = await Promise.all([
        commentRepository.getRecentList(limit),
        commentRepository.getReportHiddenList(limit),
    ]);
    const comments = new Map<string, CommentRecentData>();
    for (const comment of [...created, ...reportHidden]) {
        if (comment.isAdmin || comment.isDeleted) {
            continue;
        }
        comments.set(comment.id, {
            id: comment.id,
            targetType: comment.targetType,
            targetId: comment.targetId,
            name: comment.name,
            message: comment.message,
            status: comment.status,
            createdAt: comment.createdAt,
            reportHiddenAt: comment.reportHiddenAt,
            holdReason: toHoldReason(comment),
        });
    }
    return [...comments.values()];
}

/** 댓글 1건이 달린 곳 */
function toTarget(comment: CommentResponse): CommentTargetType {
    return { targetType: comment.targetType, targetId: comment.targetId };
}

/** 방문자의 IP 해시를 만드는 데 필요한 값. 방명록과 같은 비밀 값을 쓴다.(docs/plan/comment/README.md 요구사항 12) */
function getVisitorEnv() {
    const env = getServerEnv();
    return {
        salt: env.GUESTBOOK_IP_SALT,
        // 시험하는 동안 연달아 남길 수 있게 한도를 끌 수 있다. 기록은 그대로 남긴다
        isLimitOff: env.GUESTBOOK_SKIP_RATE_LIMIT === 'true',
    };
}

/** 지금 보류인 댓글의 보류한 이유. 공개하거나 숨긴 뒤에는 보여 주지 않는다 */
function toHoldReason(comment: CommentResponse): string | null {
    return comment.status === COMMENT_STATUS.HELD ? comment.holdReason : null;
}

/** 답글을 달 수 있는 댓글인가. 공개이고 지우지 않았으며 같은 대상의 댓글이어야 한다 */
function isReplyable(parent: CommentResponse | null, target: CommentTargetType): boolean {
    return (
        parent !== null &&
        isVisible(parent) &&
        parent.targetType === target.targetType &&
        parent.targetId === target.targetId
    );
}

/** 휴대폰 알림의 제목. `블로그 · 새 댓글` */
function toMemoTitle(targetType: CommentTarget, kind: string): string {
    return `${COMMENT_MEMO_SOURCE[targetType]} · ${kind}`;
}

/**
 * 댓글이나 답글 1건을 검증하고 남긴다. 형식 → 자동 입력 → 글 → 도배 → AI 검수 순으로 본다.
 * 순서와 판정은 방명록과 같다. 비용이 드는 AI 검수를 마지막에 둔다.(docs/plan/comment/README.md 「검증」)
 * @param submission - 폼이 보낸 값. 타입을 믿지 않는다
 * @param ip - 방문자의 IP. 알 수 없으면 null
 * @param now - 지금 시각(ms)
 * @throws 저장소에 쓰지 못했을 때, IP 해시에 섞을 비밀 값이 없을 때
 */
export async function submitComment(
    submission: unknown,
    ip: string | null,
    now: number,
): Promise<CommentChangeData<CommentSubmitResult>> {
    // 1. 형식
    const parsed = CommentSubmitSchema.safeParse(submission);
    if (!parsed.success) {
        const fieldErrors: CommentSubmitResult['fieldErrors'] = {};
        for (const issue of parsed.error.issues) {
            const field = issue.path[0];
            if (field === 'name' || field === 'password' || field === 'message') {
                fieldErrors[field] ??= issue.message;
            }
        }
        // 댓글의 내용이 아닌 값이 틀렸으면 폼이 보낸 요청이 아니다
        const isFormError = Object.keys(fieldErrors).length > 0;
        return {
            result: isFormError
                ? { status: COMMENT_SUBMIT_STATUS.INVALID, fieldErrors }
                : { status: COMMENT_SUBMIT_STATUS.FAILED },
            target: null,
        };
    }
    const { website, elapsedMs, password, targetType, targetId, parentId, ...input } = parsed.data;
    const target: CommentTargetType = { targetType, targetId };

    // 2. 자동 입력
    if (website !== '' || elapsedMs < COMMENT_LIMIT.MIN_FILL_MS || !ip) {
        return { result: { status: COMMENT_SUBMIT_STATUS.FAILED }, target: null };
    }

    const { salt, isLimitOff } = getVisitorEnv();
    if (!salt) {
        throw new Error('GUESTBOOK_IP_SALT 가 없어 댓글을 받을 수 없다');
    }
    const ipHash = toIpHash(ip, salt);
    const dayKey = toDayKey(now);
    const messageHash = toTextHash(input.message);

    // 3. 글. 저장소를 부르지 않는 검사라 먼저 본다. 거부한 것은 한도에 세지 않는다
    const blocked = findBlockedContent([input.name, input.message]);
    if (blocked) {
        // 금칙어면 걸린 낱말을 함께 알린다. 무엇을 고칠지 방문자가 알 수 있다
        const bannedWord =
            blocked === BLOCKED_CONTENT.BANNED_WORD
                ? findBannedWord([input.name, input.message])
                : null;
        return {
            result: {
                status: COMMENT_SUBMIT_STATUS.REJECTED,
                reason: COMMENT_SUBMIT_REASON[blocked],
                ...(bannedWord ? { bannedWord } : {}),
            },
            target: null,
        };
    }

    // 답글을 달 댓글이 그 사이에 지워졌거나 숨겨졌으면 받지 않는다
    if (parentId !== null) {
        const parent = await commentRepository.getComment(parentId);
        if (!isReplyable(parent, target)) {
            return {
                result: {
                    status: COMMENT_SUBMIT_STATUS.REJECTED,
                    reason: COMMENT_SUBMIT_REASON.PARENT_GONE,
                },
                // 화면이 옛 목록을 보고 있다. 캐시를 지워 지금의 목록을 그리게 한다
                target,
            };
        }
    }

    // 4. 도배. 한도 안이면 AI 검수를 1번 부르는 것으로 적어 둔다
    /** 판정을 콜백 밖으로 꺼내는 그릇 */
    const limit: { block: UsageBlock | null } = { block: null };
    const isAllowed = await commentRepository.updateUsage(ipHash, dayKey, (usage) => {
        // 저장소가 이 판정을 다시 부를 수 있다. 마지막 판정이 남는다
        limit.block = isLimitOff ? null : toUsageBlock(usage, messageHash, now, COMMENT_RATE);
        return limit.block ? null : addUsageAiCall(usage, now);
    });
    if (!isAllowed) {
        return {
            result: { status: COMMENT_SUBMIT_STATUS.RATE_LIMITED, ...limit.block },
            target: null,
        };
    }

    // 5. AI 검수. 비밀번호는 보내지 않는다
    const { verdict, holdReason } = await toModerationOutcome(() =>
        commentModerationRepository.getVerdict(input),
    );
    if (verdict === 'reject') {
        return {
            result: { status: COMMENT_SUBMIT_STATUS.REJECTED, reason: COMMENT_SUBMIT_REASON.AI },
            target: null,
        };
    }

    const isPublic = verdict === 'allow';
    await commentRepository.createComment({
        ...input,
        targetType,
        targetId,
        parentId,
        status: isPublic ? COMMENT_STATUS.PUBLIC : COMMENT_STATUS.HELD,
        isAdmin: false,
        passwordHash: toPasswordHash(password),
        ipHash,
        holdReason,
    });
    // 저장한 댓글은 도배 기록을 적지 못해도 알린다
    notifyAdmin({
        title: toMemoTitle(
            targetType,
            isPublic ? COMMENT_MEMO_KIND.CREATED : COMMENT_MEMO_KIND.HELD,
        ),
        name: input.name,
        message: input.message,
        ...(holdReason ? { reason: holdReason } : {}),
    });
    await commentRepository.updateUsage(ipHash, dayKey, (usage) =>
        addUsagePost(usage, messageHash, now, COMMENT_RATE),
    );

    return isPublic
        ? { result: { status: COMMENT_SUBMIT_STATUS.PUBLISHED }, target }
        : { result: { status: COMMENT_SUBMIT_STATUS.HELD }, target: null };
}

/**
 * 댓글 1건을 지운다. 답글이 있으면 문서를 남기고 지운 댓글로 바꾼다. 없으면 문서를 지운다.
 * (docs/plan/comment/README.md 요구사항 8)
 * 문서를 지워 답글이 하나도 남지 않은 지운 댓글은 함께 지운다. 곳을 남길 이유가 없어졌다
 * @returns 그 사이에 없어져 지우지 못했으면 false
 */
async function removeComment(comment: CommentResponse): Promise<boolean> {
    if (await commentRepository.hasReplies(comment.id)) {
        return commentRepository.markDeleted(comment.id);
    }
    const isRemoved = await commentRepository.deleteComment(comment.id);
    let parentId = comment.parentId;
    while (isRemoved && parentId !== null) {
        const parent = await commentRepository.getComment(parentId);
        if (!parent?.isDeleted || (await commentRepository.hasReplies(parent.id))) {
            break;
        }
        await commentRepository.deleteComment(parent.id);
        parentId = parent.parentId;
    }
    return isRemoved;
}

/** 구간 안에 비밀번호를 틀린 시각만 남긴다 */
function toRecentPasswordTimes(usage: CommentUsage, now: number): number[] {
    return usage.visitor.passwordTimes.filter(
        (time) => now - time < COMMENT_PASSWORD_RATE.WINDOW_MS,
    );
}

/**
 * 방문자가 댓글 1건을 지운다. 남길 때 적은 비밀번호와 같아야 한다.
 * 같은 방문자가 구간 안에 여러 번 틀리면 더 받지 않는다.(docs/plan/comment/README.md 「삭제와 신고」)
 * @param id - 지울 댓글의 id
 * @param password - 방문자가 적은 비밀번호
 * @param ip - 방문자의 IP. 알 수 없으면 지우지 않는다
 * @param now - 지금 시각(ms)
 * @throws 저장소에 쓰지 못했을 때
 */
export async function deleteComment(
    id: string,
    password: string,
    ip: string | null,
    now: number,
): Promise<CommentChangeData<CommentDeleteResult>> {
    const { salt, isLimitOff } = getVisitorEnv();
    if (!ip || !salt || !id) {
        return { result: { status: COMMENT_DELETE_STATUS.FAILED }, target: null };
    }
    const ipHash = toIpHash(ip, salt);
    const dayKey = toDayKey(now);

    // 틀린 횟수를 먼저 본다. 기록은 바꾸지 않는다
    let tries: number[] = [];
    await commentRepository.updateUsage(ipHash, dayKey, (usage) => {
        tries = toRecentPasswordTimes(usage, now);
        return null;
    });
    if (!isLimitOff && tries.length >= COMMENT_PASSWORD_RATE.TRIES_PER_WINDOW) {
        return {
            result: {
                status: COMMENT_DELETE_STATUS.TOO_MANY_TRIES,
                // 가장 오래된 시도가 구간 밖으로 나가면 다시 받는다
                waitMinutes: toWaitMinutes(
                    Math.min(...tries),
                    COMMENT_PASSWORD_RATE.WINDOW_MS,
                    now,
                ),
            },
            target: null,
        };
    }

    const comment = await commentRepository.getComment(id);
    // 관리자의 답글, 이미 지운 댓글, 보이지 않는 댓글은 방문자가 지울 수 없다
    if (!comment || !isVisible(comment) || comment.isAdmin) {
        return {
            result: { status: COMMENT_DELETE_STATUS.NOT_FOUND },
            target: comment ? toTarget(comment) : null,
        };
    }

    const passwordHash = await commentRepository.getPasswordHash(id);
    if (!passwordHash || !isPasswordMatch(password, passwordHash)) {
        await commentRepository.updateUsage(ipHash, dayKey, (usage) => ({
            ...usage,
            visitor: {
                ...usage.visitor,
                passwordTimes: [...toRecentPasswordTimes(usage, now), now],
            },
        }));
        return { result: { status: COMMENT_DELETE_STATUS.WRONG_PASSWORD }, target: null };
    }

    const isRemoved = await removeComment(comment);
    return {
        result: {
            status: isRemoved ? COMMENT_DELETE_STATUS.DELETED : COMMENT_DELETE_STATUS.NOT_FOUND,
        },
        target: toTarget(comment),
    };
}

/**
 * 댓글 1건을 신고한다. 같은 방문자는 1번만 세고, 3번 쌓이면 숨긴다. 방명록과 같다
 * @param id - 신고할 댓글의 id
 * @param ip - 방문자의 IP. 알 수 없으면 세지 않는다
 */
export async function reportComment(
    id: string,
    ip: string | null,
): Promise<CommentChangeData<CommentReportResult>> {
    const { salt } = getVisitorEnv();
    if (!ip || !salt || !id) {
        return { result: { isSent: true }, target: null };
    }
    const isHidden = await commentRepository.addReport(
        id,
        toIpHash(ip, salt),
        COMMENT_LIMIT.REPORT_HIDE_COUNT,
    );
    if (!isHidden) {
        return { result: { isSent: true }, target: null };
    }
    const comment = await commentRepository.getComment(id);
    if (comment) {
        notifyAdmin({
            title: toMemoTitle(comment.targetType, COMMENT_MEMO_KIND.REPORTED),
            name: comment.name,
            message: comment.message,
        });
    }
    return { result: { isSent: true }, target: comment ? toTarget(comment) : null };
}

/**
 * 관리자가 댓글 1건의 상태를 바꾼다. 공개와 숨김으로만 바꾼다
 * @param id - 바꿀 댓글의 id
 * @param status - 바꿀 상태
 */
export async function setCommentStatus(
    id: string,
    status: CommentStatus,
): Promise<CommentChangeData<CommentChangeStatus>> {
    if (status !== COMMENT_STATUS.PUBLIC && status !== COMMENT_STATUS.HIDDEN) {
        return { result: COMMENT_CHANGE_STATUS.INVALID, target: null };
    }
    const comment = await commentRepository.getComment(id);
    if (!comment || comment.isDeleted) {
        return { result: COMMENT_CHANGE_STATUS.NOT_FOUND, target: null };
    }
    const isUpdated = await commentRepository.updateStatus(id, status);
    return {
        result: isUpdated ? COMMENT_CHANGE_STATUS.SAVED : COMMENT_CHANGE_STATUS.NOT_FOUND,
        target: toTarget(comment),
    };
}

/**
 * 관리자가 댓글 1건을 지운다. 비밀번호를 묻지 않는다. 답글이 있으면 방문자가 지웠을 때와 같이 곳을 남긴다
 * @param id - 지울 댓글의 id
 */
export async function deleteCommentByAdmin(
    id: string,
): Promise<CommentChangeData<CommentChangeStatus>> {
    const comment = await commentRepository.getComment(id);
    if (!comment || comment.isDeleted) {
        return { result: COMMENT_CHANGE_STATUS.NOT_FOUND, target: null };
    }
    const isRemoved = await removeComment(comment);
    return {
        result: isRemoved ? COMMENT_CHANGE_STATUS.SAVED : COMMENT_CHANGE_STATUS.NOT_FOUND,
        target: toTarget(comment),
    };
}

/**
 * 관리자가 답글 1건을 단다. 비밀번호와 검증 없이 바로 공개한다. 이름은 사이트의 이름이다.
 * (docs/plan/comment/README.md 요구사항 11)
 * @param reply - 폼이 보낸 값. 타입을 믿지 않는다
 */
export async function submitAdminReply(
    reply: unknown,
): Promise<CommentChangeData<CommentChangeStatus>> {
    const parsed = CommentAdminReplySchema.safeParse(reply);
    if (!parsed.success) {
        return { result: COMMENT_CHANGE_STATUS.INVALID, target: null };
    }
    const parent = await commentRepository.getComment(parsed.data.parentId);
    if (!parent || !isVisible(parent)) {
        return { result: COMMENT_CHANGE_STATUS.NOT_FOUND, target: null };
    }
    await commentRepository.createComment({
        targetType: parent.targetType,
        targetId: parent.targetId,
        parentId: parent.id,
        name: SITE.name,
        message: parsed.data.message,
        status: COMMENT_STATUS.PUBLIC,
        isAdmin: true,
        passwordHash: null,
        ipHash: null,
        holdReason: null,
    });
    return { result: COMMENT_CHANGE_STATUS.SAVED, target: toTarget(parent) };
}

/**
 * 대상 하나의 댓글을 모두 지운다. 관리자가 글이나 작업을 지운 뒤에 부른다
 * @param target - 지운 대상
 */
export async function deleteTargetComments(
    target: CommentTargetType,
): Promise<CommentChangeData<CommentChangeStatus>> {
    await commentRepository.deleteTargetList(target.targetType, target.targetId);
    return { result: COMMENT_CHANGE_STATUS.SAVED, target };
}
