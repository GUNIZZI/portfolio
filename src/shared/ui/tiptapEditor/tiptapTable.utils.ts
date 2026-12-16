import type { Node as PMNode } from '@tiptap/pm/model';
import type { Transaction } from '@tiptap/pm/state';
import { type CellSelection, TableMap } from '@tiptap/pm/tables';
import type { EditorView } from '@tiptap/pm/view';
import type { Editor } from '@tiptap/react';

/*
 * 표의 선택 범위를 읽는 함수들. Kozipsa 의 tiptapTable.utils.ts 에서 가져왔다.
 * (Kozipsa packages/ui 의 custom/tiptapEditor/model/tiptapTable.utils.ts, 2026-12-16 사용자 결정)
 * 열의 폭은 Kozipsa 와 달리 px 가 아니라 비율로 든다. 표가 늘 본문 폭을 채우기 때문이다.(아래 「열의 폭」)
 */

/** 셀 범위 선택인가. instanceof 가 아니라 모양으로 본다. 번들이 둘로 갈려도 모양이 같으면 같은 것이다 */
export function isCellSelection(
    selection: Editor['state']['selection'],
): selection is CellSelection {
    return '$anchorCell' in selection && '$headCell' in selection;
}

/** 고른 셀 범위의 사각형. 열 · 행의 번호로 낸다 */
export function getSelectionRect(selection: CellSelection) {
    const map = TableMap.get(selection.$anchorCell.node(-1));
    const start = selection.$anchorCell.start(-1);
    return map.rectBetween(selection.$anchorCell.pos - start, selection.$headCell.pos - start);
}

/** 셀 요소의 문서 위치. 셀 선택과 표 명령이 이 값을 받는다 */
export function cellPosOf(view: EditorView, cell: HTMLTableCellElement): number {
    return view.posAtDOM(cell, 0) - 1;
}

/** 표 메뉴가 보여 줄 범위 */
export interface SelectionScope {
    /** 행을 통째로 골랐다 */
    row: boolean;
    /** 열을 통째로 골랐다 */
    col: boolean;
    firstRow: boolean;
    firstCol: boolean;
    /** 표 전체를 골랐다 */
    all: boolean;
    /** 첫 행이 지금 머리글인가. 메뉴의 글자가 「머리글 행으로」 와 「머리글 행 해제」 로 갈린다 */
    headerRow: boolean;
    /** 첫 열이 지금 머리글인가 */
    headerCol: boolean;
    /** 셀 여러 개를 골라 하나로 합칠 수 있다 */
    canMerge: boolean;
    /** 병합된 셀에 커서가 있어 다시 나눌 수 있다 */
    canSplit: boolean;
}

/** 범위가 없을 때의 값. 병합된 셀에 커서만 있을 때 canSplit 만 켜서 쓴다 */
const EMPTY_SCOPE: SelectionScope = {
    row: false,
    col: false,
    firstRow: false,
    firstCol: false,
    all: false,
    headerRow: false,
    headerCol: false,
    canMerge: false,
    canSplit: false,
};

type TableNode = CellSelection['$anchorCell']['parent'];

/** 첫 행의 셀이 모두 머리글 셀인가 */
function isHeaderRow(table: TableNode): boolean {
    const first = table.firstChild;
    if (!first) return false;
    for (let index = 0; index < first.childCount; index += 1) {
        if (first.child(index).type.name !== 'tableHeader') return false;
    }
    return true;
}

/** 모든 행의 첫 셀이 머리글 셀인가 */
function isHeaderCol(table: TableNode): boolean {
    for (let index = 0; index < table.childCount; index += 1) {
        const cell = table.child(index).firstChild;
        if (cell?.type.name !== 'tableHeader') return false;
    }
    return true;
}

/** 고른 범위에 머리글 셀과 본문 셀이 섞여 있는가 */
function hasMixedCellTypes(selection: CellSelection): boolean {
    const kinds = new Set<boolean>();
    selection.forEachCell((cell) => {
        kinds.add(cell.type.name === 'tableHeader');
    });
    return kinds.size > 1;
}

/**
 * 지금의 선택으로 표 메뉴에 무엇을 보여 줄지 정한다.
 * - 행 전체는 행 삭제, 열 전체는 열 삭제, 첫 행 · 첫 열은 머리글 전환, 표 전체는 표 삭제
 * - 셀 여러 개는 병합, 병합된 셀은 병합 해제
 * @returns 보여 줄 것이 없으면 null
 */
export function getSelectionScope(editor: Editor): SelectionScope | null {
    // 표 밖이면 바로 끝낸다. 트랜잭션마다 불려, 본문에 글을 쓸 때 비용이 들지 않게 한다
    if (!editor.isActive('table')) return null;
    const { selection } = editor.state;
    const canSplit = editor.can().splitCell();

    // 셀 범위가 아니면 병합된 셀에 커서가 든 때만 보여 준다
    if (!isCellSelection(selection)) {
        return canSplit ? { ...EMPTY_SCOPE, canSplit } : null;
    }

    // 머리글 셀과 본문 셀은 섞어서 합치지 않는다. 합치면 첫 셀의 종류가 남고, 풀 때 그 종류로 쪼개져
    // 본문 셀이 머리글 셀로 바뀐다(Kozipsa 2026-11-06 결정)
    const canMerge = editor.can().mergeCells() && !hasMixedCellTypes(selection);
    const row = selection.isRowSelection();
    const col = selection.isColSelection();
    if (!row && !col && !canMerge && !canSplit) return null;

    const rect = getSelectionRect(selection);
    const table = selection.$anchorCell.node(-1);
    return {
        row,
        col,
        firstRow: row && rect.top === 0,
        firstCol: col && rect.left === 0,
        all: row && col,
        headerRow: isHeaderRow(table),
        headerCol: isHeaderCol(table),
        canMerge,
        canSplit,
    };
}

/**
 * 화면에 붙은 편집 요소. 뷰가 아직 붙지 않았으면 null 이다.
 * Tiptap 은 뷰가 없을 때 `editor.view` 를 대리 객체로 주고, 그 `dom` 을 읽으면 오류를 던진다
 */
export function mountedDom(editor: Editor): HTMLElement | null {
    try {
        const dom: unknown = editor.view.dom;
        return dom instanceof HTMLElement ? dom : null;
    } catch {
        return null;
    }
}

/*
 * ── 열의 폭 ──
 * 표는 늘 본문 폭을 채운다.(../tiptapViewer/tiptapContent.css 의 table) 그래서 열의 폭은 열 사이의 비율만 뜻이 있다.
 * 셀의 colwidth 에 비율을 정수로 적는다. 합이 COL_WEIGHT_TOTAL 이고, 3333 이 33.33% 다.
 * prosemirror-tables 가 열을 더하고 지울 때 이 속성을 함께 옮겨 주고, Tiptap 은 이 속성을 정수로만 읽는다.
 * 저장하는 HTML 에는 `<col style="width: 33.33%">` 로 나간다.(tiptapTableWidth.ts)
 */

/** 열 비율의 합. 소수 둘째 자리의 % 까지 정수로 담는다 */
export const COL_WEIGHT_TOTAL = 10000;

/** 표의 열마다 적힌 비율. 첫 행을 읽고, 적히지 않은 열은 null 이다. 새로 더한 열이 그렇다 */
export function colWidthSlots(table: PMNode): (number | null)[] {
    const slots: (number | null)[] = [];
    const first = table.firstChild;
    if (!first) return slots;
    for (let index = 0; index < first.childCount; index += 1) {
        const attrs = first.child(index).attrs as { colspan: number; colwidth: number[] | null };
        for (let span = 0; span < attrs.colspan; span += 1) {
            // 병합된 셀 안에 열을 넣으면 그 자리에 0 이 끼워진다. 적히지 않은 것으로 본다
            const weight = attrs.colwidth?.[span];
            slots.push(weight !== undefined && weight > 0 ? weight : null);
        }
    }
    return slots;
}

/**
 * 열마다의 폭(%). 합이 100 이다. 적히지 않은 열은 적힌 열의 평균을 받는다
 * @returns 적힌 열이 하나도 없으면 null. 그런 표는 열을 고르게 나눈다
 */
export function toColPercents(slots: (number | null)[]): number[] | null {
    const known = slots.filter((slot): slot is number => slot !== null);
    if (known.length === 0) return null;
    const average = known.reduce((sum, weight) => sum + weight, 0) / known.length;
    const filled = slots.map((slot) => slot ?? average);
    const total = filled.reduce((sum, weight) => sum + weight, 0);
    return filled.map((weight) => (weight / total) * 100);
}

/**
 * 표의 모든 셀에 열의 비율을 적는다. 폭은 어떤 단위여도 된다. 비율만 남긴다
 * @param widths - 열마다의 폭. 열 수가 표와 다르면 아무것도 하지 않는다
 * @returns 바꾼 것이 있는가
 */
export function setTableColWidths(
    tr: Transaction,
    table: PMNode,
    tablePos: number,
    widths: number[],
): boolean {
    const map = TableMap.get(table);
    const total = widths.reduce((sum, width) => sum + width, 0);
    if (map.width !== widths.length || total <= 0) return false;
    const weights = widths.map((width) => Math.round((width / total) * COL_WEIGHT_TOTAL));
    const start = tablePos + 1;
    const seen = new Set<number>();
    let isChanged = false;
    map.map.forEach((pos) => {
        if (seen.has(pos)) return;
        seen.add(pos);
        const cell = table.nodeAt(pos);
        if (!cell) return;
        const attrs = cell.attrs as { colspan: number; colwidth: number[] | null };
        const first = map.colCount(pos);
        const colwidth = weights.slice(first, first + attrs.colspan);
        const current = attrs.colwidth;
        if (current?.length === colwidth.length && current.every((w, i) => w === colwidth[i])) {
            return;
        }
        tr.setNodeMarkup(start + pos, null, { ...attrs, colwidth });
        isChanged = true;
    });
    return isChanged;
}

/**
 * 열의 경계를 끈 결과. `col` 열과 그 오른쪽 열이 폭을 주고받고, 두 열의 합과 나머지 열은 그대로다.
 * 두 열 모두 `min` 아래로는 줄지 않아, 한쪽이 하한에 닿으면 경계가 멈춘다.(Kozipsa 의 tradeColumnWidths 에서 가져옴)
 * @returns 마지막 열이거나 두 열의 합이 하한 두 몫보다 작으면 받은 값 그대로
 */
export function tradeColumnWidths(
    widths: number[],
    col: number,
    delta: number,
    min: number,
): number[] {
    const left = widths[col];
    const right = widths[col + 1];
    if (left === undefined || right === undefined) return widths;
    const pair = left + right;
    if (pair < min * 2) return widths;
    const next = Math.min(Math.max(left + delta, min), pair - min);
    const result = widths.slice();
    result[col] = next;
    result[col + 1] = pair - next;
    return result;
}

const PERCENT = /^\s*([\d.]+)%\s*$/;

/**
 * 저장된 본문을 에디터에 넣을 꼴로 바꾼다. `<col>` 에 적힌 % 를 첫 행 셀의 colwidth 로 옮긴다.
 * 저장할 때 colwidth 는 걷어 내고 `<col>` 만 남기는데, Tiptap 은 `<col>` 의 % 를 읽지 못한다.
 * (src/entities/project/services/project.services.ts 의 sanitizeProjectBody)
 * DOM 이 없는 서버에서는 받은 값을 그대로 낸다. 에디터는 브라우저에서만 만들어진다
 */
export function toEditorTableHtml(html: string): string {
    if (typeof document === 'undefined' || !html.includes('<col')) return html;

    const template = document.createElement('template');
    template.innerHTML = html;
    template.content.querySelectorAll('table').forEach((table) => {
        const percents = Array.from(
            table.querySelectorAll<HTMLTableColElement>(':scope > colgroup > col'),
        ).map((col) => {
            const match = PERCENT.exec(col.style.width);
            return match?.[1] ? parseFloat(match[1]) : null;
        });
        table.querySelector(':scope > colgroup')?.remove();
        if (percents.every((percent) => percent === null)) return;

        let col = 0;
        table
            .querySelector('tr')
            ?.querySelectorAll<HTMLTableCellElement>(':scope > td, :scope > th')
            .forEach((cell) => {
                const own = percents.slice(col, col + cell.colSpan);
                col += cell.colSpan;
                if (own.length !== cell.colSpan || own.some((percent) => !percent)) return;
                const weights = own.map((percent) =>
                    Math.round(((percent ?? 0) / 100) * COL_WEIGHT_TOTAL),
                );
                cell.setAttribute('colwidth', weights.join(','));
            });
    });
    return template.innerHTML;
}
