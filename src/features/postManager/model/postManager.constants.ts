import { POST_IMAGE_FOLDER } from '@/entities/post/model/post.constants';
import { POST_STATUS_FILTER, type PostStatusFilter } from '@/entities/post/model/post.types';

/** 블로그 관리 화면의 주소 */
export const POST_MANAGER_ROUTE = '/admin/posts';

/** 글 등록 화면의 주소 */
export const POST_NEW_ROUTE = `${POST_MANAGER_ROUTE}/new`;

/** 본문의 이미지를 올릴 곳. 권한을 받는 주소와 저장소의 폴더다.(src/app/admin/api/post-images/route.ts) */
export const IMAGE_UPLOAD_TARGET = {
    uploadUrl: '/admin/api/post-images',
    folder: POST_IMAGE_FOLDER,
} as const;

/** 글 수정 화면의 주소 */
export function toEditHref(id: string): string {
    return `${POST_MANAGER_ROUTE}/${id}`;
}

/** 처음 탭. 새로 등록된 글이 숨김에 있다.(docs/plan/admin/posts/README.md 「상태로 걸러 보기」) */
const DEFAULT_FILTER: PostStatusFilter = POST_STATUS_FILTER.HIDDEN;

/** 탭의 순서와 이름 */
export const STATUS_TABS: readonly { filter: PostStatusFilter; label: string }[] = [
    { filter: POST_STATUS_FILTER.HIDDEN, label: '숨김' },
    { filter: POST_STATUS_FILTER.PUBLIC, label: '공개' },
    { filter: POST_STATUS_FILTER.ALL, label: '전체' },
];

/**
 * 탭과 페이지를 고른 목록의 주소. 고른 값은 주소에 남긴다.
 * 숨김과 1페이지는 처음 값이라 적지 않는다. 방명록 관리와 같은 방식이다
 * @param filter - 고른 탭
 * @param page - 페이지 번호. 1부터 센다
 */
export function toListHref(filter: PostStatusFilter, page = 1): string {
    const params = new URLSearchParams();
    if (filter !== DEFAULT_FILTER) {
        params.set('status', filter);
    }
    if (page > 1) {
        params.set('page', String(page));
    }
    const query = params.toString();
    return query ? `${POST_MANAGER_ROUTE}?${query}` : POST_MANAGER_ROUTE;
}

/** 문구.(docs/plan/admin/posts/README.md 「화면 문구」) */
export const MANAGER_MESSAGE = {
    PUBLISHED: '글을 공개했습니다',
    HIDDEN: '글을 숨겼습니다',
    FEATURED: '글을 홈에 표시했습니다',
    UNFEATURED: '글을 홈에서 숨겼습니다',
    CREATED: '글을 등록했습니다',
    SAVED: '글을 저장했습니다',
    DELETED: '글을 삭제했습니다',
    FAILED: '바꾸지 못했습니다. 다시 시도해 주세요',
    NOT_FOUND: '글을 찾을 수 없습니다. 목록을 다시 확인해 주세요.',
    EMPTY: '글이 없습니다.',
    LOAD_FAILED_TITLE: '글을 불러오지 못했습니다',
    LOAD_FAILED_DESCRIPTION: '잠시 뒤에 다시 시도해 주세요.',
    DELETE_TITLE: '글을 삭제할까요?',
    DELETE_DESCRIPTION: '이 글을 지웁니다. 되돌릴 수 없습니다.',
} as const;
