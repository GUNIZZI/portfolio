import type { Metadata, ResolvingMetadata } from 'next';

import { getLocale } from '@/shared/util/getMessages';
import { LOCALES, toLocalePath } from '@/config/locale';

/** 주소에 언어가 없을 때 보여 줄 페이지를 가리키는 hreflang 값 */
const X_DEFAULT = 'x-default';

/**
 * 문구를 언어마다 따로 가진 페이지의 대표 주소 · 언어별 주소 · og:url 을 만든다. 페이지의 `generateMetadata` 가 부른다.
 * 대표 주소를 `./` 로 적지 않는다. 한국어 화면은 proxy 가 `/ko/…` 로 바꿔 그려, `./` 가 방문자가 보는 주소와 달라진다.(src/proxy.ts)
 * openGraph 는 상위 값과 합쳐지지 않고 통째로 바뀐다. 루트 레이아웃의 값(공유 이미지 포함)을 이어받고 주소만 바꾼다
 * @param path - 언어 없는 주소. `/about`
 */
export async function toLocaleMetadata(
    path: string,
    parent: ResolvingMetadata,
): Promise<Pick<Metadata, 'alternates' | 'openGraph'>> {
    const [locale, { openGraph }] = await Promise.all([getLocale(), parent]);
    const url = toLocalePath(locale, path);

    return {
        alternates: {
            canonical: url,
            languages: {
                ...Object.fromEntries(LOCALES.map((item) => [item, toLocalePath(item, path)])),
                [X_DEFAULT]: path,
            },
        },
        openGraph: { ...openGraph, url },
    };
}
