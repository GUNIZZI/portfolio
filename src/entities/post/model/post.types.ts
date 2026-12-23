import type { PostContentType, PostDraftType, PostType } from './post.schemas';

/** 저장소에서 읽은 글 한 건 */
export interface PostResponse extends PostType {
    /** 저장소가 발급한 문서 id. 상세 주소에 쓴다 */
    id: string;
    /** 등록한 시각(ISO 8601). 기록이 없으면 null */
    createdAt: string | null;
    /** 마지막으로 바꾼 시각(ISO 8601). 기록이 없으면 null */
    updatedAt: string | null;
}

/** 블로그의 목록이 그리는 글 한 건 */
export interface PostData {
    id: string;
    title: string;
    summary: string;
    /** 출처. 이슈가 나온 프로젝트의 이름 */
    source: string;
    tags: string[];
    /** 상세 주소. `/blog/<id>` */
    href: string;
    /** 작성일. `2026.12.08` 형식이고, 기록이 없으면 null */
    dateText: string | null;
    /** 작성 시각(ISO 8601). time 요소의 dateTime 에 적는다. 기록이 없으면 null */
    dateTime: string | null;
}

/** 상세 아래에서 옆 글로 가는 링크 */
export interface PostNeighborData {
    title: string;
    href: string;
}

/** 블로그의 상세가 그리는 글 한 건 */
export interface PostDetailData extends PostData {
    /** 본문 HTML. 저장할 때 정제한 값이다 */
    body: string;
    /** 목록에서 앞에 있는 글. 첫 글이면 null */
    prev: PostNeighborData | null;
    /** 목록에서 뒤에 있는 글. 마지막 글이면 null */
    next: PostNeighborData | null;
}

/** 관리 화면의 탭. 숨긴 글 · 공개한 글 · 전체 */
export const POST_STATUS_FILTER = {
    HIDDEN: 'hidden',
    PUBLIC: 'public',
    ALL: 'all',
} as const;
export type PostStatusFilter = (typeof POST_STATUS_FILTER)[keyof typeof POST_STATUS_FILTER];

/** 관리 화면의 글 목록이 그리는 한 줄 */
export interface PostRowData {
    id: string;
    title: string;
    source: string;
    tags: string[];
    isPublished: boolean;
    /** 홈의 기술 글에 보이는가. 숨긴 글은 언제나 거짓이다 */
    isFeatured: boolean;
    /** 작성 일시. 2026.12.08 (10:12) 형식이고, 기록이 없으면 null */
    createdAtText: string | null;
}

/** 관리 화면의 글 목록 한 페이지 */
export interface PostAdminPageData {
    rows: PostRowData[];
    /** 고른 탭의 전체 건수 */
    totalElements: number;
    /** 그린 페이지 번호. 1부터 센다 */
    page: number;
    /** 탭마다의 건수 */
    counts: Record<PostStatusFilter, number>;
    /** 홈에 보이는 글의 건수. 탭과 상관없이 전체에서 센다 */
    featuredCount: number;
}

/** 관리 화면의 글 수정 폼이 그리는 한 건 */
export interface PostEditorData {
    id: string;
    content: PostContentType;
    /** 작성 일시. 2026.12.08 (10:12) 형식이고, 기록이 없으면 null */
    createdAtText: string | null;
}

export const POST_SAVE_STATUS = {
    SAVED: 'SAVED',
    /** 규칙에 맞지 않아 저장하지 않았다 */
    INVALID: 'INVALID',
    /** 고치거나 지울 글이 저장소에 없다 */
    NOT_FOUND: 'NOT_FOUND',
    /** 저장소에 쓰지 못했다 */
    FAILED: 'FAILED',
} as const;
export type PostSaveStatus = (typeof POST_SAVE_STATUS)[keyof typeof POST_SAVE_STATUS];

/** 등록 API 가 글 1건을 받은 결과 */
export type PostCreateResult =
    | {
          status: typeof POST_SAVE_STATUS.SAVED;
          /** 저장소가 발급한 글의 id */
          id: string;
      }
    | {
          status: typeof POST_SAVE_STATUS.INVALID;
          /** 규칙에 맞지 않은 첫 항목의 오류 문구 */
          message: string;
      };

/**
 * 조회 API 가 내주는 글 1건. 수정 API 가 받는 5개 항목에 id 와 공개 여부가 붙는다.
 * 작성 스킬이 고치기 전에 지금의 내용을 읽는다
 */
export interface PostDraftData extends PostDraftType {
    id: string;
    /** 공개 화면에 보이는가. 수정 API 로는 바꿀 수 없다 */
    published: boolean;
}

/** 수정 API 가 글 1건을 받은 결과 */
export type PostUpdateResult =
    | { status: typeof POST_SAVE_STATUS.SAVED }
    | {
          status: typeof POST_SAVE_STATUS.INVALID;
          /** 규칙에 맞지 않은 첫 항목의 오류 문구 */
          message: string;
      }
    | { status: typeof POST_SAVE_STATUS.NOT_FOUND };

/**
 * 좋아요 액션이 글 1건의 수를 바꾼 결과. 화면은 SAVED 일 때만 누른 표시를 바꾸고 돌려받은 수를 적는다.
 * (docs/plan/blog/README.md 「좋아요」)
 */
export type PostLikeResult =
    | {
          status: typeof POST_SAVE_STATUS.SAVED;
          /** 바뀐 뒤의 좋아요 수 */
          count: number;
      }
    /** 글의 id 나 올릴지 내릴지의 값이 모양에 맞지 않는다 */
    | { status: typeof POST_SAVE_STATUS.INVALID }
    /** 없는 글이거나 숨긴 글이다. 수를 바꾸지 않았다 */
    | { status: typeof POST_SAVE_STATUS.NOT_FOUND }
    | { status: typeof POST_SAVE_STATUS.FAILED };

/** 등록 API 가 이미지 1장을 받은 결과 */
export type PostImageUploadResult =
    | {
          status: typeof POST_SAVE_STATUS.SAVED;
          /** 올린 파일의 주소. 본문의 img 에 적는다 */
          src: string;
      }
    | {
          status: typeof POST_SAVE_STATUS.INVALID;
          /** 받지 않은 이유의 문구 */
          message: string;
      };
