import type { DoodleShape, DoodleTone } from '@/shared/ui/doodle/doodle.constants';

import {
    ROW_DOODLE_PLACE_CLASSES,
    ROW_DOODLE_ROTATE_CLASSES,
    ROW_DOODLE_SHAPES,
    ROW_DOODLE_SIZE_CLASSES,
    ROW_DOODLE_SKIP_PERCENT,
    ROW_DOODLE_TONES,
    ROW_UNDERLINE_PATHS,
    ROW_UNDERLINE_WIDTH_CLASSES,
} from './postExplorer.constants';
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

/** 글자열을 섞어 0 이상의 정수로 바꾼다(FNV-1a). 같은 글자열은 늘 같은 수가 된다 */
function toHash(text: string): number {
    let hash = 2166136261;
    for (let index = 0; index < text.length; index += 1) {
        hash ^= text.charCodeAt(index);
        hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
}

function pick<TItem>(items: readonly TItem[], seed: number): TItem {
    return items[seed % items.length] as TItem;
}

/** 글 줄에 그릴 낙서 하나의 모양 · 색 · 기울기 · 크기 · 자리 */
export interface RowDoodleLook {
    shape: DoodleShape;
    tone: DoodleTone;
    rotateClass: string;
    sizeClass: string;
    /** 줄의 오른쪽 아래에 띄운 칸 안에서의 자리 */
    placeClass: string;
}

/**
 * 글의 id 로 그 줄의 낙서를 고른다. 글마다 다르고, 같은 글은 늘 같은 낙서다.
 * Math.random 을 쓰지 않는다. 미리 그린 HTML 과 브라우저가 그린 화면이 달라진다
 * @returns 낙서를 두지 않는 글이면 null. 두지 않는 글도 id 로 정해 늘 같다
 */
export function toRowDoodle(id: string): RowDoodleLook | null {
    if (toHash(`${id}:skip`) % 100 < ROW_DOODLE_SKIP_PERCENT) return null;

    // 항목마다 다른 값을 쓰게 id 에 이름을 붙여 따로 섞는다
    return {
        shape: pick(ROW_DOODLE_SHAPES, toHash(`${id}:shape`)),
        tone: pick(ROW_DOODLE_TONES, toHash(`${id}:tone`)),
        rotateClass: pick(ROW_DOODLE_ROTATE_CLASSES, toHash(`${id}:rotate`)),
        sizeClass: pick(ROW_DOODLE_SIZE_CLASSES, toHash(`${id}:size`)),
        placeClass: pick(ROW_DOODLE_PLACE_CLASSES, toHash(`${id}:place`)),
    };
}

/** 제목 아래 밑줄의 모양과 길이 */
export interface RowUnderlineLook {
    d: string;
    widthClass: string;
}

/** 글의 id 로 제목 아래 밑줄의 모양과 길이를 고른다. 같은 글은 늘 같은 밑줄이다 */
export function toRowUnderline(id: string): RowUnderlineLook {
    return {
        d: pick(ROW_UNDERLINE_PATHS, toHash(`${id}:underline`)),
        widthClass: pick(ROW_UNDERLINE_WIDTH_CLASSES, toHash(`${id}:underline:width`)),
    };
}
