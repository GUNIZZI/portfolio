import type { VisitDevice } from '@/entities/visit/model/visit.constants';

/** 화면이 보인 시간을 세는 시계. 값을 바꾸지 않고 새 시계를 만들어 낸다 */
export interface VisibleClock {
    /** 멈추기 전까지 모은 시간(ms) */
    totalMs: number;
    /** 세기 시작한 시각(ms). 멈춰 있으면 null */
    startedAt: number | null;
}

/** 수집기가 들고 있는 방문 기록 1건. 화면 1개를 1번 연 것이다 */
export interface VisitView {
    /** 방문 ID */
    viewId: string;
    /** 익명 ID */
    visitorId: string;
    /** 본 화면의 경로. 쿼리와 해시는 없다 */
    path: string;
    /** 모바일인지 데스크톱인지. 화면을 열 때 한 번 판정해 두 전송에 모두 싣는다 */
    device: VisitDevice;
    /** 보인 시간을 세는 시계 */
    clock: VisibleClock;
    /** 마지막으로 보낸 머문 시간(ms). 아직 보내지 않았으면 null */
    sentMs: number | null;
    /** 이 방문의 전송에 입력 표시를 실은 적이 있는가. 머문 시간이 그대로여도 표시를 한 번은 보내려고 둔다 */
    sentInput: boolean;
}
