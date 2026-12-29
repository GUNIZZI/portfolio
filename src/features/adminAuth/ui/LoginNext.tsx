'use client';

import { useSearchParams } from 'next/navigation';

import { LOGIN_NEXT_PARAM } from '@/entities/session/model/session.constants';

/**
 * 로그인한 뒤에 갈 주소를 폼에 싣는다. 주소에 붙어 온 값을 그대로 보내고, 받을지는 서버가 정한다.
 * 주소의 값을 읽으므로 Suspense 안에 둔다.
 */
export default function LoginNext() {
    // 값이 여러 개면 서버가 받지 않는다. 폼도 싣지 않아 가는 곳을 같게 한다
    const [next, ...rest] = useSearchParams().getAll(LOGIN_NEXT_PARAM);
    return next && rest.length === 0 ? (
        <input type="hidden" name={LOGIN_NEXT_PARAM} value={next} />
    ) : null;
}
