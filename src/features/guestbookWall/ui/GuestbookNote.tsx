'use client';

import { type CSSProperties, type PointerEvent, useEffect, useRef, useState } from 'react';

import { motion } from 'framer-motion';

import type { GuestbookNoteData } from '@/entities/guestbook/model/guestbook.types';
import { cn } from '@/shared/util/cn';
import { useMessages } from '@/shared/util/useLocale';

import {
    NOTE_BRUSH_CLASS,
    NOTE_DOODLE_LAYOUT_CLASS,
    NOTE_SIZE_CLASS,
    NOTE_WIDTH_CLASS,
} from '../model/guestbookWall.constants';
import { GUESTBOOK_WALL_MESSAGES } from '../model/guestbookWall.messages';
import { noteFlashVariants, noteInkVariants } from '../model/guestbookWall.motions';
import { type NoteSpot, toNoteLook } from '../model/guestbookWall.utils';
import NoteDoodle from './NoteDoodle';

/** 낙서 상세가 낙서의 어느 쪽에 맞춰 뜨는가. 화면 밖으로 나가지 않는 쪽을 고른다 */
type DetailSide = 'left' | 'center' | 'right';

const DETAIL_SIDE_CLASS: Record<DetailSide, string> = {
    left: 'left-0',
    center: 'left-1/2 -translate-x-1/2',
    right: 'right-0',
};

/**
 * 낙서가 벽의 어디쯤에 있는지로 상세가 뜰 쪽을 고른다
 * @param center - 벽의 폭을 1 로 본 낙서의 가운데 위치
 */
function toDetailSide(center: number): DetailSide {
    if (center < 0.3) {
        return 'left';
    }
    return center > 0.7 ? 'right' : 'center';
}

interface OwnProps {
    note: GuestbookNoteData;
    /** 벽에 놓이는 자리. 크기를 재기 전에는 없다 */
    spot: NoteSpot | undefined;
    /** 방문마다 달라지는 값. 기울기를 고를 때 섞는다 */
    seed: number;
    /** 앞뒤. 최근 낙서일수록 크고, 열린 낙서가 가장 크다. 낙서 상세가 다른 낙서의 앞에 온다 */
    depth: number;
    isOpen: boolean;
    /** 방문자가 방금 남긴 낙서인가. 화면 가운데로 데려와 한 번 반짝인다 */
    isFresh: boolean;
    /** 이 낙서의 상세를 연다. 열려 있던 다른 낙서의 상세는 닫힌다 */
    hndlOpen: (id: string) => void;
    /** 상세를 닫는다 */
    hndlClose: () => void;
    /** 신고 버튼을 눌렀다 */
    hndlReport: (note: GuestbookNoteData) => void;
}

/**
 * 벽에 적힌 낙서 1건과 그 상세(P-06). 벽에는 글만 보이고, 마우스를 올리거나 누르거나 초점을 주면
 * 남긴 사람 · 글 · 날짜가 곁에 뜬다. 열린 낙서는 맨 앞으로 온다.
 * 이름과 날짜는 상세가 닫혀 있어도 스크린 리더가 읽는다.(docs/plan/guestbook/README.md 「낙서 상세」)
 */
export default function GuestbookNote({
    note,
    spot,
    seed,
    depth,
    isOpen,
    isFresh,
    hndlOpen,
    hndlClose,
    hndlReport,
}: OwnProps) {
    const messages = useMessages(GUESTBOOK_WALL_MESSAGES);
    const rootRef = useRef<HTMLLIElement>(null);
    const [side, setSide] = useState<DetailSide>('center');
    const look = toNoteLook(note.id, note.message, seed);
    const detailId = `guestbook-detail-${note.id}`;

    useEffect(() => {
        if (isFresh) {
            // 따라다니는 버튼으로 페이지 어디서든 남길 수 있다. 벽이 화면 밖에 있을 수 있어 새 낙서를 가운데로 데려온다
            rootRef.current?.scrollIntoView({ block: 'center' });
        }
    }, [isFresh]);

    function open() {
        const root = rootRef.current;
        const wall = root?.parentElement;
        if (root && wall) {
            // 벽의 왼쪽 끝과 오른쪽 끝의 낙서는 상세를 안쪽으로 맞춘다
            const wallRect = wall.getBoundingClientRect();
            const rect = root.getBoundingClientRect();
            const center = (rect.left + rect.width / 2 - wallRect.left) / wallRect.width;
            setSide(toDetailSide(center));
        }
        hndlOpen(note.id);
    }

    function hndlPointerEnter(event: PointerEvent) {
        // 터치 화면에서는 누름이 연다. 손가락이 닿는 순간에 열면 이어지는 누름이 다시 닫는다
        if (event.pointerType === 'mouse') {
            open();
        }
    }

    function hndlPointerLeave(event: PointerEvent) {
        if (event.pointerType === 'mouse') {
            hndlClose();
        }
    }

    return (
        <li
            ref={rootRef}
            // 자리와 앞뒤는 낙서마다 계산한 값이라 클래스로 적을 수 없다. 값만 변수로 넘기고 쓰는 곳은 클래스에 둔다.
            // 벽이 isolate 라 층의 값이 벽 밖으로 새지 않는다
            style={
                {
                    zIndex: depth,
                    '--note-left': `${spot?.left ?? 0}px`,
                    '--note-top': `${spot?.top ?? 0}px`,
                } as CSSProperties
            }
            onPointerEnter={hndlPointerEnter}
            onPointerLeave={hndlPointerLeave}
            onBlur={(event) => {
                // 초점이 이 낙서 밖으로 나갈 때만 닫는다. 글에서 신고 버튼으로 옮길 때는 둔다
                if (!event.currentTarget.contains(event.relatedTarget)) {
                    hndlClose();
                }
            }}
            data-guestbook-note={note.id}
            className={cn(
                // 벽 안의 어디에나 놓인다. 글의 폭만큼만 차지해, 벽이 잰 크기가 곧 글이 차지하는 자리다
                'absolute top-(--note-top) left-(--note-left) flex items-center justify-center',
                NOTE_WIDTH_CLASS[look.size],
                'w-max max-w-(--note-w)',
            )}
        >
            <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={detailId}
                onClick={open}
                onFocus={open}
                className={cn(
                    // 배치와 모양
                    'max-w-full cursor-default rounded-sm px-2 py-1',
                    // 글자
                    'text-center font-graffiti font-normal wrap-anywhere break-keep',
                    NOTE_SIZE_CLASS[look.size],
                    look.colorClass,
                    look.rotateClass,
                    // 포커스
                    'outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    // 마우스를 올리거나 누르거나 초점을 준 낙서는 글의 색으로 빛이 번진다. 낙서 상세가 열린 동안 이어진다
                    'transition-[filter] duration-fast ease-enter',
                    isOpen && 'drop-shadow-graffiti-glow',
                )}
            >
                <motion.span
                    variants={noteFlashVariants}
                    initial="idle"
                    whileInView={isFresh ? 'flash' : 'idle'}
                    viewport={{ once: true }}
                    className="block"
                >
                    <motion.span
                        variants={noteInkVariants}
                        initial="hidden"
                        whileInView="shown"
                        viewport={{ once: true }}
                        className={cn(
                            // 그림이 붙으면 글과 그림을 한 덩어리로 늘어놓는다. 함께 드러나고 같은 붓 질감을 입는다
                            look.doodle ? NOTE_DOODLE_LAYOUT_CLASS[look.doodle.side] : 'block',
                            NOTE_BRUSH_CLASS,
                        )}
                    >
                        {look.doodle ? (
                            <NoteDoodle
                                shape={look.doodle.shape}
                                className={look.doodle.className}
                            />
                        ) : null}
                        {/* 방문자가 쓴 글이라 언어를 알 수 없다. 화면의 언어로 읽히지 않게 비워 둔다 */}
                        <span lang="" className="block min-w-0">
                            {note.message}
                        </span>
                    </motion.span>
                </motion.span>
                <span className="sr-only">
                    , {note.name}, {note.dateText}
                </span>
            </button>

            {isOpen ? (
                <div
                    id={detailId}
                    className={cn(
                        // 낙서의 바로 아래에 붙인다. 위쪽 여백이 낙서와 상세를 이어, 마우스를 옮기는 동안 닫히지 않는다
                        'absolute top-full w-max max-w-72 pt-3',
                        DETAIL_SIDE_CLASS[side],
                    )}
                >
                    {/* 벽에 붙인 쪽지처럼 그린다. 낙서의 색으로 굵은 테두리를 두르고 빛을 번지게 하고, 조금 기울인다.
                        테두리와 이름만 낙서의 색이다. 글과 날짜는 4계층의 색으로 또렷하게 적는다.(2026-12-04 사용자 결정, docs/theme.md 1.3절) */}
                    <div
                        className={cn(
                            // 배치
                            'relative flex min-w-44 -rotate-2 flex-col items-start gap-2 text-left',
                            // 모양
                            'rounded-card border-2 border-current bg-card px-5 py-4',
                            'drop-shadow-graffiti-glow',
                            look.colorClass,
                        )}
                    >
                        <NoteDoodle
                            shape="star"
                            className={cn(
                                'absolute -top-4 -right-3 rotate-12 text-hand',
                                NOTE_BRUSH_CLASS,
                            )}
                        />
                        <p
                            className={cn(
                                'font-graffiti text-hand font-normal wrap-anywhere',
                                NOTE_BRUSH_CLASS,
                            )}
                        >
                            {note.name}
                        </p>
                        <p lang="" className="text-body wrap-anywhere text-strong">
                            {note.message}
                        </p>
                        <div className="flex w-full items-center gap-4">
                            <time className="text-caption text-muted-foreground tabular-nums">
                                {note.dateText}
                            </time>
                            <button
                                type="button"
                                aria-label={messages.reportOf(note.name)}
                                onClick={() => {
                                    hndlReport(note);
                                }}
                                className={cn(
                                    // 배치와 모양. 누르는 면을 44px 로 넓히고 음수 여백으로 자리를 되돌린다
                                    '-my-3 ml-auto min-h-11 min-w-11 rounded-sm',
                                    // 글자
                                    'text-right text-caption text-muted-foreground underline underline-offset-4',
                                    // hover
                                    'hover:text-strong',
                                    // 포커스
                                    'outline-none focus-visible:ring-2 focus-visible:ring-ring',
                                    // 모션
                                    'transition-colors duration-fast ease-enter',
                                )}
                            >
                                {messages.report}
                            </button>
                        </div>
                    </div>
                </div>
            ) : null}
        </li>
    );
}
