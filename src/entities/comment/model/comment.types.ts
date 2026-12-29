import type { UsageData, VisitorUsage } from '@/shared/util/usageLimit';

import type { CommentStatus, CommentTarget } from './comment.constants';
import type { CommentTargetType } from './comment.schemas';

/** 저장소에서 읽은 댓글 1건. 비밀번호의 해시와 IP 해시는 화면으로 내보내지 않아 여기에 싣지 않는다 */
export interface CommentResponse {
    /** 저장소가 발급한 문서 id */
    id: string;
    targetType: CommentTarget;
    targetId: string;
    /** 답글을 단 댓글의 id. 맨 위의 댓글이면 null */
    parentId: string | null;
    name: string;
    message: string;
    status: CommentStatus;
    /** 관리자가 단 답글인가 */
    isAdmin: boolean;
    /** 지웠지만 답글이 있어 문서를 남긴 댓글인가. 이름과 글은 비어 있다 */
    isDeleted: boolean;
    /** 신고한 방문자의 수 */
    reportCount: number;
    /** 남긴 시각(ISO 8601). 기록이 없으면 null */
    createdAt: string | null;
    /** 신고가 쌓여 숨겨진 시각(ISO 8601). 그렇게 숨겨진 적이 없거나 다시 공개했으면 null */
    reportHiddenAt: string | null;
    /** 보류한 이유. 관리자에게만 보여 준다. 보류된 적이 없거나 이유를 적기 전에 남긴 것이면 null */
    holdReason: string | null;
}

/** 저장소에 새로 넣는 댓글 1건 */
export interface CommentCreateData {
    targetType: CommentTarget;
    targetId: string;
    parentId: string | null;
    name: string;
    message: string;
    status: CommentStatus;
    isAdmin: boolean;
    /** 비밀번호의 해시. 관리자가 단 답글은 null */
    passwordHash: string | null;
    /** 남긴 방문자의 IP 해시. 관리자가 단 답글은 null */
    ipHash: string | null;
    /** 보류한 이유. 보류가 아니면 null */
    holdReason: string | null;
}

/** 도배 기록. 방명록과 같은 모양에 비밀번호를 틀린 시각을 더한다 */
export interface CommentUsage extends UsageData {
    visitor: VisitorUsage & {
        /** 댓글을 지우려다 비밀번호를 틀린 시각(ms). 구간이 지난 것은 지운다 */
        passwordTimes: number[];
    };
}

/** 곳만 남은 댓글의 갈래. 답글이 있어 그 자리에 문구만 그린다 */
export const COMMENT_REMOVED = {
    /** 남긴 사람이나 관리자가 지웠다 */
    DELETED: 'deleted',
    /** 신고가 쌓였거나 관리자가 숨겼다 */
    HIDDEN: 'hidden',
} as const;
export type CommentRemoved = (typeof COMMENT_REMOVED)[keyof typeof COMMENT_REMOVED];

/** 댓글 영역이 그리는 댓글 1건과 그 답글 */
export interface CommentNodeData {
    id: string;
    /** 곳만 남은 댓글이면 빈 문자열 */
    name: string;
    /** 곳만 남은 댓글이면 빈 문자열 */
    message: string;
    /** 남긴 날짜. `2026.12.16` */
    dateText: string;
    /** 남긴 시각(ISO 8601). `time` 요소의 dateTime 에 넣는다. 기록이 없으면 null */
    dateTime: string | null;
    isAdmin: boolean;
    /** 곳만 남은 댓글이면 그 갈래. 아니면 null */
    removed: CommentRemoved | null;
    /** 맨 위의 댓글에서 몇 단 아래인가. 맨 위의 댓글이 0 이다 */
    depth: number;
    /** 들여쓰기가 더 깊어지지 않는 답글에 붙이는, 답글을 단 댓글의 이름. 붙이지 않으면 null */
    replyTo: string | null;
    /** 답글. 오래된 것부터다 */
    replies: CommentNodeData[];
}

/** 대상 하나의 댓글 영역 */
export interface CommentThreadData {
    /** 공개한 댓글의 수. 곳만 남은 댓글은 세지 않는다 */
    count: number;
    /** 맨 위의 댓글. 최근 것부터다 */
    comments: CommentNodeData[];
}

/** 관리 화면의 댓글 구역이 그리는 댓글 1건과 그 답글. 공개 · 보류 · 숨김을 모두 싣는다 */
export interface CommentAdminNodeData {
    id: string;
    name: string;
    message: string;
    status: CommentStatus;
    isAdmin: boolean;
    isDeleted: boolean;
    reportCount: number;
    /** 남긴 일시. `2026.12.16 (10:12)`. 기록이 없으면 null */
    createdAtText: string | null;
    /** 신규 댓글인가. 남긴 지 24시간이 지나지 않았다. 지운 댓글은 false 다 */
    isNew: boolean;
    depth: number;
    replyTo: string | null;
    replies: CommentAdminNodeData[];
    /** 보류한 이유. 지금 보류인 댓글에만 있다 */
    holdReason: string | null;
}

/** 관리 화면의 댓글 구역 */
export interface CommentAdminThreadData {
    /** 그 대상의 댓글 수. 지운 댓글은 세지 않는다 */
    total: number;
    /** 보류한 댓글의 수 */
    held: number;
    /** 숨긴 댓글의 수 */
    hidden: number;
    comments: CommentAdminNodeData[];
}

/** 관리 화면의 목록이 줄마다 보여 주는 댓글 수 */
export interface CommentAdminCountData {
    /** 그 대상의 댓글 수. 지운 댓글은 세지 않는다 */
    total: number;
    /** 그 가운데 관리자가 확인할 댓글의 수. 보류와 숨김이다 */
    pending: number;
}

/** 관리 화면의 알림이 읽는 댓글 1건. 시각을 문구로 바꾸지 않고 그대로 싣는다. 알림이 순서와 새것을 가린다 */
export interface CommentRecentData {
    id: string;
    targetType: CommentTarget;
    targetId: string;
    name: string;
    message: string;
    status: CommentStatus;
    /** 남긴 시각(ISO 8601). 기록이 없으면 null */
    createdAt: string | null;
    /** 신고가 쌓여 숨겨진 시각(ISO 8601). 없으면 null */
    reportHiddenAt: string | null;
    /** 보류한 이유. 지금 보류인 댓글에만 있다 */
    holdReason: string | null;
}

export const COMMENT_SUBMIT_STATUS = {
    /** 공개로 저장했다 */
    PUBLISHED: 'PUBLISHED',
    /** AI 검수가 판정하지 못해 보류로 저장했다 */
    HELD: 'HELD',
    /** 형식이 규칙에 맞지 않는다. 입력란마다 문구가 있다 */
    INVALID: 'INVALID',
    /** 도배 한도에 걸렸다 */
    RATE_LIMITED: 'RATE_LIMITED',
    /** 금지한 내용이 있거나 AI 검수가 거부했다. 답글을 달 댓글이 없어진 것도 여기에 든다 */
    REJECTED: 'REJECTED',
    /** 자동 입력이거나 저장소에 쓰지 못했다. 어느 쪽인지 알리지 않는다 */
    FAILED: 'FAILED',
} as const;
export type CommentSubmitStatus =
    (typeof COMMENT_SUBMIT_STATUS)[keyof typeof COMMENT_SUBMIT_STATUS];

/**
 * 댓글을 받지 않은 이유. RATE_LIMITED 와 REJECTED 일 때 있다. 방문자에게 무엇을 고치면 되는지 알린다.
 * 갈래는 방명록과 같고 답글을 달 댓글이 없어진 것 1개가 더 있다. FAILED 에는 없다.
 * (docs/plan/comment/README.md 「검증」)
 */
export const COMMENT_SUBMIT_REASON = {
    /** 앞의 댓글을 남기고 정해 둔 시간이 지나지 않았다 */
    TOO_SOON: 'TOO_SOON',
    /** 하루에 남길 수 있는 수를 채웠다 */
    DAILY_LIMIT: 'DAILY_LIMIT',
    /** 얼마 전에 남긴 글과 같다 */
    DUPLICATE: 'DUPLICATE',
    /** 짧은 시간에 여러 번 보냈다 */
    TOO_MANY_TRIES: 'TOO_MANY_TRIES',
    /** 사이트 전체가 하루에 받는 수를 채웠다 */
    TOTAL_LIMIT: 'TOTAL_LIMIT',
    /** 링크 · 전화번호 · 메일 주소가 있다 */
    CONTACT: 'CONTACT',
    /** 금칙어가 있다 */
    BANNED_WORD: 'BANNED_WORD',
    /** AI 검수가 거부했다 */
    AI: 'AI',
    /** 답글을 달 댓글이 지워졌거나 숨겨졌다 */
    PARENT_GONE: 'PARENT_GONE',
} as const;
export type CommentSubmitReason =
    (typeof COMMENT_SUBMIT_REASON)[keyof typeof COMMENT_SUBMIT_REASON];

/** 댓글을 남긴 결과 */
export interface CommentSubmitResult {
    status: CommentSubmitStatus;
    /** 받지 않은 이유. RATE_LIMITED 와 REJECTED 일 때 있다 */
    reason?: CommentSubmitReason;
    /** 다시 남길 수 있을 때까지 남은 시간(분). TOO_SOON 과 TOO_MANY_TRIES 일 때 있다 */
    waitMinutes?: number;
    /** 걸린 금칙어. BANNED_WORD 일 때 있다 */
    bannedWord?: string;
    /** 입력란마다의 오류 문구. INVALID 일 때 있다 */
    fieldErrors?: Partial<Record<'name' | 'password' | 'message', string>>;
}

export const COMMENT_DELETE_STATUS = {
    DELETED: 'DELETED',
    /** 남길 때 적은 비밀번호와 다르다 */
    WRONG_PASSWORD: 'WRONG_PASSWORD',
    /** 비밀번호를 여러 번 틀렸다 */
    TOO_MANY_TRIES: 'TOO_MANY_TRIES',
    /** 지울 댓글이 없다. 이미 지워졌거나 방문자가 지울 수 없는 댓글이다 */
    NOT_FOUND: 'NOT_FOUND',
    /** 저장소에 쓰지 못했다 */
    FAILED: 'FAILED',
} as const;
export type CommentDeleteStatus =
    (typeof COMMENT_DELETE_STATUS)[keyof typeof COMMENT_DELETE_STATUS];

/** 방문자가 댓글을 지운 결과 */
export interface CommentDeleteResult {
    status: CommentDeleteStatus;
    /** 다시 시도할 수 있을 때까지 남은 시간(분). TOO_MANY_TRIES 일 때 있다 */
    waitMinutes?: number;
}

/** 신고한 결과. 신고를 세었는지는 알리지 않는다 */
export interface CommentReportResult {
    isSent: boolean;
}

export const COMMENT_CHANGE_STATUS = {
    SAVED: 'SAVED',
    /** 입력이 규칙에 맞지 않는다 */
    INVALID: 'INVALID',
    /** 바꾸거나 지울 댓글이 저장소에 없다 */
    NOT_FOUND: 'NOT_FOUND',
    /** 저장소에 쓰지 못했다 */
    FAILED: 'FAILED',
} as const;
export type CommentChangeStatus =
    (typeof COMMENT_CHANGE_STATUS)[keyof typeof COMMENT_CHANGE_STATUS];

/**
 * 변경 1건의 결과와 그 변경이 닿은 대상. 서버 액션이 그 대상의 캐시를 지운다.
 * 화면으로는 result 만 보낸다
 */
export interface CommentChangeData<Result> {
    result: Result;
    /** 댓글이 바뀐 대상. 바뀐 것이 없으면 null */
    target: CommentTargetType | null;
}
