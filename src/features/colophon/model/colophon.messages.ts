import type { LocaleMessages } from '@/config/locale';

const ko = {
    /** 머리의 숫자 아래에 적는 집계일 */
    statsDate: (date: string) => `집계. ${date}`,
    /** 저장소로 가는 버튼. 새 탭으로 열린다 */
    viewCode: 'GitHub에서 코드 보기',
    /** 새 탭으로 열리는 링크의 이름 */
    newTab: (label: string) => `${label} (새 탭)`,
    /** 섹션 제목 아래의 한 줄 */
    lead: {
        process:
            '제작 단계별로 작업 내용을 정리했습니다. 단계를 선택하면 해당 설명으로 이동합니다.',
        design: '제가 좋아하는 스타일을 바탕으로 콘셉트를 정하고, 참고 이미지를 모아 GPT에 시안을 요청했습니다.',
        develop:
            '기능은 기획부터 커밋까지 다섯 단계를 거쳐 완성했습니다. 관리자 대시보드를 예로 각 단계에서 한 일을 정리했습니다.',
        guards: 'Claude와 작업할 때도 프로젝트 규칙을 일관되게 적용할 수 있도록 문서와 자동 검사를 마련했습니다.',
        human: '제가 맡은 일입니다.',
        stack: '사이트에 사용한 기술, 코드 구조, 글꼴을 정리했습니다. 코드는 상위 계층에서 하위 계층을 참조하는 구조입니다.',
    },
    /** 개발 과정 표 */
    developTable: {
        name: '개발 과정 표. 화면이 좁으면 좌우로 스크롤할 수 있습니다.',
        step: '단계',
        work: '작업 내용',
        example: '대시보드 적용 사례',
    },
    /** 장치 카드의 항목 이름 */
    guard: {
        prevents: '점검 항목',
        example: '적용 예',
    },
    /** 기술 목록의 묶음 이름 */
    techGroup: {
        develop: '개발 기술',
        collaboration: 'AI 협업 도구',
    },
    /** 계층 그림의 이름 */
    layerDiagram: '계층과 의존 방향. 위 계층이 아래 계층을 가져온다',
    /** 계층마다의 설명. 키는 계층의 이름이다 (colophon.constants.ts 의 COLOPHON_LAYERS) */
    layer: {
        app: 'URL에 연결되는 페이지와 레이아웃',
        widgets: '공통 영역이나 여러 기능을 조합한 UI',
        features: '화면의 주요 섹션과 개별 기능',
        entities: '프로젝트, 경력, 방문 통계 등 사이트에서 다루는 데이터',
        shared: '여러 곳에서 공통으로 쓰는 UI와 유틸리티',
    },
};

const en: typeof ko = {
    statsDate: (date: string) => `As of ${date}`,
    viewCode: 'View the code on GitHub',
    newTab: (label: string) => `${label} (opens in a new tab)`,
    lead: {
        process: 'The work is organized by stage. Select a stage to jump to its description.',
        design: 'I set the concept from styles I like, gathered reference images, and asked GPT for drafts.',
        develop:
            'Each feature went through five steps, from planning to commit. Using the admin dashboard as an example, here is what happened at each step.',
        guards: 'I set up documents and automated checks so that the project rules are applied consistently when working with Claude.',
        human: 'This is the part I did myself.',
        stack: 'The technologies, code structure, and typefaces used on this site. In the code, upper layers depend on lower layers.',
    },
    developTable: {
        name: 'Development process table. On narrow screens it scrolls sideways.',
        step: 'Step',
        work: 'What was done',
        example: 'Dashboard example',
    },
    guard: {
        prevents: 'What it checks',
        example: 'Example',
    },
    techGroup: {
        develop: 'Development',
        collaboration: 'AI collaboration tools',
    },
    layerDiagram: 'Layers and dependency direction. Upper layers import lower layers',
    layer: {
        app: 'Pages and layouts mapped to URLs',
        widgets: 'Shared areas and UI that combines several features',
        features: 'The main sections of a screen and individual features',
        entities: 'The data the site handles, such as projects, experience, and visit statistics',
        shared: 'UI and utilities used across the site',
    },
};

const ja: typeof ko = {
    statsDate: (date: string) => `集計日 ${date}`,
    viewCode: 'GitHubでコードを見る',
    newTab: (label: string) => `${label}（新しいタブ）`,
    lead: {
        process: '制作の段階ごとに作業内容をまとめました。段階を選ぶと、その説明へ移動します。',
        design: '自分の好きなスタイルをもとにコンセプトを決め、参考画像を集めてGPTに案を依頼しました。',
        develop:
            '機能は企画からコミットまで5つの段階を経て完成させました。管理者ダッシュボードを例に、各段階で行ったことをまとめました。',
        guards: 'Claudeと作業するときもプロジェクトのルールを一貫して適用できるよう、ドキュメントと自動チェックを用意しました。',
        human: '私が担当した仕事です。',
        stack: 'サイトで使った技術、コードの構造、フォントをまとめました。コードは上位の層が下位の層を参照する構造です。',
    },
    developTable: {
        name: '開発過程の表。画面が狭い場合は左右にスクロールできます。',
        step: '段階',
        work: '作業内容',
        example: 'ダッシュボードでの適用例',
    },
    guard: {
        prevents: 'チェック項目',
        example: '適用例',
    },
    techGroup: {
        develop: '開発技術',
        collaboration: 'AI協業ツール',
    },
    layerDiagram: '層と依存の方向。上の層が下の層を読み込む',
    layer: {
        app: 'URLにつながるページとレイアウト',
        widgets: '共通エリアや複数の機能を組み合わせたUI',
        features: '画面の主なセクションと個別の機能',
        entities: 'プロジェクト、経歴、訪問統計など、サイトで扱うデータ',
        shared: '複数の場所で共通して使うUIとユーティリティ',
    },
};

const zh: typeof ko = {
    statsDate: (date: string) => `截至 ${date}`,
    viewCode: '在 GitHub 上查看代码',
    newTab: (label: string) => `${label}（在新标签页打开）`,
    lead: {
        process: '按阶段整理了制作过程。选择某个阶段，即可跳到对应的说明。',
        design: '我从自己喜欢的风格出发确定概念，收集参考图片，再请 GPT 出草案。',
        develop:
            '每个功能都经过从策划到提交的五个步骤。下面以管理后台的数据看板为例，说明每一步做了什么。',
        guards: '我准备了文档和自动检查，让项目规则在与 Claude 协作时也能一致地执行。',
        human: '这是我亲自完成的部分。',
        stack: '这个网站使用的技术、代码结构和字体。在代码中，上层依赖下层。',
    },
    developTable: {
        name: '开发过程表。在窄屏上可以横向滚动。',
        step: '步骤',
        work: '做了什么',
        example: '数据看板的例子',
    },
    guard: {
        prevents: '检查项目',
        example: '应用示例',
    },
    techGroup: {
        develop: '开发',
        collaboration: 'AI 协作工具',
    },
    layerDiagram: '层级与依赖方向。上层引用下层',
    layer: {
        app: '与 URL 对应的页面和布局',
        widgets: '公共区域，以及组合多个功能的 UI',
        features: '页面的主要区块和各项功能',
        entities: '网站处理的数据，例如项目、经历和访问统计',
        shared: '整个网站共用的 UI 和工具函数',
    },
};

/** 「제작 과정」 페이지에서 코드가 갖는 문구. 글과 표의 내용은 entity colophon 이 저장소에서 읽는다 */
export const COLOPHON_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
