import type { LocaleMessages } from '@/config/locale';

const ko = {
    /** 메뉴 묶음의 이름. 넓은 화면의 메뉴와 좁은 화면의 패널이 함께 쓴다 */
    nav: '주 메뉴',
    /** 관리 화면으로 가는 자물쇠 버튼의 이름 */
    admin: '관리 화면 (새 탭)',
    menuOpen: '메뉴 열기',
    menuClose: '메뉴 닫기',
    /** 언어 버튼의 이름 */
    locale: '언어 바꾸기',
};

const en: typeof ko = {
    nav: 'Main menu',
    admin: 'Admin (opens in a new tab)',
    menuOpen: 'Open menu',
    menuClose: 'Close menu',
    locale: 'Change language',
};

const ja: typeof ko = {
    nav: 'メインメニュー',
    admin: '管理画面（新しいタブ）',
    menuOpen: 'メニューを開く',
    menuClose: 'メニューを閉じる',
    locale: '言語を変更',
};

const zh: typeof ko = {
    nav: '主菜单',
    admin: '管理（在新标签页打开）',
    menuOpen: '打开菜单',
    menuClose: '关闭菜单',
    locale: '切换语言',
};

/** 헤더의 문구. 메뉴의 이름은 영어 그대로라 여기에 없다 (src/config/nav.ts) */
export const HEADER_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
