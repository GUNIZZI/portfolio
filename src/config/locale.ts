/**
 * 공개 화면의 언어. 주소의 첫 칸에 적는 값이다.(`/en/about`)
 * 한국어는 주소에 적지 않는다.(`/about`, 2026-12-31 사용자 결정)
 */
export const LOCALES = ['ko', 'en', 'ja', 'zh'] as const;
export type Locale = (typeof LOCALES)[number];

/** 언어를 고르는 메뉴에 적는 이름. 그 언어로 적는다.(2027-01-01 사용자 결정) */
export const LOCALE_LABELS: Record<Locale, string> = {
    ko: '한국어',
    en: 'English',
    ja: '日本語',
    zh: '中文',
};

/** 주소에 언어가 없을 때의 언어. 작성한 글의 언어이기도 하다 */
export const DEFAULT_LOCALE = 'ko' satisfies Locale;

/**
 * 저장소에서 읽은 글의 언어. 작성한 글은 번역하지 않아 어느 언어의 화면에서나 한국어다.
 * 그 글을 그리는 요소의 `lang` 에 적어, 스크린 리더와 브라우저의 번역이 한국어로 알아보게 한다
 */
export const CONTENT_LANG = DEFAULT_LOCALE;

/** 공유 미리보기에 적는 언어 값(og:locale) */
export const OG_LOCALES: Record<Locale, string> = {
    ko: 'ko_KR',
    en: 'en_US',
    ja: 'ja_JP',
    zh: 'zh_CN',
};

/**
 * 언어를 한 번 고른 방문자를 다시 자동으로 옮기지 않으려고 두는 쿠키.
 * 자동으로 옮길 때와 방문자가 헤더의 메뉴에서 언어를 고를 때 적는다.(`src/proxy.ts`, `src/widgets/header/LocaleSwitch.tsx`)
 */
export const LOCALE_COOKIE = {
    NAME: 'locale',
    /** 1년. 초 단위 */
    MAX_AGE: 60 * 60 * 24 * 365,
} as const;

/** 값이 지원하는 언어인지 본다 */
export function isLocale(value: string | undefined): value is Locale {
    return LOCALES.some((locale) => locale === value);
}

/**
 * 주소의 첫 칸에 적힌 언어를 읽는다
 * @returns 첫 칸이 언어가 아니면 null
 */
export function getPathLocale(pathname: string): Locale | null {
    const first = pathname.split('/')[1];
    return isLocale(first) ? first : null;
}

/**
 * 주소에서 언어를 뗀다. 메뉴처럼 언어 없는 주소와 견줄 때 쓴다
 * @returns 언어가 없으면 받은 주소 그대로. 언어만 있으면(`/en`) 홈(`/`)
 */
export function stripLocale(pathname: string): string {
    const locale = getPathLocale(pathname);
    if (!locale) return pathname;
    return pathname.slice(locale.length + 1) || '/';
}

/**
 * 사이트 안의 주소에 언어를 붙인다. 한국어는 붙이지 않는다
 * @param href - 언어 없는 주소. `/` 로 시작하지 않는 주소(`#top` · `https://…` · `mailto:…`)는 그대로 반환한다
 */
export function toLocalePath(locale: Locale, href: string): string {
    if (!href.startsWith('/') || locale === DEFAULT_LOCALE) return href;
    // 홈은 `/en/` 이 아니라 `/en` 이다. 뒤에 붙은 쿼리스트링과 해시는 남긴다
    return href === '/' || /^\/[?#]/.test(href)
        ? `/${locale}${href.slice(1)}`
        : `/${locale}${href}`;
}

/**
 * 화면 문구의 사전. 언어마다 같은 모양의 문구 묶음을 갖는다.
 * 한국어가 기준이다. 모든 언어의 묶음을 갖춰야 한다. 빠지면 타입 검사가 잡는다.
 * 묶음의 값은 문자열이거나, 값을 받아 문장을 만드는 함수다.
 * 사전 파일의 이름과 위치는 docs/conventions.md 4.6절에 있다
 */
export type LocaleMessages<Messages> = Record<Locale, Messages>;

/**
 * 사전에서 그 언어의 문구 묶음을 고른다.
 * 서버 컴포넌트는 `getMessages`, 클라이언트 컴포넌트는 `useMessages` 로 부른다.
 * (`src/shared/util/getMessages.ts`, `src/shared/util/useLocale.tsx`)
 */
export function pickMessages<Messages>(
    messages: LocaleMessages<Messages>,
    locale: Locale,
): Messages {
    return messages[locale];
}
