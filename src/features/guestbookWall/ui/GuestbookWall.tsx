'use client';

import {
    type CSSProperties,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    useSyncExternalStore,
    useTransition,
} from 'react';

import { motion } from 'framer-motion';

import {
    loadGuestbookPageAction,
    reportGuestbookAction,
} from '@/entities/guestbook/actions/guestbook.actions';
import type { GuestbookNoteData } from '@/entities/guestbook/model/guestbook.types';
import { useConfirmDialog } from '@/shared/ui/alertDialog/ConfirmDialogProvider';
import Loader from '@/shared/ui/loader/Loader';
import { useToast } from '@/shared/ui/toast/ToastProvider';
import { cn } from '@/shared/util/cn';
import { useMessages } from '@/shared/util/useLocale';

import { NOTE_BRUSH_CLASS, WALL_LAYOUT } from '../model/guestbookWall.constants';
import { GUESTBOOK_WALL_MESSAGES } from '../model/guestbookWall.messages';
import { moreArrowVariants, moreRockVariants } from '../model/guestbookWall.motions';
import { toWallLayout, type WallLayout } from '../model/guestbookWall.utils';
import GuestbookNote from './GuestbookNote';
import NoteDoodle from './NoteDoodle';

/**
 * 방문마다 달라지는 값. 브라우저가 이 파일을 불러올 때 한 번 정한다. 새로 고치면 다시 정해져 낙서의 기울기가 달라진다.
 * 사이트 안에서 페이지를 옮겼다 돌아올 때는 그대로다
 */
const VISIT_SEED = Math.floor(Math.random() * 1_000_000) + 1;

function subscribeNothing() {
    return () => undefined;
}

interface OwnProps {
    /** 최근 것부터 놓인 낙서 */
    notes: GuestbookNoteData[];
    /** 다음 묶음을 읽을 자리. 더 없으면 null */
    nextCursor: string | null;
    /** 방문자가 방금 남긴 낙서의 id. 없으면 null */
    freshId: string | null;
    /** 다음 묶음을 읽었다. 이미 있는 낙서의 아래에 이어 붙인다 */
    hndlLoaded: (notes: GuestbookNoteData[], nextCursor: string | null) => void;
    /** 신고로 숨겨진 낙서를 벽에서 뺀다 */
    hndlHidden: (id: string) => void;
}

/**
 * 낙서 벽(S-01). 공개된 낙서를 벽 전체에 흩어 놓는다. 칸과 줄이 없고, 낙서끼리 겹치지 않는다.
 * 글꼴과 화면 폭에 따라 낙서의 크기가 달라져, 화면에 그린 뒤에 크기를 재서 자리를 정한다. 그때까지 벽을 숨긴다.
 * 최근 낙서가 위에 온다. 마우스를 올리거나 누른 낙서는 맨 앞으로 온다.
 * 낙서 상세는 한 번에 1개만 열린다. 다른 곳을 누르거나 Esc 를 누르면 닫힌다.
 */
export default function GuestbookWall({
    notes,
    nextCursor,
    freshId,
    hndlLoaded,
    hndlHidden,
}: OwnProps) {
    const messages = useMessages(GUESTBOOK_WALL_MESSAGES);
    const [openId, setOpenId] = useState<string | null>(null);
    const [isLoading, startLoading] = useTransition();
    const [hasMoreError, setHasMoreError] = useState(false);
    const toast = useToast();
    const { addConfirmDialog } = useConfirmDialog();
    const wallRef = useRef<HTMLUListElement>(null);
    const [layout, setLayout] = useState<WallLayout | null>(null);
    /** 마지막으로 잰 크기. 같은 크기를 다시 재면 자리를 다시 정하지 않는다 */
    const measuredRef = useRef('');
    // 서버가 그린 화면과 처음에는 같은 값(0)으로 맞추고, 브라우저에서 방문마다의 값으로 바꾼다
    const seed = useSyncExternalStore(
        subscribeNothing,
        () => VISIT_SEED,
        () => 0,
    );

    useLayoutEffect(() => {
        const wall = wallRef.current;
        if (!wall) {
            return;
        }
        const items = Array.from(wall.querySelectorAll<HTMLElement>('[data-guestbook-note]'));
        function measure(target: HTMLElement) {
            // 기울어진 글을 감싸는 네모를 잰다. 낙서(li)의 가운데와 이 네모의 가운데는 같다
            const boxes = items.map((item) => {
                const tilted = item.querySelector('button')?.getBoundingClientRect();
                return {
                    id: item.dataset['guestbookNote'] ?? '',
                    width: Math.ceil(tilted?.width ?? item.offsetWidth),
                    height: Math.ceil(tilted?.height ?? item.offsetHeight),
                    insetX: ((tilted?.width ?? item.offsetWidth) - item.offsetWidth) / 2,
                    insetY: ((tilted?.height ?? item.offsetHeight) - item.offsetHeight) / 2,
                };
            });
            const measured = JSON.stringify([target.clientWidth, boxes]);
            if (measured === measuredRef.current) {
                return;
            }
            measuredRef.current = measured;
            const next = toWallLayout(boxes, target.clientWidth);
            // 배치는 감싸는 네모의 자리다. 낙서는 그 안쪽으로 들여 놓는다
            for (const box of boxes) {
                const spot = next.spots[box.id];
                if (spot) {
                    next.spots[box.id] = {
                        left: Math.round(spot.left + box.insetX),
                        top: Math.round(spot.top + box.insetY),
                    };
                }
            }
            setLayout(next);
        }
        // 벽의 폭이 바뀌거나 글꼴이 늦게 들어와 낙서의 크기가 바뀌면 다시 잰다. 지켜보기 시작할 때도 한 번 잰다
        const observer = new ResizeObserver(() => {
            measure(wall);
        });
        observer.observe(wall);
        for (const item of items) {
            observer.observe(item);
        }
        return () => {
            observer.disconnect();
        };
        // 기울기가 바뀌면 감싸는 네모의 크기가 달라져 다시 잰다
    }, [notes, seed]);

    useEffect(() => {
        if (!openId) {
            return;
        }
        function hndlKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                setOpenId(null);
            }
        }
        function hndlPointerDown(event: PointerEvent) {
            const target = event.target instanceof Element ? event.target : null;
            if (!target?.closest('[data-guestbook-note]')) {
                setOpenId(null);
            }
        }
        document.addEventListener('keydown', hndlKeyDown);
        document.addEventListener('pointerdown', hndlPointerDown);
        return () => {
            document.removeEventListener('keydown', hndlKeyDown);
            document.removeEventListener('pointerdown', hndlPointerDown);
        };
    }, [openId]);

    function hndlMore() {
        if (!nextCursor || isLoading) {
            return;
        }
        startLoading(async () => {
            const page = await loadGuestbookPageAction(nextCursor);
            setHasMoreError(!page);
            if (page) {
                hndlLoaded(page.notes, page.nextCursor);
            }
        });
    }

    async function report(note: GuestbookNoteData) {
        const result = await reportGuestbookAction(note.id);
        if (!result.isSent) {
            toast.error(messages.reportFailed);
            return;
        }
        // 신고를 세었는지와 관계없이 같은 문구다. 2번째 신고인지 알리지 않는다
        toast.success(messages.reported);
        setOpenId(null);
        if (result.isHidden) {
            hndlHidden(note.id);
        }
    }

    function hndlReport(note: GuestbookNoteData) {
        addConfirmDialog({
            variant: 'delete',
            title: messages.reportTitle,
            description: messages.reportDescription,
            confirmText: messages.report,
            cancelText: messages.cancel,
            onConfirm: () => {
                void report(note);
            },
        });
    }

    /** 모든 낙서의 자리가 정해졌는가. 새 낙서가 들어온 직후에는 아직 재지 않았다 */
    const isPlaced = notes.every((note) => layout?.spots[note.id]);

    if (notes.length === 0) {
        return (
            <p className="py-16 text-center text-body text-muted-foreground">{messages.empty}</p>
        );
    }

    return (
        <div className="flex flex-col items-center gap-10">
            <ul
                ref={wallRef}
                aria-label={messages.wall}
                // 낙서가 자리를 직접 잡아 벽의 높이가 저절로 생기지 않는다. 배치에서 나온 높이를 쓰고, 재기 전에는 건수로 짐작한다
                style={
                    {
                        '--wall-h': isPlaced
                            ? `${layout?.height ?? 0}px`
                            : `${notes.length * WALL_LAYOUT.FALLBACK_STEP_REM}rem`,
                    } as CSSProperties
                }
                className={cn(
                    'relative isolate h-(--wall-h) w-full',
                    // 자리를 정하기 전에는 낙서가 한곳에 쌓여 있어 보이지 않게 둔다
                    !isPlaced && 'invisible',
                )}
            >
                {notes.map((note, index) => (
                    <GuestbookNote
                        key={note.id}
                        note={note}
                        spot={layout?.spots[note.id]}
                        seed={seed}
                        // 열린 낙서는 가장 앞의 낙서보다도 앞에 온다
                        depth={note.id === openId ? notes.length + 1 : notes.length - index}
                        isOpen={note.id === openId}
                        isFresh={note.id === freshId}
                        hndlOpen={setOpenId}
                        hndlClose={() => {
                            setOpenId(null);
                        }}
                        hndlReport={hndlReport}
                    />
                ))}
            </ul>
            {nextCursor ? (
                <div className="flex flex-col items-center gap-3">
                    {hasMoreError ? (
                        <p role="alert" className="text-caption text-destructive">
                            {messages.moreFailed}
                        </p>
                    ) : null}
                    {/* 벽에 휘갈겨 쓴 글처럼 그린다. 테두리 버튼은 낙서 벽 아래에서 겉돌았다.(2026-12-04 사용자 결정) */}
                    <button
                        type="button"
                        aria-busy={isLoading || undefined}
                        onClick={hndlMore}
                        className={cn(
                            // 배치와 모양
                            'flex cursor-pointer items-center gap-3 rounded-sm px-4 py-2',
                            // 글자
                            'font-graffiti text-graffiti-md font-normal text-strong',
                            // hover · 포커스. 낙서와 같이 글의 색으로 빛이 번진다
                            'hover:drop-shadow-graffiti-glow focus-visible:drop-shadow-graffiti-glow',
                            'outline-none focus-visible:ring-2 focus-visible:ring-ring',
                            // 읽는 동안에는 마우스에 반응하지 않는다. 키보드로 누르는 것은 hndlMore 가 막는다
                            'aria-busy:pointer-events-none',
                            // 모션
                            'transition-[filter] duration-fast ease-enter',
                        )}
                    >
                        {/* 글은 좌우로 까딱이고 화살표는 아래로 콕콕 내려가기를 되풀이한다. 가만히 있으면 벽의 낙서와 구분되지 않았다 */}
                        <motion.span
                            variants={moreRockVariants}
                            animate="rock"
                            className={cn('flex items-center gap-3', NOTE_BRUSH_CLASS)}
                        >
                            {messages.more}
                            {isLoading ? null : (
                                <motion.span variants={moreArrowVariants} className="block">
                                    {/* 아래를 가리키게 돌린다 */}
                                    <NoteDoodle shape="arrow" className="rotate-45" />
                                </motion.span>
                            )}
                        </motion.span>
                        {isLoading ? <Loader size="xs" className="mx-2" /> : null}
                    </button>
                </div>
            ) : null}
        </div>
    );
}
