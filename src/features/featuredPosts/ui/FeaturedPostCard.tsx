import Link from 'next/link';

import type { PostData } from '@/entities/post/model/post.types';
import { cn } from '@/shared/util/cn';

interface OwnProps {
    post: PostData;
}

/**
 * 홈의 기술 글 카드. 카드 어디를 눌러도 그 글의 상세로 간다.
 * 날짜 · 출처, 제목, 요약, 태그만 둔다. 블로그 목록의 번호 · 낙서 · 밑줄 · 댓글 수는 두지 않는다.
 * (docs/plan/home/README.md 「기술 글 섹션」)
 */
export default function FeaturedPostCard({ post }: OwnProps) {
    return (
        <Link
            href={post.href}
            className="group flex w-full flex-col gap-3 rounded-card border border-border-card bg-card px-5 py-6 md:px-6"
        >
            <div className="flex items-center gap-2 text-caption text-muted-foreground">
                {post.dateText && post.dateTime ? (
                    <>
                        <time dateTime={post.dateTime}>{post.dateText}</time>
                        <span aria-hidden="true">·</span>
                    </>
                ) : null}
                <span className="font-semibold text-foreground">{post.source}</span>
            </div>
            <h3
                className={cn(
                    'text-lead leading-snug font-bold text-strong',
                    'group-hover:text-primary group-focus-visible:text-primary',
                    'transition-colors duration-fast ease-move',
                )}
            >
                {post.title}
            </h3>
            <p className="text-body leading-relaxed text-muted-foreground">{post.summary}</p>
            {post.tags.length > 0 ? (
                <ul aria-label="태그" className="mt-auto flex flex-wrap gap-1.5 pt-1">
                    {post.tags.map((tag) => (
                        <li key={tag} className="rounded-md bg-chip px-2 py-0.75 text-2xs">
                            {tag}
                        </li>
                    ))}
                </ul>
            ) : null}
        </Link>
    );
}
