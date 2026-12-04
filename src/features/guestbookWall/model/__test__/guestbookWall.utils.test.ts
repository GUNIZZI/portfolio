import {
    NOTE_COLOR_CLASSES,
    NOTE_DOODLES,
    NOTE_ROTATE_CLASSES,
    WALL_LAYOUT,
} from '../guestbookWall.constants';
import { toNoteLook, toNoteSize, toWallLayout } from '../guestbookWall.utils';

const IDS = Array.from({ length: 24 }, (_item, index) => `note-${index}`);

describe('낙서의 모양', () => {
    it('같은 id 는 언제나 같은 모양이다', () => {
        expect(toNoteLook('note-1', '반가워요!', 7)).toEqual(toNoteLook('note-1', '반가워요!', 7));
    });

    it('모양은 정해 둔 목록 안에서 고른다', () => {
        for (const id of ['a', 'note-2', 'Zx9Qw3', '낙서']) {
            const look = toNoteLook(id, '잘 보고 갑니다', 0);
            expect(NOTE_COLOR_CLASSES).toContain(look.colorClass);
            expect(NOTE_ROTATE_CLASSES).toContain(look.rotateClass);
        }
    });

    it('id 가 다르면 색이 흩어진다', () => {
        const colors = new Set(IDS.map((id) => toNoteLook(id, '글', 0).colorClass));
        expect(colors.size).toBeGreaterThan(2);
    });

    it('방문마다의 값이 달라지면 기울기는 달라지고 색은 그대로다', () => {
        const first = IDS.map((id) => toNoteLook(id, '글', 1));
        const second = IDS.map((id) => toNoteLook(id, '글', 2));
        expect(second.map((look) => look.colorClass)).toEqual(first.map((look) => look.colorClass));
        expect(second.map((look) => look.rotateClass)).not.toEqual(
            first.map((look) => look.rotateClass),
        );
    });

    it('그림은 일부 낙서에만 붙고, 새로 고쳐도 같은 그림이다', () => {
        const ids = Array.from({ length: 300 }, (_item, index) => `note-${index}`);
        const doodles = ids.map((id) => toNoteLook(id, '글', 1).doodle);
        const count = doodles.filter(Boolean).length;
        expect(count).toBeGreaterThan(60);
        expect(count).toBeLessThan(140);
        expect(ids.map((id) => toNoteLook(id, '글', 2).doodle)).toEqual(doodles);
    });

    it('그림은 정해 둔 쪽에만 붙는다', () => {
        for (let index = 0; index < 300; index += 1) {
            const doodle = toNoteLook(`note-${index}`, '글', 0).doodle;
            if (doodle) {
                const sides: readonly string[] =
                    NOTE_DOODLES.find((item) => item.shape === doodle.shape)?.sides ?? [];
                expect(sides).toContain(doodle.side);
            }
        }
    });

    it('글이 짧을수록 크게 적는다', () => {
        expect(toNoteSize('대박')).toBe('lg');
        expect(toNoteSize('잘 보고 갑니다')).toBe('md');
        expect(toNoteSize('포트폴리오가 재미있어요. 또 올게요')).toBe('sm');
    });
});

describe('낙서의 자리', () => {
    const WALL_WIDTH = 1000;
    /** 폭과 높이가 제각각인 낙서. 줄이 바뀐 긴 글도 섞는다 */
    const BOXES = IDS.map((id, index) => ({
        id,
        width: 120 + ((index * 67) % 230),
        height: 50 + ((index * 41) % 150),
    }));

    it('같은 목록은 언제나 같은 자리다', () => {
        expect(toWallLayout(BOXES, WALL_WIDTH)).toEqual(toWallLayout(BOXES, WALL_WIDTH));
    });

    it('낙서끼리 겹치지 않는다', () => {
        const { spots } = toWallLayout(BOXES, WALL_WIDTH);
        const rects = BOXES.map((box) => {
            const spot = spots[box.id] ?? { left: 0, top: 0 };
            return { ...spot, right: spot.left + box.width, bottom: spot.top + box.height };
        });
        for (const [index, rect] of rects.entries()) {
            for (const other of rects.slice(index + 1)) {
                const isApart =
                    rect.right <= other.left ||
                    other.right <= rect.left ||
                    rect.bottom <= other.top ||
                    other.bottom <= rect.top;
                expect(isApart).toBe(true);
            }
        }
    });

    it('낙서는 벽 안에 있고, 벽의 높이는 가장 아래 낙서를 담는다', () => {
        const { spots, height } = toWallLayout(BOXES, WALL_WIDTH);
        for (const box of BOXES) {
            const spot = spots[box.id] ?? { left: -1, top: -1 };
            expect(spot.left).toBeGreaterThanOrEqual(0);
            expect(spot.left + box.width).toBeLessThanOrEqual(WALL_WIDTH);
            expect(spot.top).toBeGreaterThanOrEqual(0);
            expect(spot.top + box.height).toBeLessThanOrEqual(height);
        }
    });

    it('가로 자리와 윗선이 칸과 줄에 모이지 않고 흩어진다', () => {
        const { spots } = toWallLayout(BOXES, WALL_WIDTH);
        const lefts = BOXES.map((box) => spots[box.id]?.left ?? 0);
        const tops = BOXES.map((box) => spots[box.id]?.top ?? 0);
        expect(new Set(lefts).size).toBeGreaterThan(18);
        expect(new Set(tops).size).toBeGreaterThan(18);
        expect(Math.max(...lefts) - Math.min(...lefts)).toBeGreaterThan(WALL_WIDTH * 0.5);
    });

    it('벽보다 넓은 낙서는 벽의 왼쪽 끝에 맞춘다', () => {
        const { spots } = toWallLayout([{ id: 'wide', width: 400, height: 300 }], 320);
        expect(spots['wide']?.left).toBe(0);
        expect(spots['wide']?.top).toBeLessThanOrEqual(WALL_LAYOUT.DROP_MAX);
    });

    it('낙서 사이의 빈 곳을 채워, 들어갈 수 있는 만큼 옆으로 놓는다', () => {
        // 폭 200 인 낙서 12건은 폭 1000 인 벽에 4건씩 3줄로 들어간다. 2건씩 놓이면 6줄이 된다
        const same = IDS.slice(0, 12).map((id) => ({ id, width: 200, height: 100 }));
        const { height } = toWallLayout(same, WALL_WIDTH);
        const rowHeight = 100 + WALL_LAYOUT.GAP + WALL_LAYOUT.DROP_MAX;
        expect(height).toBeLessThanOrEqual(rowHeight * 4);
    });
});
