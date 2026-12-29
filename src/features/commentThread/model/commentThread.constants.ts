import { COMMENT_RATE } from '@/entities/comment/model/comment.constants';
import {
    COMMENT_REMOVED,
    COMMENT_SUBMIT_REASON,
    COMMENT_SUBMIT_STATUS,
} from '@/entities/comment/model/comment.types';

/** 화면 문구. 글 상세 · 작업 상세와 같은 합니다체다.(docs/plan/comment/README.md 「화면 문구」) */
export const THREAD_MESSAGE = {
    TITLE: '댓글',
    NAME_PLACEHOLDER: '이름',
    PASSWORD_PLACEHOLDER: '비밀번호',
    MESSAGE_PLACEHOLDER: '댓글을 남겨 주세요',
    NOTICE: 'AI가 내용을 확인한 뒤 댓글이 공개됩니다. 댓글을 삭제할 때는 비밀번호가 필요합니다.',
    SUBMIT: '등록',
    REPLY: '답글',
    DELETE: '삭제',
    REPORT: '신고',
    CANCEL: '취소',
    CLOSE: '닫기',
    EMPTY: '아직 댓글이 없습니다.',
    LOAD_FAILED: '댓글을 불러오지 못했습니다.',
    RETRY: '다시 시도',
    PUBLISHED: '댓글을 남겼습니다.',
    HELD: '관리자가 확인한 뒤에 공개됩니다.',
    RATE_LIMITED: '잠시 뒤에 다시 남겨 주세요.',
    REJECTED: '남길 수 없는 내용이 있습니다. 고친 뒤에 다시 남겨 주세요.',
    FAILED: '댓글을 남기지 못했습니다. 다시 시도해 주세요.',
    DELETE_TITLE: '댓글을 삭제할까요?',
    DELETE_DESCRIPTION: '남길 때 적은 비밀번호를 입력해 주세요.',
    DELETE_WRONG_PASSWORD: '비밀번호가 맞지 않습니다.',
    DELETE_NOT_FOUND: '이미 삭제된 댓글입니다.',
    DELETE_FAILED: '댓글을 삭제하지 못했습니다. 다시 시도해 주세요.',
    DELETED: '댓글을 삭제했습니다.',
    REPORT_TITLE: '이 댓글을 신고할까요?',
    REPORT_DESCRIPTION: '신고가 쌓이면 댓글을 숨깁니다.',
    REPORTED: '신고했습니다.',
    REPORT_FAILED: '신고하지 못했습니다. 다시 시도해 주세요.',
} as const;

/** 곳만 남은 댓글의 자리에 적는 문구.(docs/plan/comment/README.md 요구사항 8) */
export const REMOVED_MESSAGE = {
    [COMMENT_REMOVED.DELETED]: '삭제된 댓글입니다.',
    [COMMENT_REMOVED.HIDDEN]: '관리자가 숨긴 댓글입니다.',
} as const;

/** 이유를 받지 못했을 때 폼 아래에 적는 문구 */
export const REJECT_MESSAGE = {
    [COMMENT_SUBMIT_STATUS.RATE_LIMITED]: THREAD_MESSAGE.RATE_LIMITED,
    [COMMENT_SUBMIT_STATUS.REJECTED]: THREAD_MESSAGE.REJECTED,
    [COMMENT_SUBMIT_STATUS.FAILED]: THREAD_MESSAGE.FAILED,
} as const;

/**
 * 댓글을 받지 않은 이유마다의 문구. 방명록의 이유를 합니다체로 옮겼다.(docs/plan/comment/README.md P-02)
 * @param waitMinutes - 다시 남길 수 있을 때까지 남은 시간(분)
 */
export const REJECT_REASON_MESSAGE = {
    [COMMENT_SUBMIT_REASON.TOO_SOON]: (waitMinutes: number) =>
        `방금 댓글을 남겼습니다. ${waitMinutes}분 뒤에 다시 남길 수 있습니다.`,
    [COMMENT_SUBMIT_REASON.DAILY_LIMIT]: () =>
        `댓글은 하루에 ${COMMENT_RATE.POSTS_PER_DAY}번까지 남길 수 있습니다. 내일 다시 남겨 주세요.`,
    [COMMENT_SUBMIT_REASON.DUPLICATE]: () =>
        '이미 같은 내용의 댓글을 남겼습니다. 내용을 바꿔 주세요.',
    [COMMENT_SUBMIT_REASON.TOO_MANY_TRIES]: (waitMinutes: number) =>
        `짧은 시간에 여러 번 시도했습니다. ${waitMinutes}분 뒤에 다시 남겨 주세요.`,
    [COMMENT_SUBMIT_REASON.TOTAL_LIMIT]: () =>
        '오늘은 댓글을 더 받지 못합니다. 내일 다시 남겨 주세요.',
    [COMMENT_SUBMIT_REASON.CONTACT]: () =>
        '링크 · 전화번호 · 메일 주소는 남길 수 없습니다. 지우고 다시 남겨 주세요.',
    [COMMENT_SUBMIT_REASON.BANNED_WORD]: () =>
        '쓸 수 없는 말이 들어 있습니다. 고친 뒤에 다시 남겨 주세요.',
    [COMMENT_SUBMIT_REASON.AI]: () =>
        'AI 검토 결과 이 댓글은 공개할 수 없습니다. 내용을 수정한 뒤 다시 남겨 주세요.',
    [COMMENT_SUBMIT_REASON.PARENT_GONE]: () => '답글을 달려는 댓글을 찾을 수 없습니다.',
} as const;

/** 금칙어로 받지 않았을 때, 걸린 낱말을 알리는 문구.(2026-12-29 사용자 결정) */
export function toBannedWordMessage(word: string): string {
    return `사용할 수 없는 단어(${word})가 있습니다. 수정한 뒤에 다시 남겨 주세요.`;
}

/** 비밀번호를 여러 번 틀렸을 때의 문구 */
export function toDeleteWaitMessage(waitMinutes: number): string {
    return `비밀번호를 여러 번 틀렸습니다. ${waitMinutes}분 뒤에 다시 시도해 주세요.`;
}
