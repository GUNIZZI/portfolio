import Link from 'next/link';

import type { PostAdminPageData } from '@/entities/post/model/post.types';
import {
    getPostAdminPage,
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

/** 읽지 못하면 null 을 낸다. 화면은 오류 상태를 그린다 */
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

/**
 * 블로그 관리(S-01). 블로그의 글을 상태로 걸러 보고, 공개하거나 숨기거나 지운다. 글 등록(S-04)으로 가는 버튼을 둔다.
 * 주소 쿼리를 읽으므로 Suspense 안에 둔다.(docs/plan/admin/posts/README.md)
 */
export default async function PostManager({ searchParams }: OwnProps) {
    const { status, page: pageParam } = await searchParams;
    const filter = parsePostStatusFilter(status);
    const page = parsePostPage(pageParam);
    const data = await loadAdminPage(filter, page);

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
                        <StatusTabs filter={filter} counts={data.counts} />
                        <Button asChild size="xs" className="items-center">
                            <Link href={POST_NEW_ROUTE}>+ 글 등록</Link>
                        </Button>
                    </div>
                    <PostTable filter={filter} data={data} />
                </div>
            ) : (
                <PostError retryHref={toListHref(filter, page)} />
            )}
        </main>
    );
}
