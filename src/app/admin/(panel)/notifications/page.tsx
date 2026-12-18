import { Suspense } from 'react';
import type { Metadata } from 'next';

import { AdminGuard, AdminGuardFallback } from '@/features/adminAuth';
import { NotificationCenter } from '@/features/notificationCenter';

export const metadata: Metadata = { title: '알림' };

export default function AdminNotificationsPage() {
    return (
        <Suspense fallback={<AdminGuardFallback />}>
            <AdminGuard>
                <NotificationCenter />
            </AdminGuard>
        </Suspense>
    );
}
