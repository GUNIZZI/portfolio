/** 고를 수 있는 기간(일). 오늘은 넣지 않는다.(docs/plan/admin/dashboard/README.md 「기간」) */
export const ANALYTICS_PERIOD_DAYS = [7, 30, 90] as const;
export type AnalyticsPeriodDays = (typeof ANALYTICS_PERIOD_DAYS)[number];

/** 주소에 기간이 없거나 3가지가 아닌 값일 때의 기간 */
export const DEFAULT_ANALYTICS_PERIOD_DAYS: AnalyticsPeriodDays = 30;

/**
 * 페이지별 조회수가 세는 주소. 공개 화면의 메뉴 4개다.
 * 프로젝트 상세는 프로젝트별 조회수가 따로 센다.(docs/plan/admin/dashboard/README.md 「블록별 규칙」)
 */
export const ANALYTICS_PAGE_PATHS = ['/', '/project', '/about', '/colophon'] as const;
export type AnalyticsPagePath = (typeof ANALYTICS_PAGE_PATHS)[number];

/** 프로젝트 상세 주소의 앞부분. 뒤에 프로젝트의 id 가 붙는다 */
export const ANALYTICS_PROJECT_PATH_PREFIX = '/project/';

/**
 * 기획 뷰어에서 본 문서의 주소 앞부분. 뒤에 기획 폴더의 경로가 붙는다(/plan/admin/dashboard).
 * 뷰어의 추적 코드가 이 주소로 조회를 보낸다.(scripts/publish-plan-viewer.mjs 의 PLAN_PATH_PREFIX)
 */
export const ANALYTICS_PLAN_PATH_PREFIX = '/plan/';

/** 수집하지 않는 주소의 앞부분. 관리 화면이다.(docs/plan/admin/dashboard/README.md 요구사항 9) */
export const ANALYTICS_EXCLUDED_PATH_PREFIX = '/admin';

/** 통계의 캐시 태그. 기간별로 캐시하므로 새로 고침을 누르면 선택한 기간의 캐시만 지운다 */
export function toAnalyticsCacheTag(days: AnalyticsPeriodDays): string {
    return `analytics-${days}`;
}
