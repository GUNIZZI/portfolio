import { Suspense } from 'react';
import type { Metadata } from 'next';

import { RefreshOnReturn } from '@/widgets/adminReturn';
import { AdminGuard, AdminGuardFallback } from '@/features/adminAuth';
import { GuestbookManager } from '@/features/guestbookManager';

export const metadata: Metadata = { title: '방명록 관리' };

export default function AdminGuestbookPage({ searchParams }: PageProps<'/admin/guestbook'>) {
    return (
        <Suspense fallback={<AdminGuardFallback />}>
            <AdminGuard>
                <RefreshOnReturn>
                    <GuestbookManager searchParams={searchParams} />
                </RefreshOnReturn>
            </AdminGuard>
        </Suspense>
    );
}
