import type { Metadata, ResolvingMetadata } from 'next';

import { toLocaleMetadata } from '@/_app/localeMetadata';
import { PAGE_MESSAGES } from '@/_app/page.messages';
import { Backdrop } from '@/widgets/backdrop';
import { Contact } from '@/widgets/contact';
import { Footer } from '@/widgets/footer';
import { UseGroup, UsesIntro } from '@/features/uses';
import { UsesDoodles } from '@/features/usesDoodles';
import { getUsesData } from '@/entities/uses/services/uses.services';
import { getLocale, getMessages } from '@/shared/util/getMessages';

export async function generateMetadata(
    _props: unknown,
    parent: ResolvingMetadata,
): Promise<Metadata> {
    const messages = (await getMessages(PAGE_MESSAGES)).uses;

    return {
        title: messages.title,
        // 머리의 한 줄 소개와 같은 문장이다. 상수를 바꾸면 함께 바뀐다
        description: getUsesData(await getLocale()).summary,
        ...(await toLocaleMetadata('/uses', parent)),
    };
}

export default async function UsesPage() {
    const { summary, groups } = getUsesData(await getLocale());

    return (
        <>
            <Backdrop>
                <UsesDoodles />
            </Backdrop>
            <div className="relative z-raised">
                <main>
                    <UsesIntro summary={summary} />
                    <UseGroup group={groups.gear} />
                    <UseGroup group={groups.apps} />
                    <UseGroup group={groups.ai} />
                    <UseGroup group={groups.infra} />
                    <Contact />
                </main>
                <Footer />
            </div>
        </>
    );
}
