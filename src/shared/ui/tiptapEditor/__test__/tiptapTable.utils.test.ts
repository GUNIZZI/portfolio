import { TableKit } from '@tiptap/extension-table';
import { CellSelection } from '@tiptap/pm/tables';
import { Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { afterEach, describe, expect, it } from 'vitest';

import {
    colWidthSlots,
    getSelectionScope,
    setTableColWidths,
    toColPercents,
    toEditorTableHtml,
    tradeColumnWidths,
} from '../tiptapTable.utils';
import { TiptapTable } from '../tiptapTableWidth';

const TABLE_HTML = [
    '<table><tbody>',
    '<tr><th><p>가</p></th><th><p>나</p></th></tr>',
    '<tr><td><p>다</p></td><td><p>라</p></td></tr>',
    '<tr><td><p>마</p></td><td><p>바</p></td></tr>',
    '</tbody></table>',
    '<p>표 밖</p>',
].join('');

let editor: Editor | null = null;

function createEditor(content: string = TABLE_HTML): Editor {
    editor = new Editor({
        element: document.createElement('div'),
        extensions: [StarterKit, TableKit.configure({ table: false }), TiptapTable],
        content,
    });
    return editor;
}

/** 표의 셀 위치를 문서 순서대로 모은다 */
function cellPositions(current: Editor): number[] {
    const list: number[] = [];
    current.state.doc.descendants((node, pos) => {
        if (node.type.name === 'tableCell' || node.type.name === 'tableHeader') {
            list.push(pos);
        }
    });
    return list;
}

function select(current: Editor, make: (cells: number[]) => CellSelection) {
    current.view.dispatch(current.state.tr.setSelection(make(cellPositions(current))));
}

function at(cells: number[], index: number): number {
    const pos = cells[index];
    if (pos === undefined) throw new Error(`셀 ${index} 이 없다`);
    return pos;
}

afterEach(() => {
    editor?.destroy();
    editor = null;
});

describe('getSelectionScope', () => {
    it('표 밖에서는 null 을 낸다', () => {
        const current = createEditor();
        current.commands.focus('end');

        expect(getSelectionScope(current)).toBeNull();
    });

    it('병합되지 않은 셀에 커서만 있으면 null 을 낸다', () => {
        const current = createEditor();
        current.commands.setTextSelection(at(cellPositions(current), 2) + 2);

        expect(getSelectionScope(current)).toBeNull();
    });

    it('첫 행을 통째로 고르면 머리글 행과 행 삭제를 보여 준다', () => {
        const current = createEditor();
        select(current, (cells) =>
            CellSelection.rowSelection(current.state.doc.resolve(at(cells, 0))),
        );

        expect(getSelectionScope(current)).toMatchObject({
            row: true,
            col: false,
            firstRow: true,
            all: false,
            headerRow: true,
            headerCol: false,
        });
    });

    it('표 전체를 고르면 all 이다', () => {
        const current = createEditor();
        select(current, (cells) =>
            CellSelection.create(current.state.doc, at(cells, 0), at(cells, 5)),
        );

        expect(getSelectionScope(current)).toMatchObject({ row: true, col: true, all: true });
    });

    it('본문 셀 2개를 고르면 합칠 수 있다', () => {
        const current = createEditor();
        select(current, (cells) =>
            CellSelection.create(current.state.doc, at(cells, 2), at(cells, 3)),
        );

        expect(getSelectionScope(current)).toMatchObject({ canMerge: true, canSplit: false });
    });

    it('머리글 셀과 본문 셀만 섞어 고르면 합칠 수 없어 null 을 낸다', () => {
        const current = createEditor();
        select(current, (cells) =>
            CellSelection.create(current.state.doc, at(cells, 0), at(cells, 2)),
        );

        expect(getSelectionScope(current)).toBeNull();
    });

    it('병합된 셀에 커서가 있으면 다시 나눌 수 있다', () => {
        const current = createEditor();
        select(current, (cells) =>
            CellSelection.create(current.state.doc, at(cells, 4), at(cells, 5)),
        );
        current.commands.mergeCells();
        current.commands.setTextSelection(at(cellPositions(current), 4) + 2);

        expect(getSelectionScope(current)).toMatchObject({ canMerge: false, canSplit: true });
    });
});

describe('toColPercents', () => {
    it('적힌 열이 없으면 null 을 낸다', () => {
        expect(toColPercents([null, null])).toBeNull();
    });

    it('비율을 합이 100 인 % 로 낸다', () => {
        expect(toColPercents([2500, 7500])).toEqual([25, 75]);
    });

    it('적히지 않은 열은 적힌 열의 평균을 받는다', () => {
        expect(toColPercents([2000, 4000, null])).toEqual([
            (2000 / 9000) * 100,
            (4000 / 9000) * 100,
            (3000 / 9000) * 100,
        ]);
    });
});

describe('tradeColumnWidths', () => {
    it('경계의 양옆 두 열이 폭을 주고받는다', () => {
        expect(tradeColumnWidths([100, 100, 100], 0, 30, 40)).toEqual([130, 70, 100]);
    });

    it('어느 열도 하한 아래로 줄지 않는다', () => {
        expect(tradeColumnWidths([100, 100, 100], 0, 90, 40)).toEqual([160, 40, 100]);
        expect(tradeColumnWidths([100, 100, 100], 1, -90, 40)).toEqual([100, 40, 160]);
    });

    it('마지막 열의 경계는 바꾸지 않는다', () => {
        const widths = [100, 100];
        expect(tradeColumnWidths(widths, 1, 30, 40)).toBe(widths);
    });
});

describe('열의 폭을 적고 내기', () => {
    it('폭을 적으면 <col> 에 % 로 내고, 적지 않은 표는 colgroup 을 내지 않는다', () => {
        const current = createEditor();
        expect(current.getHTML()).not.toContain('<colgroup>');

        const table = current.state.doc.firstChild;
        if (!table) throw new Error('표가 없다');
        const tr = current.state.tr;
        expect(setTableColWidths(tr, table, 0, [150, 450])).toBe(true);
        current.view.dispatch(tr);

        expect(current.getHTML()).toContain(
            '<colgroup><col style="width: 25%;"><col style="width: 75%;"></colgroup>',
        );
    });

    it('열 수가 다르면 적지 않는다', () => {
        const current = createEditor();
        const table = current.state.doc.firstChild;
        if (!table) throw new Error('표가 없다');

        expect(setTableColWidths(current.state.tr, table, 0, [100, 100, 100])).toBe(false);
    });

    it('저장된 <col> 의 % 를 다시 읽는다', () => {
        const stored =
            '<table><colgroup><col style="width:25.00%" /><col style="width:75.00%" /></colgroup><tbody><tr><td><p>가</p></td><td><p>나</p></td></tr></tbody></table>';
        const current = createEditor(toEditorTableHtml(stored));
        const table = current.state.doc.firstChild;
        if (!table) throw new Error('표가 없다');

        expect(colWidthSlots(table)).toEqual([2500, 7500]);
        expect(current.getHTML()).toContain(
            '<colgroup><col style="width: 25%;"><col style="width: 75%;"></colgroup>',
        );
    });

    it('열을 더하면 새 열이 평균 폭을 받는다', () => {
        const current = createEditor(
            toEditorTableHtml(
                '<table><colgroup><col style="width:25%" /><col style="width:75%" /></colgroup><tbody><tr><td><p>가</p></td><td><p>나</p></td></tr></tbody></table>',
            ),
        );
        current.commands.setTextSelection(3);
        current.commands.addColumnAfter();
        const table = current.state.doc.firstChild;
        if (!table) throw new Error('표가 없다');

        expect(colWidthSlots(table)).toEqual([2500, null, 7500]);
        expect(toColPercents(colWidthSlots(table))).toEqual([
            (2500 / 15000) * 100,
            (5000 / 15000) * 100,
            (7500 / 15000) * 100,
        ]);
    });
});
