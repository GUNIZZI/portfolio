import { Suspense } from 'react';
import type { Metadata } from 'next';

import { AdminGuard, AdminGuardFallback } from '@/features/adminAuth';
import { ProjectError, ProjectList } from '@/features/projectEditor';
import { COMMENT_TARGET } from '@/entities/comment/model/comment.constants';
import type { CommentAdminCountData } from '@/entities/comment/model/comment.types';
import { getCommentAdminCounts } from '@/entities/comment/services/comment.services';
import type { ProjectRowData } from '@/entities/project/model/project.types';
import { getProjectRowList } from '@/entities/project/services/project.services';

export const metadata: Metadata = { title: '프로젝트 관리' };

/** 읽지 못하면 null 을 낸다. 화면은 오류 상태를 그린다 */
async function loadProjectRowList(): Promise<ProjectRowData[] | null> {
    try {
        return await getProjectRowList();
    } catch (error) {
        console.error(error);
        return null;
    }
}

/** 프로젝트마다 댓글의 수와 확인할 수. 읽지 못하면 빈 값을 낸다. 목록은 그대로 그린다 */
async function loadCommentCounts(): Promise<Record<string, CommentAdminCountData>> {
    try {
        return await getCommentAdminCounts(COMMENT_TARGET.PROJECT);
    } catch (error) {
        console.error(error);
        return {};
    }
}

export default async function AdminProjectListPage() {
    const [projects, commentCounts] = await Promise.all([
        loadProjectRowList(),
        loadCommentCounts(),
    ]);

    return (
        <Suspense fallback={<AdminGuardFallback />}>
            <AdminGuard>
                <main className="mx-auto flex max-w-page flex-col gap-8 px-gutter py-10">
                    <div>
                        <h1 className="text-section font-bold text-strong">프로젝트</h1>
                        <p className="mt-1 text-body text-muted-foreground">
                            포트폴리오에 싣는 프로젝트를 관리한다
                        </p>
                    </div>
                    {projects ? (
                        <ProjectList projects={projects} commentCounts={commentCounts} />
                    ) : (
                        <ProjectError retryHref="/admin/projects" />
                    )}
                </main>
            </AdminGuard>
        </Suspense>
    );
}
