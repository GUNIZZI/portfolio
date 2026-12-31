import type { LocaleMessages } from '@/config/locale';

const ko = {
    /**
     * 제목 옆의 한 줄. 가운데 말만 강조색으로 그려 셋으로 나눠 적는다.
     * 한국어 화면에서도 영어로 적고, 일본어 · 중국어 화면에서만 옮긴다.(2027-01-01 사용자 결정)
     */
    subtitle: { before: 'Tools I ', accent: 'work with', after: '' },
};

const en: typeof ko = {
    subtitle: { before: 'Tools I ', accent: 'work with', after: '' },
};

const ja: typeof ko = {
    subtitle: { before: '私が', accent: '使っている', after: 'ツール' },
};

const zh: typeof ko = {
    subtitle: { before: '我', accent: '常用的', after: '工具' },
};

/** 홈의 기술 섹션 문구 */
export const SKILLS_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
