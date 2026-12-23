import type { MetadataRoute } from 'next';

import { getPostList } from '@/entities/post/services/post.services';
import { SITE_URL } from '@/config/site';

/**
 * 목록과 정적 페이지의 경로. 글의 상세는 저장소에서 읽어 덧붙인다.
 * 프로젝트는 목록과 상세 모두 넣지 않는다. 검색 색인에서 뺀 페이지다 (src/app/(site)/project/layout.tsx)
 */
const STATIC_PATHS = ['/', '/blog', '/about', '/guestbook', '/colophon', '/uses'] as const;

/** 검색에 내놓는 페이지 전체. 상세는 공개한 글만 넣는다 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const posts = await getPostList();

    return [
        ...STATIC_PATHS.map((path) => ({ url: `${SITE_URL}${path}` })),
        ...posts.map((post) => ({
            url: `${SITE_URL}${post.href}`,
            ...(post.dateTime ? { lastModified: post.dateTime } : {}),
        })),
    ];
}
