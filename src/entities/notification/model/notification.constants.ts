/** 알림을 확인한 기록을 두는 Firestore 컬렉션. 문서는 관리자의 것 1개다 */
export const NOTIFICATION_STATE_COLLECTION = 'notificationState';

/** 관리자의 기록을 두는 문서의 이름. 관리자는 1명이다.(docs/architecture.md 4.2절) */
export const NOTIFICATION_STATE_DOC = 'admin';
