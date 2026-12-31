import type { LocaleMessages } from '@/config/locale';

const ko = {
    /** 캐릭터 그림의 대체 텍스트 */
    characterAlt: '윙크하며 엄지를 든 개발자 캐릭터 일러스트',
};

const en: typeof ko = {
    characterAlt: 'Illustration of a developer character winking and giving a thumbs up',
};

const ja: typeof ko = {
    characterAlt: 'ウインクしながら親指を立てる開発者キャラクターのイラスト',
};

const zh: typeof ko = {
    characterAlt: '眨着一只眼睛、竖起大拇指的开发者角色插画',
};

/** 홈의 소개 섹션 문구. 소개 문단과 숫자는 저장소에서 읽는다 */
export const ABOUT_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
