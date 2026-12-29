import { Suspense } from 'react';
import type { Metadata } from 'next';

import { AdminLogin, SignedInRedirect } from '@/features/adminAuth';
import { LOGIN_NEXT_PARAM } from '@/entities/session/model/session.constants';

export const metadata: Metadata = { title: '로그인' };

interface OwnProps {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default function AdminLoginPage({ searchParams }: OwnProps) {
    const next = searchParams.then((params) => params[LOGIN_NEXT_PARAM]);

    return (
        <>
            <Suspense fallback={null}>
                <SignedInRedirect next={next} />
            </Suspense>
            <AdminLogin />
        </>
    );
}
