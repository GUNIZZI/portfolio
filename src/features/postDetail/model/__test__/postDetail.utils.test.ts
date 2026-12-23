import { LIKED_POST_STORAGE_KEY } from '../postDetail.constants';
import {
    readLikedPost,
    setLikedId,
    subscribeLikedPost,
    toFacebookShareUrl,
    toLikedIdList,
    toXShareUrl,
    writeLikedPost,
} from '../postDetail.utils';

describe('공유 화면의 주소', () => {
    const postUrl = 'https://example.com/blog/a1?x=1&y=2';

    it('X 에는 제목과 주소를 인코딩해 넘긴다', () => {
        const shareUrl = new URL(toXShareUrl(postUrl, '제목 & 부제 #1'));

        expect(`${shareUrl.origin}${shareUrl.pathname}`).toBe('https://x.com/intent/tweet');
        expect(shareUrl.searchParams.get('text')).toBe('제목 & 부제 #1');
        expect(shareUrl.searchParams.get('url')).toBe(postUrl);
        // 주소 안의 & 가 공유 화면의 쿼리를 가르지 않는다
        expect([...shareUrl.searchParams.keys()]).toEqual(['text', 'url']);
    });

    it('페이스북에는 주소만 인코딩해 넘긴다', () => {
        const shareUrl = new URL(toFacebookShareUrl(postUrl));

        expect(`${shareUrl.origin}${shareUrl.pathname}`).toBe(
            'https://www.facebook.com/sharer/sharer.php',
        );
        expect(shareUrl.searchParams.get('u')).toBe(postUrl);
        expect([...shareUrl.searchParams.keys()]).toEqual(['u']);
    });
});

describe('toLikedIdList', () => {
    it('저장한 JSON 배열에서 id 목록을 읽는다', () => {
        expect(toLikedIdList('["a","b"]')).toEqual(['a', 'b']);
    });

    it('값이 없으면 빈 목록이다', () => {
        expect(toLikedIdList(null)).toEqual([]);
        expect(toLikedIdList('')).toEqual([]);
    });

    it('JSON 이 아니거나 배열이 아니면 빈 목록이다', () => {
        expect(toLikedIdList('{')).toEqual([]);
        expect(toLikedIdList('{"a":1}')).toEqual([]);
    });

    it('문자열이 아닌 항목은 버린다', () => {
        expect(toLikedIdList('["a",1,null,"b"]')).toEqual(['a', 'b']);
    });
});

describe('setLikedId', () => {
    it('누르면 목록에 넣는다', () => {
        expect(setLikedId(['a'], 'b', true)).toEqual(['a', 'b']);
    });

    it('이미 있는 id 를 다시 넣어도 하나만 남는다', () => {
        expect(setLikedId(['a', 'b'], 'a', true)).toEqual(['b', 'a']);
    });

    it('취소하면 목록에서 뺀다', () => {
        expect(setLikedId(['a', 'b'], 'a', false)).toEqual(['b']);
    });

    it('없는 id 를 빼도 목록은 그대로다', () => {
        expect(setLikedId(['a'], 'b', false)).toEqual(['a']);
    });
});

describe('누른 표시의 저장', () => {
    beforeEach(() => {
        window.localStorage.clear();
    });

    it('아직 누른 글이 없으면 빈 문자열을 읽는다', () => {
        expect(readLikedPost()).toBe('');
    });

    it('남긴 표시를 다시 읽는다', () => {
        expect(writeLikedPost('a', true)).toBe(true);
        expect(toLikedIdList(readLikedPost())).toEqual(['a']);
    });

    it('다른 탭이 남긴 표시를 지우지 않는다', () => {
        window.localStorage.setItem(LIKED_POST_STORAGE_KEY, '["other"]');
        writeLikedPost('a', true);
        expect(toLikedIdList(readLikedPost())).toEqual(['other', 'a']);
    });

    it('표시를 지운다', () => {
        writeLikedPost('a', true);
        writeLikedPost('a', false);
        expect(toLikedIdList(readLikedPost())).toEqual([]);
    });

    it('표시를 바꾸면 듣는 곳에 알린다', () => {
        const listener = vi.fn();
        const unsubscribe = subscribeLikedPost(listener);
        writeLikedPost('a', true);
        expect(listener).toHaveBeenCalledTimes(1);

        unsubscribe();
        writeLikedPost('a', false);
        expect(listener).toHaveBeenCalledTimes(1);
    });
});
