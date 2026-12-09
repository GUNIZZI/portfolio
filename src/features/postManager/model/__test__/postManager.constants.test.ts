import { toEditHref, toListHref } from '../postManager.constants';

describe('toListHref', () => {
    it('숨김과 1페이지는 처음 값이라 주소에 적지 않는다', () => {
        expect(toListHref('hidden')).toBe('/admin/posts');
        expect(toListHref('hidden', 1)).toBe('/admin/posts');
    });

    it('고른 탭과 페이지를 주소에 남긴다', () => {
        expect(toListHref('public')).toBe('/admin/posts?status=public');
        expect(toListHref('hidden', 2)).toBe('/admin/posts?page=2');
        expect(toListHref('all', 3)).toBe('/admin/posts?status=all&page=3');
    });
});

describe('toEditHref', () => {
    it('글의 id 를 주소에 붙인다', () => {
        expect(toEditHref('abc')).toBe('/admin/posts/abc');
    });
});
