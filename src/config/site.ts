/** 사이트 정보의 단일 출처. 메타데이터 · 헤더 · 푸터 · 연락 섹션이 함께 읽는다. */
export const SITE = {
    name: 'GUNI',
    role: 'Senior Frontend Developer',
    /** 브라우저 탭과 검색 결과의 제목. 화면에는 표시하지 않는다 */
    title: 'GUNI — 프론트엔드 개발자 포트폴리오 · Frontend Developer Portfolio',
    /** 히어로와 공유 이미지에 표시하는 소개 문구 */
    description:
        '웹디자인으로 시작해 20년 넘게 웹 서비스를 만들어 왔습니다. 복잡한 업무를 쓰기 쉬운 화면으로 만들고, 팀이 오래 유지할 수 있는 프론트엔드 구조를 설계합니다.',
    /** 검색 결과의 제목 아래에 나오는 설명. 검색어를 앞에 둔다. 화면에는 표시하지 않는다 */
    metaDescription:
        '프론트엔드 개발자 GUNI의 포트폴리오입니다. 웹디자인으로 시작해 20년 넘게 웹 서비스를 만들어 왔고, 복잡한 업무를 쓰기 쉬운 화면으로 만드는 프론트엔드 구조를 설계합니다.',
    email: 'h2dlhs@naver.com',
    locale: 'ko_KR',
} as const;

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
 * icon 은 shared/ui/icon 의 이름이다.
 */
export const SOCIAL_LINKS = [
    { label: 'GitHub', href: 'https://github.com/GUNIZZI', icon: 'github' },
    { label: '이메일', href: `mailto:${SITE.email}`, icon: 'mail' },
] as const;
