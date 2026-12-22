import { toEditHref, toListHref } from '../postManager.constants';

describe('toListHref', () => {
    it('전체와 1페이지는 처음 값이라 주소에 적지 않는다', () => {
        expect(toListHref('all')).toBe('/admin/posts');
        expect(toListHref('all', 1)).toBe('/admin/posts');
    });

    it('고른 탭과 페이지를 주소에 남긴다', () => {
        expect(toListHref('public')).toBe('/admin/posts?status=public');
        expect(toListHref('all', 2)).toBe('/admin/posts?page=2');
        expect(toListHref('hidden', 3)).toBe('/admin/posts?status=hidden&page=3');
    });
});

describe('toEditHref', () => {
    it('글의 id 를 주소에 붙인다', () => {
        expect(toEditHref('abc')).toBe('/admin/posts/abc');
    });
});
