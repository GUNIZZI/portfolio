import type { MetadataRoute } from 'next';

import { getPostList } from '@/entities/post/services/post.services';
import { getProjectList } from '@/entities/project/services/project.services';
import { SITE_URL } from '@/config/site';

/** 목록과 정적 페이지의 경로. 상세는 저장소에서 읽어 덧붙인다 */
const STATIC_PATHS = [
    '/',
    '/project',
    '/blog',
    '/about',
    '/guestbook',
    '/colophon',
    '/uses',
] as const;

/** 공개한 페이지 전체. 상세는 공개한 작업과 글만 넣는다 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const [projects, posts] = await Promise.all([getProjectList(), getPostList()]);

    return [
        ...STATIC_PATHS.map((path) => ({ url: `${SITE_URL}${path}` })),
        ...projects.map((project) => ({ url: `${SITE_URL}${project.href}` })),
        ...posts.map((post) => ({
            url: `${SITE_URL}${post.href}`,
            ...(post.dateTime ? { lastModified: post.dateTime } : {}),
        })),
    ];
}
