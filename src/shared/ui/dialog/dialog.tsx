'use client';

import type { ReactElement, ReactNode } from 'react';

import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';

import { cn } from '@/shared/util/cn';
import { useMessages } from '@/shared/util/useLocale';
import { DURATION, EASE } from '@/style/tokens/motion';

import { Button } from '../button/button';
import { DIALOG_MESSAGES } from './dialog.messages';

/*
 * 화면 가운데에 뜨는 모달. radix-ui 의 Dialog 를 감쌌다.
 * (docs/plan/blog/README.md 「공유」 · 검토 필요 사항 43번, 2026-12-23 사용자 결정)
 * 딤 · 면 · 층 · 연출은 확인 창과 같다. 같은 값을 여기에 한 번 더 적었다.
 * (../alertDialog/alertDialog.tsx, docs/plan/blog/README.md 검토 필요 사항 44번)
 * 확인 창과 다른 점은 3가지다. 바깥의 배경을 눌러도 닫히고, 닫기 버튼이 있고, 설명 문장이 없다.
 */

/** 딤. 옅어지며 나타나고 사라진다. 확인 창의 OVERLAY_VARIANTS 와 같다 */
const OVERLAY_VARIANTS = {
    closed: { opacity: 0, transition: { duration: DURATION.fast, ease: EASE.exit } },
    open: { opacity: 1, transition: { duration: DURATION.fast, ease: EASE.enter } },
};

/** 카드. 옅어지며 95% 크기에서 커지고, 닫힐 때는 거꾸로다. 확인 창의 CONTENT_VARIANTS 와 같다 */
const CONTENT_VARIANTS = {
    closed: { opacity: 0, scale: 0.95, transition: { duration: DURATION.fast, ease: EASE.exit } },
    open: { opacity: 1, scale: 1, transition: { duration: DURATION.fast, ease: EASE.enter } },
};

interface OwnProps {
    /** 누르면 모달을 여는 버튼. 요소 하나여야 하고 ref 와 받은 속성을 DOM 의 버튼에 넘겨야 한다 */
    trigger: ReactElement;
    /** 모달의 제목. 모달의 이름이 된다 */
    title: string;
    /** 제목 아래의 본문 */
    children: ReactNode;
    /** 열림 상태. 쓰는 쪽이 쥔다 */
    open: boolean;
    /** 열림 상태가 바뀌어야 할 때 바뀔 값으로 부른다 */
    onOpenChange: (open: boolean) => void;
}

/**
 * 트리거와 모달 한 쌍.
 * 닫기 버튼, 바깥의 배경, Esc 로 닫힌다. 닫히면 포커스가 트리거로 돌아간다.
 * 열려 있는 동안 포커스는 모달 안에서만 돌고 뒤의 화면은 누를 수 없다. Radix 가 한다.
 * 트리거의 aria-expanded · aria-haspopup · aria-controls 도 Radix 가 붙인다.
 */
function Dialog({ trigger, title, children, open, onOpenChange }: OwnProps) {
    const messages = useMessages(DIALOG_MESSAGES);
    return (
        <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
            <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger>
            {/* 닫혀도 바로 걷어 내지 않는다. 사라지는 연출이 끝나면 AnimatePresence 가 걷어 낸다 */}
            <AnimatePresence>
                {open ? (
                    <DialogPrimitive.Portal forceMount>
                        <DialogPrimitive.Overlay asChild forceMount>
                            <motion.div
                                data-slot="dialog-overlay"
                                className="fixed inset-0 z-modal bg-background/80 backdrop-blur-sm"
                                variants={OVERLAY_VARIANTS}
                                initial="closed"
                                animate="open"
                                exit="closed"
                            />
                        </DialogPrimitive.Overlay>
                        <DialogPrimitive.Content asChild forceMount>
                            <motion.div
                                data-slot="dialog-content"
                                className={cn(
                                    // 배치. 화면 가운데에 띄우고, 좁은 화면에서는 양옆을 16px 씩 남긴다.
                                    // 가운데로 옮기는 것은 translate 속성이라 연출의 scale(transform)과 겹치지 않는다
                                    'fixed top-1/2 left-1/2 z-modal grid w-full max-w-[calc(100%-2rem)] -translate-1/2 gap-6 sm:max-w-md',
                                    // 낮은 화면(눕힌 폰, 확대)에서는 위아래를 16px 씩 남기고 안에서 스크롤한다.
                                    // 닫기 버튼과 본문이 화면 밖으로 잘리지 않는다
                                    'max-h-[calc(100dvh-2rem)] overflow-y-auto',
                                    // 모양
                                    'rounded-card border border-border-card bg-card p-6',
                                )}
                                variants={CONTENT_VARIANTS}
                                initial="closed"
                                animate="open"
                                exit="closed"
                            >
                                <div className="flex items-center justify-between gap-4">
                                    <DialogPrimitive.Title
                                        data-slot="dialog-title"
                                        className="text-lead font-bold text-strong"
                                    >
                                        {title}
                                    </DialogPrimitive.Title>
                                    <DialogPrimitive.Close asChild>
                                        {/* 면은 44px 정사각형이다. 카드의 여백 쪽으로 8px 내어 X 를 모서리에 가깝게 둔다 */}
                                        <Button
                                            variant="ghost"
                                            size="md"
                                            aria-label={messages.close}
                                            title={messages.close}
                                            className="-my-2 -mr-2 size-11 shrink-0 items-center justify-center px-0"
                                        >
                                            <X aria-hidden="true" />
                                        </Button>
                                    </DialogPrimitive.Close>
                                </div>
                                {children}
                            </motion.div>
                        </DialogPrimitive.Content>
                    </DialogPrimitive.Portal>
                ) : null}
            </AnimatePresence>
        </DialogPrimitive.Root>
    );
}

export { Dialog };
