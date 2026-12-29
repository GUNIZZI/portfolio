import { redirect } from 'next/navigation';

import { getSession, toLoginDestination } from '@/entities/session/services/session.services';

interface OwnProps {
    /** 로그인 화면의 주소에 붙어 온, 로그인한 뒤에 갈 주소 */
    next: Promise<string | string[] | undefined>;
}

/**
 * 이미 로그인했으면 들어오려던 관리 화면으로 보낸다. 그런 화면이 없으면 대시보드다. 아무것도 그리지 않는다.
 * 쿠키와 주소의 값을 읽으므로 Suspense 안에 둔다.
 */
export default async function SignedInRedirect({ next }: OwnProps) {
    const session = await getSession();
    if (session) {
        redirect(toLoginDestination(await next));
    }
    return null;
}
