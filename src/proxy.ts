import { type NextRequest, NextResponse } from 'next/server';

import {
    ADMIN_API_ROUTE,
    ADMIN_ROUTE,
    LOGIN_NEXT_PARAM,
    SESSION_COOKIE_NAME,
} from '@/entities/session/model/session.constants';
import { resolveLocaleRoute } from '@/shared/util/locale';
import { LOCALE_COOKIE } from '@/config/locale';

/**
 * 관리 화면의 1차 검사. 세션 쿠키가 없으면 페이지를 그리기 전에 로그인 화면으로 보낸다.
 * 들어오려던 화면의 주소를 로그인 화면의 주소에 붙여, 로그인한 뒤에 그 화면으로 가게 한다.
 * 쿠키가 있는지만 본다. 값이 맞는지는 페이지와 서버 액션이 검증한다.(features/adminAuth 의 AdminGuard)
 */
function guardAdmin(request: NextRequest) {
    const isLogin = request.nextUrl.pathname === ADMIN_ROUTE.LOGIN;
    if (isLogin || request.cookies.has(SESSION_COOKIE_NAME)) {
        return NextResponse.next();
    }
    const loginUrl = new URL(ADMIN_ROUTE.LOGIN, request.url);
    const { pathname, search } = request.nextUrl;
    // /admin 은 화면이 없고, 권한을 내주는 라우트는 화면이 아니다. 로그인한 뒤에는 대시보드로 간다
    if (pathname !== ADMIN_ROUTE.ROOT && !pathname.startsWith(ADMIN_API_ROUTE)) {
        loginUrl.searchParams.set(LOGIN_NEXT_PARAM, `${pathname}${search}`);
    }
    return NextResponse.redirect(loginUrl);
}

/**
 * 방문자가 문서를 여는 요청인지 본다. 브라우저가 적는 `Sec-Fetch-Dest` 로 가른다.
 * Next 가 화면을 옮기거나 미리 받을 때 보내는 요청과 서버 액션은 `fetch` 라 값이 `empty` 다.
 * Next 가 붙이는 `rsc` · `next-router-prefetch` 헤더는 proxy 에 오기 전에 지워져 볼 수 없다.(2026-12-31 응답으로 확인)
 * 이 헤더를 보내지 않는 클라이언트는 `Accept` 에 HTML 이 있는지로 가른다
 */
function isDocumentRequest(request: NextRequest): boolean {
    const { method, headers } = request;
    if (method !== 'GET') return false;
    const destination = headers.get('sec-fetch-dest');
    if (destination) return destination === 'document';
    return headers.get('accept')?.includes('text/html') ?? false;
}

/**
 * 공개 화면의 주소를 언어 라우트(`src/app/[lang]`)에 잇는다. 어떻게 이을지는 `resolveLocaleRoute` 가 정한다.
 * 한국어는 주소에 언어가 없어, 여기서 `/ko/…` 로 바꿔 그린다. 방문자가 보는 주소는 바뀌지 않는다
 */
function routeLocale(request: NextRequest) {
    const route = resolveLocaleRoute({
        pathname: request.nextUrl.pathname,
        hasLocaleCookie: request.cookies.has(LOCALE_COOKIE.NAME),
        isDocumentRequest: isDocumentRequest(request),
        acceptLanguage: request.headers.get('accept-language'),
    });
    if (route.type === 'next') {
        return NextResponse.next();
    }

    // 쿼리스트링은 남긴다
    const url = request.nextUrl.clone();
    url.pathname = route.pathname;

    if (route.type === 'rewrite') {
        return NextResponse.rewrite(url);
    }
    // 방문자마다 가는 곳이 다른 이동은 임시 이동(307)으로 보낸다
    const response = NextResponse.redirect(url, route.type === 'canonical' ? 308 : 307);
    // 쿠키를 적어 브라우저의 언어로는 한 번만 옮긴다. 그 뒤로는 주소에 적힌 언어를 그대로 보여 준다
    response.cookies.set(LOCALE_COOKIE.NAME, route.locale, {
        path: '/',
        maxAge: LOCALE_COOKIE.MAX_AGE,
        sameSite: 'lax',
    });
    return response;
}

export function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;
    if (pathname === ADMIN_ROUTE.ROOT || pathname.startsWith(`${ADMIN_ROUTE.ROOT}/`)) {
        return guardAdmin(request);
    }
    return routeLocale(request);
}

export const config = {
    // 화면의 주소에서만 돈다. 라우트 핸들러(/api)와 Next 의 파일(/_next), 기획 뷰어(/plan),
    // 그리고 점이 든 주소(robots.txt · sitemap.xml · 그림 파일)는 언어 라우트 밖에 있다
    matcher: '/((?!api/|_next/|plan/|.*\\..*).*)',
};
