/** 세션 쿠키의 이름 */
export const SESSION_COOKIE_NAME = 'admin_session';

/** 세션을 유지하는 시간(초). 2시간이다 (2026-11-17 사용자 결정) */
export const SESSION_MAX_AGE_SECONDS = 2 * 60 * 60;

/** 관리 화면의 주소 */
export const ADMIN_ROUTE = {
    /** 화면을 그리지 않는다. 세션에 따라 LOGIN 이나 HOME 으로 보낸다 */
    ROOT: '/admin',
    LOGIN: '/admin/login',
    /** 로그인한 뒤의 첫 화면. 대시보드다 */
    HOME: '/admin/dashboard',
} as const;

/** 로그인 화면의 주소에 붙이는 값의 이름. 로그인한 뒤에 갈 관리 화면의 주소를 담는다 */
export const LOGIN_NEXT_PARAM = 'next';

/** 권한을 내주는 라우트의 주소. 화면이 아니라 로그인한 뒤에 갈 곳이 되지 못한다 */
export const ADMIN_API_ROUTE = '/admin/api';
