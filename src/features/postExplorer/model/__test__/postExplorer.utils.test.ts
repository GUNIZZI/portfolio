import {
    ROW_DOODLE_PLACE_CLASSES,
    ROW_DOODLE_ROTATE_CLASSES,
    ROW_DOODLE_SHAPES,
    ROW_DOODLE_TONES,
    ROW_UNDERLINE_PATHS,
    ROW_UNDERLINE_WIDTH_CLASSES,
} from '../postExplorer.constants';
import {
    filterPostList,
    toRowDoodle,
    toRowUnderline,
    toSelectedOption,
    toSourceList,
    toTagList,
} from '../postExplorer.utils';

const ITEMS = [
    { id: 'a', source: 'portfolio', tags: ['Next.js', 'Firestore'] },
    { id: 'b', source: 'Kozipsa', tags: ['React'] },
    { id: 'c', source: 'Kozipsa', tags: ['Next.js'] },
    { id: 'd', source: 'Kozipsa', tags: [] },
];

describe('toSourceList · toTagList', () => {
    it('글이 많은 것부터 중복 없이 낸다', () => {
        expect(toSourceList(ITEMS)).toEqual(['Kozipsa', 'portfolio']);
        expect(toTagList(ITEMS)).toEqual(['Next.js', 'Firestore', 'React']);
    });

    it('글이 없으면 빈 목록이다', () => {
        expect(toSourceList([])).toEqual([]);
        expect(toTagList([])).toEqual([]);
    });
});

describe('toSelectedOption', () => {
    it('목록에 있는 값만 받고, 없는 값은 전체로 본다', () => {
        expect(toSelectedOption('Kozipsa', ['Kozipsa'])).toBe('Kozipsa');
        expect(toSelectedOption('nope', ['Kozipsa'])).toBeNull();
        expect(toSelectedOption(null, ['Kozipsa'])).toBeNull();
    });
});

describe('filterPostList', () => {
    it('고르지 않으면 전체를 낸다', () => {
        expect(filterPostList(ITEMS, null, null)).toHaveLength(4);
    });

    it('출처와 태그를 함께 고르면 2가지에 모두 맞는 글만 남긴다', () => {
        expect(filterPostList(ITEMS, 'Kozipsa', null).map((item) => item.id)).toEqual([
            'b',
            'c',
            'd',
        ]);
        expect(filterPostList(ITEMS, null, 'Next.js').map((item) => item.id)).toEqual(['a', 'c']);
        expect(filterPostList(ITEMS, 'Kozipsa', 'Next.js').map((item) => item.id)).toEqual(['c']);
        expect(filterPostList(ITEMS, 'portfolio', 'React')).toEqual([]);
    });
});

describe('toRowDoodle', () => {
    const ids = Array.from({ length: 200 }, (_, index) => `post-${index}`);
    const looks = ids.map((id) => toRowDoodle(id));
    const drawn = looks.filter((look) => look !== null);

    it('같은 id 는 늘 같은 낙서를 고르고, 고른 값은 목록 안에 있다', () => {
        expect(ids.map((id) => toRowDoodle(id))).toEqual(looks);
        for (const doodle of drawn) {
            expect(ROW_DOODLE_SHAPES).toContain(doodle.shape);
            expect(ROW_DOODLE_TONES).toContain(doodle.tone);
            expect(ROW_DOODLE_ROTATE_CLASSES).toContain(doodle.rotateClass);
            expect(ROW_DOODLE_PLACE_CLASSES).toContain(doodle.placeClass);
        }
    });

    it('글마다 낙서가 갈린다', () => {
        expect(new Set(drawn.map((doodle) => doodle.shape)).size).toBeGreaterThan(1);
    });

    it('낙서를 두지 않는 글이 10건에 3건꼴이다', () => {
        const skipped = looks.length - drawn.length;
        expect(skipped).toBeGreaterThan(looks.length * 0.2);
        expect(skipped).toBeLessThan(looks.length * 0.4);
    });
});

describe('toRowUnderline', () => {
    it('같은 id 는 늘 같은 밑줄을 고르고, 글마다 모양과 길이가 갈린다', () => {
        const underline = toRowUnderline('post-1');
        expect(toRowUnderline('post-1')).toEqual(underline);
        expect(ROW_UNDERLINE_PATHS).toContain(underline.d);
        expect(ROW_UNDERLINE_WIDTH_CLASSES).toContain(underline.widthClass);

        const ids = Array.from({ length: 20 }, (_, index) => `post-${index}`);
        expect(new Set(ids.map((id) => toRowUnderline(id).d)).size).toBeGreaterThan(1);
        expect(new Set(ids.map((id) => toRowUnderline(id).widthClass)).size).toBeGreaterThan(1);
    });
});
