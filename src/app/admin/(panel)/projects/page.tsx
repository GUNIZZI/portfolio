import { Suspense } from 'react';
import type { Metadata } from 'next';
import { connection } from 'next/server';

import { RefreshOnReturn } from '@/widgets/adminReturn';
import { AdminGuard, AdminGuardFallback } from '@/features/adminAuth';
import { ProjectError, ProjectList } from '@/features/projectEditor';
import { COMMENT_TARGET } from '@/entities/comment/model/comment.constants';
import type { CommentAdminCountData } from '@/entities/comment/model/comment.types';
import { getCommentAdminCounts } from '@/entities/comment/services/comment.services';
import type { ProjectRowData } from '@/entities/project/model/project.types';
import { getProjectRowList } from '@/entities/project/services/project.services';

export const metadata: Metadata = { title: '프로젝트 관리' };

/** 데이터를 불러오지 못하면 null 을 반환하고 화면에 오류를 표시한다 */
async function loadProjectRowList(): Promise<ProjectRowData[] | null> {
    try {
        return await getProjectRowList();
    } catch (error) {
        console.error(error);
        return null;
    }
}

/** 프로젝트마다 전체 댓글 수와 관리자가 확인해야 할 댓글 수. 조회에 실패하면 빈 값을 반환하되 목록은 그대로 표시한다 */
async function loadCommentCounts(): Promise<Record<string, CommentAdminCountData>> {
    try {
        return await getCommentAdminCounts(COMMENT_TARGET.PROJECT);
    } catch (error) {
        console.error(error);
        return {};
    }
}

/**
 * 목록의 본문. 세션을 확인한 뒤에 그려지도록 AdminGuard 안에 둔다.
 * 댓글의 수는 캐시하지 않고 요청마다 읽는다. 빌드에서 미리 그리는 중에 읽으면 저장소 SDK 가 난수를 만들어 빌드가 실패한다
 */
async function ProjectListContent() {
    await connection();
    const [projects, commentCounts] = await Promise.all([
        loadProjectRowList(),
        loadCommentCounts(),
    ]);

    return projects ? (
        <ProjectList projects={projects} commentCounts={commentCounts} />
    ) : (
        <ProjectError retryHref="/admin/projects" />
    );
}

export default function AdminProjectListPage() {
    return (
        <Suspense fallback={<AdminGuardFallback />}>
            <AdminGuard>
                <RefreshOnReturn>
                    <main className="mx-auto flex max-w-page flex-col gap-8 px-gutter py-10">
                        <div>
                            <h1 className="text-section font-bold text-strong">프로젝트</h1>
                            <p className="mt-1 text-body text-muted-foreground">
                                포트폴리오에 싣는 프로젝트를 관리한다
                            </p>
                        </div>
                        <ProjectListContent />
                    </main>
                </RefreshOnReturn>
            </AdminGuard>
        </Suspense>
    );
}
