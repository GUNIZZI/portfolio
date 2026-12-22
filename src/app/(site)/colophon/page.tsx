import type { Metadata } from 'next';

import { Backdrop } from '@/widgets/backdrop';
import { Contact } from '@/widgets/contact';
import { Footer } from '@/widgets/footer';
import { Colophon } from '@/features/colophon';
import { ColophonDoodles } from '@/features/colophonDoodles';
import { getColophonData } from '@/entities/colophon/services/colophon.services';

export const metadata: Metadata = {
    title: '제작 과정',
    description: 'AI와 함께 이 사이트를 만든 과정을 기획부터 디자인, 개발까지 정리했습니다.',
};

export default async function ColophonPage() {
    const data = await getColophonData();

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
