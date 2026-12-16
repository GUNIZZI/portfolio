import type { Metadata } from 'next';

import { Backdrop } from '@/widgets/backdrop';
import { Contact } from '@/widgets/contact';
import { Footer } from '@/widgets/footer';
import { ProjectCard } from '@/features/featuredProjects';
import { ProjectExplorer } from '@/features/projectExplorer';
import { WorkDoodles } from '@/features/workDoodles';
import { COMMENT_TARGET } from '@/entities/comment/model/comment.constants';
import { getCommentCounts } from '@/entities/comment/services/comment.services';
import { getProjectList } from '@/entities/project/services/project.services';

export const metadata: Metadata = {
    title: '프로젝트',
    description:
        '관리 화면과 대시보드, 디자인 시스템처럼 매일 여는 화면을 만든 작업을 케이스 스터디로 정리했습니다.',
};

/** 작업마다 공개한 댓글의 수. 읽지 못하면 빈 값을 낸다. 목록은 그대로 그린다 */
async function loadCommentCounts(): Promise<Record<string, number>> {
    try {
        return await getCommentCounts(COMMENT_TARGET.PROJECT);
    } catch (error) {
        console.error(error);
        return {};
    }
}

export default async function WorkPage() {
    const [projects, commentCounts] = await Promise.all([getProjectList(), loadCommentCounts()]);
    // 카드는 서버에서 그려 넘긴다. 격자는 거르고 자리를 옮기는 일만 한다
    const items = projects.map((project) => ({
        id: project.id,
        category: project.category,
        card: <ProjectCard project={project} commentCount={commentCounts[project.id] ?? 0} />,
    }));

    return (
        <>
            <Backdrop>
                <WorkDoodles />
            </Backdrop>
            <div className="relative z-raised flex flex-1 flex-col">
                <main className="flex-1">
                    <ProjectExplorer items={items} />
                    <Contact />
                </main>
                <Footer />
            </div>
        </>
    );
}
