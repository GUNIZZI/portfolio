import type { MetadataRoute } from 'next';

import { getPostList } from '@/entities/post/services/post.services';
import { LOCALES, toLocalePath } from '@/config/locale';
import { SITE_URL } from '@/config/site';

/**
 * 목록과 정적 페이지의 경로. 글의 상세는 저장소에서 읽어 덧붙인다.
 * 프로젝트는 목록과 상세 모두 넣지 않는다. 검색 색인에서 뺀 페이지다 (src/app/[lang]/(site)/project/layout.tsx)
 */
const STATIC_PATHS = ['/', '/blog', '/about', '/guestbook', '/colophon', '/uses'] as const;

/** 주소에 언어가 없을 때 보여 줄 페이지를 가리키는 hreflang 값 */
const X_DEFAULT = 'x-default';

/** 페이지 하나의 언어별 주소. 언어마다 한 줄씩 넣고, 줄마다 다른 언어의 주소를 함께 적는다 */
function toLocaleEntries(path: string): MetadataRoute.Sitemap {
    const languages = {
        ...Object.fromEntries(
            LOCALES.map((locale) => [locale, `${SITE_URL}${toLocalePath(locale, path)}`]),
        ),
        [X_DEFAULT]: `${SITE_URL}${path}`,
    };
    return LOCALES.map((locale) => ({
        url: `${SITE_URL}${toLocalePath(locale, path)}`,
        alternates: { languages },
    }));
}

/**
 * 검색에 내놓는 페이지 전체. 상세는 공개한 글만 넣는다.
 * 글의 상세는 한국어 주소만 넣는다. 본문이 어느 언어의 주소에서나 한국어라 대표 주소가 한국어 주소 하나다.
 * (src/app/[lang]/(site)/blog/[id]/page.tsx 의 canonical)
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const posts = await getPostList();

    return [
        ...STATIC_PATHS.flatMap(toLocaleEntries),
        ...posts.map((post) => ({
            url: `${SITE_URL}${post.href}`,
            ...(post.dateTime ? { lastModified: post.dateTime } : {}),
        })),
    ];
}
