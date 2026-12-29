import type { UsageRate } from '@/shared/util/usageLimit';

/** 댓글을 두는 Firestore 컬렉션. 댓글 1건이 문서 1개다. 글의 댓글과 작업의 댓글을 함께 둔다 */
export const COMMENT_COLLECTION = 'comments';

/**
 * 도배 한도를 세는 기록을 두는 컬렉션. 댓글과 따로 두고, 방명록의 기록과도 따로 둔다.
 * (docs/plan/comment/README.md 요구사항 10)
 */
export const COMMENT_USAGE_COLLECTION = 'commentUsage';

/** 댓글이 달리는 곳. 글과 작업이다 */
export const COMMENT_TARGET = {
    POST: 'post',
    PROJECT: 'project',
} as const;
export type CommentTarget = (typeof COMMENT_TARGET)[keyof typeof COMMENT_TARGET];

/**
 * 대상 하나의 댓글을 묶는 캐시 태그. 댓글을 남기거나 지우거나 상태를 바꾸면 그 대상의 캐시만 지운다
 * @param targetType - 대상의 종류
 * @param targetId - 대상의 id
 */
export function toCommentCacheTag(targetType: CommentTarget, targetId: string): string {
    return `comments:${targetType}:${targetId}`;
}

/**
 * 그 종류의 대상 전체의 댓글 수를 묶는 캐시 태그. 목록 화면이 쓴다. 댓글이 바뀌면 대상의 태그와 함께 지운다
 * @param targetType - 대상의 종류
 */
export function toCommentCountCacheTag(targetType: CommentTarget): string {
    return `comments:${targetType}`;
}

/** 댓글의 상태. 공개만 댓글 영역에 보인다 */
export const COMMENT_STATUS = {
    PUBLIC: 'public',
    /** AI 검수가 판정하지 못해 관리자의 확인을 기다린다 */
    HELD: 'held',
    /** 신고가 쌓였거나 관리자가 가렸다 */
    HIDDEN: 'hidden',
} as const;
export type CommentStatus = (typeof COMMENT_STATUS)[keyof typeof COMMENT_STATUS];

/** 입력과 목록의 한도.(docs/plan/comment/README.md 요구사항 6 · 9, 「삭제와 신고」) */
export const COMMENT_LIMIT = {
    NAME_MAX: 12,
    MESSAGE_MAX: 200,
    PASSWORD_MIN: 4,
    PASSWORD_MAX: 20,
    /** 들여쓰기가 깊어지는 가장 큰 깊이. 그 아래의 답글은 같은 곳에 두고 「@이름」 을 붙인다 */
    INDENT_MAX: 3,
    /** 이 수만큼 신고가 쌓이면 숨긴다 */
    REPORT_HIDE_COUNT: 3,
    /** 페이지를 연 뒤 이 시간 안에 보낸 것은 자동 입력으로 본다 */
    MIN_FILL_MS: 3000,
} as const;

const MINUTE_MS = 60 * 1000;

/** 도배 한도. 댓글과 답글, 글의 댓글과 작업의 댓글을 모두 함께 센다.(docs/plan/comment/README.md 요구사항 10 · 「검증」) */
export const COMMENT_RATE = {
    POST_INTERVAL_MS: 5 * MINUTE_MS,
    POSTS_PER_DAY: 10,
    TOTAL_POSTS_PER_DAY: 200,
    AI_WINDOW_MS: 10 * MINUTE_MS,
    AI_CALLS_PER_WINDOW: 5,
    TOTAL_AI_CALLS_PER_DAY: 500,
    REMEMBERED_MESSAGES: 5,
} as const satisfies UsageRate;

/** 댓글을 지울 때 비밀번호를 틀릴 수 있는 횟수. 같은 방문자가 구간 안에 이만큼 틀리면 더 받지 않는다 */
export const COMMENT_PASSWORD_RATE = {
    WINDOW_MS: 10 * MINUTE_MS,
    TRIES_PER_WINDOW: 5,
} as const;

/**
 * 항목이 규칙에 맞지 않을 때의 오류 문구. CommentInputSchema 가 낸다. 폼은 이 문구를 그대로 그린다.
 * 글 상세와 작업 상세의 다른 문구와 같은 합니다체로 적는다.(docs/plan/comment/README.md 「화면 문구」)
 */
export const COMMENT_FIELD_ERROR = {
    NAME_REQUIRED: '이름을 적어 주세요.',
    NAME_MAX: `이름은 ${COMMENT_LIMIT.NAME_MAX}자까지 적을 수 있습니다.`,
    PASSWORD_MIN: `비밀번호는 ${COMMENT_LIMIT.PASSWORD_MIN}자 이상 적어 주세요.`,
    PASSWORD_MAX: `비밀번호는 ${COMMENT_LIMIT.PASSWORD_MAX}자까지 적을 수 있습니다.`,
    MESSAGE_REQUIRED: '댓글을 적어 주세요.',
    MESSAGE_MAX: `댓글은 ${COMMENT_LIMIT.MESSAGE_MAX}자까지 적을 수 있습니다.`,
} as const;

/** AI 검수에 쓰는 모델과 기다리는 시간. 방명록과 같은 값이다. 응답이 늦으면 판정하지 못한 것으로 보고 보류한다 */
export const COMMENT_MODERATION = {
    MODEL: 'claude-haiku-5-5',
    TIMEOUT_MS: 5000,
    MAX_TOKENS: 256,
} as const;

/** 관리자가 단 답글에 붙는 표시.(docs/plan/comment/README.md 요구사항 11) */
export const COMMENT_ADMIN_LABEL = '작성자';

/**
 * 휴대폰 알림의 제목에 적는 이름. 관리 화면의 알림과 같은 이름이다. 함께 고친다.
 * (src/features/notificationCenter/model/notificationCenter.constants.ts 의 SOURCE_LABEL · KIND_LABEL)
 */
export const COMMENT_MEMO_SOURCE: Record<CommentTarget, string> = {
    [COMMENT_TARGET.POST]: '블로그',
    [COMMENT_TARGET.PROJECT]: '프로젝트',
};
export const COMMENT_MEMO_KIND = {
    CREATED: '새 댓글',
    HELD: '보류된 댓글',
    REPORTED: '신고로 숨겨진 댓글',
} as const;
