import type { Metadata } from 'next';

import { Backdrop } from '@/widgets/backdrop';
import { Contact } from '@/widgets/contact';
import { Footer } from '@/widgets/footer';
import { BlogDoodles } from '@/features/blogDoodles';
import { PostExplorer } from '@/features/postExplorer';
import { getPostList } from '@/entities/post/services/post.services';

export const metadata: Metadata = {
    title: '블로그',
    description: '일하면서 만난 이슈를 정리한 글',
};

export default async function BlogPage() {
    const posts = await getPostList();

    return (
        <>
            <Backdrop>
                <BlogDoodles page="list" />
            </Backdrop>
            <div className="relative z-raised flex flex-1 flex-col">
                <main className="flex-1">
                    <PostExplorer posts={posts} />
                    <Contact />
                </main>
                <Footer />
            </div>
        </>
    );
}
