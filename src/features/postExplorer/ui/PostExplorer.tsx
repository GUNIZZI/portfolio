import { Suspense } from 'react';

import type { PostData } from '@/entities/post/model/post.types';
import MarkerHeading from '@/shared/ui/markerHeading/MarkerHeading';
import { getMessages } from '@/shared/util/getMessages';

import { POST_EXPLORER_MESSAGES } from '../model/postExplorer.messages';
import type { PostFilterItem } from '../model/postExplorer.types';
import { toSourceList, toTagList } from '../model/postExplorer.utils';
import PostFilterList from './PostFilterList';
import PostFilterListView from './PostFilterListView';
import PostRow from './PostRow';

interface OwnProps {
    /** 공개한 글 전체. 순서가 화면의 순서다 */
    posts: PostData[];
    /** 글마다 공개한 댓글의 수. 글의 id 가 키다. 없는 글은 0이다 */
    commentCounts: Record<string, number>;
    /** 글마다 받은 좋아요의 수. 글의 id 가 키다. 없는 글은 0이다 */
    likeCounts: Record<string, number>;
}

/**
 * 블로그 목록 페이지의 본문. 페이지 제목과, 출처 · 태그로 거를 수 있는 글 목록.
 * 공개한 글이 없으면 필터를 그리지 않고 글이 없다는 문구만 둔다.(docs/plan/blog/README.md 「상태」)
 */
export default async function PostExplorer({ posts, commentCounts, likeCounts }: OwnProps) {
    const messages = await getMessages(POST_EXPLORER_MESSAGES);
    // 줄은 서버에서 그려 넘긴다. 목록은 거르는 일만 한다
    const items: PostFilterItem[] = posts.map((post, index) => ({
        id: post.id,
        source: post.source,
        tags: post.tags,
        // 번호는 먼저 쓴 글부터 센다. 걸러도 글의 번호가 바뀌지 않는다
        row: (
            <PostRow
                post={post}
                no={posts.length - index}
                likeCount={likeCounts[post.id] ?? 0}
                commentCount={commentCounts[post.id] ?? 0}
            />
        ),
    }));

    return (
        <section className="mx-auto flex max-w-page flex-col gap-10 px-gutter pt-6 pb-20">
            <MarkerHeading as="h1" underline="primary" className="text-hero-sub">
                BLOG
            </MarkerHeading>
            {items.length > 0 ? (
                // 주소를 읽기 전에는 전체 목록을 그려 둔다. 미리 그린 HTML 에 글이 다 들어 있다
                <Suspense
                    fallback={
                        <PostFilterListView
                            items={items}
                            sources={toSourceList(items)}
                            tags={toTagList(items)}
                            source={null}
                            tag={null}
                        />
                    }
                >
                    <PostFilterList items={items} />
                </Suspense>
            ) : (
                <p className="py-10 text-center text-body text-muted-foreground">
                    {messages.empty}
                </p>
            )}
        </section>
    );
}
