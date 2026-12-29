import { Suspense } from 'react';
import type { Metadata } from 'next';

import { RefreshOnReturn } from '@/widgets/adminReturn';
import { AdminGuard, AdminGuardFallback } from '@/features/adminAuth';
import { PostManager } from '@/features/postManager';

export const metadata: Metadata = { title: '블로그 관리' };

export default function AdminPostListPage({ searchParams }: PageProps<'/admin/posts'>) {
    return (
        <Suspense fallback={<AdminGuardFallback />}>
            <AdminGuard>
                <RefreshOnReturn>
                    <PostManager searchParams={searchParams} />
                </RefreshOnReturn>
            </AdminGuard>
        </Suspense>
    );
}
