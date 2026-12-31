import type { LocaleMessages } from '@/config/locale';

import { COMMENT_LIMIT } from './comment.constants';

const ko = {
    /**
     * 항목이 규칙에 맞지 않을 때의 오류 문구. 댓글의 스키마가 낸다. 폼은 이 문구를 그대로 그린다.
     * 글 상세와 작업 상세의 다른 문구와 같은 합니다체로 적는다.(docs/plan/comment/README.md 「화면 문구」)
     */
    fieldError: {
        nameRequired: '이름을 적어 주세요.',
        nameMax: `이름은 ${COMMENT_LIMIT.NAME_MAX}자까지 적을 수 있습니다.`,
        passwordMin: `비밀번호는 ${COMMENT_LIMIT.PASSWORD_MIN}자 이상 적어 주세요.`,
        passwordMax: `비밀번호는 ${COMMENT_LIMIT.PASSWORD_MAX}자까지 적을 수 있습니다.`,
        messageRequired: '댓글을 적어 주세요.',
        messageMax: `댓글은 ${COMMENT_LIMIT.MESSAGE_MAX}자까지 적을 수 있습니다.`,
    },
    /** 관리자가 단 답글에 붙는 표시.(docs/plan/comment/README.md 요구사항 11) */
    adminLabel: '작성자',
};

/** 댓글의 오류 문구 묶음. 스키마를 만들 때 넘긴다 (comment.schemas.ts 의 createCommentInputSchema) */
export type CommentFieldError = (typeof ko)['fieldError'];

const en: typeof ko = {
    fieldError: {
        nameRequired: 'Please enter your name.',
        nameMax: `Names can be up to ${COMMENT_LIMIT.NAME_MAX} characters.`,
        passwordMin: `Passwords need at least ${COMMENT_LIMIT.PASSWORD_MIN} characters.`,
        passwordMax: `Passwords can be up to ${COMMENT_LIMIT.PASSWORD_MAX} characters.`,
        messageRequired: 'Please write a comment.',
        messageMax: `Comments can be up to ${COMMENT_LIMIT.MESSAGE_MAX} characters.`,
    },
    adminLabel: 'Author',
};

const ja: typeof ko = {
    fieldError: {
        nameRequired: '名前を入力してください。',
        nameMax: `名前は${COMMENT_LIMIT.NAME_MAX}文字まで入力できます。`,
        passwordMin: `パスワードは${COMMENT_LIMIT.PASSWORD_MIN}文字以上で入力してください。`,
        passwordMax: `パスワードは${COMMENT_LIMIT.PASSWORD_MAX}文字まで入力できます。`,
        messageRequired: 'コメントを入力してください。',
        messageMax: `コメントは${COMMENT_LIMIT.MESSAGE_MAX}文字まで入力できます。`,
    },
    adminLabel: '投稿者',
};

const zh: typeof ko = {
    fieldError: {
        nameRequired: '请输入名字。',
        nameMax: `名字最多 ${COMMENT_LIMIT.NAME_MAX} 个字。`,
        passwordMin: `密码至少需要 ${COMMENT_LIMIT.PASSWORD_MIN} 个字符。`,
        passwordMax: `密码最多 ${COMMENT_LIMIT.PASSWORD_MAX} 个字符。`,
        messageRequired: '请输入评论内容。',
        messageMax: `评论最多 ${COMMENT_LIMIT.MESSAGE_MAX} 个字。`,
    },
    adminLabel: '作者',
};

/** 댓글을 화면에 그릴 때 붙이는 문구 */
export const COMMENT_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
