'use client';

import { cn } from '@/shared/util/cn';
import { useMessages } from '@/shared/util/useLocale';

import { POST_EXPLORER_MESSAGES } from '../model/postExplorer.messages';
import type { PostFilterItem } from '../model/postExplorer.types';
import { filterPostList } from '../model/postExplorer.utils';

interface FilterGroupProps {
    /** 줄의 이름 — 출처 · 태그 */
    label: string;
    options: string[];
    /** 고른 값. null 이면 전체다 */
    selected: string | null;
    onSelect?: ((value: string | null) => void) | undefined;
}

/** 필터 한 줄. `전체` 와 글에 있는 값의 버튼 묶음이다. 넘치면 아래 줄로 내려간다 */
function FilterGroup({ label, options, selected, onSelect }: FilterGroupProps) {
    const messages = useMessages(POST_EXPLORER_MESSAGES);
    const buttons: { label: string; value: string | null }[] = [
        { label: messages.all, value: null },
        ...options.map((option) => ({ label: option, value: option })),
    ];

    return (
        <div className="flex items-start gap-2">
            {/* 버튼이 여러 줄이 되어도 이름은 첫 줄 버튼과 높이를 맞춘다 */}
            <span
                aria-hidden="true"
                className="flex min-h-8 w-8 shrink-0 items-center text-caption text-muted-foreground pointer-coarse:min-h-11"
            >
                {label}
            </span>
            <div
                role="group"
                aria-label={messages.select(label)}
                className="flex min-w-0 flex-wrap gap-1"
            >
                {buttons.map((button) => {
                    const isSelected = button.value === selected;
                    return (
                        <button
                            key={button.value ?? ''}
                            type="button"
                            aria-pressed={isSelected}
                            // 주소를 읽기 전의 화면에서는 눌러도 바뀌지 않는다. 눌리는 것처럼 보이지 않게 막아 둔다
                            disabled={!onSelect}
                            onClick={() => onSelect?.(button.value)}
                            className={cn(
                                // 배치와 모양. 목록보다 눈에 띄지 않게 작게 둔다. 손가락으로 누르는 화면에서만 44px 로 키운다
                                'flex min-h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-caption',
                                'pointer-coarse:min-h-11',
                                // 고른 값 앞에는 주 강조색 점을 찍는다
                                'before:size-1.5 before:rounded-full',
                                // 상태
                                isSelected
                                    ? 'bg-chip font-semibold text-strong before:bg-primary'
                                    : 'text-muted-foreground before:hidden hover:text-strong',
                                // 모션
                                'transition-colors duration-fast ease-move',
                            )}
                        >
                            {button.label}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

interface OwnProps {
    items: PostFilterItem[];
    sources: string[];
    tags: string[];
    /** 고른 출처. null 이면 전체다 */
    source: string | null;
    /** 고른 태그. null 이면 전체다 */
    tag: string | null;
    /** 없으면 버튼을 눌러도 바뀌지 않는다. 주소를 읽기 전에 보여 주는 화면이 그렇게 쓴다 */
    onSelectSource?: (source: string | null) => void;
    onSelectTag?: (tag: string | null) => void;
}

/**
 * 출처 · 태그 버튼과 글 목록의 모양. 고른 2가지에 모두 맞는 글만 그린다.
 * 연출은 두지 않는다.(docs/plan/blog/README.md 「모션」)
 */
export default function PostFilterListView({
    items,
    sources,
    tags,
    source,
    tag,
    onSelectSource,
    onSelectTag,
}: OwnProps) {
    const messages = useMessages(POST_EXPLORER_MESSAGES);
    const visible = filterPostList(items, source, tag);

    return (
        <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-1.5">
                <FilterGroup
                    label={messages.source}
                    options={sources}
                    selected={source}
                    onSelect={onSelectSource}
                />
                {/* 태그를 붙인 글이 없으면 고를 것이 없어 줄을 그리지 않는다 */}
                {tags.length > 0 ? (
                    <FilterGroup
                        label={messages.tag}
                        options={tags}
                        selected={tag}
                        onSelect={onSelectTag}
                    />
                ) : null}
            </div>

            {visible.length > 0 ? (
                <ul className="flex flex-col gap-5">
                    {visible.map((item) => (
                        <li key={item.id}>{item.row}</li>
                    ))}
                </ul>
            ) : (
                <p role="status" className="py-10 text-center text-body text-muted-foreground">
                    {messages.noMatch}
                </p>
            )}
        </div>
    );
}
