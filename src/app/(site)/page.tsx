import type { Metadata, ResolvingMetadata } from 'next';

import JsonLd from '@/_app/JsonLd';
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
import { SITE, SITE_URL, SOCIAL_LINKS } from '@/config/site';

/**
 * 홈의 대표 주소를 '/' 로 고정한다.
 * 루트 레이아웃의 './' 는 홈에서 '/index' 로 풀려 canonical 과 og:url 이 sitemap 의 주소와 어긋난다.
 * openGraph 는 통째로 덮이므로 루트 레이아웃의 값(공유 이미지 포함)을 이어받고 주소만 바꾼다
 */
export async function generateMetadata(
    _props: unknown,
    parent: ResolvingMetadata,
): Promise<Metadata> {
    const { openGraph } = await parent;

    return {
        alternates: { canonical: '/' },
        openGraph: { ...openGraph, url: '/' },
    };
}

/** 사이트의 주인을 알리는 구조화 데이터. 외부 프로필은 http 로 시작하는 링크만 넣는다 */
const PERSON_JSON_LD = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: SITE.name,
    jobTitle: SITE.role,
    description: SITE.description,
    url: SITE_URL,
    sameAs: SOCIAL_LINKS.map((link) => link.href).filter((href) => href.startsWith('http')),
};

export default async function HomePage() {
    const [projects, about, colophonTeaser] = await Promise.all([
        getFeaturedProjectList(),
        getAboutHome(),
        getColophonTeaser(),
    ]);

    return (
        <>
            <JsonLd data={PERSON_JSON_LD} />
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
                            <ErrorBoundary message="프로젝트를 불러오지 못했어요.">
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
                            <ErrorBoundary message="글을 불러오지 못했어요.">
                                <FeaturedPosts />
                            </ErrorBoundary>
                        </Panel>
                    </section>
                    <ErrorBoundary
                        message="소개를 불러오지 못했어요."
                        className="mx-auto mt-5 max-w-page px-gutter"
                    >
                        <About about={about} />
                    </ErrorBoundary>
                    <section className="mx-auto mt-5 max-w-page px-gutter">
                        <Panel className="p-[clamp(20px,5vw,48px)]">
                            <ErrorBoundary message="기술 목록을 불러오지 못했어요.">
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
