/** 글을 두는 Firestore 컬렉션. 글 1건이 문서 1개다 */
export const POST_COLLECTION = 'posts';

/** 글의 캐시 태그. 등록하거나 바꾸거나 지우면 이 태그의 캐시를 지운다 */
export const POST_CACHE_TAG = 'posts';

/**
 * 좋아요의 수를 두는 Firestore 컬렉션. 문서 1개가 글 1건의 수이고, 문서의 id 는 글의 id 다.
 * 글의 문서에 두지 않는다. 글의 문서를 바꾸면 좋아요 1번에 블로그 전체의 캐시를 지우게 된다.
 * (docs/plan/blog/README.md 「데이터」)
 */
export const POST_LIKE_COLLECTION = 'postLikes';

/**
 * 글 1건의 좋아요 수를 묶는 캐시 태그. 좋아요를 누르거나 글을 지우면 그 글의 태그만 지운다.
 * 댓글이 대상마다 태그를 나눈 것과 같다.(docs/architecture.md 4.7절)
 * @param id - 글의 id
 */
export function toPostLikeCacheTag(id: string): string {
    return `${POST_LIKE_COLLECTION}:${id}`;
}

/**
 * 글 전체의 좋아요 수를 묶는 캐시 태그. 목록 화면이 쓴다. 좋아요를 누르면 그 글의 태그와 함께 지운다.
 * 목록 화면의 댓글 수가 태그를 따로 둔 것과 같다.(docs/plan/blog/README.md 「데이터」)
 */
export const POST_LIKE_COUNT_CACHE_TAG = 'postLikes';

/** 이미지 저장소에서 본문의 이미지를 두는 폴더 */
export const POST_IMAGE_FOLDER = 'posts';

/**
 * 등록 API 로 올리는 이미지의 크기 제한. 4MB.
 * 파일이 서버를 거쳐 서버가 받는 요청 크기(4.5MB)를 넘지 못한다. 관리 화면은 브라우저가 저장소에 바로 올려 5MB 까지 받는다.
 * (docs/plan/admin/posts/README.md 「등록 API」)
 */
export const POST_API_IMAGE_MAX_BYTES = 4 * 1024 * 1024;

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

/**
 * 등록 API 와 조회 · 수정 API 가 요청을 받지 않을 때 응답에 담는 문구.
 * (docs/plan/admin/posts/README.md 「등록 API」 · 「조회 · 수정 API」)
 */
export const POST_API_ERROR = {
    UNAUTHORIZED: '등록 토큰이 없거나 맞지 않습니다.',
    INVALID_JSON: '요청 본문이 JSON 형식이 아닙니다.',
    NOT_FOUND: '글을 찾을 수 없습니다.',
    IMAGE_TYPE: 'PNG · JPG · WebP 파일만 올릴 수 있습니다.',
    IMAGE_SIZE: '4MB 이하의 파일만 올릴 수 있습니다.',
    IMAGE_UPLOAD: '파일을 올리지 못했습니다.',
} as const;
