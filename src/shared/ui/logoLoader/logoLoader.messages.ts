import type { LocaleMessages } from '@/config/locale';

const ko = {
    /** 보조 기술이 읽는 말. 이름을 넘기지 않았을 때 쓴다 */
    loading: '불러오는 중',
};

const en: typeof ko = {
    loading: 'Loading',
};

const ja: typeof ko = {
    loading: '読み込み中',
};

const zh: typeof ko = {
    loading: '加载中',
};

/** 로더의 문구 */
export const LOGO_LOADER_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
