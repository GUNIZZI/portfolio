import type { GuestbookAdminPageData } from '@/entities/guestbook/model/guestbook.types';
import {
    getGuestbookAdminPage,
    parseGuestbookPage,
    parseGuestbookStatusFilter,
} from '@/entities/guestbook/services/guestbook.services';
import { Button } from '@/shared/ui/button/button';
import Panel from '@/shared/ui/panel/Panel';

import { MANAGER_MESSAGE, toListHref } from '../model/guestbookManager.constants';
import GuestbookTable from './GuestbookTable';
import StatusTabs from './StatusTabs';

interface OwnProps {
    /** 페이지의 주소 쿼리. 탭(`status`)과 페이지(`page`)를 읽는다 */
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** 데이터를 불러오지 못하면 null 을 반환하고 화면에 오류를 표시한다 */
async function loadAdminPage(
    ...args: Parameters<typeof getGuestbookAdminPage>
): Promise<GuestbookAdminPageData | null> {
    try {
        return await getGuestbookAdminPage(...args);
    } catch (error) {
        console.error(error);
        return null;
    }
}

/**
 * 방명록 관리(S-01). 방문자가 남긴 낙서를 상태로 걸러 보고, 공개하거나 숨기거나 지운다.
 * 주소 쿼리를 읽으므로 Suspense 안에 둔다.(docs/plan/admin/guestbook/README.md)
 */
export default async function GuestbookManager({ searchParams }: OwnProps) {
    const { status, page: pageParam } = await searchParams;
    const filter = parseGuestbookStatusFilter(status);
    const page = parseGuestbookPage(pageParam);
    const data = await loadAdminPage(filter, page);

    return (
        <main className="mx-auto flex max-w-page flex-col gap-8 px-gutter py-10">
            <div>
                <h1 className="text-section font-bold text-strong">방명록</h1>
                <p className="mt-1 text-body text-muted-foreground">
                    방문자가 남긴 낙서를 확인한다
                </p>
            </div>
            {data ? (
                <div className="flex flex-col gap-4">
                    <StatusTabs filter={filter} counts={data.counts} />
                    <GuestbookTable filter={filter} data={data} />
                </div>
            ) : (
                <Panel role="alert" className="flex flex-col items-start gap-4 p-6">
                    <div>
                        <p className="text-lead font-bold text-strong">
                            {MANAGER_MESSAGE.LOAD_FAILED_TITLE}
                        </p>
                        <p className="mt-1 text-body text-muted-foreground">
                            {MANAGER_MESSAGE.LOAD_FAILED_DESCRIPTION}
                        </p>
                    </div>
                    <Button asChild variant="outline" size="sm" className="items-center">
                        <a href={toListHref(filter, page)}>다시 시도</a>
                    </Button>
                </Panel>
            )}
        </main>
    );
}
