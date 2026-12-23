import Link from 'next/link';

import { COMMENT_TARGET } from '@/entities/comment/model/comment.constants';
import type { CommentAdminCountData } from '@/entities/comment/model/comment.types';
import { getCommentAdminCounts } from '@/entities/comment/services/comment.services';
import type { PostAdminPageData } from '@/entities/post/model/post.types';
import {
    getPostAdminPage,
    getPostLikeCounts,
    parsePostPage,
    parsePostStatusFilter,
} from '@/entities/post/services/post.services';
import { Button } from '@/shared/ui/button/button';

import { POST_NEW_ROUTE, toListHref } from '../model/postManager.constants';
import PostError from './PostError';
import PostTable from './PostTable';
import StatusTabs from './StatusTabs';

interface OwnProps {
    /** 페이지의 주소 쿼리. 탭(`status`)과 페이지(`page`)를 읽는다 */
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** 데이터를 불러오지 못하면 null 을 반환하고 화면에 오류를 표시한다 */
async function loadAdminPage(
    ...args: Parameters<typeof getPostAdminPage>
): Promise<PostAdminPageData | null> {
    try {
        return await getPostAdminPage(...args);
    } catch (error) {
        console.error(error);
        return null;
    }
}

/** 글마다 전체 댓글 수와 관리자가 확인해야 할 댓글 수. 조회에 실패하면 빈 값을 반환하되 목록은 그대로 표시한다 */
async function loadCommentCounts(): Promise<Record<string, CommentAdminCountData>> {
    try {
        return await getCommentAdminCounts(COMMENT_TARGET.POST);
    } catch (error) {
        console.error(error);
        return {};
    }
}

/**
 * 글마다의 좋아요 수. 조회에 실패하면 null 을 반환하되 목록은 그대로 표시한다.
 * 빈 값은 누른 글이 없다는 뜻이라, 읽지 못한 것과 구분하려고 null 로 둔다
 */
async function loadLikeCounts(): Promise<Record<string, number> | null> {
    try {
        return await getPostLikeCounts();
    } catch (error) {
        console.error(error);
        return null;
    }
}

/**
 * 블로그 관리(S-01). 블로그의 글을 상태로 걸러 보고, 공개하거나 숨기거나 지운다. 글 등록(S-04)으로 가는 버튼을 둔다.
 * 주소 쿼리를 읽으므로 Suspense 안에 둔다.(docs/plan/admin/posts/README.md)
 */
export default async function PostManager({ searchParams }: OwnProps) {
    const { status, page: pageParam } = await searchParams;
    const filter = parsePostStatusFilter(status);
    const page = parsePostPage(pageParam);
    const [data, commentCounts, likeCounts] = await Promise.all([
        loadAdminPage(filter, page),
        loadCommentCounts(),
        loadLikeCounts(),
    ]);

    return (
        <main className="mx-auto flex max-w-page flex-col gap-8 px-gutter py-10">
            <div>
                <h1 className="text-section font-bold text-strong">블로그</h1>
                <p className="mt-1 text-body text-muted-foreground">
                    블로그의 글을 확인하고 공개한다
                </p>
            </div>
            {data ? (
                <div className="flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-4">
                            <StatusTabs filter={filter} counts={data.counts} />
                            <p className="text-caption text-muted-foreground tabular-nums">
                                홈 노출 {data.featuredCount}건
                            </p>
                        </div>
                        <Button asChild size="xs" className="items-center">
                            <Link href={POST_NEW_ROUTE}>+ 글 등록</Link>
                        </Button>
                    </div>
                    <PostTable
                        filter={filter}
                        data={data}
                        commentCounts={commentCounts}
                        likeCounts={likeCounts}
                    />
                </div>
            ) : (
                <PostError retryHref={toListHref(filter, page)} />
            )}
        </main>
    );
}
