'use client';

import { useEffect, useRef, useState } from 'react';

import { Info } from 'lucide-react';

import { reportCommentAction } from '@/entities/comment/actions/comment.actions';
import type { CommentTarget } from '@/entities/comment/model/comment.constants';
import type { CommentNodeData } from '@/entities/comment/model/comment.types';
import { useConfirmDialog } from '@/shared/ui/alertDialog/ConfirmDialogProvider';
import { useToast } from '@/shared/ui/toast/ToastProvider';
import { useMessages } from '@/shared/util/useLocale';

import { COMMENT_THREAD_MESSAGES } from '../model/commentThread.messages';
import CommentDeleteDialog from './CommentDeleteDialog';
import CommentForm from './CommentForm';
import CommentItem from './CommentItem';

interface OwnProps {
    targetType: CommentTarget;
    targetId: string;
    /** 맨 위의 댓글. 최근 것부터다 */
    comments: CommentNodeData[];
}

/**
 * 댓글 영역의 입력 폼과 목록. 목록은 서버가 그려 준 것을 그대로 쓴다.
 * 댓글을 남기거나 지우면 서버 액션이 그 대상의 캐시를 지우고, 화면이 새 목록을 받아 다시 그린다.
 * 답글 입력 폼은 한 번에 하나만 연다.(docs/plan/comment/README.md 「답글」)
 */
export default function CommentBoard({ targetType, targetId, comments }: OwnProps) {
    const messages = useMessages(COMMENT_THREAD_MESSAGES);
    const [replyingId, setReplyingId] = useState<string | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    // 방문자가 페이지에 들어온 시각. 서버가 미리 그릴 때 재면 방문한 시각이 아니게 되어 브라우저에서 잰다
    const visitedAtRef = useRef<number | null>(null);
    const toast = useToast();
    const { addConfirmDialog } = useConfirmDialog();

    useEffect(() => {
        visitedAtRef.current = Date.now();
    }, []);

    async function report(id: string) {
        const result = await reportCommentAction(id);
        if (result.isSent) {
            toast.success(messages.reported);
        } else {
            toast.error(messages.reportFailed);
        }
    }

    function hndlAskReport(id: string) {
        addConfirmDialog({
            variant: 'delete',
            title: messages.reportTitle,
            description: messages.reportDescription,
            confirmText: messages.report,
            cancelText: messages.cancel,
            onConfirm: () => {
                void report(id);
            },
        });
    }

    return (
        <>
            <CommentForm
                targetType={targetType}
                targetId={targetId}
                parentId={null}
                visitedAtRef={visitedAtRef}
            />
            {comments.length > 0 ? (
                <ul className="flex flex-col">
                    {comments.map((comment) => (
                        <CommentItem
                            key={comment.id}
                            comment={comment}
                            replyingId={replyingId}
                            hndlReplyToggle={(id) => {
                                setReplyingId((current) => (current === id ? null : id));
                            }}
                            hndlAskDelete={setDeletingId}
                            hndlAskReport={hndlAskReport}
                            replyForm={(parentId) => (
                                <CommentForm
                                    targetType={targetType}
                                    targetId={targetId}
                                    parentId={parentId}
                                    visitedAtRef={visitedAtRef}
                                    hndlClose={() => {
                                        setReplyingId(null);
                                    }}
                                />
                            )}
                        />
                    ))}
                </ul>
            ) : (
                <p className="flex items-center justify-center gap-2 py-8 text-body text-muted-foreground">
                    <Info className="size-5" />
                    {messages.empty}
                </p>
            )}
            <CommentDeleteDialog
                commentId={deletingId}
                hndlClose={() => {
                    setDeletingId(null);
                }}
            />
        </>
    );
}
