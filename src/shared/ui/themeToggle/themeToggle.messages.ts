import type { LocaleMessages } from '@/config/locale';

const ko = {
    /** 버튼의 이름. 아이콘만 있어 aria-label 과 title 로 적는다 */
    toggle: '테마 바꾸기',
};

const en: typeof ko = {
    toggle: 'Switch theme',
};

const ja: typeof ko = {
    toggle: 'テーマを切り替える',
};

const zh: typeof ko = {
    toggle: '切换主题',
};

/** 테마 버튼의 문구 */
export const THEME_TOGGLE_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
