import type { LocaleMessages } from '@/config/locale';

import { GUESTBOOK_LIMIT } from './guestbook.constants';

const ko = {
    /**
     * 항목이 규칙에 맞지 않을 때의 오류 문구. 낙서의 스키마가 낸다. 폼은 이 문구를 그대로 그린다.
     * 공개 화면이라 해요체로 적는다.(docs/plan/guestbook/README.md 「화면 문구」)
     */
    fieldError: {
        nameRequired: '이름을 적어 주세요',
        nameMax: `이름은 ${GUESTBOOK_LIMIT.NAME_MAX}자까지 적을 수 있어요`,
        messageRequired: '남길 말을 적어 주세요',
        messageMax: `남길 말은 ${GUESTBOOK_LIMIT.MESSAGE_MAX}자까지 적을 수 있어요`,
    },
};

/** 낙서의 오류 문구 묶음. 스키마를 만들 때 넘긴다 (guestbook.schemas.ts 의 createGuestbookInputSchema) */
export type GuestbookFieldError = (typeof ko)['fieldError'];

const en: typeof ko = {
    fieldError: {
        nameRequired: 'Please enter your name',
        nameMax: `Names can be up to ${GUESTBOOK_LIMIT.NAME_MAX} characters`,
        messageRequired: 'Please write a message',
        messageMax: `Messages can be up to ${GUESTBOOK_LIMIT.MESSAGE_MAX} characters`,
    },
};

const ja: typeof ko = {
    fieldError: {
        nameRequired: '名前を入力してください',
        nameMax: `名前は${GUESTBOOK_LIMIT.NAME_MAX}文字まで入力できます`,
        messageRequired: 'メッセージを入力してください',
        messageMax: `メッセージは${GUESTBOOK_LIMIT.MESSAGE_MAX}文字まで入力できます`,
    },
};

const zh: typeof ko = {
    fieldError: {
        nameRequired: '请输入名字',
        nameMax: `名字最多 ${GUESTBOOK_LIMIT.NAME_MAX} 个字`,
        messageRequired: '请输入留言内容',
        messageMax: `留言最多 ${GUESTBOOK_LIMIT.MESSAGE_MAX} 个字`,
    },
};

/** 방명록을 화면에 그릴 때 붙이는 문구 */
export const GUESTBOOK_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
