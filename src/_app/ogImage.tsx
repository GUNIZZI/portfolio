import { cacheLife } from 'next/cache';
import { ImageResponse } from 'next/og';

import type { Locale } from '@/config/locale';
import { SITE } from '@/config/site';

/** 공유 미리보기 이미지의 크기. 라우트의 `size` 로도 내보낸다 */
export const OG_IMAGE_SIZE = { width: 1200, height: 630 } as const;

export const OG_IMAGE_CONTENT_TYPE = 'image/png';

/**
 * 이미지에 쓰는 색. 다크 테마의 토큰 값을 그대로 적는다.(src/style/tokens/color.css)
 * 이미지는 브라우저 밖에서 그려 CSS 변수와 Tailwind 유틸리티를 읽지 못한다
 */
const COLOR = {
    background: '#0a0a12',
    strong: '#f4f4f5',
    primary: '#a3e635',
} as const;

/** 본문 서체와 이름에 쓰는 서체. 화면과 같은 것이다 (src/_app/fonts.ts) */
const FONT = {
    BODY: { name: 'Noto Sans KR', weight: 700 },
    BODY_JA: { name: 'Noto Sans JP', weight: 700 },
    BODY_ZH: { name: 'Noto Sans SC', weight: 700 },
    MARKER: { name: 'Permanent Marker', weight: 400 },
} as const;
type FontType = (typeof FONT)[keyof typeof FONT];

/**
 * 언어마다 본문을 그리는 서체의 순서. 앞의 서체에 없는 글자는 뒤의 서체가 그린다.
 * 일본어 · 중국어 화면의 글의 제목은 한국어라 Noto Sans KR 을 함께 둔다
 */
const BODY_FONTS: Record<Locale, readonly FontType[]> = {
    ko: [FONT.BODY],
    en: [FONT.BODY],
    ja: [FONT.BODY_JA, FONT.BODY],
    zh: [FONT.BODY_ZH, FONT.BODY],
};

const HANGUL = /[\u3131-\u318E\uAC00-\uD7A3]/;
/** 가나와 한자. 모두 전각이라 같은 크기에서 영문보다 자리를 많이 차지한다 */
const KANA_OR_HAN = /[\u3040-\u30FF\u4E00-\u9FFF]/;

/**
 * 구글 폰트에서 적을 글자만 담은 서체 파일을 받는다. 한글 서체 전체는 이미지 생성이 받을 수 있는 크기를 넘는다.
 * 같은 글자를 다시 요청하지 않도록 캐시한다. 캐시에 저장할 수 있도록 Base64 문자열로 반환한다
 */
async function loadFontBase64(font: FontType, text: string): Promise<string> {
    'use cache';
    cacheLife('max');

    const query = new URLSearchParams({ family: `${font.name}:wght@${font.weight}`, text });
    const css = await (await fetch(`https://fonts.googleapis.com/css2?${query}`)).text();
    const url = /src: url\((.+?)\) format\('(?:opentype|truetype)'\)/.exec(css)?.[1];
    if (!url) {
        throw new Error(`서체 파일의 주소를 찾지 못했다: ${font.name}`);
    }
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`서체 파일을 받지 못했다: ${font.name}`);
    }
    return Buffer.from(await response.arrayBuffer()).toString('base64');
}

/** 서체 1개를 받는다. 받지 못하면 null 이다. 그 서체가 그릴 글자는 다음 서체나 기본 서체로 그려진다 */
async function loadFont(font: FontType, text: string) {
    try {
        const data = await loadFontBase64(font, text);
        return { ...font, data: Buffer.from(data, 'base64'), style: 'normal' as const };
    } catch (error) {
        console.error(error);
        return null;
    }
}

/** 이미지에 쓸 서체 목록. 본문 서체는 화면의 언어에 맞는 순서로 놓는다 */
async function loadFontList(bodyText: string, locale: Locale) {
    const fonts = await Promise.all([
        ...BODY_FONTS[locale].map((font) => loadFont(font, bodyText)),
        loadFont(FONT.MARKER, SITE.name),
    ]);
    return fonts.filter((font) => font !== null);
}

interface OgImageProps {
    /** 제목 위에 적는 짧은 구분. 「블로그」 같은 것 */
    label: string;
    title: string;
    /** 화면의 언어. 본문 서체를 고른다 */
    locale: Locale;
}

/**
 * 공유 미리보기 이미지를 그린다. 라우트의 `opengraph-image` 가 부른다.
 * 위에서부터 구분 · 제목 · 사이트 이름 순이다
 */
export async function renderOgImage({
    label,
    title,
    locale,
}: OgImageProps): Promise<ImageResponse> {
    const fonts = await loadFontList(`${label}${title}`, locale);

    return new ImageResponse(
        <div
            style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                padding: 80,
                backgroundColor: COLOR.background,
                fontFamily: BODY_FONTS[locale][0]?.name,
            }}
        >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
                <div style={{ fontSize: 30, color: COLOR.primary }}>{label}</div>
                <div
                    style={{
                        // 4줄을 넘는 제목은 잘라 사이트 이름과 겹치지 않게 한다
                        display: 'block',
                        lineClamp: 4,
                        // 일본어와 중국어 제목은 글자가 모두 전각이라 같은 크기로는 4줄에 다 들어가지 않는다
                        fontSize: !HANGUL.test(title) && KANA_OR_HAN.test(title) ? 54 : 62,
                        lineHeight: 1.3,
                        color: COLOR.strong,
                        // 한글은 낱말 사이에서만 줄을 바꾼다. 일본어와 중국어는 띄어쓰기가 없어 글자 사이에서 바꾼다
                        wordBreak: HANGUL.test(title) ? 'keep-all' : 'normal',
                    }}
                >
                    {title}
                </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                <div style={{ fontFamily: FONT.MARKER.name, fontSize: 56, color: COLOR.strong }}>
                    {SITE.name}
                </div>
                <div
                    style={{
                        width: 150,
                        height: 9,
                        borderRadius: 9,
                        backgroundColor: COLOR.primary,
                    }}
                />
            </div>
        </div>,
        // 서체를 하나도 받지 못했으면 넘기지 않는다. 빈 목록을 넘기면 기본 서체까지 지워진다
        { ...OG_IMAGE_SIZE, ...(fonts.length > 0 ? { fonts } : {}) },
    );
}
