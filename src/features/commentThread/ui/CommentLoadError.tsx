'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { Button } from '@/shared/ui/button/button';
import { useMessages } from '@/shared/util/useLocale';

import { COMMENT_THREAD_MESSAGES } from '../model/commentThread.messages';

/** 댓글을 읽지 못했을 때 영역의 자리에 그린다. 「다시 시도」 는 화면을 다시 읽는다 */
export default function CommentLoadError() {
    const messages = useMessages(COMMENT_THREAD_MESSAGES);
    const router = useRouter();
    const [isPending, startTransition] = useTransition();

    return (
        <div role="alert" className="flex flex-col items-start gap-3">
            <p className="text-body text-foreground">{messages.loadFailed}</p>
            <Button
                variant="outlineSlim"
                size="sm"
                isLoading={isPending}
                className="items-center"
                onClick={() => {
                    startTransition(() => {
                        router.refresh();
                    });
                }}
            >
                {messages.retry}
            </Button>
        </div>
    );
}
