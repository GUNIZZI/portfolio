'use client';

import { useState } from 'react';

import type { Editor } from '@tiptap/react';
import { Table as TableIcon } from 'lucide-react';
import { Popover } from 'radix-ui';

import { cn } from '@/shared/util/cn';

import { Button } from '../button/button';

interface OwnProps {
    editor: Editor;
    /** 커서가 표 안에 있는가. 표 안에 표를 넣지 않아 버튼을 끈다 */
    isInTable: boolean;
}

/** 격자에서 고를 수 있는 가장 큰 크기. Kozipsa 와 같다 */
const MAX_ROWS = 10;
const MAX_COLS = 10;

/** 격자의 칸. 1행 1열부터 차례로 센다 */
const GRID_CELLS = Array.from({ length: MAX_ROWS * MAX_COLS }, (_, index) => ({
    row: Math.floor(index / MAX_COLS) + 1,
    col: (index % MAX_COLS) + 1,
}));

const NO_SIZE = { rows: 0, cols: 0 };

/**
 * 표 넣기. 격자 위에서 마우스를 움직여 크기를 고르고 누르면 그 크기의 표가 들어간다. 첫 줄은 머리 줄이다.
 * 넣기만 한다. 표 안에서는 버튼이 꺼지고, 표를 고치는 일은 TiptapTableHandles 와 TiptapTableMenu 가 한다.
 * Kozipsa 의 TiptapTableTool 을 가져왔다.(Kozipsa packages/ui 의 custom/tiptapEditor/ui, 2026-12-16 사용자 결정)
 */
export default function TiptapTableTool({ editor, isInTable }: OwnProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [size, setSize] = useState(NO_SIZE);

    function hndlOpenChange(nextOpen: boolean) {
        if (!nextOpen) setSize(NO_SIZE);
        setIsOpen(nextOpen);
    }

    function hndlInsert(rows: number, cols: number) {
        editor.chain().focus().insertTable({ rows, cols, withHeaderRow: true }).run();
        hndlOpenChange(false);
    }

    return (
        <Popover.Root open={isOpen} onOpenChange={hndlOpenChange}>
            <Popover.Trigger asChild>
                <Button
                    variant="ghost"
                    size="2xs"
                    aria-label="표"
                    disabled={isInTable}
                    className="w-7 items-center justify-center p-0"
                >
                    <TableIcon aria-hidden="true" />
                </Button>
            </Popover.Trigger>
            <Popover.Portal>
                <Popover.Content
                    align="start"
                    sideOffset={4}
                    // 떠 있는 면이라 Select 의 목록과 같은 층 · 같은 모양이다
                    className="z-overlay flex flex-col gap-2 rounded-card border border-input bg-popover p-3"
                >
                    <div
                        role="group"
                        aria-label="표 크기"
                        className="grid gap-0.5"
                        style={{ gridTemplateColumns: `repeat(${MAX_COLS}, minmax(0, 1fr))` }}
                        onMouseLeave={() => {
                            setSize(NO_SIZE);
                        }}
                    >
                        {GRID_CELLS.map(({ row, col }) => (
                            <button
                                key={`${row}-${col}`}
                                type="button"
                                aria-label={`${row}행 ${col}열`}
                                onMouseEnter={() => {
                                    setSize({ rows: row, cols: col });
                                }}
                                onFocus={() => {
                                    setSize({ rows: row, cols: col });
                                }}
                                onClick={() => {
                                    hndlInsert(row, col);
                                }}
                                className={cn(
                                    'size-4 cursor-pointer rounded-xs border',
                                    row <= size.rows && col <= size.cols
                                        ? 'border-primary bg-primary'
                                        : 'border-input bg-card',
                                )}
                            />
                        ))}
                    </div>
                    <p className="text-center text-2xs text-muted-foreground" aria-live="polite">
                        {size.rows > 0 ? `${size.rows} × ${size.cols}` : '크기를 고르세요'}
                    </p>
                </Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    );
}
