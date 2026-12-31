import type { LocaleMessages } from '@/config/locale';

const ko = {
    /** 종류마다의 기본 제목. 문구는 Kozipsa 의 ConfirmDialog 그대로다 */
    title: {
        success: '성공',
        error: '오류',
        warning: '경고',
        info: '안내',
        delete: '삭제 하시겠습니까?',
        question: '질문',
    },
    confirm: '확인',
};

const en: typeof ko = {
    title: {
        success: 'Success',
        error: 'Error',
        warning: 'Warning',
        info: 'Notice',
        delete: 'Delete this?',
        question: 'Question',
    },
    confirm: 'OK',
};

const ja: typeof ko = {
    title: {
        success: '成功',
        error: 'エラー',
        warning: '警告',
        info: 'お知らせ',
        delete: '削除しますか？',
        question: '確認',
    },
    confirm: 'OK',
};

const zh: typeof ko = {
    title: {
        success: '成功',
        error: '错误',
        warning: '警告',
        info: '提示',
        delete: '要删除吗？',
        question: '确认',
    },
    confirm: '确定',
};

/** 확인 창의 문구. 제목과 버튼의 문구를 넘기지 않았을 때 쓴다 */
export const CONFIRM_DIALOG_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
