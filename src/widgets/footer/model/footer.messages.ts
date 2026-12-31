import type { LocaleMessages } from '@/config/locale';

const ko = {
    /** 메뉴 묶음의 이름 */
    nav: '하단 메뉴',
    /** 외부 링크의 이름. icon 의 이름으로 찾는다 (src/config/site.ts 의 SOCIAL_LINKS) */
    social: { github: 'GitHub', mail: '이메일' },
    /** 새 탭에서 여는 링크의 이름 */
    newTab: (label: string) => `${label} (새 탭)`,
};

const en: typeof ko = {
    nav: 'Footer menu',
    social: { github: 'GitHub', mail: 'Email' },
    newTab: (label: string) => `${label} (opens in a new tab)`,
};

const ja: typeof ko = {
    nav: 'フッターメニュー',
    social: { github: 'GitHub', mail: 'メール' },
    newTab: (label: string) => `${label}（新しいタブ）`,
};

const zh: typeof ko = {
    nav: '页脚菜单',
    social: { github: 'GitHub', mail: '邮箱' },
    newTab: (label: string) => `${label}（在新标签页打开）`,
};

/** 푸터의 문구 */
export const FOOTER_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
