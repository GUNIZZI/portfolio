import Link from 'next/link';

import type { PostData } from '@/entities/post/model/post.types';
import { cn } from '@/shared/util/cn';

interface OwnProps {
    post: PostData;
}

/**
 * 블로그 목록의 글 한 줄. 줄 어디를 눌러도 그 글의 상세로 간다.
 * 넓은 화면에서는 작성일이 오른쪽에, 좁은 화면에서는 제목 위에 놓인다
 */
export default function PostRow({ post }: OwnProps) {
    return (
        <Link
            href={post.href}
            className={cn(
                // 배치와 모양
                'group flex flex-col-reverse gap-2 rounded-card border border-border-card bg-card px-5 py-4',
                'md:flex-row md:items-start md:justify-between md:gap-6',
                // hover
                'hover:border-brand',
                // 모션
                'transition-colors duration-fast ease-move',
            )}
        >
            <div className="flex min-w-0 flex-col gap-2">
                <h2
                    className={cn(
                        'text-body font-bold text-strong',
                        'group-hover:text-primary',
                        'transition-colors duration-fast ease-move',
                    )}
                >
                    {post.title}
                </h2>
                <p className="text-sm text-muted-foreground">{post.summary}</p>
                <ul aria-label="출처와 태그" className="flex flex-wrap gap-1.5">
                    <li className="rounded-md bg-badge px-2 py-0.75 text-2xs font-semibold">
                        {post.source}
                    </li>
                    {post.tags.map((tag) => (
                        <li key={tag} className="rounded-md bg-chip px-2 py-0.75 text-2xs">
                            {tag}
                        </li>
                    ))}
                </ul>
            </div>
            {post.dateText && post.dateTime ? (
                <time
                    dateTime={post.dateTime}
                    className="shrink-0 text-caption text-muted-foreground"
                >
                    {post.dateText}
                </time>
            ) : null}
        </Link>
    );
}
