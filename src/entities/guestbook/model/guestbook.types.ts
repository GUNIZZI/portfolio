import type { UsageData } from '@/shared/util/usageLimit';

import type { GuestbookStatus } from './guestbook.constants';

/** 저장소에서 읽은 낙서 1건. IP 해시는 화면으로 내보내지 않아 여기에 싣지 않는다 */
export interface GuestbookResponse {
    /** 저장소가 발급한 문서 id */
    id: string;
    name: string;
    message: string;
    status: GuestbookStatus;
    /** 신고한 방문자의 수 */
    reportCount: number;
    /** 남긴 시각(ISO 8601). 기록이 없으면 null */
    createdAt: string | null;
    /** 신고가 쌓여 숨겨진 시각(ISO 8601). 그렇게 숨겨진 적이 없거나 다시 공개했으면 null */
    reportHiddenAt: string | null;
    /** 보류한 이유. 관리자에게만 보여 준다. 보류된 적이 없거나 이유를 적기 전에 남긴 것이면 null */
    holdReason: string | null;
}

/** 저장소에 새로 넣는 낙서 1건 */
export interface GuestbookCreateData {
    name: string;
    message: string;
    status: GuestbookStatus;
    ipHash: string;
    /** 보류한 이유. 보류가 아니면 null */
    holdReason: string | null;
}

/** 도배 기록. 모양은 댓글과 함께 쓴다.(src/shared/util/usageLimit.ts) */
export type GuestbookUsage = UsageData;

/** 낙서 벽이 그리는 낙서 1건 */
export interface GuestbookNoteData {
    id: string;
    name: string;
    message: string;
    /** 남긴 날짜. `2026.12.01` */
    dateText: string;
}

/** 낙서 벽의 한 묶음 */
export interface GuestbookPageData {
    notes: GuestbookNoteData[];
    /** 다음 묶음을 읽을 자리. 더 없으면 null */
    nextCursor: string | null;
}

/** 관리 화면의 목록이 그리는 한 줄 */
export interface GuestbookRowData {
    id: string;
    name: string;
    message: string;
    status: GuestbookStatus;
    reportCount: number;
    /** 남긴 일시. `2026.12.01 (10:12)`. 기록이 없으면 null */
    createdAtText: string | null;
    /** 보류한 이유. 지금 보류인 낙서에만 있다 */
    holdReason: string | null;
}

/** 관리 화면의 알림이 읽는 낙서 1건. 시각을 문구로 바꾸지 않고 그대로 싣는다. 알림이 순서와 새것을 가린다 */
export interface GuestbookRecentData {
    id: string;
    name: string;
    message: string;
    status: GuestbookStatus;
    /** 남긴 시각(ISO 8601). 기록이 없으면 null */
    createdAt: string | null;
    /** 신고가 쌓여 숨겨진 시각(ISO 8601). 없으면 null */
    reportHiddenAt: string | null;
    /** 보류한 이유. 지금 보류인 낙서에만 있다 */
    holdReason: string | null;
}

/** 관리 화면이 걸러 보는 탭. 상태 3개와 전체다 */
export type GuestbookStatusFilter = GuestbookStatus | 'all';

/** 관리 화면의 한 페이지 */
export interface GuestbookAdminPageData {
    rows: GuestbookRowData[];
    /** 고른 탭의 전체 건수 */
    totalElements: number;
    /** 지금 페이지. 1부터 센다 */
    page: number;
    /** 탭마다의 건수 */
    counts: Record<GuestbookStatusFilter, number>;
}

export const GUESTBOOK_SUBMIT_STATUS = {
    /** 공개로 저장했다 */
    PUBLISHED: 'PUBLISHED',
    /** AI 검수가 판정하지 못해 보류로 저장했다 */
    HELD: 'HELD',
    /** 형식이 규칙에 맞지 않는다. 입력란마다 문구가 있다 */
    INVALID: 'INVALID',
    /** 도배 한도에 걸렸다 */
    RATE_LIMITED: 'RATE_LIMITED',
    /** 금지한 내용이 있거나 AI 검수가 거부했다 */
    REJECTED: 'REJECTED',
    /** 자동 입력이거나 저장소에 쓰지 못했다. 어느 쪽인지 알리지 않는다 */
    FAILED: 'FAILED',
} as const;
export type GuestbookSubmitStatus =
    (typeof GUESTBOOK_SUBMIT_STATUS)[keyof typeof GUESTBOOK_SUBMIT_STATUS];

/**
 * 낙서를 받지 않은 이유. RATE_LIMITED 와 REJECTED 일 때 있다. 방문자에게 무엇을 고치면 되는지 알린다.
 * FAILED 에는 없다. 자동 입력으로 본 이유를 알리면 피해 갈 수 있다.(2026-12-03 사용자 결정)
 */
export const GUESTBOOK_SUBMIT_REASON = {
    /** 앞의 낙서를 남기고 정해 둔 시간이 지나지 않았다 */
    TOO_SOON: 'TOO_SOON',
    /** 하루에 남길 수 있는 수를 채웠다 */
    DAILY_LIMIT: 'DAILY_LIMIT',
    /** 얼마 전에 남긴 글과 같다 */
    DUPLICATE: 'DUPLICATE',
    /** 짧은 시간에 여러 번 보냈다 */
    TOO_MANY_TRIES: 'TOO_MANY_TRIES',
    /** 사이트 전체가 하루에 받는 수를 채웠다 */
    WALL_FULL: 'WALL_FULL',
    /** 링크 · 전화번호 · 메일 주소가 있다 */
    CONTACT: 'CONTACT',
    /** 금칙어가 있다 */
    BANNED_WORD: 'BANNED_WORD',
    /** AI 검수가 거부했다 */
    AI: 'AI',
} as const;
export type GuestbookSubmitReason =
    (typeof GUESTBOOK_SUBMIT_REASON)[keyof typeof GUESTBOOK_SUBMIT_REASON];

/** 낙서를 남긴 결과 */
export interface GuestbookSubmitResult {
    status: GuestbookSubmitStatus;
    /** 받지 않은 이유. RATE_LIMITED 와 REJECTED 일 때 있다 */
    reason?: GuestbookSubmitReason;
    /** 다시 남길 수 있을 때까지 남은 시간(분). TOO_SOON 과 TOO_MANY_TRIES 일 때 있다 */
    waitMinutes?: number;
    /** 걸린 금칙어. BANNED_WORD 일 때 있다 */
    bannedWord?: string;
    /** 공개로 저장한 낙서. 낙서 벽의 맨 위에 바로 그린다 */
    note?: GuestbookNoteData;
    /** 입력란마다의 오류 문구. INVALID 일 때 있다 */
    fieldErrors?: Partial<Record<'name' | 'message', string>>;
}

/** 신고한 결과. 신고를 세었는지는 알리지 않는다 */
export interface GuestbookReportResult {
    isSent: boolean;
    /** 이 신고로 낙서가 숨겨졌는가. 신고한 방문자의 화면에서 바로 뺀다 */
    isHidden: boolean;
}

export const GUESTBOOK_CHANGE_STATUS = {
    SAVED: 'SAVED',
    /** 바꾸거나 지울 낙서가 저장소에 없다 */
    NOT_FOUND: 'NOT_FOUND',
    /** 저장소에 쓰지 못했다 */
    FAILED: 'FAILED',
} as const;
export type GuestbookChangeStatus =
    (typeof GUESTBOOK_CHANGE_STATUS)[keyof typeof GUESTBOOK_CHANGE_STATUS];
