import { stripLocale } from './locale';

/**
 * 헤더 메뉴. 메뉴 하나가 페이지 하나다.(2026-11-16 사용자 결정)
 * 기술(Skills)은 전용 페이지가 없어 메뉴에 두지 않는다. 연락은 헤더의 Contact 버튼이 맡는다.
 */
export const NAV_ITEMS = [
    { label: 'Home', href: '/' },
    { label: 'Projects', href: '/project' },
    { label: 'About', href: '/about' },
    { label: 'Blog', href: '/blog' },
    { label: 'Say Hi', href: '/guestbook' },
] as const;

/** 푸터 메뉴. 헤더 메뉴에 연락을 더한 것이다. 연락의 주소는 페이지마다 달라 푸터가 따로 받는다 */
export const FOOTER_NAV_ITEMS = NAV_ITEMS;

/** 메뉴가 가리키는 페이지의 주소. 헤더가 지금 주소에서 찾은 메뉴를 나타낼 때 쓴다 */
export type NavHref = (typeof NAV_ITEMS)[number]['href'];

/**
 * 주소가 속한 메뉴를 찾는다. 작업 상세(/project/<id>)는 Projects, 글 상세(/blog/<id>)는 Blog 다.
 * 주소에 언어가 있으면 떼고 찾는다. `/en/about` 도 About 이다
 * @returns 어느 메뉴에도 속하지 않으면 null
 */
export function findNavHref(localePathname: string): NavHref | null {
    const pathname = stripLocale(localePathname);
    const current = NAV_ITEMS.find((item) =>
        // 홈의 주소는 모든 주소의 앞부분이라 똑같을 때만 고른다
        item.href === '/'
            ? pathname === '/'
            : pathname === item.href || pathname.startsWith(`${item.href}/`),
    );
    return current?.href ?? null;
}

/**
 * 기획 뷰어의 주소. scripts/publish-plan-viewer.mjs 가 docs/plan 을 public/plan 에 둔다.
 * Next 의 페이지가 아니라 정적 파일이라 <a> 로 새 탭에 연다.(docs/plan/README.md 1번)
 */
export const PLAN_VIEWER_HREF = '/plan/index.html';

/** 관리 화면의 메뉴. 순서와 주소는 docs/plan/admin/dashboard/README.md 「GNB」. 「블로그」 는 docs/plan/admin/posts/README.md 「GNB」, 「로그」 는 docs/plan/admin/logs/README.md 「GNB」 */
export const ADMIN_NAV_ITEMS = [
    { label: '대시보드', href: '/admin/dashboard' },
    { label: '프로젝트', href: '/admin/projects' },
    { label: '소개', href: '/admin/about' },
    { label: '경력', href: '/admin/experiences' },
    { label: '제작 과정', href: '/admin/colophon' },
    { label: '방명록', href: '/admin/guestbook' },
    { label: '블로그', href: '/admin/posts' },
    { label: '로그', href: '/admin/logs' },
] as const;
