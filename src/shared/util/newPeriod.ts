/** 신규로 보는 기간(밀리초). 24시간이다. 관리 화면의 로그와 댓글이 함께 쓴다.(2026-12-29 사용자 결정) */
export const NEW_PERIOD_MS = 24 * 60 * 60 * 1000;

/**
 * 그 시각이 신규로 보는 기간 안인가. 지금부터 24시간 전까지다
 * @param time - 생긴 시각(ISO 8601). 기록이 없으면 null
 * @param now - 지금 시각(ms)
 * @returns 기록이 없거나 읽지 못하는 시각이면 false. 딱 24시간 전은 신규가 아니다
 */
export function isInNewPeriod(time: string | null, now: number): boolean {
    if (!time) {
        return false;
    }
    const elapsed = now - new Date(time).getTime();
    return Number.isFinite(elapsed) && elapsed < NEW_PERIOD_MS;
}
