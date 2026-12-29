import { Suspense } from 'react';
import type { Metadata } from 'next';

import { AdminGuard, AdminGuardFallback } from '@/features/adminAuth';
import { VisitorList } from '@/features/visitLog';

export const metadata: Metadata = { title: '로그' };

export default function AdminLogsPage({ searchParams }: PageProps<'/admin/logs'>) {
    return (
        <Suspense fallback={<AdminGuardFallback />}>
            <AdminGuard>
                <VisitorList searchParams={searchParams} />
            </AdminGuard>
        </Suspense>
    );
}
