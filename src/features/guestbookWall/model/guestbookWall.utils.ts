import type { DoodleShape } from '@/shared/ui/doodle/doodle.constants';

import {
    NOTE_COLOR_CLASSES,
    NOTE_DOODLE_ALIGN_CLASSES,
    NOTE_DOODLE_EVERY,
    NOTE_DOODLES,
    NOTE_ROTATE_CLASSES,
    NOTE_SIZE_MAX_LENGTH,
    type NoteDoodleSide,
    type NoteSize,
    WALL_LAYOUT,
} from './guestbookWall.constants';

/** 낙서 1건의 글씨 모양 */
export interface NoteLook {
    colorClass: string;
    rotateClass: string;
    size: NoteSize;
    /** 글 곁에 붙는 그림. 붙지 않는 낙서는 null */
    doodle: NoteDoodleLook | null;
}

/** 글 곁에 붙는 그림 1개 */
export interface NoteDoodleLook {
    shape: DoodleShape;
    side: NoteDoodleSide;
    /** 그림의 기울기와, 옆에 붙을 때 맞춰지는 모서리 */
    className: string;
}

/** 화면에서 잰 낙서 1건의 크기(px). 기울어진 낙서를 감싸는 네모의 크기다 */
export interface NoteBox {
    id: string;
    width: number;
    height: number;
}

/** 낙서 1건이 벽에 놓이는 자리(px). 벽의 왼쪽 위가 0 이다 */
export interface NoteSpot {
    left: number;
    top: number;
}

/** 낙서 벽의 배치 */
export interface WallLayout {
    /** 낙서의 id 로 찾는 자리 */
    spots: Record<string, NoteSpot>;
    /** 벽의 높이(px) */
    height: number;
}

/** 글자열을 고른 숫자로 바꾼다(FNV-1a). 같은 글자열은 서버와 브라우저에서 같은 값이 된다 */
function toHash(text: string): number {
    let hash = 2166136261;
    for (let index = 0; index < text.length; index += 1) {
        hash ^= text.charCodeAt(index);
        hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
}

/** 글자열을 0 이상 1 미만의 수로 바꾼다. 소수 3자리까지만 써서 서버와 브라우저가 같은 글자로 적는다 */
function toUnit(text: string): number {
    return (toHash(text) % 1000) / 1000;
}

function pick<TItem>(items: readonly TItem[], seed: number): TItem {
    return items[seed % items.length] as TItem;
}

/** 글의 길이로 크기를 고른다. 짧을수록 크다 */
export function toNoteSize(message: string): NoteSize {
    if (message.length <= NOTE_SIZE_MAX_LENGTH.lg) {
        return 'lg';
    }
    return message.length <= NOTE_SIZE_MAX_LENGTH.md ? 'md' : 'sm';
}

/**
 * 낙서의 id 에서 글 곁에 붙일 그림을 고른다. 몇 건 가운데 1건에만 붙는다.
 * 새로 고쳐도 같은 낙서에 같은 그림이 같은 쪽에 붙는다. 그림이 바뀌면 낙서의 크기가 달라져 벽의 자리가 흔들린다
 * @returns 그림이 붙지 않는 낙서는 null
 */
export function toNoteDoodle(id: string): NoteDoodleLook | null {
    if (toHash(`${id}:doodle`) % NOTE_DOODLE_EVERY !== 0) {
        return null;
    }
    const doodle = pick(NOTE_DOODLES, toHash(`${id}:doodle:shape`));
    const side = pick<NoteDoodleSide>(doodle.sides, toHash(`${id}:doodle:side`));
    const rotateClass = pick(NOTE_ROTATE_CLASSES, toHash(`${id}:doodle:rotate`));
    const isBeside = side === 'left' || side === 'right';
    return {
        shape: doodle.shape,
        side,
        className: isBeside
            ? `${rotateClass} ${pick(NOTE_DOODLE_ALIGN_CLASSES, toHash(`${id}:doodle:align`))}`
            : rotateClass,
    };
}

/**
 * 낙서의 id 에서 기울기와 색을 고른다. 저장하지 않고 그릴 때마다 계산한다.
 * 색과 크기는 새로 고쳐도 같다. 기울기만 방문마다의 값(seed)을 섞어 새로 고칠 때마다 달라진다.(2026-12-03 사용자 결정)
 * @param seed - 방문마다 달라지는 값. 서버가 그릴 때는 0 이다
 */
export function toNoteLook(id: string, message: string, seed: number): NoteLook {
    // 항목마다 다른 값을 쓰게 id 에 이름을 붙여 따로 섞는다
    return {
        colorClass: pick(NOTE_COLOR_CLASSES, toHash(`${id}:color`)),
        rotateClass: pick(NOTE_ROTATE_CLASSES, toHash(`${id}:rotate:${seed}`)),
        size: toNoteSize(message),
        doodle: toNoteDoodle(id),
    };
}

/**
 * 낙서들이 벽에 놓일 자리를 정한다. 칸과 줄에 맞추지 않고 벽 전체에 흩되, 서로 겹치지 않게 놓는다.
 * 최근 것부터 차례로 놓는다. 가로 자리의 후보를 여러 개 두고, 이미 놓인 낙서를 피해 가장 위에 놓을 수 있는 후보를 쓴다.
 * 크기는 기울어진 낙서가 실제로 차지하는 자리로 받는다. 가장 큰 기울기만큼 넉넉히 잡으면 빈 곳이 많아, 넓은 화면에서도 2건씩만 놓였다.
 * 짐작한 높이로 놓으면 글이 길어 줄이 바뀐 낙서가 겹쳐, 화면에서 잰 크기를 받는다.(2026-12-03 사용자 결정)
 * @param boxes - 최근 것부터 놓인 낙서의 크기
 * @param wallWidth - 벽의 폭(px)
 */
export function toWallLayout(boxes: readonly NoteBox[], wallWidth: number): WallLayout {
    const { GAP, X_CANDIDATES, DROP_MAX } = WALL_LAYOUT;
    /** 이미 놓인 낙서가 차지한 자리 */
    const placed: { left: number; right: number; bottom: number }[] = [];
    const spots: Record<string, NoteSpot> = {};
    let height = 0;

    for (const box of boxes) {
        // 벽보다 넓은 낙서는 벽의 폭으로 줄여 왼쪽 끝에 맞춘다
        const width = Math.min(wallWidth, box.width);
        const room = wallWidth - width;
        /** 이 가로 자리에서 이미 놓인 낙서를 피해 놓을 수 있는 가장 위 */
        const toTop = (left: number) =>
            Math.max(
                0,
                ...placed
                    .filter((spot) => left < spot.right + GAP && left + width + GAP > spot.left)
                    .map((spot) => spot.bottom + GAP),
            );
        // 가로 자리의 후보. id 에서 고른 자리에, 이미 놓인 낙서의 바로 옆과 벽의 양 끝을 더한다.
        // id 에서 고른 자리만으로는 낙서 사이의 빈 곳에 딱 맞는 자리가 드물어, 3건이 들어갈 폭에도 2건씩만 놓였다
        const candidates = [
            ...Array.from(
                { length: X_CANDIDATES },
                (_item, order) => toUnit(`${box.id}:x${order}`) * room,
            ),
            0,
            room,
            ...placed.flatMap((spot) => [spot.right + GAP, spot.left - GAP - width]),
        ].filter((candidate) => candidate >= 0 && candidate <= room);
        const highest = Math.min(...candidates.map(toTop));
        // 가장 위에 놓을 수 있는 후보가 여럿이면 id 로 하나를 고른다. 늘 같은 쪽으로 붙지 않는다
        const left = pick(
            candidates.filter((candidate) => toTop(candidate) === highest),
            toHash(`${box.id}:pick`),
        );
        // 아래로만 더 내린다. 위의 낙서와는 멀어질 뿐이라 겹치지 않는다
        const top = toTop(left) + toUnit(`${box.id}:y`) * DROP_MAX;

        placed.push({ left, right: left + width, bottom: top + box.height });
        spots[box.id] = { left: Math.round(left), top: Math.round(top) };
        height = Math.max(height, Math.ceil(top + box.height));
    }

    return { spots, height };
}
