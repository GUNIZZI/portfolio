import type { LocaleMessages } from '@/config/locale';

const ko = {
    /** 문구를 넘기지 않았을 때 쓴다 */
    failed: '이 부분을 불러오지 못했어요.',
    retry: '다시 시도',
};

const en: typeof ko = {
    failed: 'This section failed to load.',
    retry: 'Try again',
};

const ja: typeof ko = {
    failed: 'この部分を読み込めませんでした。',
    retry: '再試行',
};

const zh: typeof ko = {
    failed: '这个区块加载失败。',
    retry: '重试',
};

/** 에러 칸의 문구 */
export const ERROR_BOUNDARY_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
