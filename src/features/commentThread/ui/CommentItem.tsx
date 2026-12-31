'use client';

import type { ReactNode } from 'react';

import { CornerDownRight, Reply, Siren, Trash2 } from 'lucide-react';

import { COMMENT_LIMIT } from '@/entities/comment/model/comment.constants';
import { COMMENT_MESSAGES } from '@/entities/comment/model/comment.messages';
import type { CommentNodeData } from '@/entities/comment/model/comment.types';
import { Button } from '@/shared/ui/button/button';
import { cn } from '@/shared/util/cn';
import { useMessages } from '@/shared/util/useLocale';

import { COMMENT_THREAD_MESSAGES } from '../model/commentThread.messages';

/**
 * 댓글의 버튼. 공통 버튼의 ghost 를 아이콘만 있는 동그란 버튼으로 좁힌다. 누르는 면은 44px 이다.
 * 색은 버튼마다 따로 준다. hover 때도 그 색을 지킨다
 */
const ACTION_CLASS = 'flex size-11 items-center justify-center p-0';

interface OwnProps {
    comment: CommentNodeData;
    /** 답글 입력 폼이 열린 댓글의 id. 없으면 null */
    replyingId: string | null;
    /** 그 댓글의 답글 입력 폼을 열거나 닫는다 */
    hndlReplyToggle: (id: string) => void;
    /** 그 댓글의 삭제 확인 창을 연다 */
    hndlAskDelete: (id: string) => void;
    /** 그 댓글의 신고 확인 창을 연다 */
    hndlAskReport: (id: string) => void;
    /** 그 댓글에 답글을 다는 입력 폼 */
    replyForm: (parentId: string) => ReactNode;
}

/**
 * 댓글 1건과 그 답글. 답글은 앞에 꺾인 화살표를 두고 한 단씩 들여쓴다. 3단을 넘으면 같은 곳에 두고 답글을 단 댓글의 이름을 붙인다.
 * 답글 · 삭제 · 신고는 아이콘 버튼이다. 삭제는 destructive, 신고는 warning 색이다.(2026-12-16 사용자 결정)
 * 지웠거나 숨긴 댓글은 답글이 있을 때 곳만 남아 문구만 그린다. 답글 · 삭제 · 신고 버튼은 없다.
 * (docs/plan/comment/README.md 요구사항 8 · 9)
 */
export default function CommentItem({
    comment,
    replyingId,
    hndlReplyToggle,
    hndlAskDelete,
    hndlAskReport,
    replyForm,
}: OwnProps) {
    const messages = useMessages(COMMENT_THREAD_MESSAGES);
    const { adminLabel } = useMessages(COMMENT_MESSAGES);
    const isReplying = replyingId === comment.id;
    // 답글이 이 댓글보다 한 단 들어가는가. 3단까지만 들여쓴다
    const isIndented = comment.depth < COMMENT_LIMIT.INDENT_MAX;

    return (
        <li
            className={cn(
                // 맨 위의 댓글끼리는 실선으로, 답글은 점선으로 가른다. 답글은 꺾인 화살표로 잇는다.(2026-12-16 사용자 결정)
                comment.depth === 0
                    ? 'border-t border-border-card py-2 first:border-t-0'
                    : 'flex gap-2 border-t border-dashed border-border-card',
            )}
        >
            {comment.depth > 0 ? (
                <CornerDownRight
                    aria-hidden="true"
                    className="mt-4 size-4 shrink-0 text-decorative"
                />
            ) : null}
            <div className="min-w-0 flex-1">
                <article className="flex flex-col gap-1 py-2">
                    {comment.removed ? (
                        <p className="py-2 text-sm text-decorative">
                            {messages.removed[comment.removed]}
                        </p>
                    ) : (
                        <>
                            {/* 이름과 날짜는 왼쪽에, 버튼은 같은 줄의 오른쪽 끝에 둔다.(2026-12-16 사용자 결정) */}
                            <header className="flex h-7 items-center justify-between gap-2 pt-2">
                                <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-2xs">
                                    <span className="font-semibold wrap-anywhere text-strong">
                                        {comment.name}
                                    </span>
                                    {comment.isAdmin ? (
                                        <span className="rounded-md bg-badge px-2 py-0.75 text-2xs font-semibold">
                                            {adminLabel}
                                        </span>
                                    ) : null}
                                    {comment.dateTime ? (
                                        <time
                                            dateTime={comment.dateTime}
                                            className="text-2xs text-muted-foreground"
                                        >
                                            {comment.dateText}
                                        </time>
                                    ) : null}
                                </div>
                                {/* 버튼의 면(44px)이 줄을 높이지 않게 위아래를 당긴다 */}
                                <div className="-my-2 -mr-3 flex shrink-0 items-center">
                                    <Button
                                        variant="ghost"
                                        size="2xs"
                                        aria-expanded={isReplying}
                                        aria-label={messages.replyTo(comment.name)}
                                        title={messages.reply}
                                        className={cn(
                                            ACTION_CLASS,
                                            'size-7',
                                            'text-muted-foreground hover:text-strong',
                                        )}
                                        onClick={() => {
                                            hndlReplyToggle(comment.id);
                                        }}
                                    >
                                        <Reply aria-hidden="true" className="size-4" />
                                    </Button>
                                    {/* 관리자의 답글은 방문자가 지우거나 신고하지 못한다 */}
                                    {comment.isAdmin ? null : (
                                        <>
                                            <Button
                                                variant="ghost"
                                                size="2xs"
                                                aria-label={messages.deleteOf(comment.name)}
                                                title={messages.delete}
                                                className={cn(
                                                    ACTION_CLASS,
                                                    'size-7',
                                                    'text-destructive hover:text-destructive',
                                                )}
                                                onClick={() => {
                                                    hndlAskDelete(comment.id);
                                                }}
                                            >
                                                <Trash2 aria-hidden="true" className="size-4" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="2xs"
                                                aria-label={messages.reportOf(comment.name)}
                                                title={messages.report}
                                                className={cn(
                                                    ACTION_CLASS,
                                                    'size-7',
                                                    'text-warning hover:text-warning',
                                                )}
                                                onClick={() => {
                                                    hndlAskReport(comment.id);
                                                }}
                                            >
                                                <Siren aria-hidden="true" className="size-4" />
                                            </Button>
                                        </>
                                    )}
                                </div>
                            </header>
                            <p
                                // 방문자가 쓴 글이라 언어를 알 수 없다. 화면의 언어로 읽히지 않게 비워 둔다
                                lang=""
                                className="text-body wrap-anywhere whitespace-pre-line text-foreground"
                            >
                                {comment.replyTo ? (
                                    <span className="mr-1.5 font-semibold text-primary">
                                        @{comment.replyTo}
                                    </span>
                                ) : null}
                                {comment.message}
                            </p>
                            {isReplying ? (
                                <div className="pt-3 pb-2">{replyForm(comment.id)}</div>
                            ) : null}
                        </>
                    )}
                </article>
                {comment.replies.length > 0 ? (
                    <ul
                        className={cn(
                            'flex flex-col',
                            // 3단을 넘는 답글은 더 들어가지 않는다. 화살표와 틈의 폭만큼 되돌린다
                            !isIndented && '-ml-6',
                        )}
                    >
                        {comment.replies.map((reply) => (
                            <CommentItem
                                key={reply.id}
                                comment={reply}
                                replyingId={replyingId}
                                hndlReplyToggle={hndlReplyToggle}
                                hndlAskDelete={hndlAskDelete}
                                hndlAskReport={hndlAskReport}
                                replyForm={replyForm}
                            />
                        ))}
                    </ul>
                ) : null}
            </div>
        </li>
    );
}
