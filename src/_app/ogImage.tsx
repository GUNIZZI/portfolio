import { cacheLife } from 'next/cache';
import { ImageResponse } from 'next/og';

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
    MARKER: { name: 'Permanent Marker', weight: 400 },
} as const;
type FontType = (typeof FONT)[keyof typeof FONT];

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

/** 글꼴을 불러오지 못하면 빈 목록을 반환한다. 이미지는 기본 서체로 그려진다 */
async function loadFontList(bodyText: string) {
    try {
        const [body, marker] = await Promise.all([
            loadFontBase64(FONT.BODY, bodyText),
            loadFontBase64(FONT.MARKER, SITE.name),
        ]);
        return [
            { ...FONT.BODY, data: Buffer.from(body, 'base64'), style: 'normal' as const },
            { ...FONT.MARKER, data: Buffer.from(marker, 'base64'), style: 'normal' as const },
        ];
    } catch (error) {
        console.error(error);
        return [];
    }
}

interface OgImageProps {
    /** 제목 위에 적는 짧은 구분. 「블로그」 같은 것 */
    label: string;
    title: string;
}

/**
 * 공유 미리보기 이미지를 그린다. 라우트의 `opengraph-image` 가 부른다.
 * 위에서부터 구분 · 제목 · 사이트 이름 순이다
 */
export async function renderOgImage({ label, title }: OgImageProps): Promise<ImageResponse> {
    const fonts = await loadFontList(`${label}${title}`);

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
                fontFamily: FONT.BODY.name,
            }}
        >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
                <div style={{ fontSize: 30, color: COLOR.primary }}>{label}</div>
                <div
                    style={{
                        // 4줄을 넘는 제목은 잘라 사이트 이름과 겹치지 않게 한다
                        display: 'block',
                        lineClamp: 4,
                        fontSize: 62,
                        lineHeight: 1.3,
                        color: COLOR.strong,
                        wordBreak: 'keep-all',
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
        { ...OG_IMAGE_SIZE, fonts },
    );
}
