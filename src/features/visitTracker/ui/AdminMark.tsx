'use client';

import { useEffect } from 'react';

import { writeAdminMark } from '../model/visitTracker.utils';

/**
 * 이 브라우저에 관리자 표시를 남긴다. 화면에 아무것도 그리지 않는다.
 * 표시가 있는 브라우저의 방문은 수집기가 서버로 보내지 않는다. 로그아웃한 뒤와 세션이 끝난 뒤에도 남는다.
 * 세션 검사를 통과한 뒤에 그려지는 곳에 둔다. 로그인 화면에는 두지 않는다.
 * (docs/plan/admin/logs/README.md 「관리자 방문 제외」)
 */
export default function AdminMark() {
    useEffect(() => {
        writeAdminMark();
    }, []);

    return null;
}
