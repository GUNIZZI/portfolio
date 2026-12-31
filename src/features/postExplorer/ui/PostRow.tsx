import { MessageCircle } from 'lucide-react';

import { POST_MESSAGES } from '@/entities/post/model/post.messages';
import type { PostData } from '@/entities/post/model/post.types';
import {
    DOODLE_FILTER_ID,
    DOODLE_SHAPES,
    DOODLE_TONE_CLASS,
} from '@/shared/ui/doodle/doodle.constants';
import Icon from '@/shared/ui/icon/Icon';
import LocaleLink from '@/shared/ui/localeLink/LocaleLink';
import { cn } from '@/shared/util/cn';
import { getMessages } from '@/shared/util/getMessages';
import { CONTENT_LANG } from '@/config/locale';

import { POST_EXPLORER_MESSAGES } from '../model/postExplorer.messages';
import { toRowDoodle, toRowUnderline } from '../model/postExplorer.utils';

interface DoodleParts {
    d: string;
    drips?: string;
    dots?: readonly (readonly [number, number, number])[];
}

interface OwnProps {
    post: PostData;
    /** 글의 번호. 가장 먼저 쓴 글이 1 이다. 줄 앞에 마커로 적는다 */
    no: number;
    /** 받은 좋아요의 수. 날짜 · 출처 줄의 오른쪽 끝, 댓글 수의 앞에 적는다 */
    likeCount: number;
    /** 공개한 댓글의 수. 날짜 · 출처 줄의 오른쪽 끝에 적는다 */
    commentCount: number;
}

/**
 * 블로그 목록의 글 한 줄. 줄 어디를 눌러도 그 글의 상세로 간다.
 * 넓은 화면에서는 앞에 마커로 쓴 번호를, 오른쪽 아래에 글마다 다른 낙서를 둔다. 낙서는 글의 뒤에 깔리고, 낙서가 없는 글도 있다.
 * 번호 · 밑줄 · 낙서는 장식이라 읽어 주지 않는다. 번호와 밑줄은 hover 하면 주 강조색이 된다
 */
export default async function PostRow({ post, no, likeCount, commentCount }: OwnProps) {
    const [messages, { tags }] = await Promise.all([
        getMessages(POST_EXPLORER_MESSAGES),
        getMessages(POST_MESSAGES),
    ]);
    const doodle = toRowDoodle(post.id);
    const underline = toRowUnderline(post.id);
    const parts: DoodleParts | null = doodle ? DOODLE_SHAPES[doodle.shape] : null;
    const toneClass = doodle ? DOODLE_TONE_CLASS[doodle.tone] : null;

    return (
        <LocaleLink
            href={post.href}
            className={cn(
                // 배치와 모양
                'group relative flex items-stretch gap-7 rounded-card border border-border-card bg-card px-5 py-6',
                'md:px-8 md:py-8',
            )}
        >
            {/*
                글마다 다른 낙서. 낙서가 없는 글도 있다. 줄의 오른쪽 아래에 띄워 자리를 차지하지 않는다. 그 안에서 자리도 글마다 다르다.
                글보다 먼저 두어 글의 뒤에 깔리고, 글자가 읽히게 흐리게 한다. 붓 질감은 Backdrop 이 넣어 둔 필터가 입힌다
            */}
            {doodle && parts && toneClass ? (
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute right-8 bottom-6 grid h-20 w-40 opacity-doodle max-md:hidden"
                >
                    <svg
                        viewBox="0 0 48 48"
                        className={cn(
                            'overflow-visible',
                            doodle.sizeClass,
                            doodle.placeClass,
                            doodle.rotateClass,
                        )}
                    >
                        <g
                            fill="none"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            filter={`url(#${DOODLE_FILTER_ID})`}
                            className={toneClass.stroke}
                        >
                            <path d={parts.d} strokeWidth="5.5" />
                            {parts.drips ? <path d={parts.drips} strokeWidth="2.6" /> : null}
                            {parts.dots?.map(([cx, cy, r]) => (
                                <circle
                                    key={`${cx}-${cy}`}
                                    cx={cx}
                                    cy={cy}
                                    r={r}
                                    stroke="none"
                                    className={toneClass.fill}
                                />
                            ))}
                        </g>
                    </svg>
                </div>
            ) : null}

            <span
                aria-hidden="true"
                className={cn(
                    'w-10 shrink-0 font-marker text-stat leading-none text-decorative max-md:hidden',
                    'group-hover:text-primary',
                    'transition-colors duration-fast ease-move',
                )}
            >
                {String(no).padStart(2, '0')}
            </span>

            <div className="relative flex min-w-0 flex-1 flex-col gap-4">
                <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2 text-caption text-muted-foreground">
                        {post.dateText && post.dateTime ? (
                            <>
                                <time dateTime={post.dateTime}>{post.dateText}</time>
                                <span aria-hidden="true">·</span>
                            </>
                        ) : null}
                        <span className="font-semibold text-foreground">{post.source}</span>
                        {/* 좋아요 수는 보기만 한다. 누르는 곳은 상세다 */}
                        <span className="ml-auto flex items-center gap-1 tabular-nums">
                            <Icon name="heart" size={14} />
                            <span className="sr-only">{messages.likeCount}</span>
                            {likeCount}
                        </span>
                        <span className="flex items-center gap-1 tabular-nums">
                            <MessageCircle aria-hidden="true" className="size-3.5" />
                            <span className="sr-only">{messages.commentCount}</span>
                            {commentCount}
                        </span>
                    </div>
                    <h2
                        lang={CONTENT_LANG}
                        className={cn(
                            'text-lead leading-snug font-bold text-strong md:text-stat',
                            'group-hover:text-primary',
                            'transition-colors duration-fast ease-move',
                        )}
                    >
                        {post.title}
                    </h2>
                    {/* 제목 아래에 마커로 그은 밑줄. 글마다 모양과 길이가 다르다 */}
                    <svg
                        viewBox="0 0 120 10"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                        className={cn('h-2 max-w-full', underline.widthClass)}
                    >
                        <path
                            d={underline.d}
                            fill="none"
                            strokeWidth={4}
                            strokeLinecap="round"
                            className={cn(
                                'stroke-divider',
                                'group-hover:stroke-primary',
                                'transition-colors duration-fast ease-move',
                            )}
                        />
                    </svg>
                </div>
                <p lang={CONTENT_LANG} className="text-body leading-relaxed text-muted-foreground">
                    {post.summary}
                </p>
                {post.tags.length > 0 ? (
                    <ul aria-label={tags} className="flex flex-wrap gap-1.5">
                        {post.tags.map((tag) => (
                            <li key={tag} className="rounded-md bg-chip px-2 py-0.75 text-2xs">
                                {tag}
                            </li>
                        ))}
                    </ul>
                ) : null}
            </div>
        </LocaleLink>
    );
}
