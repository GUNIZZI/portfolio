import { filterPostList, toSelectedOption, toSourceList, toTagList } from '../postExplorer.utils';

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
