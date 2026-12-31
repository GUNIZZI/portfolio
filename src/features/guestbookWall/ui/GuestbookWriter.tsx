'use client';

import { useEffect, useRef, useState } from 'react';

import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { Dialog } from 'radix-ui';

import type { GuestbookNoteData } from '@/entities/guestbook/model/guestbook.types';
import Loader from '@/shared/ui/loader/Loader';
import { cn } from '@/shared/util/cn';
import { useMessages } from '@/shared/util/useLocale';
import { DURATION, EASE } from '@/style/tokens/motion';

import { GUESTBOOK_WALL_MESSAGES } from '../model/guestbookWall.messages';
import GuestbookForm from './GuestbookForm';
import NoteDoodle from './NoteDoodle';
import WriterBrush from './WriterBrush';

/** 딤과 창이 나타나는 연출. 확인 창과 같다.(src/shared/ui/alertDialog/alertDialog.tsx) */
const OVERLAY_VARIANTS = {
    closed: { opacity: 0 },
    open: { opacity: 1, transition: { duration: DURATION.fast, ease: EASE.enter } },
};
const CONTENT_VARIANTS = {
    closed: { opacity: 0, scale: 0.95 },
    open: { opacity: 1, scale: 1, transition: { duration: DURATION.fast, ease: EASE.enter } },
};

interface OwnProps {
    /** 공개로 저장한 낙서를 낙서 벽의 맨 위에 올린다 */
    hndlPublished: (note: GuestbookNoteData) => void;
}

/**
 * 낙서 남기기. 화면의 오른쪽 아래를 따라다니다가 방명록이 끝나는 곳에서 멈추는 버튼을 누르면 창이 열리고, 그 안에서 낙서를 남긴다.
 * 보내는 동안에는 창 전체를 로더로 덮고 닫지 못하게 막는다. AI 검수까지 다녀오느라 몇 초가 걸린다.
 * 낙서를 받으면 창을 닫는다. 거부되면 창을 그대로 두어 고쳐서 다시 남길 수 있다.(2026-12-02 사용자 결정)
 */
export default function GuestbookWriter({ hndlPublished }: OwnProps) {
    const messages = useMessages(GUESTBOOK_WALL_MESSAGES);
    const [isOpen, setIsOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    // 방문자가 페이지에 들어온 시각. 서버가 미리 그릴 때 재면 방문한 시각이 아니게 되어 브라우저에서 잰다
    const visitedAtRef = useRef<number | null>(null);

    useEffect(() => {
        visitedAtRef.current = Date.now();
    }, []);

    /** 보내는 동안에는 Esc 와 바깥을 누르는 것으로 닫히지 않게 한다 */
    function hndlDismiss(event: Event) {
        if (isSubmitting) {
            event.preventDefault();
        }
    }

    return (
        <Dialog.Root
            open={isOpen}
            onOpenChange={(isNextOpen) => {
                if (!isSubmitting) {
                    setIsOpen(isNextOpen);
                }
            }}
        >
            <Dialog.Trigger asChild>
                {/* 붓으로 칠한 자국 위에 붓글씨로 적는다. 마우스를 올리거나 초점을 주면 보라색 붓질이 그 위를 다시 긋는다.
                    알약 모양의 버튼은 낙서 벽 위에서 겉돌았다.(2026-12-04 사용자 결정) */}
                <motion.button
                    type="button"
                    // 붓질(WriterBrush)이 이 상태를 물려받아 긋고 지운다
                    initial="rest"
                    animate="rest"
                    whileHover="paint"
                    whileFocus="paint"
                    className={cn(
                        // 배치. 화면의 아래쪽에 붙어 스크롤을 따라오다가, 방명록이 끝나는 곳에서 멈춘다.
                        // 화면에 고정(fixed)하면 아래의 연락 섹션까지 따라 내려간다.(2026-12-04 사용자 결정)
                        // 위 여백은 묶음(GuestbookBoard)의 간격을 되돌린다. 버튼이 벽 아래에 자리를 더 차지하지 않는다
                        'sticky bottom-6 z-float -mt-14 self-end md:bottom-10',
                        // 넓은 화면에서는 좌우 여백으로 내밀어 오른쪽 낙서를 덜 가린다
                        'lg:-mr-8',
                        'flex -rotate-3 cursor-pointer items-center gap-2 rounded-card px-7 py-4',
                        // 글자
                        'font-graffiti text-graffiti-sm font-normal text-primary-foreground',
                        // 포커스
                        'outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        // 누르면 눌린다. 공통 버튼의 sweep 과 같다
                        'transition-[scale] duration-fast ease-move motion-safe:active:scale-95',
                    )}
                >
                    <WriterBrush />
                    <span className="relative">{messages.write}</span>
                    <NoteDoodle shape="bang" className="relative rotate-12" />
                </motion.button>
            </Dialog.Trigger>
            <Dialog.Portal>
                <Dialog.Overlay asChild>
                    <motion.div
                        variants={OVERLAY_VARIANTS}
                        initial="closed"
                        animate="open"
                        className="fixed inset-0 z-modal bg-background/80 backdrop-blur-sm"
                    />
                </Dialog.Overlay>
                <Dialog.Content
                    asChild
                    aria-describedby={undefined}
                    aria-busy={isSubmitting || undefined}
                    onEscapeKeyDown={hndlDismiss}
                    onPointerDownOutside={hndlDismiss}
                    onInteractOutside={hndlDismiss}
                >
                    <motion.div
                        variants={CONTENT_VARIANTS}
                        initial="closed"
                        animate="open"
                        className={cn(
                            // 배치. 화면 가운데에 둔다
                            'fixed top-1/2 left-1/2 z-modal -translate-x-1/2 -translate-y-1/2',
                            'w-[calc(100%-2rem)] max-w-md',
                            // 모양
                            'overflow-hidden rounded-card border border-border-card bg-card p-6 shadow-lg',
                        )}
                    >
                        <div className="mb-5 flex items-center justify-between gap-4">
                            <Dialog.Title className="font-marker text-2xl font-normal text-strong">
                                {messages.writerTitle}
                            </Dialog.Title>
                            <Dialog.Close
                                aria-label={messages.close}
                                disabled={isSubmitting}
                                className={cn(
                                    // 배치와 모양. 누르는 면은 44px 이다
                                    '-m-2 flex size-11 items-center justify-center rounded-full',
                                    // 글자
                                    'text-muted-foreground',
                                    // hover
                                    'hover:text-strong',
                                    // 포커스
                                    'outline-none focus-visible:ring-2 focus-visible:ring-ring',
                                    // 모션
                                    'transition-colors duration-fast ease-enter',
                                )}
                            >
                                <X aria-hidden="true" className="size-5" />
                            </Dialog.Close>
                        </div>
                        <GuestbookForm
                            visitedAtRef={visitedAtRef}
                            hndlSubmittingChange={setIsSubmitting}
                            hndlPublished={hndlPublished}
                            hndlDone={() => {
                                setIsSubmitting(false);
                                setIsOpen(false);
                            }}
                        />
                        {isSubmitting ? (
                            // 보내는 동안 창 전체를 덮어 아무것도 누르지 못하게 한다
                            <div
                                role="status"
                                className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-card/80 backdrop-blur-sm"
                            >
                                <Loader size="md" />
                                <p className="text-body font-semibold text-strong">
                                    {messages.writing}
                                </p>
                            </div>
                        ) : null}
                    </motion.div>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
