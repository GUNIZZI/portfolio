import '@/style/global.css';

import type { Metadata, Viewport } from 'next';

import { FONT_CLASS } from '@/_app/fonts';
import Providers from '@/_app/Providers';
import { SITE, SITE_MESSAGES, SITE_URL } from '@/config/site';

// 관리 화면은 검색 색인에서 뺀다 (docs/plan/admin/README.md 「접근」)
export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title: { default: SITE_MESSAGES.ko.title, template: `%s — ${SITE.name}` },
    robots: { index: false, follow: false },
};

export const viewport: Viewport = {
    colorScheme: 'dark light',
    // 공개 화면의 루트 레이아웃과 같은 값이다 (src/app/[lang]/layout.tsx)
    themeColor: '#0a0a12',
};

/**
 * 관리 화면의 루트 레이아웃. 관리 화면은 언어 라우트(src/app/[lang]) 밖에 있어 html · body 를 따로 갖는다.
 * 언어는 한국어 하나다.(2026-12-31 사용자 결정)
 * 루트 레이아웃이 달라, 공개 화면과 관리 화면 사이를 옮기면 브라우저가 문서를 새로 받는다.
 */
export default function AdminLayout({ children }: LayoutProps<'/admin'>) {
    return (
        <html
            lang="ko"
            data-scroll-behavior="smooth"
            // next-themes 가 React 보다 먼저 html 에 data-theme 을 적는다. html 한 요소의 속성 차이만 넘긴다
            suppressHydrationWarning
            className={FONT_CLASS}
        >
            <body className="min-h-dvh min-w-page-min" suppressHydrationWarning>
                <Providers>{children}</Providers>
            </body>
        </html>
    );
}
