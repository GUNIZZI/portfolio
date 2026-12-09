/** 글을 두는 Firestore 컬렉션. 글 1건이 문서 1개다 */
export const POST_COLLECTION = 'posts';

/** 글의 캐시 태그. 등록하거나 바꾸거나 지우면 이 태그의 캐시를 지운다 */
export const POST_CACHE_TAG = 'posts';

/** 이미지 저장소에서 본문의 이미지를 두는 폴더 */
export const POST_IMAGE_FOLDER = 'posts';

/** 관리 화면의 목록이 한 페이지에 그리는 건수.(docs/plan/admin/posts/README.md 「목록」) */
export const POST_ADMIN_PAGE_SIZE = 20;

/**
 * 항목이 규칙에 맞지 않을 때의 오류 문구. 스키마가 낸다. 폼은 이 문구를 그대로 그리고, 등록 API 는 응답에 담는다.
 * (docs/plan/admin/posts/README.md 「화면 문구」)
 */
export const POST_FIELD_ERROR = {
    TITLE: '제목을 입력해 주세요.',
    SUMMARY: '요약을 입력해 주세요.',
    SOURCE: '출처를 입력해 주세요.',
    BODY: '본문을 입력해 주세요.',
} as const;

/** 등록 API 가 요청을 받지 않을 때 응답에 담는 문구.(docs/plan/admin/posts/README.md 「등록 API」) */
export const POST_API_ERROR = {
    UNAUTHORIZED: '등록 토큰이 없거나 맞지 않습니다.',
    INVALID_JSON: '요청의 본문이 JSON 이 아닙니다.',
} as const;
