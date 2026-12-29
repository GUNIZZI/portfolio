import { type NextRequest, NextResponse } from 'next/server';

import {
    ADMIN_API_ROUTE,
    ADMIN_ROUTE,
    LOGIN_NEXT_PARAM,
    SESSION_COOKIE_NAME,
} from '@/entities/session/model/session.constants';

/**
 * 관리 화면의 1차 검사. 세션 쿠키가 없으면 페이지를 그리기 전에 로그인 화면으로 보낸다.
 * 들어오려던 화면의 주소를 로그인 화면의 주소에 붙여, 로그인한 뒤에 그 화면으로 가게 한다.
 * 쿠키가 있는지만 본다. 값이 맞는지는 페이지와 서버 액션이 검증한다.(features/adminAuth 의 AdminGuard)
 */
export function proxy(request: NextRequest) {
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

export const config = {
    matcher: '/admin/:path*',
};
