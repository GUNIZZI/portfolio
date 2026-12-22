import type { Metadata } from 'next';

import { Backdrop } from '@/widgets/backdrop';
import { Contact } from '@/widgets/contact';
import { Footer } from '@/widgets/footer';
import { UseGroup, UsesIntro } from '@/features/uses';
import { UsesDoodles } from '@/features/usesDoodles';
import { getUsesData } from '@/entities/uses/services/uses.services';

export const metadata: Metadata = {
    title: '사용 도구',
    // 머리의 한 줄 소개와 같은 문장이다. 상수를 바꾸면 함께 바뀐다
    description: getUsesData().summary,
};

export default function UsesPage() {
    const { summary, groups } = getUsesData();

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
