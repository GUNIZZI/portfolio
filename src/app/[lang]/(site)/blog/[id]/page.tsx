import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import JsonLd from '@/_app/JsonLd';
import { PAGE_MESSAGES } from '@/_app/page.messages';
import { Backdrop } from '@/widgets/backdrop';
import { Contact } from '@/widgets/contact';
import { Footer } from '@/widgets/footer';
import { BlogDoodles } from '@/features/blogDoodles';
import { CommentThread, CommentThreadFallback } from '@/features/commentThread';
import { PostDetail } from '@/features/postDetail';
import { COMMENT_TARGET } from '@/entities/comment/model/comment.constants';
import { getPost, getPostIdList } from '@/entities/post/services/post.services';
import LogoLoader from '@/shared/ui/logoLoader/LogoLoader';
import { getMessages } from '@/shared/util/getMessages';
import { CONTENT_LANG, OG_LOCALES } from '@/config/locale';
import { SITE, SITE_URL } from '@/config/site';

/**
 * 공개한 글이 하나도 없을 때 대신 넘기는 id. 이 id 의 글은 없어 「찾을 수 없음」 을 그린다.
 * 캐시 컴포넌트를 켠 상태에서는 미리 그릴 주소가 0개면 빌드가 실패한다.
 * (node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-static-params.md 「With Cache Components」)
 */
const PLACEHOLDER_ID = '__none__';

/** 빌드할 때 공개한 글의 상세를 모두 미리 그린다 */
export async function generateStaticParams() {
    const ids = await getPostIdList();
    return (ids.length > 0 ? ids : [PLACEHOLDER_ID]).map((id) => ({ id }));
}

export async function generateMetadata({
    params,
}: PageProps<'/[lang]/blog/[id]'>): Promise<Metadata> {
    const { id } = await params;
    const post = await getPost(id);
    if (!post) {
        return { title: (await getMessages(PAGE_MESSAGES)).blog.title };
    }
    return {
        title: post.title,
        description: post.summary,
        // 본문은 어느 언어의 주소에서나 한국어다. 대표 주소를 한국어 주소 하나로 모아 같은 글이 여러 주소로 색인되지 않게 한다
        alternates: { canonical: `/blog/${id}` },
        // openGraph 는 상위 값과 합쳐지지 않고 통째로 바뀐다. 루트의 항목을 다시 적는다 (src/app/[lang]/layout.tsx)
        openGraph: {
            type: 'article',
            // 본문이 한국어다
            locale: OG_LOCALES[CONTENT_LANG],
            siteName: SITE.name,
            url: `/blog/${id}`,
            ...(post.dateTime ? { publishedTime: post.dateTime } : {}),
        },
    };
}

/**
 * 주소의 id 를 읽는 부분만 따로 둔다. 작업 상세와 같은 짜임이다.(src/app/[lang]/(site)/project/[id]/page.tsx)
 * params 를 Suspense 밖에서 읽으면 헤더 · 푸터 같은 틀까지 주소를 기다리게 되어, 목록에서 넘어올 때 바로 열리지 않는다.
 * 빌드한 뒤에 공개한 글은 처음 열 때 본문 위치에 로고 로더가 보인다
 */
async function BlogDetailContent({ params }: Pick<PageProps<'/[lang]/blog/[id]'>, 'params'>) {
    const { id } = await params;
    const post = await getPost(id);
    if (!post) notFound();

    return (
        <>
            <JsonLd
                data={{
                    '@context': 'https://schema.org',
                    '@type': 'BlogPosting',
                    headline: post.title,
                    description: post.summary,
                    url: `${SITE_URL}${post.href}`,
                    ...(post.dateTime ? { datePublished: post.dateTime } : {}),
                    author: { '@type': 'Person', name: SITE.name, url: SITE_URL },
                }}
            />
            <PostDetail post={post} shareUrl={`${SITE_URL}${post.href}`} />
        </>
    );
}

/**
 * 댓글 영역. 본문과 따로 읽어 본문은 미리 그린 그대로 두고, 댓글을 읽는 동안에는 이 자리에만 로더를 둔다.
 * 글이 없으면 그리지 않는다. 「찾을 수 없음」 은 본문 쪽이 그린다.(docs/plan/comment/README.md 「구성」)
 */
async function BlogDetailComments({ params }: Pick<PageProps<'/[lang]/blog/[id]'>, 'params'>) {
    const { id } = await params;
    if (!(await getPost(id))) {
        return null;
    }

    return <CommentThread targetType={COMMENT_TARGET.POST} targetId={id} />;
}

export default function BlogDetailPage({ params }: PageProps<'/[lang]/blog/[id]'>) {
    return (
        <>
            <Backdrop>
                <BlogDoodles page="detail" />
            </Backdrop>
            <div className="relative z-raised flex flex-1 flex-col">
                <main className="flex-1">
                    <Suspense fallback={<LogoLoader />}>
                        <BlogDetailContent params={params} />
                    </Suspense>
                    <Suspense fallback={<CommentThreadFallback />}>
                        <BlogDetailComments params={params} />
                    </Suspense>
                    <Contact />
                </main>
                <Footer />
            </div>
        </>
    );
}
