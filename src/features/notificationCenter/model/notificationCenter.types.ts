/** 알림이 생긴 곳 */
export const NOTIFICATION_SOURCE = {
    GUESTBOOK: 'guestbook',
    POST: 'post',
    PROJECT: 'project',
} as const;
export type NotificationSource = (typeof NOTIFICATION_SOURCE)[keyof typeof NOTIFICATION_SOURCE];

/** 알림의 갈래.(2026-12-17 사용자 결정) */
export const NOTIFICATION_KIND = {
    /** 새로 남겼다. 검수를 통과해 공개됐거나 관리자가 이미 처리했다 */
    CREATED: 'created',
    /** 새로 남겼고 관리자의 확인을 기다린다 */
    HELD: 'held',
    /** 신고가 쌓여 숨겨졌다 */
    REPORTED: 'reported',
} as const;
export type NotificationKind = (typeof NOTIFICATION_KIND)[keyof typeof NOTIFICATION_KIND];

/** 알림 목록이 그리는 한 줄 */
export interface NotificationData {
    /** 생긴 곳 · 문서 id · 갈래를 이은 값. 낙서 1건이 알림 2건(남김 · 신고로 숨겨짐)이 될 수 있다 */
    id: string;
    source: NotificationSource;
    kind: NotificationKind;
    /** 남긴 사람의 이름 */
    name: string;
    message: string;
    /** 보류한 이유. 보류 알림에만 있다 */
    holdReason: string | null;
    /** 알림이 생긴 일시. `2026.12.17 (10:12)` */
    timeText: string | null;
    /** 마지막으로 확인한 뒤에 생겼는가 */
    isNew: boolean;
    /** 그 낙서나 댓글을 처리하는 관리 화면의 주소 */
    href: string;
}

/** 알림 화면과 머리의 종이 읽는 값 */
export interface NotificationCenterData {
    /** 최근 것부터 놓은 알림 */
    notifications: NotificationData[];
    /** 마지막으로 확인한 뒤에 생긴 알림의 수. 목록에 싣지 못한 것도 센다 */
    newCount: number;
}
