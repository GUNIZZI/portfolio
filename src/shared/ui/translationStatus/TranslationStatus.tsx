'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { Languages } from 'lucide-react';

import { cn } from '@/shared/util/cn';
import { TRANSLATION_STATUS, type TranslationStateData } from '@/shared/util/translation';
import { LOCALE_LABELS } from '@/config/locale';

import { Button } from '../button/button';

interface OwnProps {
    /** 언어마다의 번역 상태. 페이지가 저장소에서 읽어 넘긴다 */
    items: TranslationStateData[];
    /** 「다시 번역」 을 눌러 번역하는 중인가 */
    isRetranslating: boolean;
    onRetranslate: () => void;
    className?: string;
}

/** 상태마다의 이름과 글자색 */
const STATE_VIEW: Record<TranslationStateData['status'], { name: string; className: string }> = {
    [TRANSLATION_STATUS.DONE]: { name: '완료', className: 'text-foreground' },
    [TRANSLATION_STATUS.PENDING]: { name: '번역 중', className: 'text-muted-foreground' },
    [TRANSLATION_STATUS.FAILED]: { name: '실패', className: 'text-destructive' },
    NONE: { name: '번역 없음', className: 'text-muted-foreground' },
};

/** 번역하는 중인 언어가 있을 때 화면을 다시 읽는 간격(ms)과 횟수. 5분이 지나면 그만 읽는다 */
const REFRESH_INTERVAL_MS = 5000;
const REFRESH_COUNT_MAX = 60;

/**
 * 저장한 글의 번역 상태 한 줄. 언어마다 완료 · 번역 중 · 실패를 적고, 실패한 언어는 어느 검사에서 걸렸는지 아래에 적는다.
 * 번역을 마친 언어는 「번역 보기」 를 펼쳐 번역한 글을 읽는다.(2027-01-01 사용자 결정)
 * 번역을 고치는 입력은 없다. 원문을 고쳐 다시 저장하거나 「다시 번역」 을 누른다.(2026-12-31 사용자 결정)
 * 번역하는 중인 언어가 있으면 끝날 때까지 화면을 주기적으로 다시 읽는다
 */
export default function TranslationStatus({
    items,
    isRetranslating,
    onRetranslate,
    className,
}: OwnProps) {
    const router = useRouter();
    const hasPending = items.some((item) => item.status === TRANSLATION_STATUS.PENDING);
    const failedItems = items.filter((item) => item.status === TRANSLATION_STATUS.FAILED);
    const doneItems = items.filter((item) => item.texts.length > 0);

    useEffect(() => {
        if (!hasPending) return;

        let count = 0;
        const timer = window.setInterval(() => {
            count += 1;
            router.refresh();
            if (count >= REFRESH_COUNT_MAX) {
                window.clearInterval(timer);
            }
        }, REFRESH_INTERVAL_MS);
        return () => {
            window.clearInterval(timer);
        };
    }, [hasPending, router]);

    return (
        <div className={cn('flex flex-col gap-2 text-caption', className)}>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <span className="font-semibold text-strong">번역</span>
                <ul aria-live="polite" className="flex flex-wrap gap-x-4 gap-y-1">
                    {items.map((item) => {
                        const view = STATE_VIEW[isRetranslating ? 'PENDING' : item.status];
                        return (
                            <li key={item.locale} className="flex items-center gap-1.5">
                                <span lang={item.locale} className="text-muted-foreground">
                                    {LOCALE_LABELS[item.locale]}
                                </span>
                                <span className={cn('font-medium', view.className)}>
                                    {view.name}
                                </span>
                            </li>
                        );
                    })}
                </ul>
                <Button
                    type="button"
                    variant="outlineSlim"
                    size="2xs"
                    isLoading={isRetranslating}
                    onClick={onRetranslate}
                    className="ml-auto"
                >
                    <Languages aria-hidden="true" /> 다시 번역
                </Button>
            </div>
            {!isRetranslating && failedItems.length > 0 ? (
                <ul className="flex flex-col gap-1 text-muted-foreground">
                    {failedItems.map((item) => (
                        <li key={item.locale}>
                            <span lang={item.locale}>{LOCALE_LABELS[item.locale]}</span> ·{' '}
                            {item.reason}
                        </li>
                    ))}
                </ul>
            ) : null}
            {!isRetranslating && doneItems.length > 0 ? (
                <details>
                    <summary className="cursor-pointer text-muted-foreground">번역 보기</summary>
                    <div className="mt-2 flex flex-col gap-4">
                        {doneItems.map((item) => (
                            <div key={item.locale} lang={item.locale}>
                                <p className="font-semibold text-strong">
                                    {LOCALE_LABELS[item.locale]}
                                </p>
                                {/* 글에는 고유한 값이 없고 같은 글이 겹칠 수 있어 자리를 key 로 쓴다 */}
                                <ol className="mt-1 flex flex-col gap-1 text-foreground">
                                    {item.texts.map((text, index) => (
                                        <li key={index} className="whitespace-pre-line">
                                            {text}
                                        </li>
                                    ))}
                                </ol>
                            </div>
                        ))}
                    </div>
                </details>
            ) : null}
        </div>
    );
}
