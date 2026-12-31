import type { GuestbookPageData } from '@/entities/guestbook/model/guestbook.types';
import MarkerHeading from '@/shared/ui/markerHeading/MarkerHeading';
import { getMessages } from '@/shared/util/getMessages';

import { GUESTBOOK_WALL_MESSAGES } from '../model/guestbookWall.messages';
import GuestbookBoard from './GuestbookBoard';

interface OwnProps {
    /** 낙서 벽의 첫 묶음. 페이지가 entity guestbook 에서 읽어 넘긴다. 읽지 못했으면 null */
    page: GuestbookPageData | null;
}

/**
 * 방명록 페이지의 본문. 제목과 안내 문구는 서버에서 그리고, 낙서 벽과 낙서 남기기 창만 클라이언트 컴포넌트다.
 * (docs/plan/guestbook/README.md 「페이지 구성」)
 */
export default async function Guestbook({ page }: OwnProps) {
    const messages = await getMessages(GUESTBOOK_WALL_MESSAGES);
    return (
        <section className="mx-auto flex max-w-page flex-col gap-10 px-gutter pt-10 pb-24">
            <div className="flex flex-col gap-4">
                <MarkerHeading as="h1" underline="primary" underlineClassName="w-32">
                    SAY HI
                </MarkerHeading>
                <p className="text-lead text-foreground">{messages.lead}</p>
            </div>
            <GuestbookBoard page={page} />
        </section>
    );
}
