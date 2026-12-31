import type { VISIT_CHANGE_KIND, VisitDevice, VisitorFilter } from './visit.constants';

/** 요청 헤더에서 읽은 접속자의 위치. 헤더가 없거나 읽지 못한 항목은 null 이다 */
export interface VisitLocation {
    /** 국가 코드 — `KR` */
    country: string | null;
    /** 시 · 도 코드 — `11` */
    region: string | null;
    /** 도시 이름 — `Gangnam-gu` */
    city: string | null;
}

/**
 * 사용자의 문서에 적을 기기와 위치. 받지 못한 것은 넣지 않아 저장된 값을 덮어쓰지 않는다.
 * 위치는 한 묶음이다. 헤더를 하나라도 받았으면 3개를 함께 바꾸고, 그 안에서 빈 항목은 지운다.
 * 항목마다 따로 덮어쓰면 국가만 바뀐 방문에 앞 방문의 시 · 도와 도시가 섞인다
 */
export interface VisitorProfile {
    device?: VisitDevice;
    location?: VisitLocation;
}

/** 저장소에서 읽은 방문 기록 1건 */
export interface VisitLogResponse {
    /** 방문 ID */
    id: string;
    /** 익명 ID */
    visitorId: string;
    /** 본 화면의 경로 */
    path: string;
    /** 연 시각(ISO 8601). 기록이 없으면 null */
    enteredAt: string | null;
    /** 머문 시간(밀리초). 받지 못했으면 null */
    visibleMs: number | null;
}

/** 저장소에서 읽은 사용자 1명 */
export interface VisitorResponse {
    /** 익명 ID */
    id: string;
    /** 처음 방문(ISO 8601). 기록이 없으면 null */
    firstSeenAt: string | null;
    /** 최근 방문(ISO 8601). 기록이 없으면 null */
    lastSeenAt: string | null;
    /** 최근 방문의 기기. 받지 못했으면 null */
    device: VisitDevice | null;
    /** 최근 방문의 국가 코드. 받지 못했으면 null */
    country: string | null;
    /** 최근 방문의 시 · 도 코드. 받지 못했으면 null */
    region: string | null;
    /** 최근 방문의 도시 이름. 받지 못했으면 null */
    city: string | null;
    /** 입력 표시가 있는가. 사람의 입력을 받은 적이 없거나 표시를 쌓기 전에 만든 문서면 false */
    hasInput: boolean;
}

/** 사용자 1명의 방문 기록을 센 값 */
export interface VisitSummaryResponse {
    /** 방문 기록의 건수 */
    viewCount: number;
    /** 머문 시간의 합(밀리초). 머문 시간을 받은 기록이 하나도 없으면 null */
    visibleMs: number | null;
}

/** 하루에 쌓은 건수 */
export interface VisitUsageResponse {
    /** 그날 만든 방문 기록의 건수 */
    count: number;
    /** 그날 상한 때문에 새 방문 기록을 막은 적이 있는가 */
    isExceeded: boolean;
}

/** 이미 있는 방문 기록에서 판정에 쓰는 값 */
export interface VisitLogState {
    visitorId: string;
    path: string;
    /** 지금 남아 있는 머문 시간(밀리초). 받은 적이 없으면 null */
    visibleMs: number | null;
}

/**
 * 받은 값을 어떻게 할지 판정할 때 보는 저장소의 지금 상태.
 * 방문 기록이 이미 있으면 그 기록만 읽고, 없을 때만 그날의 건수를 읽는다
 */
export type VisitState = { log: VisitLogState } | { log: null; usage: VisitUsageResponse };

/** 방문 기록 1건을 받아 저장소에 할 일 */
export type VisitChange =
    | {
          kind: typeof VISIT_CHANGE_KIND.CREATE;
          path: string;
          /** 머문 시간(밀리초). 화면을 열 때의 전송이면 null */
          visibleMs: number | null;
          /** 연 시각(ms). 서버의 시각이다 */
          enteredAt: number;
          /** 만료 시각(ms). 방문 기록과 사용자에 함께 적는다 */
          expireAt: number;
          /** 사용자에 적을 기기와 위치. 이 방문이 그 사용자의 가장 늦은 방문일 때만 적는다 */
          profile: VisitorProfile;
          /** 요청에 입력 표시가 실렸는가. 참이면 사용자에 표시가 없을 때 남긴다 */
          hasInput: boolean;
      }
    | {
          kind: typeof VISIT_CHANGE_KIND.DURATION;
          visibleMs: number;
          /** 요청에 입력 표시가 실렸는가. 참이면 사용자에 표시가 없을 때 남긴다 */
          hasInput: boolean;
      }
    | { kind: typeof VISIT_CHANGE_KIND.INPUT }
    | { kind: typeof VISIT_CHANGE_KIND.EXCEEDED };

/** 사용자 목록의 1행. 사용자 상세의 머리도 같은 값을 쓴다 */
export interface VisitorData {
    /** 익명 ID 전체. 상세의 주소에 쓴다 */
    id: string;
    /** 최근 방문 — `2026.12.29 (10:12)` */
    lastSeenText: string;
    /** 처음 방문 — `2026.12.01 (09:30)` */
    firstSeenText: string;
    /** 신규 방문자인가. 처음 방문이 24시간 안이고 입력 표시가 있다 */
    isNew: boolean;
    /** 보관 기간 안의 방문 기록 건수 */
    viewCount: number;
    /** 보관 기간 안의 머문 시간 합 — `12분 40초`. 받은 값이 없으면 null */
    durationText: string | null;
    /** 최근 방문의 기기 — `모바일` · `데스크톱`. 받은 값이 없으면 null */
    deviceText: string | null;
    /** 최근 방문의 위치 — `KR · 서울 · Gangnam-gu`. 받은 항목만 잇는다. 하나도 없으면 null */
    locationText: string | null;
}

/** 사용자 상세의 1행 */
export interface VisitLogData {
    /** 방문 ID */
    id: string;
    /** 본 화면의 경로 */
    path: string;
    /** 연 시각 — `2026.12.29 (10:12)` */
    enteredText: string;
    /** 머문 시간 — `1분 05초`. 받지 못했으면 null */
    durationText: string | null;
}

/** 사용자 목록의 한 페이지. `content` 부터 `totalPages` 까지는 DataTable 의 `data` 와 같은 모양이다 */
export interface VisitorPageData {
    content: VisitorData[];
    /** 고른 탭에서 최근 방문이 보관 기간 안인 사용자의 수 */
    totalElements: number;
    /** 지금 페이지. 1부터 센다 */
    page: number;
    totalPages: number;
    /** 탭에 적는 사용자의 수. 최근 방문이 보관 기간 안인 사용자만 센다. 고르지 않은 탭의 수를 읽지 못했으면 null */
    counts: Record<VisitorFilter, number | null>;
    /** 오늘 하루 상한을 넘어 새 방문 기록을 막은 적이 있는가 */
    isLimitExceeded: boolean;
}

/** 사용자 상세의 한 페이지 */
export interface VisitLogPageData {
    visitor: VisitorData;
    logs: {
        content: VisitLogData[];
        /** 보관 기간 안의 방문 기록 건수 */
        totalElements: number;
        /** 지금 페이지. 1부터 센다. 1페이지가 가장 오래된 기록이다 */
        page: number;
        totalPages: number;
    };
}
