'use client';

import { type RefObject, useCallback, useEffect, useState } from 'react';

import { CellSelection } from '@tiptap/pm/tables';
import type { Editor } from '@tiptap/react';
import { Plus } from 'lucide-react';

import { cn } from '@/shared/util/cn';

import { cellPosOf, getSelectionRect, isCellSelection, mountedDom } from './tiptapTable.utils';

interface OwnProps {
    editor: Editor;
    /** 에디터의 바깥 요소. 띠의 좌표를 이 요소 기준으로 잰다 */
    containerRef: RefObject<HTMLDivElement | null>;
}

interface ColSlot {
    left: number;
    width: number;
    cell: HTMLTableCellElement;
    index: number;
}

interface RowSlot {
    top: number;
    height: number;
    cell: HTMLTableCellElement;
    index: number;
}

/** 커서가 든 표의 자리와 열 · 행의 칸. 바깥 요소 기준의 좌표다 */
interface ActiveTable {
    rect: { left: number; top: number };
    /** 첫 행의 셀마다 하나. 병합된 셀은 그 폭만큼이 한 칸이다 */
    cols: ColSlot[];
    rows: RowSlot[];
    /** 지금 고른 범위. 열 · 행의 번호다. 띠의 칸을 칠하는 데 쓴다 */
    selected: { left: number; right: number; top: number; bottom: number } | null;
    /** 편집 영역이 보여 주는 세로 범위. 스크롤되어 이 밖으로 나간 칸은 그리지 않는다 */
    view: { top: number; bottom: number };
}

/** 선택 띠의 두께(px) */
const STRIP = 14;
/** 띠가 표의 가장자리에서 떨어진 거리(px) */
const GAP = 3;
/** + 버튼의 한 변(px). size-6 이다 */
const PLUS = 24;

/** 띠의 칸. 고른 칸은 셀의 칠(tiptapEditor.css 의 .selectedCell)과 같은 색이다 */
const STRIP_CLASS = cn(
    // 배치와 모양
    'pointer-events-auto absolute cursor-pointer border border-dashed border-input bg-muted',
    // hover
    'hover:bg-divider',
    // 상태
    'aria-pressed:border-primary/20 aria-pressed:bg-primary/20',
    // 모션
    'transition-colors duration-fast ease-move',
);

/** + 버튼. 누르는 자리는 size-6 이고 보이는 것은 안쪽의 작은 칩이다 */
const PLUS_CLASS =
    'group/plus pointer-events-auto absolute flex size-6 cursor-pointer items-center justify-center';

const PLUS_CHIP_CLASS = cn(
    // 배치와 모양
    'flex size-3.5 items-center justify-center rounded-xs border border-input bg-card',
    // 글자
    'text-strong',
    // hover · 포커스
    'group-hover/plus:size-5 group-hover/plus:border-primary group-hover/plus:bg-primary',
    'group-hover/plus:text-primary-foreground',
    'group-focus-visible/plus:size-5',
);

function isCell(element: Element): element is HTMLTableCellElement {
    return element instanceof HTMLTableCellElement;
}

/**
 * 표의 위와 왼쪽에 펼쳐지는 선택 띠. 커서가 표 안에 들어가면 나타나고 나가면 사라진다.
 * 위 띠의 칸을 누르면 그 열이, 왼쪽 띠의 칸을 누르면 그 행이 통째로 골라지고, 모서리는 표 전체다.
 * 고르면 표 위에 떠 있는 메뉴(TiptapTableMenu)가 삭제와 머리글 전환을 보여 준다.
 * 열 · 행의 경계에 있는 + 는 그 자리에 열 · 행을 바로 넣는다.
 * Tiptap 에 이런 UI 가 없어, 표의 좌표를 읽어 편집 영역 위에 겹쳐 그린다.
 * Kozipsa 의 TiptapTableHandles 를 가져왔다.(Kozipsa packages/ui 의 custom/tiptapEditor/ui, 2026-12-16 사용자 결정)
 */
export default function TiptapTableHandles({ editor, containerRef }: OwnProps) {
    const [active, setActive] = useState<ActiveTable | null>(null);

    const measure = useCallback((): ActiveTable | null => {
        const container = containerRef.current;
        const body = mountedDom(editor);
        if (!container || !body || editor.isDestroyed || !editor.isActive('table')) return null;

        const { selection } = editor.state;
        const dom = editor.view.domAtPos(selection.from).node;
        const table = (dom instanceof Element ? dom : dom.parentElement)?.closest('table');
        if (!table) return null;

        const base = container.getBoundingClientRect();
        const tableRect = table.getBoundingClientRect();
        const trs = Array.from(table.querySelectorAll('tr')).filter(
            (tr) => tr.closest('table') === table,
        );
        const [firstRow] = trs;
        if (!firstRow) return null;

        let colIndex = 0;
        const cols = Array.from(firstRow.children)
            .filter(isCell)
            .map((cell) => {
                const rect = cell.getBoundingClientRect();
                const slot = {
                    left: rect.left - base.left,
                    width: rect.width,
                    cell,
                    index: colIndex,
                };
                colIndex += Math.max(1, cell.colSpan);
                return slot;
            });
        const rows = trs.flatMap((tr, index) => {
            const cell = Array.from(tr.children).find(isCell);
            if (!cell) return [];
            const rect = tr.getBoundingClientRect();
            return [{ top: rect.top - base.top, height: rect.height, cell, index }];
        });

        // 스크롤하는 요소는 편집 요소를 감싼 것이다. 편집 요소는 내용만큼 늘어난다(TiptapEditor.tsx)
        const viewRect = (body.parentElement ?? body).getBoundingClientRect();

        return {
            rect: { left: tableRect.left - base.left, top: tableRect.top - base.top },
            cols,
            rows,
            selected: isCellSelection(selection) ? getSelectionRect(selection) : null,
            view: { top: viewRect.top - base.top, bottom: viewRect.bottom - base.top },
        };
    }, [editor, containerRef]);

    useEffect(() => {
        // 스크롤 · 크기 변화 · 트랜잭션이 연달아 와도 한 프레임에 한 번만 잰다
        let frame = 0;
        function refresh() {
            if (frame) return;
            frame = requestAnimationFrame(() => {
                frame = 0;
                setActive(measure());
            });
        }

        // 편집 요소에 거는 것들. Tiptap 이 뷰를 새로 만들면 요소가 바뀌어 mount 마다 다시 건다
        let detach: (() => void) | null = null;
        function attach() {
            detach?.();
            detach = null;
            const body = mountedDom(editor);
            if (!body) return;
            const scroller = body.parentElement ?? body;
            scroller.addEventListener('scroll', refresh, { passive: true });
            // 글꼴과 이미지가 늦게 들어와 표가 밀려도 트랜잭션은 없다. 본문의 크기가 바뀌면 다시 잰다
            const observer = new ResizeObserver(refresh);
            observer.observe(body);
            detach = () => {
                scroller.removeEventListener('scroll', refresh);
                observer.disconnect();
            };
            refresh();
        }

        refresh();
        attach();
        editor.on('transaction', refresh);
        editor.on('blur', refresh);
        editor.on('focus', refresh);
        editor.on('mount', attach);
        window.addEventListener('resize', refresh);
        return () => {
            editor.off('transaction', refresh);
            editor.off('blur', refresh);
            editor.off('focus', refresh);
            editor.off('mount', attach);
            window.removeEventListener('resize', refresh);
            detach?.();
            if (frame) cancelAnimationFrame(frame);
        };
    }, [editor, measure]);

    if (!active) return null;

    const { cols, rows, selected, view } = active;
    const [firstCol] = cols;
    const [firstRow] = rows;
    const lastCol = cols.at(-1);
    if (!firstCol || !firstRow || !lastCol) return null;

    function select(make: (doc: Editor['state']['doc']) => CellSelection) {
        const { view: editorView } = editor;
        editorView.dispatch(editorView.state.tr.setSelection(make(editorView.state.doc)));
        editorView.focus();
    }

    function hndlColSelect(cell: HTMLTableCellElement) {
        select((doc) => CellSelection.colSelection(doc.resolve(cellPosOf(editor.view, cell))));
    }

    function hndlRowSelect(cell: HTMLTableCellElement) {
        select((doc) => CellSelection.rowSelection(doc.resolve(cellPosOf(editor.view, cell))));
    }

    function hndlAllSelect() {
        const lastTr = rows.at(-1)?.cell.parentElement;
        const last = lastTr ? Array.from(lastTr.children).filter(isCell).at(-1) : undefined;
        if (!firstCol || !last) return;
        const from = cellPosOf(editor.view, firstCol.cell);
        const to = cellPosOf(editor.view, last);
        select((doc) => CellSelection.create(doc, from, to));
    }

    /**
     * 셀 안에 커서를 두고 더한다. 더하는 명령은 커서가 든 행 · 열을 기준으로 한다.
     * 셀 선택이 아니라 커서를 둔다. 셀 선택으로 잡으면 더한 뒤에도 그 셀이 골라진 채 칠해진다
     */
    function hndlAdd(cell: HTMLTableCellElement, kind: 'row' | 'col') {
        // 셀 위치 + 1 이 셀 안의 첫 블록이고, + 2 가 그 글자 자리다
        const chain = editor
            .chain()
            .focus()
            .setTextSelection(cellPosOf(editor.view, cell) + 2);
        if (kind === 'row') {
            chain.addRowAfter().run();
        } else {
            chain.addColumnAfter().run();
        }
    }

    const stripTop = active.rect.top - STRIP - GAP;
    const stripLeft = active.rect.left - STRIP - GAP;
    // 본문이 스크롤되어 띠가 편집 영역 밖(도구 줄 위나 아래)으로 나가면 그리지 않는다
    const isTopVisible = stripTop >= view.top && stripTop + STRIP <= view.bottom;
    const visibleRows = rows.filter(
        (row) => row.top >= view.top && row.top + row.height <= view.bottom,
    );

    function isColSelected(col: ColSlot): boolean {
        return (
            selected !== null &&
            selected.top === 0 &&
            selected.bottom === rows.length &&
            col.index >= selected.left &&
            col.index < selected.right
        );
    }

    function isRowSelected(row: RowSlot): boolean {
        return (
            selected !== null &&
            selected.left === 0 &&
            lastCol !== undefined &&
            selected.right >= lastCol.index + 1 &&
            row.index >= selected.top &&
            row.index < selected.bottom
        );
    }

    const plusIcon = <Plus aria-hidden="true" className="size-3 shrink-0" />;

    return (
        <div className="pointer-events-none absolute inset-0 z-raised">
            {isTopVisible ? (
                <>
                    {/* 모서리. 표 전체를 고른다 */}
                    <button
                        type="button"
                        aria-label="표 전체 선택"
                        aria-pressed={isColSelected(firstCol) && isRowSelected(firstRow)}
                        onClick={hndlAllSelect}
                        className={STRIP_CLASS}
                        style={{ left: stripLeft, top: stripTop, width: STRIP, height: STRIP }}
                    />
                    {/* 위 띠. 열마다 한 칸 */}
                    {cols.map((col) => (
                        <button
                            key={`col-${col.index}`}
                            type="button"
                            aria-label={`${col.index + 1}열 선택`}
                            aria-pressed={isColSelected(col)}
                            onClick={() => {
                                hndlColSelect(col.cell);
                            }}
                            className={STRIP_CLASS}
                            style={{
                                left: col.left,
                                top: stripTop,
                                width: col.width,
                                height: STRIP,
                            }}
                        />
                    ))}
                    {/* 열 더하기. 각 열의 오른쪽 경계 */}
                    {cols.map((col) => (
                        <button
                            key={`col-plus-${col.index}`}
                            type="button"
                            aria-label={`${col.index + 1}열 오른쪽에 열 추가`}
                            onClick={() => {
                                hndlAdd(col.cell, 'col');
                            }}
                            className={PLUS_CLASS}
                            style={{
                                left: col.left + col.width - PLUS / 2,
                                top: stripTop + STRIP / 2 - PLUS / 2,
                            }}
                        >
                            <span className={PLUS_CHIP_CLASS}>{plusIcon}</span>
                        </button>
                    ))}
                </>
            ) : null}

            {/* 왼쪽 띠. 행마다 한 칸 */}
            {visibleRows.map((row) => (
                <button
                    key={`row-${row.index}`}
                    type="button"
                    aria-label={`${row.index + 1}행 선택`}
                    aria-pressed={isRowSelected(row)}
                    onClick={() => {
                        hndlRowSelect(row.cell);
                    }}
                    className={STRIP_CLASS}
                    style={{ left: stripLeft, top: row.top, width: STRIP, height: row.height }}
                />
            ))}
            {/* 행 더하기. 각 행의 아래 경계 */}
            {visibleRows.map((row) => (
                <button
                    key={`row-plus-${row.index}`}
                    type="button"
                    aria-label={`${row.index + 1}행 아래에 행 추가`}
                    onClick={() => {
                        hndlAdd(row.cell, 'row');
                    }}
                    className={PLUS_CLASS}
                    style={{
                        left: stripLeft + STRIP / 2 - PLUS / 2,
                        top: row.top + row.height - PLUS / 2,
                    }}
                >
                    <span className={PLUS_CHIP_CLASS}>{plusIcon}</span>
                </button>
            ))}
        </div>
    );
}
