import { getFeaturedPostList } from '@/entities/post/services/post.services';
import Icon from '@/shared/ui/icon/Icon';
import LocaleLink from '@/shared/ui/localeLink/LocaleLink';
import MarkerHeading from '@/shared/ui/markerHeading/MarkerHeading';
import { getMessages } from '@/shared/util/getMessages';

import { FEATURED_POSTS_MESSAGES } from '../model/featuredPosts.messages';
import FeaturedPostCard from './FeaturedPostCard';
import FeaturedPostGrid from './FeaturedPostGrid';

/**
 * 홈의 기술 글 섹션. 공개하고 홈 노출을 켠 글을 최근 것부터 모두 그린다.
 * 글은 이 섹션이 직접 읽는다. 읽지 못하면 감싼 ErrorBoundary 가 이 섹션 자리에만 오류 칸을 그린다.
 * (docs/plan/home/README.md 「기술 글 섹션」)
 */
export default async function FeaturedPosts() {
    const [posts, messages] = await Promise.all([
        getFeaturedPostList(),
        getMessages(FEATURED_POSTS_MESSAGES),
    ]);

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="flex items-center gap-3.5">
                    <Icon name="pencil" size={44} strokeWidth={2} className="text-doodle-violet" />
                    <div>
                        <MarkerHeading>ENGINEERING STORIES</MarkerHeading>
                        <p className="mt-1 text-sm text-foreground">{messages.subtitle}</p>
                    </div>
                </div>
                <LocaleLink
                    href="/blog"
                    className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary"
                >
                    Read All Posts
                    <Icon name="arrowRight" size={16} strokeWidth={2} />
                </LocaleLink>
            </div>
            {posts.length > 0 ? (
                <FeaturedPostGrid className="grid gap-4 md:grid-cols-2">
                    {posts.map((post) => (
                        <FeaturedPostCard key={post.id} post={post} />
                    ))}
                </FeaturedPostGrid>
            ) : (
                // 홈에 올린 글이 없어도 섹션은 감추지 않는다
                <p className="py-10 text-center text-body text-muted-foreground">
                    {messages.empty}
                </p>
            )}
        </div>
    );
}
