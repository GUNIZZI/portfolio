import type { LocaleMessages } from '@/config/locale';

import type { UseGroupKey } from './uses.constants';
import type { UseItemData } from './uses.types';

interface UsesMessages {
    /** 머리의 한 줄 소개. 임시 문구다 */
    summary: string;
    /**
     * 묶음마다의 항목. 적은 순서대로 그린다.
     * 모두 임시 값이다. 한 줄 설명은 초안이다.(docs/plan/uses/README.md 「임시 값」)
     */
    items: Record<UseGroupKey, readonly UseItemData[]>;
}

const ko: UsesMessages = {
    summary: '매일 쓰는 장비와 앱, AI 도구, 인프라를 모았습니다.',
    items: {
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
            {
                name: 'Claude Code',
                kind: '코딩 에이전트',
                note: '기능 구현과 문서 작성을 맡깁니다.',
            },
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
            {
                name: 'Vercel Blob',
                kind: '이미지 저장소',
                note: '작업과 글의 이미지를 올려 둡니다.',
            },
            {
                name: 'Google Analytics',
                kind: '방문 통계',
                note: '페이지별 조회수를 관리 화면에서 봅니다.',
            },
        ],
    },
};

const en: UsesMessages = {
    summary: 'The gear, apps, AI tools, and infrastructure I use every day.',
    items: {
        gear: [
            {
                name: 'MacBook Pro 16 (M3 Pro)',
                kind: 'Laptop',
                note: 'I do all my development and design work on this one machine.',
            },
        ],
        apps: [
            {
                name: 'Visual Studio Code',
                kind: 'Editor',
                note: 'Where I read and edit code.',
            },
            { name: 'Terminal', kind: 'Terminal', note: 'I run git and pnpm commands in zsh.' },
            {
                name: 'Chrome, Safari, Edge',
                kind: 'Browsers',
                note: 'I check screens and performance with the developer tools.',
            },
        ],
        ai: [
            {
                name: 'Claude Code',
                kind: 'Coding agent',
                note: 'Handles feature implementation and documentation.',
            },
            {
                name: 'Codex',
                kind: 'Coding agent',
                note: 'Cross-checks plans, writing, and implementation approaches.',
            },
            { name: 'Orca', kind: 'Agent IDE', note: 'Splits work across several agents.' },
        ],
        infra: [
            { name: 'Vercel', kind: 'Hosting', note: 'Builds and deploys the site.' },
            {
                name: 'Firebase',
                kind: 'Database · Auth',
                note: 'Posts, projects, and the guestbook are stored in Firestore.',
            },
            {
                name: 'Vercel Blob',
                kind: 'Image storage',
                note: 'Holds the images for projects and posts.',
            },
            {
                name: 'Google Analytics',
                kind: 'Analytics',
                note: 'Page views show up on the admin screen.',
            },
        ],
    },
};

const ja: UsesMessages = {
    summary: '毎日使っている機材とアプリ、AIツール、インフラをまとめました。',
    items: {
        gear: [
            {
                name: 'MacBook Pro 16 (M3 Pro)',
                kind: 'ノートパソコン',
                note: '開発もデザインも、この1台で行っています。',
            },
        ],
        apps: [
            {
                name: 'Visual Studio Code',
                kind: 'エディタ',
                note: 'コードを読んだり直したりするときに使います。',
            },
            {
                name: 'Terminal',
                kind: 'ターミナル',
                note: 'zsh で git と pnpm のコマンドを実行します。',
            },
            {
                name: 'Chrome, Safari, Edge',
                kind: 'ブラウザ',
                note: '開発者ツールで画面とパフォーマンスを確認します。',
            },
        ],
        ai: [
            {
                name: 'Claude Code',
                kind: 'コーディングエージェント',
                note: '機能の実装とドキュメント作成を任せています。',
            },
            {
                name: 'Codex',
                kind: 'コーディングエージェント',
                note: '企画と文章、実装方法をクロスチェックしてもらいます。',
            },
            {
                name: 'Orca',
                kind: 'エージェントIDE',
                note: '複数のエージェントに作業を分けて任せます。',
            },
        ],
        infra: [
            { name: 'Vercel', kind: 'ホスティング', note: 'サイトをビルドしてデプロイします。' },
            {
                name: 'Firebase',
                kind: 'データベース · ログイン',
                note: '記事とプロジェクト、ゲストブックを Firestore に保存します。',
            },
            {
                name: 'Vercel Blob',
                kind: '画像ストレージ',
                note: 'プロジェクトと記事の画像を置いています。',
            },
            {
                name: 'Google Analytics',
                kind: 'アクセス解析',
                note: 'ページごとの閲覧数を管理画面で確認します。',
            },
        ],
    },
};

const zh: UsesMessages = {
    summary: '我每天使用的设备、应用、AI 工具和基础设施。',
    items: {
        gear: [
            {
                name: 'MacBook Pro 16 (M3 Pro)',
                kind: '笔记本电脑',
                note: '开发和设计都在这一台上完成。',
            },
        ],
        apps: [
            {
                name: 'Visual Studio Code',
                kind: '编辑器',
                note: '用来阅读和修改代码。',
            },
            { name: 'Terminal', kind: '终端', note: '在 zsh 里运行 git 和 pnpm 命令。' },
            {
                name: 'Chrome, Safari, Edge',
                kind: '浏览器',
                note: '用开发者工具检查界面和性能。',
            },
        ],
        ai: [
            {
                name: 'Claude Code',
                kind: '编程智能体',
                note: '负责功能实现和文档撰写。',
            },
            {
                name: 'Codex',
                kind: '编程智能体',
                note: '交叉检查策划、文字和实现方式。',
            },
            { name: 'Orca', kind: '智能体 IDE', note: '把工作分给多个智能体。' },
        ],
        infra: [
            { name: 'Vercel', kind: '托管', note: '构建并部署网站。' },
            {
                name: 'Firebase',
                kind: '数据库 · 认证',
                note: '文章、项目和留言板都存放在 Firestore。',
            },
            {
                name: 'Vercel Blob',
                kind: '图片存储',
                note: '存放项目和文章的图片。',
            },
            {
                name: 'Google Analytics',
                kind: '访问统计',
                note: '访问量会显示在管理后台。',
            },
        ],
    },
};

/** 「사용 도구」 페이지의 원문. 코드에 적은 글이라 언어마다 따로 둔다 */
export const USES_MESSAGES: LocaleMessages<UsesMessages> = { ko, en, ja, zh };
