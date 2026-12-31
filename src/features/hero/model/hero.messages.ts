import type { LocaleMessages } from '@/config/locale';

const ko = {
    /** 캐릭터 그림의 대체 텍스트 */
    visualAlt: '노트북 앞에서 윙크하며 엄지를 치켜든 안경 쓴 개발자 캐릭터 일러스트',
};

const en: typeof ko = {
    visualAlt:
        'Illustration of a developer character in glasses winking and giving a thumbs up in front of a laptop',
};

const ja: typeof ko = {
    visualAlt:
        'ノートパソコンの前でウインクしながら親指を立てる、眼鏡をかけた開発者キャラクターのイラスト',
};

const zh: typeof ko = {
    visualAlt: '戴眼镜的开发者角色在笔记本电脑前眨着一只眼睛、竖起大拇指的插画',
};

/** 히어로의 문구. 소개 문구는 사이트 정보에 있다 (src/config/site.ts 의 SITE_MESSAGES) */
export const HERO_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
