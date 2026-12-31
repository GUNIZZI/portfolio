'use client';

import { type RefObject, useEffect, useId, useMemo, useRef, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';

import { submitCommentAction } from '@/entities/comment/actions/comment.actions';
import { COMMENT_LIMIT, type CommentTarget } from '@/entities/comment/model/comment.constants';
import { COMMENT_MESSAGES } from '@/entities/comment/model/comment.messages';
import {
    type CommentFormType,
    type CommentInputType,
    createCommentInputSchema,
} from '@/entities/comment/model/comment.schemas';
import { COMMENT_SUBMIT_STATUS } from '@/entities/comment/model/comment.types';
import { Button } from '@/shared/ui/button/button';
import { Field, FieldError } from '@/shared/ui/field/field';
import { Input } from '@/shared/ui/input/input';
import { Textarea } from '@/shared/ui/textarea/textarea';
import { useToast } from '@/shared/ui/toast/ToastProvider';
import { useMessages } from '@/shared/util/useLocale';

import { COMMENT_THREAD_MESSAGES } from '../model/commentThread.messages';

interface OwnProps {
    targetType: CommentTarget;
    targetId: string;
    /** 답글을 다는 댓글의 id. 맨 위의 댓글을 남기는 폼이면 null */
    parentId: string | null;
    /** 방문자가 페이지에 들어온 시각(ms). 자동 입력을 가리는 데 쓴다 */
    visitedAtRef: RefObject<number | null>;
    /** 답글 입력 폼을 닫는다. 맨 위의 폼에는 없다 */
    hndlClose?: () => void;
}

/**
 * 댓글이나 답글을 남기는 폼. 이름 · 비밀번호 · 글이 모두 있어야 남길 수 있다.
 * 검증은 스키마가 하고 서버가 같은 스키마로 다시 본다. 거부되면 적은 값을 그대로 두어 고쳐서 다시 남길 수 있다.
 * 사람에게 보이지 않는 입력란 1개와 페이지에 들어온 뒤 걸린 시간으로 자동 입력을 가린다.
 * (docs/plan/comment/README.md 「입력」 · 「검증」)
 */
export default function CommentForm({
    targetType,
    targetId,
    parentId,
    visitedAtRef,
    hndlClose,
}: OwnProps) {
    const messages = useMessages(COMMENT_THREAD_MESSAGES);
    const { fieldError } = useMessages(COMMENT_MESSAGES);
    // 오류 문구를 화면의 언어로 내는 스키마. 규칙은 서버가 쓰는 스키마와 같다
    const schema = useMemo(() => createCommentInputSchema(fieldError), [fieldError]);
    const nameId = useId();
    const passwordId = useId();
    const messageId = useId();
    const websiteRef = useRef<HTMLInputElement>(null);
    const [rejectMessage, setRejectMessage] = useState<string | null>(null);
    const toast = useToast();
    const isReply = parentId !== null;

    const {
        register,
        handleSubmit,
        setError,
        setFocus,
        resetField,
        control,
        formState: { errors, isSubmitting },
    } = useForm<CommentFormType, unknown, CommentInputType>({
        resolver: zodResolver(schema),
        defaultValues: { name: '', password: '', message: '' },
        mode: 'onChange',
    });
    const [name, password, message] = useWatch({ control, name: ['name', 'password', 'message'] });
    const isEmpty = name.trim() === '' || password === '' || message.trim() === '';

    // 답글 버튼으로 연 폼은 바로 적을 수 있게 초점을 옮긴다
    useEffect(() => {
        if (isReply) {
            setFocus('name');
        }
    }, [isReply, setFocus]);

    async function hndlValid(input: CommentInputType) {
        setRejectMessage(null);
        const now = Date.now();
        const result = await submitCommentAction({
            ...input,
            targetType,
            targetId,
            parentId,
            website: websiteRef.current?.value ?? '',
            elapsedMs: now - (visitedAtRef.current ?? now),
        });

        switch (result.status) {
            case COMMENT_SUBMIT_STATUS.PUBLISHED:
            case COMMENT_SUBMIT_STATUS.HELD:
                if (result.status === COMMENT_SUBMIT_STATUS.PUBLISHED) {
                    toast.success(messages.published);
                } else {
                    toast.info(messages.held);
                }
                // 이름과 비밀번호는 남겨 이어서 적을 수 있게 한다
                resetField('message');
                hndlClose?.();
                break;
            case COMMENT_SUBMIT_STATUS.INVALID:
                for (const field of ['name', 'password', 'message'] as const) {
                    const fieldError = result.fieldErrors?.[field];
                    if (fieldError) {
                        setError(field, { message: fieldError });
                    }
                }
                break;
            case COMMENT_SUBMIT_STATUS.RATE_LIMITED:
            case COMMENT_SUBMIT_STATUS.REJECTED:
            case COMMENT_SUBMIT_STATUS.FAILED:
                if (result.bannedWord) {
                    setRejectMessage(messages.bannedWord(result.bannedWord));
                    break;
                }
                setRejectMessage(
                    result.reason
                        ? messages.rejectReason[result.reason](result.waitMinutes ?? 1)
                        : messages.reject[result.status],
                );
                break;
        }
    }

    return (
        <form
            noValidate
            aria-busy={isSubmitting || undefined}
            onSubmit={(event) => {
                void handleSubmit(hndlValid)(event);
            }}
            className="flex flex-col gap-3"
        >
            {/* 넓은 화면에서는 이름과 비밀번호가 한 줄이다. 좁은 화면에서는 세로로 쌓는다 */}
            <div className="grid gap-3 md:grid-cols-2">
                <Field data-invalid={errors.name ? true : undefined}>
                    <Input
                        id={nameId}
                        size="md"
                        aria-label={messages.namePlaceholder}
                        aria-invalid={errors.name ? true : undefined}
                        placeholder={messages.namePlaceholder}
                        autoComplete="nickname"
                        disabled={isSubmitting}
                        afterLabel={`${name.length}/${COMMENT_LIMIT.NAME_MAX}`}
                        {...register('name')}
                    />
                    <FieldError>{errors.name?.message}</FieldError>
                </Field>
                <Field data-invalid={errors.password ? true : undefined}>
                    <Input
                        id={passwordId}
                        type="password"
                        size="md"
                        aria-label={messages.passwordPlaceholder}
                        aria-invalid={errors.password ? true : undefined}
                        placeholder={messages.passwordPlaceholder}
                        // 사이트의 로그인 비밀번호가 아니다. 저장해 둔 비밀번호를 채우지 않게 한다
                        autoComplete="new-password"
                        maxLength={COMMENT_LIMIT.PASSWORD_MAX}
                        disabled={isSubmitting}
                        {...register('password')}
                    />
                    <FieldError>{errors.password?.message}</FieldError>
                </Field>
            </div>
            <Field data-invalid={errors.message ? true : undefined}>
                <Textarea
                    id={messageId}
                    size="md"
                    rows={3}
                    aria-label={messages.messagePlaceholder}
                    aria-invalid={errors.message ? true : undefined}
                    placeholder={messages.messagePlaceholder}
                    autoComplete="off"
                    disabled={isSubmitting}
                    {...register('message')}
                />
                <FieldError>{errors.message?.message}</FieldError>
            </Field>
            {/* 사람은 채우지 않는 입력란. 자동으로 폼을 채우는 프로그램을 가린다. 보이지 않고 초점도 받지 않는다 */}
            <div aria-hidden="true" className="sr-only">
                <input
                    ref={websiteRef}
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                />
            </div>
            {rejectMessage ? (
                <p role="alert" className="text-caption text-destructive">
                    {rejectMessage}
                </p>
            ) : null}
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <p className="text-caption text-muted-foreground">
                    <span className="mr-2 text-foreground">
                        {message.length}/{COMMENT_LIMIT.MESSAGE_MAX}
                    </span>
                    {messages.notice}
                </p>
                <div className="flex shrink-0 items-center justify-end gap-2">
                    {hndlClose ? (
                        <Button
                            type="button"
                            variant="outlineSlim"
                            size="sm"
                            disabled={isSubmitting}
                            className="items-center"
                            onClick={hndlClose}
                        >
                            {messages.cancel}
                        </Button>
                    ) : null}
                    <Button
                        type="submit"
                        size="sm"
                        disabled={isEmpty || isSubmitting}
                        isLoading={isSubmitting}
                        className="items-center"
                    >
                        {messages.submit}
                    </Button>
                </div>
            </div>
        </form>
    );
}
