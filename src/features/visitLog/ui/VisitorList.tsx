import type { VisitorFilter } from '@/entities/visit/model/visit.constants';
import type { VisitorPageData } from '@/entities/visit/model/visit.types';
import {
    getVisitorPage,
    parseVisitorFilter,
    parseVisitPage,
} from '@/entities/visit/services/visit.services';

import { toListHref, VISIT_LOG_MESSAGE } from '../model/visitLog.constants';
import VisitLogError from './VisitLogError';
import VisitorTable from './VisitorTable';
import VisitorTabs from './VisitorTabs';

interface OwnProps {
    /** 페이지의 주소 쿼리. 탭(`show`)과 페이지(`page`)를 읽는다 */
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** 데이터를 불러오지 못하면 null 을 반환하고 화면에 오류를 표시한다 */
async function loadVisitorPage(
    page: number,
    filter: VisitorFilter,
): Promise<VisitorPageData | null> {
    try {
        return await getVisitorPage(page, filter);
    } catch (error) {
        console.error(error);
        return null;
    }
}

/**
 * 사용자 목록(S-01 · S-02). 방문자가 본 화면과 머문 시간을 익명 ID 단위로 보여 준다. 읽기만 한다.
 * 처음 탭은 입력 표시가 있는 사용자만 보여 준다. 전체 탭에서 나머지를 본다.
 * 캐시하지 않고 열 때마다 저장소에서 읽는다. 세션 쿠키를 읽은 뒤에 그리므로 AdminGuard 와 Suspense 안에 둔다.
 * (docs/plan/admin/logs/README.md 「사용자 목록」)
 */
export default async function VisitorList({ searchParams }: OwnProps) {
    const { page: pageParam, show } = await searchParams;
    const page = parseVisitPage(pageParam);
    const filter = parseVisitorFilter(show);
    const data = await loadVisitorPage(page, filter);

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
                    <VisitorTabs filter={filter} counts={data.counts} />
                    <VisitorTable data={data} filter={filter} />
                </div>
            ) : (
                // 불러오지 못해도 탭은 그린다. 입력 있음 탭이 열리지 않을 때 전체 탭으로 갈 수 있다
                <div className="flex flex-col gap-4">
                    <VisitorTabs filter={filter} counts={null} />
                    <VisitLogError retryHref={toListHref(filter, page)} />
                </div>
            )}
        </main>
    );
}
