import 'server-only';

import { cache } from 'react';
import { io } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { getServerEnv } from '@/shared/util/serverEnv';

import { ADMIN_API_ROUTE, ADMIN_ROUTE, SESSION_COOKIE_NAME } from '../model/session.constants';
import type { SessionData } from '../model/session.types';
import { sessionRepository } from '../repositories/session.repositories';

/** 관리자로 등록한 계정인가. Firebase Auth 에 있는 계정이어도 UID 가 다르면 관리자가 아니다 */
function isAdmin(uid: string): boolean {
    return uid === getServerEnv().ADMIN_UID;
}

/** 주소를 풀어 볼 때 기준으로 쓰는 값. 풀고 난 뒤에도 이 값이면 이 사이트 안의 주소다 */
const PARSE_BASE = 'http://admin.invalid';

/**
 * 로그인한 뒤에 갈 주소를 정한다. 관리 화면의 주소만 받는다
 * @param next - 로그인 화면의 주소에 붙어 온 값. 방문자가 바꿀 수 있어 믿지 않는다
 * @returns 풀어 본 경로와 쿼리. 받을 수 없는 값이면 대시보드
 */
export function toLoginDestination(next: unknown): string {
    // 역슬래시는 브라우저가 슬래시로 바꿔 읽는다. 관리 화면의 주소에는 없는 글자라 받지 않는다
    if (typeof next !== 'string' || !next.startsWith('/') || next.includes('\\')) {
        return ADMIN_ROUTE.HOME;
    }
    // 브라우저와 같은 방식으로 풀어 본다. `..` 과 `//` 로 시작하는 바깥 주소가 여기서 드러난다
    let url: URL;
    try {
        url = new URL(next, PARSE_BASE);
    } catch {
        return ADMIN_ROUTE.HOME;
    }
    const { pathname } = url;
    const isAdminScreen =
        url.origin === PARSE_BASE &&
        pathname.startsWith(`${ADMIN_ROUTE.ROOT}/`) &&
        pathname !== ADMIN_ROUTE.LOGIN &&
        pathname !== ADMIN_API_ROUTE &&
        !pathname.startsWith(`${ADMIN_ROUTE.LOGIN}/`) &&
        !pathname.startsWith(`${ADMIN_API_ROUTE}/`);
    return isAdminScreen ? `${pathname}${url.search}` : ADMIN_ROUTE.HOME;
}

/**
 * 이메일과 비밀번호를 확인하고 세션 쿠키 값을 만든다
 * @returns 계정이나 비밀번호가 틀렸거나 관리자가 아니면 null
 */
export async function createAdminSession(email: string, password: string): Promise<string | null> {
    const signIn = await sessionRepository.signIn(email, password);
    if (!signIn || !isAdmin(signIn.uid)) {
        return null;
    }
    return sessionRepository.createSessionCookie(signIn.idToken);
}

/**
 * 세션 쿠키 값을 검증한다
 * @returns 값이 없거나, 검증에 실패했거나, 관리자가 아니면 null
 */
export async function verifyAdminSession(cookie: string | undefined): Promise<SessionData | null> {
    if (!cookie) {
        return null;
    }
    const session = await sessionRepository.verifySessionCookie(cookie);
    if (!session || !isAdmin(session.uid)) {
        return null;
    }
    return { uid: session.uid };
}

/** 지금 요청의 세션을 읽는다. 한 요청 안에서는 한 번만 검증한다 */
export const getSession = cache(async (): Promise<SessionData | null> => {
    const cookieStore = await cookies();
    // 쿠키는 프리페치용 사전 렌더에서도 읽히는데, 검증은 안에서 Date.now() 로 만료를 따진다.
    // io() 로 검증을 사전 렌더에서 빼고 실제 요청에서만 돌린다
    await io();
    return verifyAdminSession(cookieStore.get(SESSION_COOKIE_NAME)?.value);
});

/** 세션이 없으면 로그인 화면으로 보낸다. 관리 화면과 서버 액션이 맨 먼저 부른다 */
export async function requireSession(): Promise<SessionData> {
    const session = await getSession();
    if (!session) {
        redirect(ADMIN_ROUTE.LOGIN);
    }
    return session;
}
