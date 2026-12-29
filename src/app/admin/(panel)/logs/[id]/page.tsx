import { Suspense } from 'react';
import type { Metadata } from 'next';

import { AdminGuard, AdminGuardFallback } from '@/features/adminAuth';
import { VisitLogDetail } from '@/features/visitLog';

export const metadata: Metadata = { title: '사용자 상세' };

/**
 * 주소의 익명 ID 와 쿼리는 요청마다 달라 Suspense 안에서 읽는다.
 * 세션을 먼저 검사한다. 로그인하지 않은 사람에게는 그 익명 ID 의 기록이 있는지도 알리지 않는다
 */
export default function AdminLogDetailPage({
    params,
    searchParams,
}: PageProps<'/admin/logs/[id]'>) {
    return (
        <Suspense fallback={<AdminGuardFallback />}>
            <AdminGuard>
                <VisitLogDetail params={params} searchParams={searchParams} />
            </AdminGuard>
        </Suspense>
    );
}
