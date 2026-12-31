'use client';

import { useId, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { CornerDownRight } from 'lucide-react';

import {
    deleteCommentByAdminAction,
    setCommentStatusAction,
    submitAdminReplyAction,
} from '@/entities/comment/actions/comment.actions';
import { COMMENT_LIMIT, COMMENT_STATUS } from '@/entities/comment/model/comment.constants';
import { COMMENT_MESSAGES } from '@/entities/comment/model/comment.messages';
import { cleanCommentMessage } from '@/entities/comment/model/comment.schemas';
import {
    COMMENT_CHANGE_STATUS,
    type CommentAdminNodeData,
    type CommentChangeStatus,
} from '@/entities/comment/model/comment.types';
import { useConfirmDialog } from '@/shared/ui/alertDialog/ConfirmDialogProvider';
import { Button } from '@/shared/ui/button/button';
import NewBadge from '@/shared/ui/newBadge/NewBadge';
import { Textarea } from '@/shared/ui/textarea/textarea';
import { useToast } from '@/shared/ui/toast/ToastProvider';
import { markAdminChanged } from '@/shared/util/adminFreshness';
import { HOLD_REASON_LABEL } from '@/shared/util/adminMemo';
import { cn } from '@/shared/util/cn';

import { MANAGER_MESSAGE, STATUS_LABEL } from '../model/commentManager.constants';

interface OwnProps {
    comment: CommentAdminNodeData;
}

/**
 * 관리 화면의 댓글 1건과 그 답글. 상태와 신고 수를 보여 주고 공개 · 숨김 · 삭제 · 답글 버튼을 둔다.
 * 이름과 날짜는 왼쪽에, 신고 수와 버튼은 같은 줄의 오른쪽 끝에 둔다. 답글은 앞에 꺾인 화살표를 둔다.(2026-12-16 사용자 결정)
 * 공개와 숨김은 확인 창 없이 바로 바꾼다. 삭제는 되돌릴 수 없어 확인 창(P-08)을 거친다.
 * 지운 댓글은 답글이 있을 때 곳만 남아 문구만 그린다.(docs/plan/comment/README.md 「댓글 관리」)
 */
export default function CommentAdminItem({ comment }: OwnProps) {
    const replyId = useId();
    const [isReplying, setIsReplying] = useState(false);
    const [reply, setReply] = useState('');
    const [isPending, startTransition] = useTransition();
    const router = useRouter();
    const toast = useToast();
    const { addConfirmDialog } = useConfirmDialog();
    const isPublic = comment.status === COMMENT_STATUS.PUBLIC;
    const isHidden = comment.status === COMMENT_STATUS.HIDDEN;
    const isHeld = comment.status === COMMENT_STATUS.HELD;
    const replyLength = cleanCommentMessage(reply).length;
    // 답글이 이 댓글보다 한 단 들어가는가. 3단까지만 들여쓴다
    const isIndented = comment.depth < COMMENT_LIMIT.INDENT_MAX;

    function run(
        change: () => Promise<CommentChangeStatus>,
        savedMessage: string,
        hndlSaved?: () => void,
    ) {
        startTransition(async () => {
            const status = await change();
            markAdminChanged();
            if (status === COMMENT_CHANGE_STATUS.FAILED) {
                toast.error(MANAGER_MESSAGE.FAILED);
                return;
            }
            if (status === COMMENT_CHANGE_STATUS.INVALID) {
                toast.error(MANAGER_MESSAGE.INVALID);
                return;
            }
            // 이미 없어진 댓글이어도 구역은 지금 상태로 맞춘다
            if (status === COMMENT_CHANGE_STATUS.SAVED) {
                toast.success(savedMessage);
                hndlSaved?.();
            } else {
                toast.warning(MANAGER_MESSAGE.NOT_FOUND);
            }
            router.refresh();
        });
    }

    function hndlAskDelete() {
        addConfirmDialog({
            variant: 'delete',
            title: MANAGER_MESSAGE.DELETE_TITLE,
            description: MANAGER_MESSAGE.DELETE_DESCRIPTION,
            confirmText: '삭제',
            cancelText: '취소',
            onConfirm: () => {
                run(() => deleteCommentByAdminAction(comment.id), MANAGER_MESSAGE.DELETED);
            },
        });
    }

    function hndlReply() {
        run(
            () => submitAdminReplyAction({ parentId: comment.id, message: reply }),
            MANAGER_MESSAGE.REPLIED,
            () => {
                setReply('');
                setIsReplying(false);
            },
        );
    }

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
                    className="mt-3 size-4 shrink-0 text-decorative"
                />
            ) : null}
            <div className="min-w-0 flex-1">
                {comment.isDeleted ? (
                    <p className="py-3 text-body text-decorative">
                        {MANAGER_MESSAGE.DELETED_COMMENT}
                    </p>
                ) : (
                    <article className="flex flex-col gap-1.5 py-2">
                        <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                                <span className="text-caption font-semibold wrap-anywhere text-strong">
                                    {comment.name}
                                </span>
                                {/* 남긴 지 24시간이 지나지 않은 댓글이다.(2026-12-29 사용자 결정) */}
                                {comment.isNew ? <NewBadge label={MANAGER_MESSAGE.NEW} /> : null}
                                {comment.isAdmin ? (
                                    <span className="rounded-md bg-badge px-2 py-0.75 text-2xs font-semibold">
                                        {COMMENT_MESSAGES.ko.adminLabel}
                                    </span>
                                ) : null}
                                <span className="text-2xs text-muted-foreground tabular-nums">
                                    {comment.createdAtText ?? '—'}
                                </span>
                                <span
                                    className={cn(
                                        'text-2xs',
                                        // 확인을 기다리는 보류와 숨김만 도드라지게 적는다. 보류는 경고 색이다.(2026-12-29 사용자 결정)
                                        isPublic && 'text-muted-foreground',
                                        isHeld && 'font-semibold text-warning',
                                        isHidden && 'font-semibold text-strong',
                                    )}
                                >
                                    {STATUS_LABEL[comment.status]}
                                </span>
                            </div>
                            <div className="ml-auto flex shrink-0 items-center gap-2">
                                {comment.reportCount > 0 ? (
                                    <span className="text-2xs font-semibold text-warning tabular-nums">
                                        신고 {comment.reportCount}
                                    </span>
                                ) : null}
                                {isPublic ? null : (
                                    <Button
                                        variant="outline"
                                        size="2xs"
                                        aria-label={`${comment.name}의 댓글 공개`}
                                        disabled={isPending}
                                        className="items-center"
                                        onClick={() => {
                                            run(
                                                () =>
                                                    setCommentStatusAction(
                                                        comment.id,
                                                        COMMENT_STATUS.PUBLIC,
                                                    ),
                                                MANAGER_MESSAGE.PUBLISHED,
                                            );
                                        }}
                                    >
                                        공개
                                    </Button>
                                )}
                                {isHidden ? null : (
                                    <Button
                                        variant="outline"
                                        size="2xs"
                                        aria-label={`${comment.name}의 댓글 숨김`}
                                        disabled={isPending}
                                        className="items-center"
                                        onClick={() => {
                                            run(
                                                () =>
                                                    setCommentStatusAction(
                                                        comment.id,
                                                        COMMENT_STATUS.HIDDEN,
                                                    ),
                                                MANAGER_MESSAGE.HIDDEN,
                                            );
                                        }}
                                    >
                                        숨김
                                    </Button>
                                )}
                                {isPublic ? (
                                    <Button
                                        variant="outline"
                                        size="2xs"
                                        aria-expanded={isReplying}
                                        aria-label={`${comment.name}의 댓글에 답글`}
                                        disabled={isPending}
                                        className="items-center"
                                        onClick={() => {
                                            setIsReplying((current) => !current);
                                        }}
                                    >
                                        답글
                                    </Button>
                                ) : null}
                                <Button
                                    variant="destructive"
                                    size="2xs"
                                    aria-label={`${comment.name}의 댓글 삭제`}
                                    disabled={isPending}
                                    className="items-center"
                                    onClick={hndlAskDelete}
                                >
                                    삭제
                                </Button>
                            </div>
                        </header>
                        <p className="text-body wrap-anywhere whitespace-pre-line text-foreground">
                            {comment.replyTo ? (
                                <span className="mr-1.5 font-semibold text-primary">
                                    @{comment.replyTo}
                                </span>
                            ) : null}
                            {comment.message}
                        </p>
                        {comment.holdReason ? (
                            <p className="text-caption wrap-anywhere text-muted-foreground">
                                {HOLD_REASON_LABEL}: {comment.holdReason}
                            </p>
                        ) : null}
                        {isReplying ? (
                            <div className="flex flex-col gap-2 pt-2">
                                <Textarea
                                    id={replyId}
                                    size="sm"
                                    rows={2}
                                    aria-label={MANAGER_MESSAGE.REPLY_PLACEHOLDER}
                                    placeholder={MANAGER_MESSAGE.REPLY_PLACEHOLDER}
                                    disabled={isPending}
                                    value={reply}
                                    onChange={(event) => {
                                        setReply(event.target.value);
                                    }}
                                />
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-caption text-muted-foreground tabular-nums">
                                        {replyLength}/{COMMENT_LIMIT.MESSAGE_MAX}
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <Button
                                            variant="outlineSlim"
                                            size="2xs"
                                            disabled={isPending}
                                            className="items-center"
                                            onClick={() => {
                                                setIsReplying(false);
                                            }}
                                        >
                                            취소
                                        </Button>
                                        <Button
                                            size="2xs"
                                            disabled={
                                                replyLength === 0 ||
                                                replyLength > COMMENT_LIMIT.MESSAGE_MAX ||
                                                isPending
                                            }
                                            className="items-center"
                                            onClick={hndlReply}
                                        >
                                            등록
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        ) : null}
                    </article>
                )}
                {comment.replies.length > 0 ? (
                    <ul
                        className={cn(
                            'flex flex-col',
                            // 3단을 넘는 답글은 더 들어가지 않는다. 화살표와 틈의 폭만큼 되돌린다
                            !isIndented && '-ml-6',
                        )}
                    >
                        {comment.replies.map((item) => (
                            <CommentAdminItem key={item.id} comment={item} />
                        ))}
                    </ul>
                ) : null}
            </div>
        </li>
    );
}
