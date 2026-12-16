'use server';

import { updateTag } from 'next/cache';
import { headers } from 'next/headers';

import { requireSession } from '@/entities/session/services/session.services';

import {
    type CommentStatus,
    toCommentCacheTag,
    toCommentCountCacheTag,
} from '../model/comment.constants';
import { CommentTargetSchema } from '../model/comment.schemas';
import {
    COMMENT_CHANGE_STATUS,
    COMMENT_DELETE_STATUS,
    COMMENT_SUBMIT_STATUS,
    type CommentChangeData,
    type CommentChangeStatus,
    type CommentDeleteResult,
    type CommentReportResult,
    type CommentSubmitResult,
} from '../model/comment.types';
import {
    deleteComment,
    deleteCommentByAdmin,
    deleteTargetComments,
    reportComment,
    setCommentStatus,
    submitAdminReply,
    submitComment,
} from '../services/comment.services';

/**
 * 요청을 보낸 방문자의 IP. 앞단이 여러 개면 맨 앞의 값이 방문자다
 * @returns 알 수 없으면 null
 */
async function getVisitorIp(): Promise<string | null> {
    const headerList = await headers();
    const forwarded = headerList.get('x-forwarded-for')?.split(',')[0]?.trim();
    if (forwarded) {
        return forwarded;
    }
    return headerList.get('x-real-ip');
}

/**
 * 변경 1건을 실행하고, 댓글이 바뀐 대상의 캐시를 지운다. 화면으로는 결과만 보낸다
 * @param change - 실행할 변경
 * @param failed - 변경이 던졌을 때 화면으로 보낼 결과
 */
async function runChange<Result>(
    change: () => Promise<CommentChangeData<Result>>,
    failed: Result,
): Promise<Result> {
    let changed: CommentChangeData<Result>;
    try {
        changed = await change();
    } catch (error) {
        console.error(error);
        return failed;
    }
    if (changed.target) {
        updateTag(toCommentCacheTag(changed.target.targetType, changed.target.targetId));
        // 목록 화면의 댓글 수도 다시 세게 한다
        updateTag(toCommentCountCacheTag(changed.target.targetType));
    }
    return changed.result;
}

/**
 * 댓글이나 답글 1건을 남긴다. 로그인 없이 누구나 부른다. 공개로 저장했으면 그 대상의 댓글 캐시를 지운다
 * @param submission - 폼이 보낸 값. 서버에서 다시 검증하므로 타입을 믿지 않는다
 */
export async function submitCommentAction(submission: unknown): Promise<CommentSubmitResult> {
    const ip = await getVisitorIp();
    return runChange(() => submitComment(submission, ip, Date.now()), {
        status: COMMENT_SUBMIT_STATUS.FAILED,
    });
}

/**
 * 방문자가 댓글 1건을 지운다. 남길 때 적은 비밀번호를 함께 받는다
 * @param id - 지울 댓글의 id
 * @param password - 방문자가 적은 비밀번호
 */
export async function deleteCommentAction(
    id: unknown,
    password: unknown,
): Promise<CommentDeleteResult> {
    if (typeof id !== 'string' || typeof password !== 'string') {
        return { status: COMMENT_DELETE_STATUS.FAILED };
    }
    const ip = await getVisitorIp();
    return runChange(() => deleteComment(id, password, ip, Date.now()), {
        status: COMMENT_DELETE_STATUS.FAILED,
    });
}

/**
 * 댓글 1건을 신고한다. 이 신고로 댓글을 숨겼으면 그 대상의 댓글 캐시를 지운다
 * @param id - 신고할 댓글의 id
 */
export async function reportCommentAction(id: unknown): Promise<CommentReportResult> {
    if (typeof id !== 'string') {
        return { isSent: false };
    }
    const ip = await getVisitorIp();
    return runChange(() => reportComment(id, ip), { isSent: false });
}

/**
 * 관리자가 댓글 1건을 공개하거나 숨긴다
 * @param id - 바꿀 댓글의 id
 * @param status - 바꿀 상태. 공개와 숨김만 받는다
 */
export async function setCommentStatusAction(
    id: string,
    status: CommentStatus,
): Promise<CommentChangeStatus> {
    await requireSession();
    return runChange(() => setCommentStatus(id, status), COMMENT_CHANGE_STATUS.FAILED);
}

/**
 * 관리자가 댓글 1건을 지운다. 비밀번호를 묻지 않는다
 * @param id - 지울 댓글의 id
 */
export async function deleteCommentByAdminAction(id: string): Promise<CommentChangeStatus> {
    await requireSession();
    return runChange(() => deleteCommentByAdmin(id), COMMENT_CHANGE_STATUS.FAILED);
}

/**
 * 관리자가 답글 1건을 단다
 * @param reply - 폼이 보낸 값. 답글을 달 댓글의 id 와 글이다
 */
export async function submitAdminReplyAction(reply: unknown): Promise<CommentChangeStatus> {
    await requireSession();
    return runChange(() => submitAdminReply(reply), COMMENT_CHANGE_STATUS.FAILED);
}

/**
 * 대상 하나의 댓글을 모두 지운다. 관리자가 글이나 작업을 지운 뒤에 부른다
 * @param target - 지운 대상의 종류와 id
 */
export async function deleteTargetCommentsAction(target: unknown): Promise<CommentChangeStatus> {
    await requireSession();
    const parsed = CommentTargetSchema.safeParse(target);
    if (!parsed.success) {
        return COMMENT_CHANGE_STATUS.INVALID;
    }
    return runChange(() => deleteTargetComments(parsed.data), COMMENT_CHANGE_STATUS.FAILED);
}
