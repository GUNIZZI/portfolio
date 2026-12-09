import {
    IMAGE_ERROR,
    isStoredImageSrc,
    toImageFileError,
    toImagePathname,
    toResizedSize,
} from '../image';

describe('toImageFileError', () => {
    it('PNG · JPG · WebP 가 아니면 형식 오류를 낸다', () => {
        expect(toImageFileError({ type: 'image/gif', size: 10 })).toBe(IMAGE_ERROR.TYPE);
        expect(toImageFileError({ type: 'image/webp', size: 10 })).toBeNull();
    });

    it('5MB 를 넘으면 크기 오류를 낸다', () => {
        const limit = 5 * 1024 * 1024;
        expect(toImageFileError({ type: 'image/png', size: limit })).toBeNull();
        expect(toImageFileError({ type: 'image/png', size: limit + 1 })).toBe(IMAGE_ERROR.SIZE);
    });
});

describe('toResizedSize', () => {
    it('긴 변이 1000px 을 넘으면 비율을 지키며 1000px 에 맞춘다', () => {
        expect(toResizedSize(4000, 2000)).toEqual({ width: 1000, height: 500 });
        expect(toResizedSize(1500, 3000)).toEqual({ width: 500, height: 1000 });
    });

    it('1000px 이하면 크기를 그대로 둔다', () => {
        expect(toResizedSize(1000, 400)).toEqual({ width: 1000, height: 400 });
        expect(toResizedSize(438, 224)).toEqual({ width: 438, height: 224 });
    });
});

describe('toImagePathname', () => {
    it('썸네일 폴더 아래에 두고, 확장자는 올리는 형식을 따른다', () => {
        expect(toImagePathname('projects', 'fan-space.png', 'image/webp')).toBe(
            'projects/fan-space.webp',
        );
        expect(toImagePathname('projects', 'fan-space.jpeg', 'image/png')).toBe(
            'projects/fan-space.png',
        );
    });

    it('주소에 쓰기 어려운 글자는 줄표로 바꾼다', () => {
        expect(toImagePathname('projects', '팬 공간 (1).png', 'image/webp')).toBe(
            'projects/-1-.webp',
        );
    });
});

describe('isStoredImageSrc', () => {
    it('이미지 저장소의 https 주소만 받는다', () => {
        expect(isStoredImageSrc('https://abc.public.blob.vercel-storage.com/posts/a.webp')).toBe(
            true,
        );
        expect(isStoredImageSrc('http://abc.public.blob.vercel-storage.com/posts/a.webp')).toBe(
            false,
        );
        expect(isStoredImageSrc('https://example.com/a.webp')).toBe(false);
        expect(isStoredImageSrc('https://example.com/.public.blob.vercel-storage.com')).toBe(false);
    });

    it('주소가 아니거나 없으면 받지 않는다', () => {
        expect(isStoredImageSrc('a.webp')).toBe(false);
        expect(isStoredImageSrc(undefined)).toBe(false);
    });
});
