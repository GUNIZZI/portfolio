import { pickPreferredLocale, resolveLocaleRoute } from '../locale';

describe('pickPreferredLocale', () => {
    it('선호 순서대로 보고 처음 맞는 언어를 고른다', () => {
        expect(pickPreferredLocale('en-US,en;q=0.9,ko;q=0.8')).toBe('en');
        expect(pickPreferredLocale('ko-KR,ko;q=0.9,en-US;q=0.8')).toBe('ko');
        expect(pickPreferredLocale('fr-FR,fr;q=0.9,ja;q=0.8,en;q=0.7')).toBe('ja');
    });

    it('적힌 순서가 아니라 q 값으로 순서를 정한다', () => {
        expect(pickPreferredLocale('en;q=0.5,ja;q=0.9')).toBe('ja');
    });

    it('지역은 보지 않는다', () => {
        expect(pickPreferredLocale('zh-TW')).toBe('zh');
        expect(pickPreferredLocale('JA-jp')).toBe('ja');
    });

    it('q 가 0 인 언어는 고르지 않는다', () => {
        expect(pickPreferredLocale('en;q=0,ja;q=0.5')).toBe('ja');
    });

    it('헤더가 없거나 맞는 언어가 없으면 null 이다', () => {
        expect(pickPreferredLocale(null)).toBeNull();
        expect(pickPreferredLocale('')).toBeNull();
        expect(pickPreferredLocale('fr-FR,de;q=0.8')).toBeNull();
        expect(pickPreferredLocale('*')).toBeNull();
    });
});

describe('resolveLocaleRoute', () => {
    const base = { hasLocaleCookie: false, isDocumentRequest: true, acceptLanguage: null };

    it('언어 없는 주소는 한국어 라우트로 그린다', () => {
        expect(resolveLocaleRoute({ ...base, pathname: '/' })).toEqual({
            type: 'rewrite',
            pathname: '/ko',
        });
        expect(resolveLocaleRoute({ ...base, pathname: '/blog/abc' })).toEqual({
            type: 'rewrite',
            pathname: '/ko/blog/abc',
        });
    });

    it('한국어가 아닌 언어가 적힌 주소는 그대로 그린다', () => {
        expect(resolveLocaleRoute({ ...base, pathname: '/en/about' })).toEqual({ type: 'next' });
    });

    it('한국어가 적힌 주소는 언어 없는 주소로 옮긴다', () => {
        expect(resolveLocaleRoute({ ...base, pathname: '/ko/about' })).toEqual({
            type: 'canonical',
            pathname: '/about',
            locale: 'ko',
        });
        expect(resolveLocaleRoute({ ...base, pathname: '/ko' })).toEqual({
            type: 'canonical',
            pathname: '/',
            locale: 'ko',
        });
    });

    it('한국어 화면의 공유 미리보기 이미지는 옮기지 않는다', () => {
        expect(resolveLocaleRoute({ ...base, pathname: '/ko/opengraph-image' })).toEqual({
            type: 'next',
        });
        expect(
            resolveLocaleRoute({ ...base, pathname: '/ko/blog/abc/opengraph-image-wp9gh6' }),
        ).toEqual({ type: 'next' });
    });

    it('처음 온 방문자를 브라우저의 언어로 옮긴다', () => {
        expect(
            resolveLocaleRoute({ ...base, pathname: '/about', acceptLanguage: 'ja,en;q=0.8' }),
        ).toEqual({ type: 'detect', pathname: '/ja/about', locale: 'ja' });
        expect(resolveLocaleRoute({ ...base, pathname: '/', acceptLanguage: 'en-US' })).toEqual({
            type: 'detect',
            pathname: '/en',
            locale: 'en',
        });
    });

    it('브라우저의 언어가 한국어이거나 지원하지 않는 언어면 옮기지 않는다', () => {
        expect(
            resolveLocaleRoute({ ...base, pathname: '/about', acceptLanguage: 'ko-KR,en;q=0.8' }),
        ).toEqual({ type: 'rewrite', pathname: '/ko/about' });
        expect(
            resolveLocaleRoute({ ...base, pathname: '/about', acceptLanguage: 'fr-FR' }),
        ).toEqual({ type: 'rewrite', pathname: '/ko/about' });
    });

    it('언어 쿠키가 있으면 옮기지 않는다', () => {
        expect(
            resolveLocaleRoute({
                ...base,
                pathname: '/about',
                hasLocaleCookie: true,
                acceptLanguage: 'en-US',
            }),
        ).toEqual({ type: 'rewrite', pathname: '/ko/about' });
    });

    it('문서를 여는 요청이 아니면 옮기지 않는다', () => {
        expect(
            resolveLocaleRoute({
                ...base,
                pathname: '/guestbook',
                isDocumentRequest: false,
                acceptLanguage: 'en-US',
            }),
        ).toEqual({ type: 'rewrite', pathname: '/ko/guestbook' });
    });

    it('언어 없는 주소의 공유 미리보기 이미지는 옮기지 않는다', () => {
        expect(
            resolveLocaleRoute({ ...base, pathname: '/opengraph-image', acceptLanguage: 'en-US' }),
        ).toEqual({ type: 'rewrite', pathname: '/ko/opengraph-image' });
    });

    it('언어가 적힌 주소는 브라우저의 언어가 달라도 옮기지 않는다', () => {
        expect(
            resolveLocaleRoute({ ...base, pathname: '/en/about', acceptLanguage: 'ja' }),
        ).toEqual({ type: 'next' });
    });
});
