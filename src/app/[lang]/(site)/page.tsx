import type { Metadata, ResolvingMetadata } from 'next';

import JsonLd from '@/_app/JsonLd';
import { toLocaleMetadata } from '@/_app/localeMetadata';
import { PAGE_MESSAGES } from '@/_app/page.messages';
import { Backdrop } from '@/widgets/backdrop';
import { Contact } from '@/widgets/contact';
import { Footer } from '@/widgets/footer';
import { About } from '@/features/about';
import { ColophonTeaser } from '@/features/colophon';
import { FeaturedPosts } from '@/features/featuredPosts';
import { FeaturedProjects } from '@/features/featuredProjects';
import { Hero } from '@/features/hero';
import { HomeDoodles } from '@/features/homeDoodles';
import { Skills } from '@/features/skills';
import { getAboutHome } from '@/entities/about/services/about.services';
import { getColophonTeaser } from '@/entities/colophon/services/colophon.services';
import { getFeaturedProjectList } from '@/entities/project/services/project.services';
import ErrorBoundary from '@/shared/ui/errorBoundary/ErrorBoundary';
import Panel from '@/shared/ui/panel/Panel';
import { getLocale, getMessages } from '@/shared/util/getMessages';
import { SITE, SITE_MESSAGES, SITE_URL, SOCIAL_LINKS } from '@/config/site';

/** 홈은 제목과 설명을 루트 레이아웃의 값 그대로 쓰고 주소만 적는다 */
export async function generateMetadata(
    _props: unknown,
    parent: ResolvingMetadata,
): Promise<Metadata> {
    return toLocaleMetadata('/', parent);
}

/** 사이트의 주인을 알리는 구조화 데이터. 외부 프로필은 http 로 시작하는 링크만 넣는다 */
function toPersonJsonLd(description: string) {
    return {
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: SITE.name,
        jobTitle: SITE.role,
        description,
        url: SITE_URL,
        sameAs: SOCIAL_LINKS.map((link) => link.href).filter((href) => href.startsWith('http')),
    };
}

export default async function HomePage() {
    const [page, site, projects, about, colophonTeaser] = await Promise.all([
        getMessages(PAGE_MESSAGES),
        getMessages(SITE_MESSAGES),
        getLocale().then(getFeaturedProjectList),
        getLocale().then(getAboutHome),
        getLocale().then(getColophonTeaser),
    ]);

    const { failed } = page.home;

    return (
        <>
            <JsonLd data={toPersonJsonLd(site.description)} />
            <Backdrop>
                <HomeDoodles />
            </Backdrop>
            <div className="relative z-raised">
                <main>
                    <Hero />
                    <section
                        id="projects"
                        className="mx-auto max-w-page scroll-mt-header px-gutter"
                    >
                        <Panel className="p-[clamp(20px,5vw,48px)]">
                            <ErrorBoundary message={failed.projects}>
                                <FeaturedProjects projects={projects} />
                            </ErrorBoundary>
                        </Panel>
                    </section>
                    <section
                        id="stories"
                        className="mx-auto mt-5 max-w-page scroll-mt-header px-gutter"
                    >
                        <Panel className="p-[clamp(20px,5vw,48px)]">
                            {/* 글은 섹션이 직접 읽는다. 읽지 못하면 이 자리만 오류 칸이 된다 */}
                            <ErrorBoundary message={failed.posts}>
                                <FeaturedPosts />
                            </ErrorBoundary>
                        </Panel>
                    </section>
                    <ErrorBoundary
                        message={failed.about}
                        className="mx-auto mt-5 max-w-page px-gutter"
                    >
                        <About about={about.content} lang={about.lang} />
                    </ErrorBoundary>
                    <section className="mx-auto mt-5 max-w-page px-gutter">
                        <Panel className="p-[clamp(20px,5vw,48px)]">
                            <ErrorBoundary message={failed.skills}>
                                <Skills />
                            </ErrorBoundary>
                        </Panel>
                    </section>
                    <ColophonTeaser teaser={colophonTeaser} />
                    <Contact />
                </main>
                <Footer isHome />
            </div>
        </>
    );
}
