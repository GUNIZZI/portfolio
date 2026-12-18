import {
    NOTIFICATION_KIND,
    NOTIFICATION_SOURCE,
    type NotificationKind,
    type NotificationSource,
} from './notificationCenter.types';

/** 알림 화면의 주소 */
export const NOTIFICATION_ROUTE = '/admin/notifications';

/**
 * 알림이 가리키는 관리 화면의 주소. feature 끼리는 import 하지 않아 여기에 다시 적는다. 함께 고친다.
 * (src/features/guestbookManager/model/guestbookManager.constants.ts ·
 * src/features/postManager/model/postManager.constants.ts · src/features/projectEditor/model/projectEditor.constants.ts)
 */
export const NOTIFICATION_TARGET_ROUTE = {
    [NOTIFICATION_SOURCE.GUESTBOOK]: '/admin/guestbook',
    [NOTIFICATION_SOURCE.POST]: '/admin/posts',
    [NOTIFICATION_SOURCE.PROJECT]: '/admin/projects',
} as const satisfies Record<NotificationSource, string>;

/** 알림 화면과 종이 읽는 수. 낙서와 댓글에서 갈래마다 이만큼 읽고, 목록에는 이만큼 싣는다 */
export const NOTIFICATION_LIST_SIZE = 30;

/** 종에 적는 가장 큰 수. 넘으면 `99+` 로 적는다 */
export const NOTIFICATION_BADGE_MAX = 99;

/** 생긴 곳의 이름 */
export const SOURCE_LABEL: Record<NotificationSource, string> = {
    [NOTIFICATION_SOURCE.GUESTBOOK]: '방명록',
    [NOTIFICATION_SOURCE.POST]: '블로그',
    [NOTIFICATION_SOURCE.PROJECT]: '프로젝트',
};

const NOTE_KIND_LABEL: Record<NotificationKind, string> = {
    [NOTIFICATION_KIND.CREATED]: '새 낙서',
    [NOTIFICATION_KIND.HELD]: '보류된 낙서',
    [NOTIFICATION_KIND.REPORTED]: '신고로 숨겨진 낙서',
};

const COMMENT_KIND_LABEL: Record<NotificationKind, string> = {
    [NOTIFICATION_KIND.CREATED]: '새 댓글',
    [NOTIFICATION_KIND.HELD]: '보류된 댓글',
    [NOTIFICATION_KIND.REPORTED]: '신고로 숨겨진 댓글',
};

/** 갈래의 이름. 방명록은 낙서, 나머지는 댓글이다 */
export const KIND_LABEL: Record<NotificationSource, Record<NotificationKind, string>> = {
    [NOTIFICATION_SOURCE.GUESTBOOK]: NOTE_KIND_LABEL,
    [NOTIFICATION_SOURCE.POST]: COMMENT_KIND_LABEL,
    [NOTIFICATION_SOURCE.PROJECT]: COMMENT_KIND_LABEL,
};

/** 문구. 관리 화면의 다른 문구와 같은 말투로 적는다.(src/features/guestbookManager/model/guestbookManager.constants.ts) */
export const CENTER_MESSAGE = {
    TITLE: '알림',
    DESCRIPTION: '방명록과 댓글에 새로 생긴 일을 확인한다',
    EMPTY: '알림이 없습니다.',
    NEW: '새 알림',
    LOAD_FAILED_TITLE: '알림을 불러오지 못했습니다',
    LOAD_FAILED_DESCRIPTION: '잠시 뒤에 다시 시도해 주세요.',
} as const;
