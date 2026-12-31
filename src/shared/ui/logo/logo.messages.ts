import type { LocaleMessages } from '@/config/locale';

const ko = {
    /** 로고 링크의 이름 */
    home: (name: string) => `${name} 홈으로`,
};

const en: typeof ko = {
    home: (name: string) => `${name} home`,
};

const ja: typeof ko = {
    home: (name: string) => `${name} ホームへ`,
};

const zh: typeof ko = {
    home: (name: string) => `${name} 首页`,
};

/** 로고의 문구 */
export const LOGO_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
