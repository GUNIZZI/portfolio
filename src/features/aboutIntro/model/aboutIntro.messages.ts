import type { LocaleMessages } from '@/config/locale';

const ko = {
    /** 캐릭터 그림의 대체 텍스트 */
    characterAlt: '엄지를 들고 서 있는 개발자 캐릭터 일러스트',
    /** 성장 경로의 제목 */
    growthPath: '지나온 길',
};

const en: typeof ko = {
    characterAlt: 'Illustration of a developer character standing and giving a thumbs up',
    growthPath: 'The path so far',
};

const ja: typeof ko = {
    characterAlt: '親指を立てて立っている開発者キャラクターのイラスト',
    growthPath: 'これまでの歩み',
};

const zh: typeof ko = {
    characterAlt: '站着竖起大拇指的开发者角色插画',
    growthPath: '一路走来的历程',
};

/** 소개 페이지 첫 화면의 문구. 소개 문단과 성장 경로는 저장소에서 읽는다 */
export const ABOUT_INTRO_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
