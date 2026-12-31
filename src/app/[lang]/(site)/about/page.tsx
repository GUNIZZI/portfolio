import type { Metadata, ResolvingMetadata } from 'next';

import { toLocaleMetadata } from '@/_app/localeMetadata';
import { PAGE_MESSAGES } from '@/_app/page.messages';
import { Backdrop } from '@/widgets/backdrop';
import { Contact } from '@/widgets/contact';
import { Footer } from '@/widgets/footer';
import { AboutDoodles } from '@/features/aboutDoodles';
import { AboutIntro } from '@/features/aboutIntro';
import { ExperienceTimeline } from '@/features/experienceTimeline';
import { SkillGroups } from '@/features/skillGroups';
import { WorkPrinciples } from '@/features/workPrinciples';
import {
    getAboutIntro,
    getSkillGroupList,
    getWorkPrincipleList,
} from '@/entities/about/services/about.services';
import { getExperienceList } from '@/entities/experience/services/experience.services';
import { getProjectIdList } from '@/entities/project/services/project.services';
import ErrorBoundary from '@/shared/ui/errorBoundary/ErrorBoundary';
import { getLocale, getMessages } from '@/shared/util/getMessages';

export async function generateMetadata(
    _props: unknown,
    parent: ResolvingMetadata,
): Promise<Metadata> {
    const messages = (await getMessages(PAGE_MESSAGES)).about;

    return {
        title: messages.title,
        description: messages.description,
        ...(await toLocaleMetadata('/about', parent)),
    };
}

export default async function AboutPage() {
    const [messages, experiences, intro, principles, skillGroups] = await Promise.all([
        getMessages(PAGE_MESSAGES).then((page) => page.about),
        // 경력의 프로젝트는 공개한 프로젝트에 이은 것만 상세로 가는 링크를 갖는다
        Promise.all([getProjectIdList(), getLocale()]).then(([ids, locale]) =>
            getExperienceList(ids, locale),
        ),
        getLocale().then(getAboutIntro),
        getLocale().then(getWorkPrincipleList),
        getLocale().then(getSkillGroupList),
    ]);

    return (
        <>
            <Backdrop>
                <AboutDoodles />
            </Backdrop>
            <div className="relative z-raised">
                <main>
                    <AboutIntro intro={intro.content} lang={intro.lang} />
                    <ErrorBoundary
                        message={messages.failed.experiences}
                        className="mx-auto mt-10 max-w-page px-gutter"
                    >
                        <ExperienceTimeline experiences={experiences} />
                    </ErrorBoundary>
                    <ErrorBoundary
                        message={messages.failed.principles}
                        className="mx-auto mt-12 max-w-page px-gutter"
                    >
                        <WorkPrinciples principles={principles.content} lang={principles.lang} />
                    </ErrorBoundary>
                    <ErrorBoundary
                        message={messages.failed.skills}
                        className="mx-auto mt-12 max-w-page px-gutter"
                    >
                        <SkillGroups groups={skillGroups.content} lang={skillGroups.lang} />
                    </ErrorBoundary>
                    <Contact />
                </main>
                <Footer />
            </div>
        </>
    );
}
