import { koreanOnly } from '@/shared/util/translation';

/** 소개 내용의 섹션. 값은 Firestore 의 about 컬렉션에 있는 문서 이름이다 */
export const ABOUT_SECTION = {
    INTRO: 'intro',
    PRINCIPLES: 'principles',
    SKILL_GROUPS: 'skillGroups',
    HOME: 'home',
} as const;
export type AboutSection = (typeof ABOUT_SECTION)[keyof typeof ABOUT_SECTION];

/** 소개 내용을 두는 Firestore 컬렉션 */
export const ABOUT_COLLECTION = 'about';

/** 소개 내용의 캐시 태그. 저장하면 이 태그의 캐시를 지운다 */
export const ABOUT_CACHE_TAG = 'about';

/** 개수가 고정인 목록. 소개 기획이 정했다.(docs/plan/admin/about/README.md 「소개 내용」) */
export const ABOUT_COUNT = {
    PRINCIPLES: 4,
    SKILL_GROUPS: 8,
    STATS: 3,
    /** 성장 경로의 최소 개수 */
    GROWTH_PATH_MIN: 2,
} as const;

/**
 * 항목이 규칙에 맞지 않을 때의 오류 문구. 섹션의 스키마가 낸다. 폼은 이 문구를 그대로 그린다.
 * 초안이다.(docs/plan/admin/about/README.md 검토 필요 사항의 「문구」)
 */
export const ABOUT_FIELD_ERROR = {
    LINE: '소개 문단을 입력해 주세요.',
    PRINCIPLE_TITLE: '제목을 입력해 주세요.',
    PRINCIPLE_DESCRIPTION: '설명을 입력해 주세요.',
    SKILL_NAME: '이름을 입력해 주세요.',
    SKILL_USAGE: '내용을 입력해 주세요.',
    STAT_VALUE: '숫자만 입력해 주세요.',
    STAT_LABEL: '문구를 입력해 주세요.',
} as const;

/**
 * 섹션마다 번역하는 항목의 경로. 여기에 없는 값은 번역본에서도 원문 그대로다.
 * 숫자(home 의 stats.value)는 옮기지 않는다.(2026-12-31 사용자 결정, src/shared/util/translation.ts)
 * 기술 이름(skillGroups 의 items.items)은 한글이 있는 것만 보낸다. 제품 · 라이브러리 이름은 AI 에 가지 않아 원문 그대로다.
 * (2027-01-01 사용자 결정, src/shared/util/translation.ts 의 koreanOnly)
 */
export const ABOUT_TRANSLATION_PATHS: Record<AboutSection, readonly string[]> = {
    intro: ['lines', 'growthPath', 'growthPathNote'],
    principles: ['items.title', 'items.description'],
    skillGroups: ['items.name', koreanOnly('items.items'), 'items.usage'],
    home: ['lines', 'stats.suffix', 'stats.label'],
};

/** 번역하는 AI 에 알리는 설명. 그 섹션의 글이 화면의 어디에 보이는지 적는다 */
export const ABOUT_TRANSLATION_CONTEXT: Record<AboutSection, string> = {
    intro: 'The intro of the About page. "lines" are the paragraphs introducing the developer, "growthPath" is a short chain of career steps shown as chips, and "growthPathNote" is one line under that chain.',
    principles:
        'The "How I work" section of the About page. Each item is a working principle with a short title and a description of a few sentences.',
    skillGroups:
        'The skills section of the About page. Each item is a group of technologies: "name" is the short group heading, "items" are the chips under it and "usage" is one sentence on how the developer uses them. Only the chips written in Korean are given; translate each as a short noun phrase and keep any product name inside it as written.',
    home: 'The About section of the home page. "lines" are short paragraphs introducing the developer and "stats.label" are short labels under large numbers (for example years of experience).',
};
