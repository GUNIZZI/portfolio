import { Suspense } from 'react';
import type { Metadata } from 'next';

import { AdminGuard, AdminGuardFallback } from '@/features/adminAuth';
import { PostForm } from '@/features/postManager';

export const metadata: Metadata = { title: '글 등록' };

export default function AdminPostNewPage() {
    return (
        <Suspense fallback={<AdminGuardFallback />}>
            <AdminGuard>
                <main className="mx-auto flex max-w-page flex-col gap-8 px-gutter py-10">
                    <div>
                        <h1 className="text-section font-bold text-strong">글 등록</h1>
                        <p className="mt-1 text-body text-muted-foreground">
                            새 글은 숨김으로 시작한다
                        </p>
                    </div>
                    <PostForm post={null} />
                </main>
            </AdminGuard>
        </Suspense>
    );
}
