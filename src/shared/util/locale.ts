import {
    DEFAULT_LOCALE,
    getPathLocale,
    isLocale,
    type Locale,
    stripLocale,
    toLocalePath,
} from '@/config/locale';

/**
 * 브라우저가 보낸 `Accept-Language` 에서 지원하는 언어를 고른다.
 * 선호 순서대로 보고 처음 맞는 언어를 고른다. 지역은 보지 않는다.(`zh-TW` 도 `zh`)
 * @returns 헤더가 없거나 맞는 언어가 없으면 null
 */
export function pickPreferredLocale(acceptLanguage: string | null): Locale | null {
    if (!acceptLanguage) return null;

    const tags = acceptLanguage
        .split(',')
        .map((part) => {
            const [tag = '', ...params] = part.trim().split(';');
            const quality = params
                .map((param) => param.trim())
                .find((param) => param.startsWith('q='));
            return { tag, quality: quality ? Number(quality.slice(2)) : 1 };
        })
        .filter(({ quality }) => quality > 0)
        .sort((a, b) => b.quality - a.quality);

    for (const { tag } of tags) {
        const language = tag.split('-')[0]?.toLowerCase();
        if (isLocale(language)) return language;
    }
    return null;
}

/** 공유 미리보기 이미지의 주소 끝 칸. 글의 이미지는 뒤에 Next 가 붙인 값이 있다 (`opengraph-image-wp9gh6`) */
const OG_IMAGE_SEGMENT = 'opengraph-image';

/** 공개 화면의 요청 하나를 어떻게 다룰지 */
export type LocaleRoute =
    /** 주소에 언어가 있다. 그대로 그린다 */
    | { type: 'next' }
    /**
     * 주소에 한국어(`/ko`)가 있다. 언어 없는 주소로 옮긴다. 같은 화면의 주소가 둘이 되지 않게 한다.
     * 한국어를 적어 들어온 것이므로 쿠키에 한국어를 적어, 옮긴 주소에서 브라우저의 언어로 다시 옮기지 않게 한다
     */
    | { type: 'canonical'; pathname: string; locale: Locale }
    /** 처음 온 방문자를 브라우저의 언어로 옮긴다 */
    | { type: 'detect'; pathname: string; locale: Locale }
    /** 주소에 언어가 없다. 한국어 라우트(`/ko/…`)로 그린다. 주소는 바뀌지 않는다 */
    | { type: 'rewrite'; pathname: string };

interface LocaleRouteParams {
    pathname: string;
    /** 언어 쿠키가 있는지. 있으면 자동으로 옮기지 않는다 */
    hasLocaleCookie: boolean;
    /**
     * 방문자가 문서를 여는 요청인지. 아니면 자동으로 옮기지 않는다.
     * 프리페치가 쿠키를 먼저 적거나 서버 액션의 POST 가 다른 언어의 주소로 가지 않게 한다
     */
    isDocumentRequest: boolean;
    acceptLanguage: string | null;
}

/**
 * 공개 화면의 주소를 언어 라우트에 잇는 방법을 정한다. `src/proxy.ts` 가 부른다.
 * 자동으로 옮기는 기준은 접속한 지역이 아니라 브라우저의 언어다.
 * 검색 로봇은 `Accept-Language` 를 보내지 않아 한국어 화면을 그대로 읽는다.(2026-12-31 사용자 결정)
 */
export function resolveLocaleRoute({
    pathname,
    hasLocaleCookie,
    isDocumentRequest,
    acceptLanguage,
}: LocaleRouteParams): LocaleRoute {
    const pathLocale = getPathLocale(pathname);
    // 공유 미리보기 이미지는 화면이 아니다. 주소를 옮기지 않는다
    const isOgImage = pathname.split('/').at(-1)?.startsWith(OG_IMAGE_SEGMENT) ?? false;
    if (pathLocale === DEFAULT_LOCALE) {
        // Next 가 한국어 화면의 공유 미리보기 이미지를 `/ko/…` 주소로 적는다. 바로 내준다
        return isOgImage
            ? { type: 'next' }
            : { type: 'canonical', pathname: stripLocale(pathname), locale: DEFAULT_LOCALE };
    }
    if (pathLocale) {
        return { type: 'next' };
    }

    const canDetect = isDocumentRequest && !hasLocaleCookie && !isOgImage;
    const preferred = canDetect ? pickPreferredLocale(acceptLanguage) : null;
    if (preferred && preferred !== DEFAULT_LOCALE) {
        return { type: 'detect', pathname: toLocalePath(preferred, pathname), locale: preferred };
    }
    return { type: 'rewrite', pathname: `/${DEFAULT_LOCALE}${pathname === '/' ? '' : pathname}` };
}
