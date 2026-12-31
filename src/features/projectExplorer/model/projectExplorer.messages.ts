import type { LocaleMessages } from '@/config/locale';

const ko = {
    /**
     * 작업 목록의 소개 문단. 줄마다 한 문단이다.
     * 초안 문구다. 사용자가 고친다.(docs/plan/work/README.md 검토 필요 사항)
     */
    introLines: [
        '매일 쓰는 관리 화면과 대시보드를 개발하고 디자인 시스템을 구축해 왔습니다.',
        '프로젝트마다 어떤 문제를 겪고 어떤 결정을 내렸는지 정리했습니다. 관심 있는 분야를 선택하면 해당 프로젝트만 볼 수 있습니다.',
    ],
    /** 캐릭터 그림의 대체 텍스트 */
    characterAlt: '윙크하며 엄지를 들고 노트북을 든 개발자 캐릭터 일러스트',
    /** 분류 버튼의 첫 버튼. 거르지 않는다 */
    all: '전체',
    /** 분류 버튼 묶음의 이름 */
    select: '프로젝트 분류 선택',
};

const en: typeof ko = {
    introLines: [
        'I have been building admin screens and dashboards people use every day, and setting up design systems.',
        'For each project I wrote down the problems I faced and the decisions I made. Pick an area you are interested in to see only those projects.',
    ],
    characterAlt:
        'Illustration of a developer character winking, giving a thumbs up, and holding a laptop',
    all: 'All',
    select: 'Choose a project category',
};

const ja: typeof ko = {
    introLines: [
        '毎日使われる管理画面とダッシュボードを開発し、デザインシステムを構築してきました。',
        'プロジェクトごとに、どんな問題に直面し、どんな判断をしたのかをまとめました。関心のある分野を選ぶと、そのプロジェクトだけを表示できます。',
    ],
    characterAlt: 'ウインクしながら親指を立て、ノートパソコンを持つ開発者キャラクターのイラスト',
    all: 'すべて',
    select: 'プロジェクトの分類を選択',
};

const zh: typeof ko = {
    introLines: [
        '我一直在开发人们每天使用的管理后台和数据看板，并搭建设计系统。',
        '每个项目都记录了我遇到的问题和做出的决定。选择感兴趣的领域，就可以只看相关的项目。',
    ],
    characterAlt: '眨着一只眼睛、竖起大拇指并拿着笔记本电脑的开发者角色插画',
    all: '全部',
    select: '选择项目分类',
};

/** 작업 목록의 문구 */
export const PROJECT_EXPLORER_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
