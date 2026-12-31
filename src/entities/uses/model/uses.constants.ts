/** 도구를 나눈 묶음. 값은 페이지의 섹션 id 와 같다.(docs/plan/uses/README.md 「데이터」) */
export const USE_GROUP_KEY = {
    GEAR: 'gear',
    APPS: 'apps',
    AI: 'ai',
    INFRA: 'infra',
} as const;
export type UseGroupKey = (typeof USE_GROUP_KEY)[keyof typeof USE_GROUP_KEY];
