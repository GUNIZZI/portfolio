'use client';

import { useEffect, useRef, useState } from 'react';

import { Check, Copy } from 'lucide-react';

import { Button } from '@/shared/ui/button/button';
import { Input } from '@/shared/ui/input/input';
import { useMessages } from '@/shared/util/useLocale';

import { COPIED_MARK_MS } from '../model/postDetail.constants';
import { POST_DETAIL_MESSAGES } from '../model/postDetail.messages';

/** 복사의 결과. 모달을 닫았다 열면 이 컴포넌트를 새로 그려 처음(idle)으로 돌아간다 */
type CopyResult = 'idle' | 'copied' | 'failed';

interface OwnProps {
    /** 칸에 보여 주고 복사하는 주소. 서버가 만든 글의 절대 주소다 */
    url: string;
    /** 칸의 이름이 되는 소제목의 id */
    labelId: string;
}

/**
 * 공유 모달의 주소 칸과 복사 버튼. 주소는 읽기 전용이고 길면 칸 안에서 잘린다.
 * 복사의 결과는 토스트가 아니라 여기서 알린다. 토스트는 모달의 배경 뒤에 깔린다.
 * 복사하면 버튼의 아이콘을 잠깐 체크로 바꾸고 스크린 리더에 읽어 준다. 복사하지 못하면 칸 아래에 적는다.
 * (docs/plan/blog/README.md 「공유」, wireframe.html 의 P-01)
 */
export default function PostShareUrlField({ url, labelId }: OwnProps) {
    const messages = useMessages(POST_DETAIL_MESSAGES);
    const [result, setResult] = useState<CopyResult>('idle');
    // 체크를 되돌리는 타이머. 다시 복사하거나 모달이 닫히면 지운다
    const timerRef = useRef<number | null>(null);
    // 복사하는 동안 다시 누른 것은 버린다. 두 요청이 겹치면 먼저 끝난 쪽의 타이머가 체크를 일찍 지운다
    const isCopyingRef = useRef(false);
    // 모달이 닫힌 뒤에 끝난 복사는 결과도 타이머도 남기지 않는다
    const isMountedRef = useRef(true);

    function clearTimer() {
        if (timerRef.current !== null) {
            window.clearTimeout(timerRef.current);
            timerRef.current = null;
        }
    }

    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
            clearTimer();
        };
    }, []);

    async function hndlCopy() {
        if (isCopyingRef.current) return;
        isCopyingRef.current = true;
        clearTimer();
        try {
            await navigator.clipboard.writeText(url);
            if (!isMountedRef.current) return;
            // 성공하면 앞의 실패 문구도 함께 사라진다
            setResult('copied');
            timerRef.current = window.setTimeout(() => {
                timerRef.current = null;
                setResult('idle');
            }, COPIED_MARK_MS);
        } catch {
            if (isMountedRef.current) setResult('failed');
        } finally {
            isCopyingRef.current = false;
        }
    }

    return (
        <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
                <Input
                    readOnly
                    size="md"
                    value={url}
                    aria-labelledby={labelId}
                    // 줄 안에서 남은 폭만 쓴다. 긴 주소는 칸 밖으로 나가지 않고 끝이 줄임표로 잘린다
                    className="flex-1 truncate"
                />
                <Button
                    variant="outlineSlim"
                    size="md"
                    aria-label={messages.copy}
                    title={messages.copy}
                    className="size-11 shrink-0 items-center justify-center px-0"
                    onClick={() => {
                        void hndlCopy();
                    }}
                >
                    {result === 'copied' ? (
                        <Check aria-hidden="true" />
                    ) : (
                        <Copy aria-hidden="true" />
                    )}
                </Button>
            </div>
            {/* 늘 그려 둔다. 글이 들어올 때 스크린 리더가 읽는다. 눈에는 버튼의 체크로 알린다 */}
            <p role="status" className="sr-only">
                {result === 'copied' ? messages.copied : ''}
            </p>
            {result === 'failed' ? (
                <p role="alert" className="text-caption text-destructive">
                    {messages.copyFailed}
                </p>
            ) : null}
        </div>
    );
}
