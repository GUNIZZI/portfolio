import type { LocaleMessages } from '@/config/locale';

const ko = {
    /** 닫기 버튼의 이름. 아이콘만 있어 aria-label 과 title 로 적는다 */
    close: '닫기',
};

const en: typeof ko = {
    close: 'Close',
};

const ja: typeof ko = {
    close: '閉じる',
};

const zh: typeof ko = {
    close: '关闭',
};

/** 모달의 문구 */
export const DIALOG_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
