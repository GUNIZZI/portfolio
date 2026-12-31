'use client';

import { type RefObject, useEffect, useId, useMemo, useRef, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';

import { submitGuestbookAction } from '@/entities/guestbook/actions/guestbook.actions';
import { GUESTBOOK_LIMIT } from '@/entities/guestbook/model/guestbook.constants';
import { GUESTBOOK_MESSAGES } from '@/entities/guestbook/model/guestbook.messages';
import {
    createGuestbookInputSchema,
    type GuestbookFormType,
    type GuestbookInputType,
} from '@/entities/guestbook/model/guestbook.schemas';
import {
    GUESTBOOK_SUBMIT_STATUS,
    type GuestbookNoteData,
} from '@/entities/guestbook/model/guestbook.types';
import { Button } from '@/shared/ui/button/button';
import { Field, FieldError } from '@/shared/ui/field/field';
import { Input } from '@/shared/ui/input/input';
import { useToast } from '@/shared/ui/toast/ToastProvider';
import { useMessages } from '@/shared/util/useLocale';

import { GUESTBOOK_WALL_MESSAGES } from '../model/guestbookWall.messages';

interface OwnProps {
    /** 방문자가 페이지에 들어온 시각(ms). 창을 연 시각이 아니다. 자동 입력을 가리는 데 쓴다 */
    visitedAtRef: RefObject<number | null>;
    /** 보내기 시작했거나 끝났다. 보내는 동안 창을 닫지 못하게 막는 데 쓴다 */
    hndlSubmittingChange: (isSubmitting: boolean) => void;
    /** 공개로 저장한 낙서를 낙서 벽의 맨 위에 올린다 */
    hndlPublished: (note: GuestbookNoteData) => void;
    /** 낙서를 받았다. 공개했거나 보류했다. 창을 닫는다 */
    hndlDone: () => void;
}

/**
 * 낙서를 남기는 폼. 낙서 남기기 창 안에 둔다. 이름과 글이 모두 있어야 남길 수 있다.
 * 검증은 스키마가 하고 서버가 같은 스키마로 다시 본다. 거부되면 적은 값을 그대로 두어 고쳐서 다시 남길 수 있다.
 * 사람에게 보이지 않는 입력란 1개와 페이지에 들어온 뒤 걸린 시간으로 자동 입력을 가린다.
 */
export default function GuestbookForm({
    visitedAtRef,
    hndlSubmittingChange,
    hndlPublished,
    hndlDone,
}: OwnProps) {
    const messages = useMessages(GUESTBOOK_WALL_MESSAGES);
    const { fieldError } = useMessages(GUESTBOOK_MESSAGES);
    // 오류 문구를 화면의 언어로 내는 스키마. 규칙은 서버가 쓰는 스키마와 같다
    const schema = useMemo(() => createGuestbookInputSchema(fieldError), [fieldError]);
    const nameId = useId();
    const messageId = useId();
    const websiteRef = useRef<HTMLInputElement>(null);
    const [rejectMessage, setRejectMessage] = useState<string | null>(null);
    const toast = useToast();

    const {
        register,
        handleSubmit,
        setError,
        control,
        formState: { errors, isSubmitting },
    } = useForm<GuestbookFormType, unknown, GuestbookInputType>({
        resolver: zodResolver(schema),
        defaultValues: { name: '', message: '' },
        mode: 'onChange',
    });
    const [name, message] = useWatch({ control, name: ['name', 'message'] });
    const isEmpty = name.trim() === '' || message.trim() === '';

    useEffect(() => {
        hndlSubmittingChange(isSubmitting);
    }, [isSubmitting, hndlSubmittingChange]);

    async function hndlValid(input: GuestbookInputType) {
        setRejectMessage(null);
        const now = Date.now();
        const result = await submitGuestbookAction({
            ...input,
            website: websiteRef.current?.value ?? '',
            elapsedMs: now - (visitedAtRef.current ?? now),
        });

        switch (result.status) {
            case GUESTBOOK_SUBMIT_STATUS.PUBLISHED:
                toast.success(messages.published);
                hndlDone();
                if (result.note) {
                    hndlPublished(result.note);
                }
                break;
            case GUESTBOOK_SUBMIT_STATUS.HELD:
                toast.info(messages.held);
                hndlDone();
                break;
            case GUESTBOOK_SUBMIT_STATUS.INVALID:
                for (const field of ['name', 'message'] as const) {
                    const fieldError = result.fieldErrors?.[field];
                    if (fieldError) {
                        setError(field, { message: fieldError });
                    }
                }
                break;
            case GUESTBOOK_SUBMIT_STATUS.RATE_LIMITED:
            case GUESTBOOK_SUBMIT_STATUS.REJECTED:
            case GUESTBOOK_SUBMIT_STATUS.FAILED:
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
            onSubmit={(event) => {
                void handleSubmit(hndlValid)(event);
            }}
            className="flex flex-col gap-3"
        >
            <Field data-invalid={errors.name ? true : undefined}>
                <Input
                    id={nameId}
                    size="md"
                    aria-label={messages.namePlaceholder}
                    aria-invalid={errors.name ? true : undefined}
                    placeholder={messages.namePlaceholder}
                    autoComplete="nickname"
                    disabled={isSubmitting}
                    afterLabel={`${name.length}/${GUESTBOOK_LIMIT.NAME_MAX}`}
                    {...register('name')}
                />
                <FieldError>{errors.name?.message}</FieldError>
            </Field>
            <Field data-invalid={errors.message ? true : undefined}>
                <Input
                    id={messageId}
                    size="md"
                    aria-label={messages.messagePlaceholder}
                    aria-invalid={errors.message ? true : undefined}
                    placeholder={messages.messagePlaceholder}
                    autoComplete="off"
                    disabled={isSubmitting}
                    afterLabel={`${message.length}/${GUESTBOOK_LIMIT.MESSAGE_MAX}`}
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
            <p className="text-caption text-muted-foreground">{messages.notice}</p>
            {rejectMessage ? (
                <p role="alert" className="text-caption text-destructive">
                    {rejectMessage}
                </p>
            ) : null}
            <Button
                type="submit"
                size="md"
                disabled={isEmpty || isSubmitting}
                className="mt-2 items-center justify-center"
            >
                {messages.submit}
            </Button>
        </form>
    );
}
