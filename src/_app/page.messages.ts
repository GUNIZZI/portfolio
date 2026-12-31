import type { LocaleMessages } from '@/config/locale';

const ko = {
    home: {
        /** 섹션을 그리다 에러가 났을 때 그 자리에 보이는 문구 */
        failed: {
            projects: '프로젝트를 불러오지 못했어요.',
            posts: '글을 불러오지 못했어요.',
            about: '소개를 불러오지 못했어요.',
            skills: '기술 목록을 불러오지 못했어요.',
        },
    },
    about: {
        title: '소개',
        description: '웹 프론트엔드 개발자 GUNI의 경력과 기술, 일할 때 지키는 원칙을 소개합니다.',
        failed: {
            experiences: '경력을 불러오지 못했어요.',
            principles: '일하는 방식을 불러오지 못했어요.',
            skills: '기술 목록을 불러오지 못했어요.',
        },
    },
    blog: {
        title: '블로그',
        description: '업무 중 겪은 문제와 해결 과정을 정리한 글',
    },
    project: {
        title: '프로젝트',
        description:
            '관리 화면과 대시보드를 개발하고 디자인 시스템을 구축한 과정을 프로젝트별로 정리했습니다.',
        /** 없는 작업의 주소에서 쓰는 제목 */
        detailTitle: '프로젝트 상세',
    },
    colophon: {
        title: '제작 과정',
        description: 'AI와 함께 이 사이트를 만든 과정을 기획부터 디자인, 개발까지 정리했습니다.',
    },
    guestbook: {
        title: '방명록',
        description: '들렀다 간 흔적을 낙서로 남기는 방명록입니다. 한마디만 적어도 좋아요.',
    },
    uses: {
        title: '사용 도구',
    },
    notFound: {
        title: '찾을 수 없음',
    },
    error: {
        title: '문제가 생겼어요',
    },
};

const en: typeof ko = {
    home: {
        failed: {
            projects: 'Projects failed to load.',
            posts: 'Posts failed to load.',
            about: 'The introduction failed to load.',
            skills: 'The skill list failed to load.',
        },
    },
    about: {
        title: 'About',
        description:
            'The career, skills, and working principles of GUNI, a web frontend developer.',
        failed: {
            experiences: 'Experience failed to load.',
            principles: 'Working principles failed to load.',
            skills: 'The skill list failed to load.',
        },
    },
    blog: {
        title: 'Blog',
        description: 'Notes on problems I ran into at work and how I solved them',
    },
    project: {
        title: 'Projects',
        description:
            'Project-by-project notes on building admin screens and dashboards and setting up design systems.',
        detailTitle: 'Project details',
    },
    colophon: {
        title: 'How This Site Is Built',
        description: 'How I built this site with AI, from planning through design to development.',
    },
    guestbook: {
        title: 'Guestbook',
        description:
            'A guestbook where visitors leave a note on the wall. Even a single word is welcome.',
    },
    uses: {
        title: 'Uses',
    },
    notFound: {
        title: 'Not found',
    },
    error: {
        title: 'Something went wrong',
    },
};

const ja: typeof ko = {
    home: {
        failed: {
            projects: 'プロジェクトを読み込めませんでした。',
            posts: '記事を読み込めませんでした。',
            about: '紹介を読み込めませんでした。',
            skills: 'スキル一覧を読み込めませんでした。',
        },
    },
    about: {
        title: '紹介',
        description:
            'Webフロントエンド開発者 GUNI の経歴とスキル、仕事で大切にしている原則を紹介します。',
        failed: {
            experiences: '経歴を読み込めませんでした。',
            principles: '仕事の進め方を読み込めませんでした。',
            skills: 'スキル一覧を読み込めませんでした。',
        },
    },
    blog: {
        title: 'ブログ',
        description: '業務で直面した問題と解決の過程をまとめた記事',
    },
    project: {
        title: 'プロジェクト',
        description:
            '管理画面とダッシュボードを開発し、デザインシステムを構築した過程をプロジェクトごとにまとめました。',
        detailTitle: 'プロジェクト詳細',
    },
    colophon: {
        title: '制作過程',
        description: 'AIと一緒にこのサイトを作った過程を、企画からデザイン、開発までまとめました。',
    },
    guestbook: {
        title: 'ゲストブック',
        description: '立ち寄った記念に落書きを残すゲストブックです。ひとことだけでも大歓迎です。',
    },
    uses: {
        title: '使用ツール',
    },
    notFound: {
        title: '見つかりません',
    },
    error: {
        title: '問題が発生しました',
    },
};

const zh: typeof ko = {
    home: {
        failed: {
            projects: '项目加载失败。',
            posts: '文章加载失败。',
            about: '简介加载失败。',
            skills: '技能列表加载失败。',
        },
    },
    about: {
        title: '关于',
        description: 'Web 前端开发者 GUNI 的经历、技能与工作方式。',
        failed: {
            experiences: '经历加载失败。',
            principles: '工作方式加载失败。',
            skills: '技能列表加载失败。',
        },
    },
    blog: {
        title: '博客',
        description: '记录工作中遇到的问题以及解决的过程',
    },
    project: {
        title: '项目',
        description: '按项目整理了开发管理后台与数据看板、搭建设计系统的过程。',
        detailTitle: '项目详情',
    },
    colophon: {
        title: '制作过程',
        description: '从策划、设计到开发，记录我如何借助 AI 制作这个网站。',
    },
    guestbook: {
        title: '留言板',
        description: '访客可以在墙上留下涂鸦的留言板。哪怕只写一句话也欢迎。',
    },
    uses: {
        title: 'Uses',
    },
    notFound: {
        title: '找不到页面',
    },
    error: {
        title: '出错了',
    },
};

/**
 * 페이지의 제목 · 설명과 페이지가 섹션에 넘기는 문구.
 * 섹션 안의 문구는 그 슬라이스의 사전에 있다
 */
export const PAGE_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
