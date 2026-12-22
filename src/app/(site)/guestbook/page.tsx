import { Suspense } from 'react';
import type { Metadata } from 'next';
import { connection } from 'next/server';

import { Backdrop } from '@/widgets/backdrop';
import { Contact } from '@/widgets/contact';
import { Footer } from '@/widgets/footer';
import { GuestbookDoodles } from '@/features/guestbookDoodles';
import { Guestbook } from '@/features/guestbookWall';
import type { GuestbookPageData } from '@/entities/guestbook/model/guestbook.types';
import { getGuestbookPage } from '@/entities/guestbook/services/guestbook.services';
import { ConfirmDialogProvider } from '@/shared/ui/alertDialog/ConfirmDialogProvider';
import { ToastProvider } from '@/shared/ui/toast/ToastProvider';

export const metadata: Metadata = {
    title: '방명록',
    description: '들렀다 간 흔적을 낙서로 남기는 방명록입니다. 한마디만 적어도 좋아요.',
};

/**
 * 조회에 실패하면 null 을 반환한다. 낙서 목록에만 오류를 표시하고 입력 폼은 그대로 둔다.
 * 조회에 실패한 화면은 사전 렌더링하지 않는다. 미리 그려 두면 저장소가 돌아온 뒤에도 오류 화면이 남는다
 */
async function loadGuestbookPage(): Promise<GuestbookPageData | null> {
    try {
        return await getGuestbookPage(null);
    } catch (error) {
        console.error(error);
        // 요청마다 다시 읽게 한다
        await connection();
        return null;
    }
}

async function GuestbookContent() {
    const page = await loadGuestbookPage();
    return <Guestbook page={page} />;
}

export default function GuestbookPage() {
    return (
        <>
            <Backdrop>
                <GuestbookDoodles />
            </Backdrop>
            <div className="relative z-raised">
                <main>
                    {/* 토스트와 확인 창은 공개 화면 가운데 이 페이지만 쓴다. 그래서 레이아웃이 아니라 여기에 둔다 */}
                    <ToastProvider>
                        <ConfirmDialogProvider>
                            {/* 낙서를 읽지 못하면 요청마다 다시 읽는다. 그때는 미리 그린 틀에 넣을 수 없어 Suspense 안에 둔다 */}
                            <Suspense fallback={null}>
                                <GuestbookContent />
                            </Suspense>
                        </ConfirmDialogProvider>
                    </ToastProvider>
                    <Contact />
                </main>
                <Footer />
            </div>
        </>
    );
}
