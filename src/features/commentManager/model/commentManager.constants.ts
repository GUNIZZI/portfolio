import { COMMENT_STATUS, type CommentStatus } from '@/entities/comment/model/comment.constants';

/** 상태의 이름. 색만으로 구분하지 않게 글자로 적는다 */
export const STATUS_LABEL: Record<CommentStatus, string> = {
    [COMMENT_STATUS.PUBLIC]: '공개',
    [COMMENT_STATUS.HELD]: '보류',
    [COMMENT_STATUS.HIDDEN]: '숨김',
};

/** 관리 화면의 댓글 구역이 쓰는 문구.(docs/plan/comment/README.md 「댓글 관리」 · 「화면 문구」) */
export const MANAGER_MESSAGE = {
    TITLE: '댓글',
    EMPTY: '아직 댓글이 없습니다.',
    LOAD_FAILED: '댓글을 불러오지 못했습니다.',
    DELETED_COMMENT: '삭제된 댓글입니다.',
    NEW: '신규 댓글',
    REPLY_PLACEHOLDER: '답글을 남겨 주세요',
    PUBLISHED: '댓글을 공개했습니다.',
    HIDDEN: '댓글을 숨겼습니다.',
    DELETED: '댓글을 삭제했습니다.',
    REPLIED: '답글을 남겼습니다.',
    NOT_FOUND: '댓글을 찾을 수 없습니다.',
    INVALID: '답글을 남기지 못했습니다. 글을 확인해 주세요.',
    FAILED: '저장하지 못했습니다. 다시 시도해 주세요.',
    DELETE_TITLE: '이 댓글을 삭제할까요?',
    DELETE_DESCRIPTION: '삭제하면 되돌릴 수 없습니다.',
} as const;
