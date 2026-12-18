/** 저장소에서 읽은, 알림을 확인한 기록 */
export interface NotificationStateResponse {
    /** 알림을 마지막으로 확인한 시각(ISO 8601). 한 번도 확인하지 않았으면 null */
    checkedAt: string | null;
}
