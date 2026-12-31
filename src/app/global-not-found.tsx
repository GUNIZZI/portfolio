import '@/style/global.css';

import { Suspense } from 'react';
import type { Metadata } from 'next';

import { FONT_CLASS } from '@/_app/fonts';
import { PAGE_MESSAGES } from '@/_app/page.messages';
import Providers from '@/_app/Providers';
import { Header } from '@/widgets/header';
import { SITE } from '@/config/site';

import SiteNotFound from './[lang]/(site)/not-found';

export const metadata: Metadata = { title: `${PAGE_MESSAGES.ko.notFound.title} — ${SITE.name}` };

/**
 * 어느 라우트에도 맞지 않는 주소에서 보이는 화면.
 * 루트 레이아웃이 언어 라우트와 관리 화면에 하나씩 있어, 없는 주소를 그릴 레이아웃이 없다.
 * 그래서 Next 가 레이아웃을 거치지 않고 이 파일을 바로 내보낸다. html · body 와 전역 스타일 · 서체 · Provider,
 * 헤더와 페이지 맨 위(#top)의 틀을 여기서 다시 갖춘다.(next.config.ts 의 `globalNotFound`,
 * node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/not-found.md 「global-not-found.js」)
 * 본문은 (site) 의 not-found 와 같은 것을 쓴다.
 * 주소의 언어를 알 수 없어 한국어로 그린다. 링크도 한국어 화면으로 간다.
 * 없는 주소를 `[...rest]` 라우트로 받는 방법은 쓰지 않는다.
 * 그 방법은 서버가 화면을 그리지 못하고 빈 틀만 보낸다.(2026-11-20 · 2026-12-31 `next build` 결과로 확인)
 */
export default function GlobalNotFound() {
    return (
        <html
            lang="ko"
            data-scroll-behavior="smooth"
            // next-themes 가 React 보다 먼저 html 에 data-theme 을 적는다. html 한 요소의 속성 차이만 넘긴다
            suppressHydrationWarning
            className={FONT_CLASS}
        >
            <body className="min-h-dvh min-w-page-min" suppressHydrationWarning>
                <Providers>
                    <div id="top" className="relative flex min-h-dvh flex-col overflow-x-clip">
                        {/* 헤더가 주소를 읽는다. (site) 레이아웃과 같이 Suspense 안에 둔다 */}
                        <Suspense fallback={null}>
                            <Header />
                        </Suspense>
                        <SiteNotFound />
                    </div>
                </Providers>
            </body>
        </html>
    );
}
