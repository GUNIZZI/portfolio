import '@/style/global.css';

import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import { lang } from 'next/root-params';

import { FONT_CLASS } from '@/_app/fonts';
import Providers from '@/_app/Providers';
import { getLocale, getMessages } from '@/shared/util/getMessages';
import { LocaleProvider } from '@/shared/util/useLocale';
import { isLocale, LOCALES, OG_LOCALES } from '@/config/locale';
import { SITE, SITE_MESSAGES, SITE_URL } from '@/config/site';

/** 제목과 설명은 언어마다 다르다. 나머지는 모든 언어가 같다 */
export async function generateMetadata(): Promise<Metadata> {
    const [messages, locale] = await Promise.all([getMessages(SITE_MESSAGES), getLocale()]);

    return {
        metadataBase: new URL(SITE_URL),
        title: { default: messages.title, template: `%s — ${SITE.name}` },
        description: messages.metaDescription,
        // 대표 주소와 언어별 주소는 페이지가 적는다. 여기서는 경로를 알 수 없다 (src/_app/localeMetadata.ts)
        openGraph: {
            type: 'website',
            locale: OG_LOCALES[locale],
            siteName: SITE.name,
        },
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
}

export const viewport: Viewport = {
    colorScheme: 'dark light',
    // 브라우저 주소창 색. meta 태그라 CSS 변수를 읽지 못해 토큰 --background 의 다크 값을 그대로 적는다.
    // 라이트로 바꾸면 _app/ThemeColorSync 가 그때의 --background 로 고쳐 적는다
    themeColor: '#0a0a12',
};

/** 언어마다 화면을 미리 그린다. 루트 매개변수는 값이 하나 이상 있어야 빌드된다 (node_modules/next/dist/docs/01-app/03-api-reference/04-functions/next-root-params.md) */
export function generateStaticParams() {
    return LOCALES.map((locale) => ({ lang: locale }));
}

/**
 * 공개 화면의 루트 레이아웃. 주소의 언어를 html 에 적고 클라이언트 컴포넌트에 알린다.
 * 관리 화면은 언어 라우트 밖에 있어 루트 레이아웃을 따로 갖는다.(src/app/admin/layout.tsx)
 */
export default async function RootLayout({ children }: LayoutProps<'/[lang]'>) {
    const locale = await lang();
    // 주소는 proxy 가 걸러 지원하는 언어만 온다. 타입을 좁히려고 한 번 더 본다 (src/proxy.ts)
    if (!isLocale(locale)) notFound();

    return (
        <html
            lang={locale}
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
                <LocaleProvider locale={locale}>
                    <Providers>{children}</Providers>
                </LocaleProvider>
            </body>
        </html>
    );
}
