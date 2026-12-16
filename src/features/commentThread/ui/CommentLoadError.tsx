'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { Button } from '@/shared/ui/button/button';

import { THREAD_MESSAGE } from '../model/commentThread.constants';

/** 댓글을 읽지 못했을 때 영역의 자리에 그린다. 「다시 시도」 는 화면을 다시 읽는다 */
export default function CommentLoadError() {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();

    return (
        <div role="alert" className="flex flex-col items-start gap-3">
            <p className="text-body text-foreground">{THREAD_MESSAGE.LOAD_FAILED}</p>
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
                {THREAD_MESSAGE.RETRY}
            </Button>
        </div>
    );
}
