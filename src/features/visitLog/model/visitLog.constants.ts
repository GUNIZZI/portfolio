import { VISIT_LIMIT } from '@/entities/visit/model/visit.constants';

/** 로그 화면의 주소. 사용자 목록이다 */
export const VISIT_LOG_ROUTE = '/admin/logs';

/** 사용자 목록에 적는 익명 ID 의 글자 수. 앞 8자다.(docs/plan/admin/logs/README.md 「사용자 목록」) */
export const SHORT_ID_LENGTH = 8;

/** 한 번에 늘어놓을 페이지 번호의 개수. 다른 관리 목록과 같다 */
export const PAGING_LENGTH = 5;

/** 값이 없는 칸에 적는 글자와 스크린 리더가 읽을 말.(docs/plan/admin/logs/README.md 「접근성 · 성능 고려」) */
export const EMPTY_VALUE = { TEXT: '—', LABEL: '없음' } as const;

/**
 * 사용자 목록의 주소. 페이지는 주소에 남긴다.
 * 1페이지는 처음 값이라 적지 않는다. 방명록 관리와 같은 방식이다
 */
export function toListHref(page = 1): string {
    return page > 1 ? `${VISIT_LOG_ROUTE}?page=${page}` : VISIT_LOG_ROUTE;
}

/**
 * 사용자 상세의 주소. 1페이지가 가장 오래된 기록이다
 * @param visitorId - 익명 ID 전체
 */
export function toDetailHref(visitorId: string, page = 1): string {
    const href = `${VISIT_LOG_ROUTE}/${encodeURIComponent(visitorId)}`;
    return page > 1 ? `${href}?page=${page}` : href;
}

/** 문구.(docs/plan/admin/logs/README.md 「화면 문구」) */
export const VISIT_LOG_MESSAGE = {
    LIST_TITLE: '로그',
    LIST_DESCRIPTION: '방문자가 본 화면과 머문 시간을 사용자별로 확인한다',
    LIMIT_EXCEEDED: `오늘 방문 기록이 하루 상한 ${VISIT_LIMIT.LOGS_PER_DAY.toLocaleString('ko-KR')}건을 넘어 일부가 쌓이지 않았습니다.`,
    LIST_EMPTY: '방문 기록이 없습니다.',
    NEW_VISITOR: '신규 방문자',
    DETAIL_TITLE: '사용자 상세',
    DETAIL_DESCRIPTION: '이 사용자가 본 화면을 오래된 것부터 보여 준다',
    DETAIL_EMPTY: '이 사용자의 방문 기록이 없습니다.',
    BACK_TO_LIST: '목록',
    LOAD_FAILED_TITLE: '방문 기록을 불러오지 못했습니다',
    LOAD_FAILED_DESCRIPTION: '잠시 뒤에 다시 시도해 주세요.',
    RETRY: '다시 시도',
} as const;
