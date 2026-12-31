import {
    getPathLocale,
    isLocale,
    type LocaleMessages,
    LOCALES,
    pickMessages,
    stripLocale,
    toLocalePath,
} from '../locale';

describe('isLocale', () => {
    it('지원하는 언어만 참이다', () => {
        expect(isLocale('en')).toBe(true);
        expect(isLocale('fr')).toBe(false);
        expect(isLocale(undefined)).toBe(false);
    });
});

describe('getPathLocale', () => {
    it('주소의 첫 칸에 적힌 언어를 읽는다', () => {
        expect(getPathLocale('/en')).toBe('en');
        expect(getPathLocale('/ja/blog/abc')).toBe('ja');
    });

    it('첫 칸이 언어가 아니면 null 이다', () => {
        expect(getPathLocale('/')).toBeNull();
        expect(getPathLocale('/about')).toBeNull();
        expect(getPathLocale('/english')).toBeNull();
        expect(getPathLocale('/blog/en')).toBeNull();
    });
});

describe('stripLocale', () => {
    it('언어를 뗀다', () => {
        expect(stripLocale('/en/about')).toBe('/about');
        expect(stripLocale('/zh/blog/abc')).toBe('/blog/abc');
    });

    it('언어만 있으면 홈이다', () => {
        expect(stripLocale('/en')).toBe('/');
    });

    it('언어가 없으면 그대로 둔다', () => {
        expect(stripLocale('/')).toBe('/');
        expect(stripLocale('/about')).toBe('/about');
    });
});

describe('toLocalePath', () => {
    it('언어를 붙인다', () => {
        expect(toLocalePath('en', '/about')).toBe('/en/about');
        expect(toLocalePath('ja', '/about#experience')).toBe('/ja/about#experience');
    });

    it('홈에는 끝의 빗금을 남기지 않는다', () => {
        expect(toLocalePath('en', '/')).toBe('/en');
        expect(toLocalePath('en', '/#contact')).toBe('/en#contact');
        expect(toLocalePath('en', '/?page=2')).toBe('/en?page=2');
    });

    it('한국어는 붙이지 않는다', () => {
        expect(toLocalePath('ko', '/about')).toBe('/about');
        expect(toLocalePath('ko', '/')).toBe('/');
    });

    it('사이트 안의 주소가 아니면 그대로 둔다', () => {
        expect(toLocalePath('en', '#top')).toBe('#top');
        expect(toLocalePath('en', 'https://github.com')).toBe('https://github.com');
        expect(toLocalePath('en', 'mailto:a@b.c')).toBe('mailto:a@b.c');
    });
});

const MESSAGES: LocaleMessages<{ hello: string }> = {
    ko: { hello: '안녕하세요' },
    en: { hello: 'Hello' },
    ja: { hello: 'こんにちは' },
    zh: { hello: '你好' },
};

describe('pickMessages', () => {
    it('그 언어의 문구 묶음을 고른다', () => {
        expect(pickMessages(MESSAGES, 'en').hello).toBe('Hello');
        expect(pickMessages(MESSAGES, 'ko').hello).toBe('안녕하세요');
    });

    it.each(LOCALES)('%s 의 묶음이 있다', (locale) => {
        expect(pickMessages(MESSAGES, locale).hello).toBeTruthy();
    });
});
