import { Table } from '@tiptap/extension-table';
import type { Node as PMNode } from '@tiptap/pm/model';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { TableMap } from '@tiptap/pm/tables';
import type { EditorView, NodeView, ViewMutationRecord } from '@tiptap/pm/view';
import { mergeAttributes } from '@tiptap/react';

import {
    colWidthSlots,
    setTableColWidths,
    toColPercents,
    tradeColumnWidths,
} from './tiptapTable.utils';

/*
 * 열의 폭을 비율로 그리고, 경계를 끌어 바꾸는 표 확장.(2026-12-16 사용자 결정)
 * Kozipsa 는 열의 폭을 px 로 들고 저장할 때 % 로 바꾼다. 여기서는 표가 늘 본문 폭을 채워 처음부터 비율로 든다.
 * (tiptapTable.utils.ts 「열의 폭」) Tiptap 의 열 끌기(resizable)는 px 로 적어 쓰지 않는다.
 * 끄는 방식은 Kozipsa 의 tiptapColumnResize 와 같다. 누르면 경계에 가이드 선이 나타나고, 끄는 동안에는
 * 가이드만 움직이며, 놓으면 양옆 두 열이 폭을 주고받는다. 표의 오른쪽 끝은 끌지 않는다. 표의 폭은 바뀌지 않는다.
 */

/** 끄는 동안 보이는 가이드 선의 클래스. 모양은 tiptapEditor.css 에 있다 */
const COLUMN_GUIDE_CLASS = 'tiptap-column-guide';
/** 경계 위에 있을 때 편집 요소에 다는 클래스. 커서를 바꾼다 */
const RESIZE_CURSOR_CLASS = 'resize-cursor';
/** 경계에서 이 거리(px) 안이면 끌 수 있다. prosemirror-tables 의 handleWidth 기본값과 같다 */
const HANDLE_WIDTH = 5;
/** 열의 하한(px). 이보다 좁게 끌리지 않는다 */
const COL_MIN_WIDTH = 40;

/** 열마다의 `<col>`. 폭이 적히지 않은 표는 빈 목록이라 열을 고르게 나눈다 */
function toColStyles(table: PMNode): string[] {
    const percents = toColPercents(colWidthSlots(table)) ?? [];
    return percents.map((percent) => `width: ${percent.toFixed(2)}%`);
}

/**
 * 편집 화면에서 표를 그린다. ProseMirror 는 셀의 속성만 바뀌면 표의 바깥 요소를 다시 그리지 않아,
 * 열의 폭이 바뀔 때마다 여기서 `<colgroup>` 을 고친다
 */
class TableWidthView implements NodeView {
    dom: HTMLTableElement;
    contentDOM: HTMLElement;
    private readonly colgroup: HTMLElement;
    private node: PMNode;

    constructor(node: PMNode) {
        this.node = node;
        this.dom = document.createElement('table');
        this.colgroup = this.dom.appendChild(document.createElement('colgroup'));
        this.contentDOM = this.dom.appendChild(document.createElement('tbody'));
        this.renderCols();
    }

    update(node: PMNode): boolean {
        if (node.type !== this.node.type) return false;
        this.node = node;
        this.renderCols();
        return true;
    }

    /** `<colgroup>` 은 여기서 고친 것이다. 문서가 바뀐 것으로 읽지 않게 한다 */
    ignoreMutation(mutation: ViewMutationRecord): boolean {
        if (mutation.type === 'selection') return false;
        return mutation.target === this.colgroup || this.colgroup.contains(mutation.target);
    }

    private renderCols() {
        this.colgroup.replaceChildren(
            ...toColStyles(this.node).map((style) => {
                const col = document.createElement('col');
                col.setAttribute('style', style);
                return col;
            }),
        );
    }
}

interface Boundary {
    /** 경계의 왼쪽 열 */
    col: number;
    tablePos: number;
}

/** 마우스가 열의 경계 위에 있으면 그 경계. 표의 양 끝은 경계로 치지 않는다 */
function locateBoundary(view: EditorView, event: MouseEvent): Boundary | null {
    if (!(event.target instanceof Element)) return null;
    const cell = event.target.closest('td, th');
    if (!(cell instanceof HTMLTableCellElement) || !view.dom.contains(cell)) return null;

    const rect = cell.getBoundingClientRect();
    const isRightEdge = rect.right - event.clientX <= HANDLE_WIDTH;
    const isLeftEdge = event.clientX - rect.left <= HANDLE_WIDTH;
    if (!isRightEdge && !isLeftEdge) return null;

    const $cell = view.state.doc.resolve(view.posAtDOM(cell, 0) - 1);
    const table = $cell.node(-1);
    if (table.type.name !== 'table') return null;
    const map = TableMap.get(table);
    const startCol = map.colCount($cell.pos - $cell.start(-1));
    const col = isRightEdge ? startCol + cell.colSpan - 1 : startCol - 1;
    if (col < 0 || col >= map.width - 1) return null;
    return { col, tablePos: $cell.start(-1) - 1 };
}

/** 끌기를 시작한다. 끄는 동안에는 가이드 선만 움직이고, 놓을 때 열의 폭을 한 번에 적는다 */
function startDrag(view: EditorView, event: MouseEvent, { col, tablePos }: Boundary): boolean {
    const table = view.state.doc.nodeAt(tablePos);
    const element = view.nodeDOM(tablePos);
    if (table?.type.name !== 'table' || !(element instanceof HTMLTableElement)) return false;

    const tableWidth = element.getBoundingClientRect().width;
    const map = TableMap.get(table);
    const percents =
        toColPercents(colWidthSlots(table)) ??
        Array.from({ length: map.width }, () => 100 / map.width);
    const widths = percents.map((percent) => (percent / 100) * tableWidth);
    let latest = widths;

    // 가이드는 편집 요소 밖(body)에 붙인다. 안에 넣으면 ProseMirror 가 문서가 바뀐 것으로 읽는다
    const doc = view.dom.ownerDocument;
    const guide = doc.createElement('div');
    guide.className = COLUMN_GUIDE_CLASS;
    guide.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(guide);

    function place() {
        if (!(element instanceof HTMLTableElement)) return;
        const rect = element.getBoundingClientRect();
        const edge = latest.slice(0, col + 1).reduce((sum, width) => sum + width, 0);
        // 가이드는 편집 영역이 보여 주는 범위 안에만 그린다. 표가 편집 영역보다 길어 스크롤되면
        // 표의 위아래가 도구 줄이나 에디터 밖에 있는데, body 에 붙은 가이드는 거기까지 그려진다.
        // 스크롤하는 요소는 편집 요소를 감싼 것이다(TiptapEditor.tsx)
        const clip = (view.dom.parentElement ?? view.dom).getBoundingClientRect();
        const top = Math.max(rect.top, clip.top);
        const bottom = Math.min(rect.bottom, clip.bottom);
        guide.hidden = bottom <= top;
        guide.style.left = `${rect.left + edge}px`;
        guide.style.top = `${top}px`;
        guide.style.height = `${Math.max(0, bottom - top)}px`;
    }
    place();

    const startX = event.clientX;
    const win = doc.defaultView ?? window;

    function finish() {
        win.removeEventListener('mousemove', move);
        win.removeEventListener('mouseup', finish);
        win.removeEventListener('scroll', place, true);
        guide.remove();
        view.dom.classList.remove(RESIZE_CURSOR_CLASS);
        const current = view.state.doc.nodeAt(tablePos);
        if (latest === widths || current?.type.name !== 'table') return;
        const tr = view.state.tr;
        // 모든 열을 한 트랜잭션에 적어, 되돌리기 한 번에 함께 돌아간다
        if (setTableColWidths(tr, current, tablePos, latest)) view.dispatch(tr);
    }

    function move(moveEvent: MouseEvent) {
        // 창 밖에서 버튼을 놓으면 mouseup 이 오지 않는다. 버튼이 떨어진 채 움직이면 거기서 끝낸다
        if (moveEvent.buttons === 0) {
            finish();
            return;
        }
        latest = tradeColumnWidths(widths, col, moveEvent.clientX - startX, COL_MIN_WIDTH);
        place();
    }

    win.addEventListener('mousemove', move);
    win.addEventListener('mouseup', finish);
    // 스크롤은 위로 전해지지 않아 캡처로 받는다. 편집 영역이 스크롤되어도 가이드가 표를 따라간다
    win.addEventListener('scroll', place, true);
    event.preventDefault();
    return true;
}

/** 열의 경계를 끄는 플러그인. 경계 위에서는 커서를 바꾸고, 누르면 끌기를 시작한다 */
function columnResizePlugin(): Plugin {
    return new Plugin({
        key: new PluginKey('tiptapColumnResize'),
        props: {
            handleDOMEvents: {
                mousemove: (view, event) => {
                    // 버튼을 누른 채 움직이는 것은 글자나 셀을 끌어 고르는 중이다. 커서를 바꾸지 않는다
                    const isOnBoundary =
                        view.editable &&
                        event.buttons === 0 &&
                        locateBoundary(view, event) !== null;
                    view.dom.classList.toggle(RESIZE_CURSOR_CLASS, isOnBoundary);
                    return false;
                },
                mouseleave: (view) => {
                    view.dom.classList.remove(RESIZE_CURSOR_CLASS);
                    return false;
                },
                mousedown: (view, event) => {
                    if (!view.editable || event.button !== 0) return false;
                    const boundary = locateBoundary(view, event);
                    return boundary ? startDrag(view, event, boundary) : false;
                },
            },
        },
    });
}

/**
 * 표 노드. Tiptap 의 Table 에서 그리는 방식과 열 끌기만 바꿨다.
 * 내는 HTML 은 `<table><colgroup><col style="width: 33.33%">…</colgroup><tbody>…` 다.
 * 열의 폭을 정하지 않은 표는 `<colgroup>` 을 내지 않는다
 */
export const TiptapTable = Table.extend({
    renderHTML({ node, HTMLAttributes }) {
        const attributes = mergeAttributes(this.options.HTMLAttributes, HTMLAttributes);
        const cols = toColStyles(node);
        if (cols.length === 0) return ['table', attributes, ['tbody', 0]];
        return [
            'table',
            attributes,
            ['colgroup', ...cols.map((style) => ['col', { style }])],
            ['tbody', 0],
        ];
    },

    addNodeView() {
        return ({ node }) => new TableWidthView(node);
    },

    addProseMirrorPlugins() {
        // 표의 플러그인보다 앞에 둔다. 경계에서 누른 것을 먼저 받아야 셀을 끌어 고르는 동작이 시작되지 않는다
        return [columnResizePlugin(), ...(this.parent?.() ?? [])];
    },
});
