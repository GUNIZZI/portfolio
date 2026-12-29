import type { VisitorPageData } from '@/entities/visit/model/visit.types';
import { getVisitorPage, parseVisitPage } from '@/entities/visit/services/visit.services';

import { toListHref, VISIT_LOG_MESSAGE } from '../model/visitLog.constants';
import VisitLogError from './VisitLogError';
import VisitorTable from './VisitorTable';

interface OwnProps {
    /** 페이지의 주소 쿼리. 페이지(`page`)를 읽는다 */
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** 데이터를 불러오지 못하면 null 을 반환하고 화면에 오류를 표시한다 */
async function loadVisitorPage(page: number): Promise<VisitorPageData | null> {
    try {
        return await getVisitorPage(page);
    } catch (error) {
        console.error(error);
        return null;
    }
}

/**
 * 사용자 목록(S-01 · S-02). 방문자가 본 화면과 머문 시간을 익명 ID 단위로 보여 준다. 읽기만 한다.
 * 캐시하지 않고 열 때마다 저장소에서 읽는다. 세션 쿠키를 읽은 뒤에 그리므로 AdminGuard 와 Suspense 안에 둔다.
 * (docs/plan/admin/logs/README.md 「사용자 목록」)
 */
export default async function VisitorList({ searchParams }: OwnProps) {
    const { page: pageParam } = await searchParams;
    const page = parseVisitPage(pageParam);
    const data = await loadVisitorPage(page);

    return (
        <main className="mx-auto flex max-w-page flex-col gap-8 px-gutter py-10">
            <div>
                <h1 className="text-section font-bold text-strong">
                    {VISIT_LOG_MESSAGE.LIST_TITLE}
                </h1>
                <p className="mt-1 text-body text-muted-foreground">
                    {VISIT_LOG_MESSAGE.LIST_DESCRIPTION}
                </p>
            </div>
            {data ? (
                <div className="flex flex-col gap-4">
                    {/* 오늘 하루 상한을 넘은 날에만 적는다. 컴포넌트 없이 글자 한 줄이다.(요구사항 23) */}
                    {data.isLimitExceeded ? (
                        <p role="status" className="text-body font-semibold text-strong">
                            {VISIT_LOG_MESSAGE.LIMIT_EXCEEDED}
                        </p>
                    ) : null}
                    <VisitorTable data={data} />
                </div>
            ) : (
                <VisitLogError retryHref={toListHref(page)} />
            )}
        </main>
    );
}
