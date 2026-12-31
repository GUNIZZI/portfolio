import { POST_MESSAGES } from '@/entities/post/model/post.messages';
import type { PostDetailData } from '@/entities/post/model/post.types';
import Icon from '@/shared/ui/icon/Icon';
import LocaleLink from '@/shared/ui/localeLink/LocaleLink';
import Panel from '@/shared/ui/panel/Panel';
import TiptapViewer from '@/shared/ui/tiptapViewer/TiptapViewer';
import { getMessages } from '@/shared/util/getMessages';
import { CONTENT_LANG } from '@/config/locale';

import PostActionBar from './PostActionBar';
import PostPager from './PostPager';

interface OwnProps {
    post: PostDetailData;
    /**
     * 공유하는 주소. 페이지가 사이트의 주소에 글의 href 를 붙여 넘긴다.
     * 브라우저의 주소는 해시와 쿼리가 붙을 수 있어 쓰지 않는다
     */
    shareUrl: string;
}

/**
 * 글 상세. 머리(출처 · 작성일 · 제목 · 요약 · 태그), 본문, 공유 · 좋아요 줄, 앞뒤 글.
 * 본문은 저장할 때 정제한 HTML 이라 그대로 그린다.(docs/plan/blog/README.md 「상세」)
 */
export default async function PostDetail({ post, shareUrl }: OwnProps) {
    const messages = await getMessages(POST_MESSAGES);
    return (
        <article className="mx-auto flex max-w-page flex-col gap-10 px-gutter pt-6 pb-16">
            <LocaleLink
                href="/blog"
                className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-primary"
            >
                <Icon name="arrowRight" size={16} strokeWidth={2} className="rotate-180" />
                All Posts
            </LocaleLink>

            <header className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-3">
                    <span className="rounded-md bg-badge px-2 py-0.75 text-2xs font-semibold">
                        {post.source}
                    </span>
                    {post.dateText && post.dateTime ? (
                        <time
                            dateTime={post.dateTime}
                            className="text-caption text-muted-foreground"
                        >
                            {post.dateText}
                        </time>
                    ) : null}
                </div>
                <h1
                    lang={CONTENT_LANG}
                    className="text-contact leading-tight font-bold text-strong"
                >
                    {post.title}
                </h1>
                <p lang={CONTENT_LANG} className="text-lead text-foreground">
                    {post.summary}
                </p>
                {post.tags.length > 0 ? (
                    <ul aria-label={messages.tags} className="flex flex-wrap gap-1.5">
                        {post.tags.map((tag) => (
                            <li key={tag} className="rounded-md bg-chip px-2 py-0.75 text-2xs">
                                {tag}
                            </li>
                        ))}
                    </ul>
                ) : null}
            </header>

            <Panel className="p-[clamp(20px,5vw,48px)]">
                <div lang={CONTENT_LANG}>
                    <TiptapViewer content={post.body} />
                </div>
            </Panel>

            {/* 다른 글로 옮기면 돌려받은 수와 보내는 중인 상태를 버리고 새로 그린다 */}
            <PostActionBar key={post.id} postId={post.id} title={post.title} shareUrl={shareUrl} />

            <PostPager prev={post.prev} next={post.next} />
        </article>
    );
}
