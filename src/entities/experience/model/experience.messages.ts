import type { LocaleMessages } from '@/config/locale';

const ko = {
    /** 재직 중인 회사의 기간 끝 */
    current: '현재',
    /** 프로젝트 수 */
    count: (count: number) => `${count}개`,
    /** 목록에 적은 것보다 실제 수가 많을 때의 프로젝트 수 */
    countOver: (count: number) => `${count}개+`,
};

const en: typeof ko = {
    current: 'Present',
    count: (count: number) => (count === 1 ? '1 project' : `${count} projects`),
    countOver: (count: number) => `${count}+ projects`,
};

const ja: typeof ko = {
    current: '現在',
    count: (count: number) => `${count}件`,
    countOver: (count: number) => `${count}件以上`,
};

const zh: typeof ko = {
    current: '至今',
    count: (count: number) => `${count} 个项目`,
    countOver: (count: number) => `${count}+ 个项目`,
};

/** 경력을 화면에 그릴 때 붙이는 문구 */
export const EXPERIENCE_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
