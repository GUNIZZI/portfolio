import { Suspense } from 'react';
import type { Metadata } from 'next';

import { AdminGuard, AdminGuardFallback } from '@/features/adminAuth';
import { GuestbookManager } from '@/features/guestbookManager';

export const metadata: Metadata = { title: '방명록 관리' };

export default function AdminGuestbookPage({ searchParams }: PageProps<'/admin/guestbook'>) {
    return (
        <Suspense fallback={<AdminGuardFallback />}>
            <AdminGuard>
                <GuestbookManager searchParams={searchParams} />
            </AdminGuard>
        </Suspense>
    );
}
