'use client';

import { type ReactNode, useCallback, useEffect, useRef } from 'react';

import { TextSelection } from '@tiptap/pm/state';
import { type Editor, useEditorState } from '@tiptap/react';
import { BubbleMenu } from '@tiptap/react/menus';
import { PanelLeft, PanelTop, TableCellsMerge, TableCellsSplit, Trash2 } from 'lucide-react';

import { cn } from '@/shared/util/cn';

import { Button } from '../button/button';
import { Separator } from '../separator/separator';
import { getSelectionScope, mountedDom } from './tiptapTable.utils';

interface OwnProps {
    editor: Editor;
}

/** BubbleMenu 플러그인의 키. 같은 키로 메타를 보내 보이기 · 숨기기를 직접 시킨다 */
const MENU_KEY = 'tiptapTableMenu';
/** 메뉴의 자리. 렌더마다 새 객체면 플러그인이 옵션을 고치는 트랜잭션을 매번 보내, 모듈 상수로 둔다 */
const MENU_OPTIONS = { placement: 'top-end', offset: 8 } as const;

interface ItemAttributes {
    label: string;
    icon: ReactNode;
    onClick: () => void;
    /** 지우는 명령인가. 글자를 destructive 색으로 그린다 */
    isDestructive?: boolean;
}

/** 메뉴의 한 줄. 아이콘 옆에 명령의 이름을 글자로 둔다 */
function MenuItem({ label, icon, onClick, isDestructive = false }: ItemAttributes) {
    return (
        <Button
            role="menuitem"
            variant="ghost"
            size="xs"
            icon={icon}
            onClick={onClick}
            className={cn(
                'w-full items-center justify-start',
                isDestructive && 'text-destructive hover:text-destructive',
            )}
        >
            {label}
        </Button>
    );
}

/**
 * 표 위에 떠 있는 편집 메뉴. 선택 띠(TiptapTableHandles)나 끌기로 셀을 여러 개 골랐을 때,
 * 또는 병합된 셀에 커서가 있을 때 뜬다. 고른 범위에 따라 항목이 갈린다.
 * - 행 전체는 행 삭제, 열 전체는 열 삭제, 표 전체는 표 삭제
 * - 첫 행 · 첫 열은 지금 상태에 따라 「머리글 행으로 / 해제」 · 「머리글 열로 / 해제」
 * - 셀 여러 개는 셀 병합(머리글 셀과 본문 셀이 섞이면 없다), 병합된 셀은 병합 해제
 * 무엇을 보여 줄지는 getSelectionScope 가 정한다.(tiptapTable.utils.ts)
 * 행 · 열을 더하는 일은 TiptapTableHandles 의 + 가 하고, 도구 줄의 표 버튼은 넣기만 한다.
 * Kozipsa 의 TiptapTableMenu 를 가져왔다.(Kozipsa packages/ui 의 custom/tiptapEditor/ui, 2026-12-16 사용자 결정)
 */
export default function TiptapTableMenu({ editor }: OwnProps) {
    const scope = useEditorState({
        editor,
        selector: ({ editor: current }) => getSelectionScope(current),
    });
    // 편집 영역에서 마우스 버튼을 누르고 있는 동안. 셀을 끌어 고르는 중에는 메뉴를 띄우지 않고 놓을 때 띄운다
    const isPointerDownRef = useRef(false);
    // shouldShow 는 고정한다. 트랜잭션마다 다시 그려져, 새 함수를 넘기면 플러그인이 옵션을 고치는 트랜잭션을 매번 보낸다
    const shouldShow = useCallback(
        ({ editor: current }: { editor: Editor }) =>
            !isPointerDownRef.current && getSelectionScope(current) !== null,
        [],
    );

    // 편집 영역 안에서 누르면 띄우기를 미루고, 놓으면 그때의 범위로 띄운다
    useEffect(() => {
        function hndlMouseDown(event: MouseEvent) {
            const dom = mountedDom(editor);
            isPointerDownRef.current =
                dom !== null && event.target instanceof Node && dom.contains(event.target);
        }
        function hndlMouseUp() {
            if (!isPointerDownRef.current) return;
            isPointerDownRef.current = false;
            if (editor.isDestroyed || getSelectionScope(editor) === null) return;
            const { view } = editor;
            view.dispatch(view.state.tr.setMeta(MENU_KEY, 'show'));
            view.dispatch(view.state.tr.setMeta(MENU_KEY, 'updatePosition'));
        }
        document.addEventListener('mousedown', hndlMouseDown, true);
        window.addEventListener('mouseup', hndlMouseUp);
        return () => {
            document.removeEventListener('mousedown', hndlMouseDown, true);
            window.removeEventListener('mouseup', hndlMouseUp);
        };
    }, [editor]);

    // 셀을 끌어 고를 때 prosemirror-tables 는 선택만 바꾼 트랜잭션을 내고, BubbleMenu 는 그때 shouldShow 를
    // 다시 묻지 않아 메뉴가 뜨지 않는다. 보여 줄 범위가 생기거나 사라질 때 메타로 직접 보이기 · 숨기기를 시킨다
    const isVisible = scope !== null;
    useEffect(() => {
        // 바로 보내지 않는다. 셀을 끄는 동안에는 트랜잭션이 연달아 오는데, 그 반영이 끝나기 전에 또 보내면 겹친다
        const timer = window.setTimeout(() => {
            if (editor.isDestroyed) return;
            // 끌어 고르는 중이면 보이기는 놓을 때로 미룬다. 숨기기는 바로 한다
            if (isVisible && isPointerDownRef.current) return;
            const { view } = editor;
            view.dispatch(view.state.tr.setMeta(MENU_KEY, isVisible ? 'show' : 'hide'));
            if (isVisible) view.dispatch(view.state.tr.setMeta(MENU_KEY, 'updatePosition'));
        }, 0);
        return () => {
            window.clearTimeout(timer);
        };
    }, [editor, isVisible]);

    function chain() {
        return editor.chain().focus();
    }

    /** 행 · 열을 지우면 셀 선택이 이웃 줄로 옮겨 가 남는다. 지운 뒤에는 그 자리에 커서만 둔다 */
    function collapse() {
        editor.commands.command(({ tr, dispatch }) => {
            if (dispatch) tr.setSelection(TextSelection.near(tr.selection.$from));
            return true;
        });
    }

    const hasCellItems = scope !== null && (scope.canMerge || scope.canSplit);
    const hasLineItems = scope !== null && (scope.row || scope.col);

    return (
        <BubbleMenu
            editor={editor}
            pluginKey={MENU_KEY}
            shouldShow={shouldShow}
            options={MENU_OPTIONS}
            // 자리를 늦게 다시 잡지 않는다. 기본값은 250ms 뒤에 다시 계산해 메뉴가 옮겨 간다
            updateDelay={0}
            // 폭은 처음부터 내용의 폭이다. 떠 있는 면이라 Select 의 목록과 같은 층 · 같은 모양이다
            className="z-overlay flex w-max flex-col gap-0.5 rounded-card border border-input bg-popover p-1"
            role="menu"
            aria-label="표 편집"
        >
            {scope?.canMerge ? (
                <MenuItem
                    label="셀 병합"
                    icon={<TableCellsMerge aria-hidden="true" />}
                    onClick={() => chain().mergeCells().run()}
                />
            ) : null}
            {scope?.canSplit ? (
                <MenuItem
                    label="병합 해제"
                    icon={<TableCellsSplit aria-hidden="true" />}
                    onClick={() => chain().splitCell().run()}
                />
            ) : null}
            {hasCellItems && hasLineItems ? <Separator className="my-0.5" /> : null}
            {scope?.all ? (
                <MenuItem
                    label="표 삭제"
                    icon={<Trash2 aria-hidden="true" />}
                    isDestructive
                    onClick={() => chain().deleteTable().run()}
                />
            ) : (
                <>
                    {scope?.firstRow ? (
                        <MenuItem
                            label={scope.headerRow ? '머리글 행 해제' : '머리글 행으로'}
                            icon={<PanelTop aria-hidden="true" />}
                            onClick={() => chain().toggleHeaderRow().run()}
                        />
                    ) : null}
                    {scope?.firstCol ? (
                        <MenuItem
                            label={scope.headerCol ? '머리글 열 해제' : '머리글 열로'}
                            icon={<PanelLeft aria-hidden="true" />}
                            onClick={() => chain().toggleHeaderColumn().run()}
                        />
                    ) : null}
                    {scope?.firstRow || scope?.firstCol ? <Separator className="my-0.5" /> : null}
                    {scope?.row ? (
                        <MenuItem
                            label="행 삭제"
                            icon={<Trash2 aria-hidden="true" />}
                            isDestructive
                            onClick={() => {
                                chain().deleteRow().run();
                                collapse();
                            }}
                        />
                    ) : null}
                    {scope?.col ? (
                        <MenuItem
                            label="열 삭제"
                            icon={<Trash2 aria-hidden="true" />}
                            isDestructive
                            onClick={() => {
                                chain().deleteColumn().run();
                                collapse();
                            }}
                        />
                    ) : null}
                </>
            )}
        </BubbleMenu>
    );
}
