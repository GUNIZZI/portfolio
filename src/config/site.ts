import type { LocaleMessages } from './locale';

/** 사이트 정보의 단일 출처. 메타데이터 · 헤더 · 푸터 · 연락 섹션이 함께 읽는다. 언어마다 다른 문구는 SITE_MESSAGES 에 있다 */
export const SITE = {
    name: 'GUNI',
    role: 'Senior Frontend Developer',
    email: 'h2dlhs@naver.com',
} as const;

const ko = {
    /** 브라우저 탭과 검색 결과의 제목. 화면에는 표시하지 않는다 */
    title: 'GUNI — 프론트엔드 개발자 · Frontend Developer',
    /** 히어로와 공유 이미지에 표시하는 소개 문구 */
    description:
        '웹디자인으로 시작해 20년 넘게 웹 서비스를 만들어 왔습니다. 복잡한 업무를 쓰기 쉬운 화면으로 만들고, 팀이 오래 유지할 수 있는 프론트엔드 구조를 설계합니다.',
    /** 검색 결과의 제목 아래에 나오는 설명. 검색어를 앞에 둔다. 화면에는 표시하지 않는다 */
    metaDescription:
        '프론트엔드 개발자 GUNI입니다. 웹디자인으로 시작해 20년 넘게 웹 서비스를 만들어 왔고, 복잡한 업무를 쓰기 쉬운 화면으로 만드는 프론트엔드 구조를 설계합니다.',
};

const en: typeof ko = {
    title: 'GUNI — Frontend Developer',
    description:
        'I started in web design and have been building web services for more than 20 years. I turn complex work into screens that are easy to use and design frontend architecture a team can maintain for years.',
    metaDescription:
        'GUNI is a frontend developer who started in web design and has built web services for more than 20 years, designing frontend architecture that turns complex work into easy-to-use screens.',
};

const ja: typeof ko = {
    title: 'GUNI — フロントエンド開発者 · Frontend Developer',
    description:
        'Webデザインから始めて、20年以上Webサービスを作ってきました。複雑な業務を使いやすい画面にし、チームが長く保守できるフロントエンドの構造を設計します。',
    metaDescription:
        'フロントエンド開発者の GUNI です。Webデザインから始めて20年以上Webサービスを作り、複雑な業務を使いやすい画面にするフロントエンドの構造を設計しています。',
};

const zh: typeof ko = {
    title: 'GUNI — 前端开发者',
    description:
        '我从网页设计起步，20 多年来一直在开发 Web 服务。我把复杂的业务做成好用的界面，并设计团队可以长期维护的前端架构。',
    metaDescription:
        'GUNI 是一名从网页设计起步、拥有 20 多年 Web 服务开发经验的前端开发者，擅长把复杂的业务做成好用的界面，并设计前端架构。',
};

/** 사이트의 제목과 소개 문구 */
export const SITE_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };

/** Vercel 이 빌드할 때 넣는 프로덕션 도메인. 프로토콜 없이 온다 */
const productionHost = process.env['VERCEL_PROJECT_PRODUCTION_URL'];

/**
 * 사이트의 배포 주소. 메타데이터 · sitemap · robots 가 절대 주소를 만들 때 읽는다.
 * 로컬처럼 프로덕션 도메인이 없는 곳에서는 개발 서버의 주소를 쓴다.(2026-12-16 사용자 결정)
 * 서버에서만 읽는다. 브라우저에는 이 환경 변수가 없다
 */
export const SITE_URL = productionHost ? `https://${productionHost}` : 'http://localhost:3000';

/** 이 사이트의 공개 저장소. 「제작 과정」 페이지가 연다 */
export const REPOSITORY_URL = 'https://github.com/GUNIZZI/portfolio';

/**
 * 외부 링크. http 로 시작하는 주소는 푸터가 새 탭으로 연다.
 * icon 은 shared/ui/icon 의 이름이다. 링크의 이름도 icon 으로 찾는다.(src/widgets/footer/model/footer.messages.ts)
 */
export const SOCIAL_LINKS = [
    { href: 'https://github.com/GUNIZZI', icon: 'github' },
    { href: `mailto:${SITE.email}`, icon: 'mail' },
] as const;
