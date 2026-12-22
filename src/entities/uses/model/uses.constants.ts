import type { UseItemData } from './uses.types';

/** 도구를 나눈 묶음. 값은 페이지의 섹션 id 와 같다.(docs/plan/uses/README.md 「데이터」) */
export const USE_GROUP_KEY = {
    GEAR: 'gear',
    APPS: 'apps',
    AI: 'ai',
    INFRA: 'infra',
} as const;
export type UseGroupKey = (typeof USE_GROUP_KEY)[keyof typeof USE_GROUP_KEY];

/** 머리의 한 줄 소개. 임시 문구다 */
export const USES_SUMMARY = '매일 쓰는 장비와 앱, AI 도구, 인프라를 모았습니다.';

/**
 * 묶음마다의 항목. 적은 순서대로 그린다.
 * 모두 임시 값이다. 한 줄 설명은 초안이다.(docs/plan/uses/README.md 「임시 값」)
 */
export const USE_ITEMS = {
    gear: [
        {
            name: 'MacBook Pro 16 (M3 Pro)',
            kind: '노트북',
            note: '개발과 디자인 작업을 모두 이 한 대로 합니다.',
        },
    ],
    apps: [
        {
            name: 'Visual Studio Code',
            kind: '편집기',
            note: '코드를 읽고 고칠 때 씁니다.',
        },
        { name: 'Terminal', kind: '터미널', note: 'zsh 로 git 과 pnpm 명령을 실행합니다.' },
        {
            name: 'Chrome, Safari, Edge',
            kind: '브라우저',
            note: '개발자 도구로 화면과 성능을 확인합니다.',
        },
    ],
    ai: [
        { name: 'Claude Code', kind: '코딩 에이전트', note: '기능 구현과 문서 작성을 맡깁니다.' },
        {
            name: 'Codex',
            kind: '코딩 에이전트',
            note: '기획과 문장, 구현 방식을 교차 검증받습니다.',
        },
        { name: 'Orca', kind: '에이전트 IDE', note: '여러 에이전트에 작업을 나눠 맡깁니다.' },
    ],
    infra: [
        { name: 'Vercel', kind: '호스팅', note: '사이트를 빌드하고 배포합니다.' },
        {
            name: 'Firebase',
            kind: '데이터베이스 · 로그인',
            note: '글과 작업, 방명록을 Firestore 에 저장합니다.',
        },
        { name: 'Vercel Blob', kind: '이미지 저장소', note: '작업과 글의 이미지를 올려 둡니다.' },
        {
            name: 'Google Analytics',
            kind: '방문 통계',
            note: '페이지별 조회수를 관리 화면에서 봅니다.',
        },
    ],
} as const satisfies Record<UseGroupKey, readonly UseItemData[]>;
