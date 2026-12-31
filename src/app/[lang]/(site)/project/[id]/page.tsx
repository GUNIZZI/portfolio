import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { PAGE_MESSAGES } from '@/_app/page.messages';
import { Backdrop } from '@/widgets/backdrop';
import { Contact } from '@/widgets/contact';
import { Footer } from '@/widgets/footer';
import { CommentThread, CommentThreadFallback } from '@/features/commentThread';
import { ProjectDetail } from '@/features/projectDetail';
import { WorkDoodles } from '@/features/workDoodles';
import { COMMENT_TARGET } from '@/entities/comment/model/comment.constants';
import { getProject, getProjectIdList } from '@/entities/project/services/project.services';
import LogoLoader from '@/shared/ui/logoLoader/LogoLoader';
import { getLocale, getMessages } from '@/shared/util/getMessages';
import { CONTENT_LANG, OG_LOCALES } from '@/config/locale';
import { SITE } from '@/config/site';

/**
 * 공개한 작업이 하나도 없을 때 대신 넘기는 id. 이 id 의 작업은 없어 「찾을 수 없음」 을 그린다.
 * 캐시 컴포넌트를 켠 상태에서는 미리 그릴 주소가 0개면 빌드가 실패한다.
 * (node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-static-params.md 「With Cache Components」)
 */
const PLACEHOLDER_ID = '__none__';

/** 빌드할 때 공개한 작업의 상세를 모두 미리 그린다 */
export async function generateStaticParams() {
    const ids = await getProjectIdList();
    return (ids.length > 0 ? ids : [PLACEHOLDER_ID]).map((id) => ({ id }));
}

export async function generateMetadata({
    params,
}: PageProps<'/[lang]/project/[id]'>): Promise<Metadata> {
    const { id } = await params;
    const project = await getProject(id, await getLocale());
    if (!project) {
        return { title: (await getMessages(PAGE_MESSAGES)).project.detailTitle };
    }
    const { image } = project;
    return {
        title: project.title,
        description: project.summary,
        // 본문은 어느 언어의 주소에서나 한국어다. 대표 주소를 한국어 주소 하나로 모아 같은 글이 여러 주소로 색인되지 않게 한다
        alternates: { canonical: `/project/${id}` },
        // openGraph 는 상위 값과 합쳐지지 않고 통째로 바뀐다. 루트의 항목을 다시 적는다 (src/app/[lang]/layout.tsx)
        openGraph: {
            type: 'article',
            // 본문이 한국어다
            locale: OG_LOCALES[CONTENT_LANG],
            siteName: SITE.name,
            url: `/project/${id}`,
            // 썸네일을 공유 미리보기의 이미지로 쓴다. 없으면 사이트 공통 이미지다 (src/app/[lang]/opengraph-image.tsx)
            images: image
                ? [{ url: image.src, width: image.width, height: image.height, alt: image.alt }]
                : ['/opengraph-image'],
        },
    };
}

/**
 * 주소의 id 를 읽는 부분만 따로 둔다.
 * params 를 Suspense 밖에서 읽으면 헤더 · 푸터 같은 틀까지 주소를 기다리게 되어, 목록에서 넘어올 때 바로 열리지 않는다.
 * 미리 그려 둔 작업은 빌드할 때 이 안까지 다 그려지므로 기다리는 화면이 보이지 않는다.
 * 빌드한 뒤에 공개한 작업은 처음 열 때 본문 자리에 로고 로더가 보인다
 */
async function WorkDetailContent({ params }: Pick<PageProps<'/[lang]/project/[id]'>, 'params'>) {
    const { id } = await params;
    const project = await getProject(id, await getLocale());
    if (!project) notFound();

    return <ProjectDetail project={project} />;
}

/**
 * 댓글 영역. 본문과 따로 읽어 본문은 미리 그린 그대로 두고, 댓글을 읽는 동안에는 이 자리에만 로더를 둔다.
 * 작업이 없으면 그리지 않는다. 「찾을 수 없음」 은 본문 쪽이 그린다.(docs/plan/comment/README.md 「구성」)
 */
async function WorkDetailComments({ params }: Pick<PageProps<'/[lang]/project/[id]'>, 'params'>) {
    const { id } = await params;
    if (!(await getProject(id, await getLocale()))) {
        return null;
    }

    return <CommentThread targetType={COMMENT_TARGET.PROJECT} targetId={id} />;
}

export default function WorkDetailPage({ params }: PageProps<'/[lang]/project/[id]'>) {
    return (
        <>
            <Backdrop>
                <WorkDoodles />
            </Backdrop>
            <div className="relative z-raised flex flex-1 flex-col">
                <main className="flex-1">
                    <Suspense fallback={<LogoLoader />}>
                        <WorkDetailContent params={params} />
                    </Suspense>
                    <Suspense fallback={<CommentThreadFallback />}>
                        <WorkDetailComments params={params} />
                    </Suspense>
                    <Contact />
                </main>
                <Footer />
            </div>
        </>
    );
}
