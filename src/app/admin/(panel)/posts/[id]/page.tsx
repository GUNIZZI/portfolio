import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { AdminGuard, AdminGuardFallback } from '@/features/adminAuth';
import { CommentSection } from '@/features/commentManager';
import { PostError, PostForm } from '@/features/postManager';
import { COMMENT_TARGET } from '@/entities/comment/model/comment.constants';
import type { PostEditorData } from '@/entities/post/model/post.types';
import { getPostEditor } from '@/entities/post/services/post.services';

export const metadata: Metadata = { title: '글 수정' };

const LOAD_FAILED = 'LOAD_FAILED';

/** 조회에 실패하면 LOAD_FAILED 를 반환한다. 요청한 id 에 해당하는 글이 없으면 null 을 반환한다 */
async function loadPostEditor(id: string): Promise<PostEditorData | typeof LOAD_FAILED | null> {
    try {
        return await getPostEditor(id);
    } catch (error) {
        console.error(error);
        return LOAD_FAILED;
    }
}

/**
 * 주소의 id 를 읽는 부분. params 는 요청마다 달라 Suspense 안에서 읽는다.
 * 세션을 먼저 검사한다. 로그인하지 않은 사람에게는 그 id 의 글이 있는지도 알리지 않는다
 */
async function PostEditContent({ params }: Pick<PageProps<'/admin/posts/[id]'>, 'params'>) {
    const { id } = await params;
    const post = await loadPostEditor(id);
    if (!post) notFound();

    return (
        <main className="mx-auto flex max-w-page flex-col gap-8 px-gutter py-10">
            <div>
                <h1 className="text-section font-bold text-strong">글 수정</h1>
                <p className="mt-1 text-body text-muted-foreground">
                    글을 고치고 공개 여부를 정한다
                </p>
            </div>
            {post === LOAD_FAILED ? (
                <PostError retryHref={`/admin/posts/${id}`} />
            ) : (
                <>
                    <PostForm post={post} />
                    {/* 댓글은 폼과 따로 읽는다. 읽는 동안에도 폼을 쓸 수 있다.(docs/plan/comment/README.md 「댓글 관리」) */}
                    <Suspense fallback={null}>
                        <CommentSection targetType={COMMENT_TARGET.POST} targetId={id} />
                    </Suspense>
                </>
            )}
        </main>
    );
}

export default function AdminPostEditPage({ params }: PageProps<'/admin/posts/[id]'>) {
    return (
        <Suspense fallback={<AdminGuardFallback />}>
            <AdminGuard>
                <PostEditContent params={params} />
            </AdminGuard>
        </Suspense>
    );
}
