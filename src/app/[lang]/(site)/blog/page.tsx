import type { Metadata, ResolvingMetadata } from 'next';

import { toLocaleMetadata } from '@/_app/localeMetadata';
import { PAGE_MESSAGES } from '@/_app/page.messages';
import { Backdrop } from '@/widgets/backdrop';
import { Contact } from '@/widgets/contact';
import { Footer } from '@/widgets/footer';
import { BlogDoodles } from '@/features/blogDoodles';
import { PostExplorer } from '@/features/postExplorer';
import { COMMENT_TARGET } from '@/entities/comment/model/comment.constants';
import { getCommentCounts } from '@/entities/comment/services/comment.services';
import { getPostLikeCounts, getPostList } from '@/entities/post/services/post.services';
import { getMessages } from '@/shared/util/getMessages';

export async function generateMetadata(
    _props: unknown,
    parent: ResolvingMetadata,
): Promise<Metadata> {
    const messages = (await getMessages(PAGE_MESSAGES)).blog;

    return {
        title: messages.title,
        description: messages.description,
        ...(await toLocaleMetadata('/blog', parent)),
    };
}

/** 글마다 공개한 댓글의 수. 조회에 실패하면 빈 값을 반환하되 목록은 그대로 표시한다 */
async function loadCommentCounts(): Promise<Record<string, number>> {
    try {
        return await getCommentCounts(COMMENT_TARGET.POST);
    } catch (error) {
        console.error(error);
        return {};
    }
}

/** 글마다의 좋아요 수. 조회에 실패하면 빈 값을 반환하되 목록은 그대로 표시한다 */
async function loadLikeCounts(): Promise<Record<string, number>> {
    try {
        return await getPostLikeCounts();
    } catch (error) {
        console.error(error);
        return {};
    }
}

export default async function BlogPage() {
    const [posts, commentCounts, likeCounts] = await Promise.all([
        getPostList(),
        loadCommentCounts(),
        loadLikeCounts(),
    ]);

    return (
        <>
            <Backdrop>
                <BlogDoodles page="list" />
            </Backdrop>
            <div className="relative z-raised flex flex-1 flex-col">
                <main className="flex-1">
                    <PostExplorer
                        posts={posts}
                        commentCounts={commentCounts}
                        likeCounts={likeCounts}
                    />
                    <Contact />
                </main>
                <Footer />
            </div>
        </>
    );
}
