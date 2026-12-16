/** 사이트 정보의 단일 출처. 메타데이터 · 헤더 · 푸터 · 연락 섹션이 함께 읽는다. */
export const SITE = {
    name: 'GUNI',
    role: 'Web Frontend Developer',
    title: 'GUNI — Web Frontend Developer',
    description: '쓰는 재미가 있고, 기능을 하나씩 더해 가기 좋은 웹사이트를 만듭니다.',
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
