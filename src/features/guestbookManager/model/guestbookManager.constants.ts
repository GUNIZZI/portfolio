import {
    GUESTBOOK_STATUS,
    type GuestbookStatus,
} from '@/entities/guestbook/model/guestbook.constants';
import type { GuestbookStatusFilter } from '@/entities/guestbook/model/guestbook.types';

/** 방명록 관리 화면의 주소 */
export const GUESTBOOK_MANAGER_ROUTE = '/admin/guestbook';

/** 처음 탭. 관리자가 확인할 낙서가 보류에 있다.(docs/plan/admin/guestbook/README.md 「상태로 걸러 보기」) */
const DEFAULT_FILTER: GuestbookStatusFilter = GUESTBOOK_STATUS.HELD;

/** 탭의 순서와 이름 */
export const STATUS_TABS: readonly { filter: GuestbookStatusFilter; label: string }[] = [
    { filter: GUESTBOOK_STATUS.HELD, label: '보류' },
    { filter: GUESTBOOK_STATUS.HIDDEN, label: '숨김' },
    { filter: GUESTBOOK_STATUS.PUBLIC, label: '공개' },
    { filter: 'all', label: '전체' },
];

/** 상태의 이름. 색만으로 구분하지 않게 글자로 적는다 */
export const STATUS_LABEL: Record<GuestbookStatus, string> = {
    [GUESTBOOK_STATUS.HELD]: '보류',
    [GUESTBOOK_STATUS.HIDDEN]: '숨김',
    [GUESTBOOK_STATUS.PUBLIC]: '공개',
};

/**
 * 탭과 페이지를 고른 목록의 주소. 고른 값은 주소에 남긴다.
 * 보류와 1페이지는 처음 값이라 적지 않는다. 대시보드의 기간과 같은 방식이다
 */
export function toListHref(filter: GuestbookStatusFilter, page = 1): string {
    const params = new URLSearchParams();
    if (filter !== DEFAULT_FILTER) {
        params.set('status', filter);
    }
    if (page > 1) {
        params.set('page', String(page));
    }
    const query = params.toString();
    return query ? `${GUESTBOOK_MANAGER_ROUTE}?${query}` : GUESTBOOK_MANAGER_ROUTE;
}

/** 문구.(docs/plan/admin/guestbook/README.md 「화면 문구」) */
export const MANAGER_MESSAGE = {
    PUBLISHED: '낙서를 공개했습니다',
    HIDDEN: '낙서를 숨겼습니다',
    DELETED: '낙서를 삭제했습니다',
    FAILED: '바꾸지 못했습니다. 다시 시도해 주세요',
    NOT_FOUND: '낙서를 찾을 수 없습니다. 목록을 다시 확인해 주세요.',
    EMPTY: '낙서가 없습니다.',
    LOAD_FAILED_TITLE: '낙서를 불러오지 못했습니다',
    LOAD_FAILED_DESCRIPTION: '잠시 뒤에 다시 시도해 주세요.',
    DELETE_TITLE: '낙서를 삭제할까요?',
    DELETE_DESCRIPTION: '이 낙서를 지웁니다. 되돌릴 수 없습니다.',
} as const;
