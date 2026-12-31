import type { LocaleMessages } from '@/config/locale';

import type { ProjectScopeArea, ProjectScopeLevel } from './project.schemas';

const ko = {
    /** 끝나지 않은 프로젝트의 기간 끝 */
    ongoing: '진행 중',
    /** 팀 구성의 인원. 역할 이름은 원문 그대로 앞에 붙는다 */
    members: (count: number) => `${count}명`,
    /** 맡은 범위의 영역 이름. 적힌 순서가 화면의 순서다. 일이 흘러가는 순서다 */
    scopeArea: {
        planning: '기획',
        design: '디자인',
        publishing: '퍼블리싱',
        development: '개발',
    } satisfies Record<ProjectScopeArea, string>,
    /** 맡은 범위의 단계 이름 */
    scopeLevel: {
        sole: '전담',
        lead: '주도',
        part: '참여',
    } satisfies Record<ProjectScopeLevel, string>,
};

const en: typeof ko = {
    ongoing: 'Ongoing',
    members: (count: number) => `× ${count}`,
    scopeArea: {
        planning: 'Planning',
        design: 'Design',
        publishing: 'Markup & styling',
        development: 'Development',
    },
    scopeLevel: {
        sole: 'Sole owner',
        lead: 'Lead',
        part: 'Contributor',
    },
};

const ja: typeof ko = {
    ongoing: '進行中',
    members: (count: number) => `${count}名`,
    scopeArea: {
        planning: '企画',
        design: 'デザイン',
        publishing: 'マークアップ',
        development: '開発',
    },
    scopeLevel: {
        sole: '専任',
        lead: '主導',
        part: '参加',
    },
};

const zh: typeof ko = {
    ongoing: '进行中',
    members: (count: number) => `× ${count}`,
    scopeArea: {
        planning: '策划',
        design: '设计',
        publishing: '页面制作',
        development: '开发',
    },
    scopeLevel: {
        sole: '独立负责',
        lead: '主导',
        part: '参与',
    },
};

/** 프로젝트를 화면에 그릴 때 붙이는 문구 */
export const PROJECT_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
