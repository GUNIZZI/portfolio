import type { PostFilterItem } from './postExplorer.types';

/** 주소에 고른 출처를 남기는 이름 — /blog?source=Kozipsa */
export const SOURCE_PARAM = 'source';

/** 주소에 고른 태그를 남기는 이름 — /blog?tag=Next.js */
export const TAG_PARAM = 'tag';

/**
 * 값을 글이 많은 것부터, 중복 없이 낸다. 건수가 같으면 처음 나온 순서다
 * @param values - 글마다의 값을 이어 붙인 목록
 */
function toCountedList(values: readonly string[]): string[] {
    const counts = new Map<string, number>();
    for (const value of values) {
        counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    // toSorted 는 순서가 같은 것의 차례를 바꾸지 않는다. 건수가 같으면 Map 에 넣은 순서가 남는다
    return [...counts.entries()].toSorted((a, b) => b[1] - a[1]).map(([value]) => value);
}

/** 글들에 있는 출처를 글이 많은 것부터 낸다 */
export function toSourceList(items: readonly Pick<PostFilterItem, 'source'>[]): string[] {
    return toCountedList(items.map((item) => item.source));
}

/** 글들에 있는 태그를 글이 많은 것부터 낸다 */
export function toTagList(items: readonly Pick<PostFilterItem, 'tags'>[]): string[] {
    return toCountedList(items.flatMap((item) => item.tags));
}

/**
 * 주소에 적힌 값이 목록에 있을 때만 받는다
 * @param value - 주소에 적힌 값
 * @param options - 고를 수 있는 값
 * @returns 목록에 없는 값이면 전체(null)
 */
export function toSelectedOption(value: string | null, options: readonly string[]): string | null {
    return value && options.includes(value) ? value : null;
}

/**
 * 고른 출처와 태그에 모두 맞는 글만 남긴다
 * @param items - 공개한 글 전체
 * @param source - 고른 출처. null 이면 거르지 않는다
 * @param tag - 고른 태그. null 이면 거르지 않는다
 */
export function filterPostList<T extends Pick<PostFilterItem, 'source' | 'tags'>>(
    items: readonly T[],
    source: string | null,
    tag: string | null,
): T[] {
    return items.filter(
        (item) => (!source || item.source === source) && (!tag || item.tags.includes(tag)),
    );
}
