'use client';

import { type SyntheticEvent, useId, useState } from 'react';

import { Dialog } from 'radix-ui';

import { deleteCommentAction } from '@/entities/comment/actions/comment.actions';
import { COMMENT_LIMIT } from '@/entities/comment/model/comment.constants';
import { COMMENT_DELETE_STATUS } from '@/entities/comment/model/comment.types';
import { Button } from '@/shared/ui/button/button';
import { Field, FieldError } from '@/shared/ui/field/field';
import { Input } from '@/shared/ui/input/input';
import { useToast } from '@/shared/ui/toast/ToastProvider';
import { cn } from '@/shared/util/cn';

import { THREAD_MESSAGE, toDeleteWaitMessage } from '../model/commentThread.constants';

interface OwnProps {
    /** 지울 댓글의 id. null 이면 창을 닫는다 */
    commentId: string | null;
    hndlClose: () => void;
}

/**
 * 삭제 확인 창(P-04). 남길 때 적은 비밀번호를 받아 댓글을 지운다. 비밀번호가 틀리면 창을 그대로 두고 문구를 그린다.
 * 확인 창(ConfirmDialogProvider)에는 입력란을 넣을 수 없어 창을 따로 둔다. 모양은 그 창과 같다.
 * 연출은 두지 않는다.(docs/plan/comment/README.md 「모션」)
 */
export default function CommentDeleteDialog({ commentId, hndlClose }: OwnProps) {
    const passwordId = useId();
    const [password, setPassword] = useState('');
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const toast = useToast();

    function close() {
        setPassword('');
        setErrorMessage(null);
        hndlClose();
    }

    /** 지우는 동안에는 Esc 와 바깥을 누르는 것으로 닫히지 않게 한다 */
    function hndlDismiss(event: Event) {
        if (isDeleting) {
            event.preventDefault();
        }
    }

    async function hndlSubmit(event: SyntheticEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!commentId || password === '') {
            return;
        }
        setErrorMessage(null);
        setIsDeleting(true);
        const result = await deleteCommentAction(commentId, password);
        setIsDeleting(false);

        switch (result.status) {
            case COMMENT_DELETE_STATUS.DELETED:
                toast.success(THREAD_MESSAGE.DELETED);
                close();
                break;
            case COMMENT_DELETE_STATUS.NOT_FOUND:
                toast.warning(THREAD_MESSAGE.DELETE_NOT_FOUND);
                close();
                break;
            case COMMENT_DELETE_STATUS.WRONG_PASSWORD:
                setErrorMessage(THREAD_MESSAGE.DELETE_WRONG_PASSWORD);
                break;
            case COMMENT_DELETE_STATUS.TOO_MANY_TRIES:
                setErrorMessage(toDeleteWaitMessage(result.waitMinutes ?? 1));
                break;
            case COMMENT_DELETE_STATUS.FAILED:
                setErrorMessage(THREAD_MESSAGE.DELETE_FAILED);
                break;
        }
    }

    return (
        <Dialog.Root
            open={commentId !== null}
            onOpenChange={(isOpen) => {
                if (!isOpen && !isDeleting) {
                    close();
                }
            }}
        >
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-modal bg-background/80 backdrop-blur-sm" />
                <Dialog.Content
                    aria-busy={isDeleting || undefined}
                    onEscapeKeyDown={hndlDismiss}
                    onPointerDownOutside={hndlDismiss}
                    onInteractOutside={hndlDismiss}
                    className={cn(
                        // 배치. 화면 가운데에 둔다
                        'fixed top-1/2 left-1/2 z-modal -translate-x-1/2 -translate-y-1/2',
                        'w-[calc(100%-2rem)] max-w-md',
                        // 모양
                        'rounded-card border border-border-card bg-card p-6 shadow-lg',
                    )}
                >
                    <Dialog.Title className="text-lead font-bold text-strong">
                        {THREAD_MESSAGE.DELETE_TITLE}
                    </Dialog.Title>
                    <Dialog.Description className="mt-2 text-body text-foreground">
                        {THREAD_MESSAGE.DELETE_DESCRIPTION}
                    </Dialog.Description>
                    <form
                        noValidate
                        onSubmit={(event) => {
                            void hndlSubmit(event);
                        }}
                        className="mt-5 flex flex-col gap-5"
                    >
                        <Field data-invalid={errorMessage ? true : undefined}>
                            <Input
                                id={passwordId}
                                type="password"
                                size="md"
                                aria-label={THREAD_MESSAGE.PASSWORD_PLACEHOLDER}
                                aria-invalid={errorMessage ? true : undefined}
                                placeholder={THREAD_MESSAGE.PASSWORD_PLACEHOLDER}
                                autoComplete="off"
                                maxLength={COMMENT_LIMIT.PASSWORD_MAX}
                                disabled={isDeleting}
                                value={password}
                                onChange={(event) => {
                                    setPassword(event.target.value);
                                }}
                            />
                            <FieldError>{errorMessage}</FieldError>
                        </Field>
                        <div className="flex justify-end gap-2">
                            <Button
                                type="button"
                                variant="outlineSlim"
                                size="sm"
                                disabled={isDeleting}
                                className="items-center"
                                onClick={close}
                            >
                                {THREAD_MESSAGE.CANCEL}
                            </Button>
                            <Button
                                type="submit"
                                variant="destructive"
                                size="sm"
                                disabled={password === '' || isDeleting}
                                isLoading={isDeleting}
                                className="items-center"
                            >
                                {THREAD_MESSAGE.DELETE}
                            </Button>
                        </div>
                    </form>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
