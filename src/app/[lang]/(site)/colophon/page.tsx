import type { Metadata, ResolvingMetadata } from 'next';

import { toLocaleMetadata } from '@/_app/localeMetadata';
import { PAGE_MESSAGES } from '@/_app/page.messages';
import { Backdrop } from '@/widgets/backdrop';
import { Contact } from '@/widgets/contact';
import { Footer } from '@/widgets/footer';
import { Colophon } from '@/features/colophon';
import { ColophonDoodles } from '@/features/colophonDoodles';
import { getColophonData } from '@/entities/colophon/services/colophon.services';
import { getLocale, getMessages } from '@/shared/util/getMessages';

export async function generateMetadata(
    _props: unknown,
    parent: ResolvingMetadata,
): Promise<Metadata> {
    const messages = (await getMessages(PAGE_MESSAGES)).colophon;

    return {
        title: messages.title,
        description: messages.description,
        ...(await toLocaleMetadata('/colophon', parent)),
    };
}

export default async function ColophonPage() {
    const data = await getColophonData(await getLocale());

    return (
        <>
            <Backdrop>
                <ColophonDoodles />
            </Backdrop>
            <div className="relative z-raised">
                <main>
                    <Colophon data={data} />
                    <Contact />
                </main>
                <Footer />
            </div>
        </>
    );
}
