import '@/style/global.css';

import type { Metadata, Viewport } from 'next';

import { FONT_CLASS } from '@/_app/fonts';
import Providers from '@/_app/Providers';
import { SITE, SITE_URL } from '@/config/site';

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title: { default: SITE.title, template: `%s — ${SITE.name}` },
    description: SITE.metaDescription,
    // './' 는 지금 페이지의 경로로 풀린다. 쿼리스트링이 붙은 주소도 같은 페이지로 묶인다
    alternates: { canonical: './' },
    openGraph: { type: 'website', locale: SITE.locale, siteName: SITE.name, url: './' },
    verification: {
        // 앞은 guni.co.kr 속성의 값이고, 뒤는 예전 주소(guni-portfolio.vercel.app) 속성의 값이다.
        // 예전 속성의 소유 확인이 풀리면 서치 콘솔의 주소 변경 도구를 쓸 수 없어 함께 둔다
        google: [
            'irG2oqNm2sO6nBmHdB3NiVko6iNnqA8h2-9WyapnER8',
            'q0_DbqtN7qi3LZxc1bV-TruEIrZg6mi93VkraDCp0Qs',
        ],
        other: { 'naver-site-verification': '1b714ddb4244d199812f1c6239f6e77df34acc56' },
    },
};

export const viewport: Viewport = {
    colorScheme: 'dark light',
    // 브라우저 주소창 색. meta 태그라 CSS 변수를 읽지 못해 토큰 --background 의 다크 값을 그대로 적는다.
    // 라이트로 바꾸면 _app/ThemeColorSync 가 그때의 --background 로 고쳐 적는다
    themeColor: '#0a0a12',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
    return (
        <html
            lang="ko"
            // global.css 가 html 에 scroll-behavior: smooth 를 준다. 이 속성이 있어야 Next 가 페이지를 옮길 때만
            // 부드러운 스크롤을 잠깐 꺼서, 새 페이지가 맨 위에서 바로 열린다. 같은 페이지 안의 이동은 그대로 부드럽다
            data-scroll-behavior="smooth"
            // next-themes 가 React 보다 먼저 html 에 data-theme 을 적는다. html 한 요소의 속성 차이만 넘긴다
            suppressHydrationWarning
            className={FONT_CLASS}
        >
            {/*
              브라우저 확장 프로그램이 body 에 속성을 덧붙이면(ColorZilla 의 cz-shortcut-listen 등)
              서버가 그린 HTML 과 달라져 개발 중에 하이드레이션 경고가 뜬다. body 한 요소의 속성 차이만 넘긴다.
              자식 요소의 불일치는 그대로 경고한다
            */}
            <body className="min-h-dvh min-w-page-min" suppressHydrationWarning>
                <Providers>{children}</Providers>
            </body>
        </html>
    );
}
