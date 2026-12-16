import type { MetadataRoute } from 'next';

import { SITE_URL } from '@/config/site';

/**
 * 크롤러에게 sitemap 의 위치를 알리고 API 를 막는다.
 * 관리 화면과 기획 뷰어는 여기서 막지 않는다. 막으면 크롤러가 noindex 를 읽지 못해 주소만으로 색인될 수 있다.
 * (src/app/admin/layout.tsx 의 robots, next.config.ts 의 X-Robots-Tag)
 */
export default function robots(): MetadataRoute.Robots {
    return {
        rules: { userAgent: '*', allow: '/', disallow: '/api/' },
        sitemap: `${SITE_URL}/sitemap.xml`,
    };
}
