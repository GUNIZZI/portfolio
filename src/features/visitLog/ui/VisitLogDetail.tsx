import Link from 'next/link';

import { getPostList } from '@/entities/post/services/post.services';
import { getProjectOptionList } from '@/entities/project/services/project.services';
import type { VisitLogPageData } from '@/entities/visit/model/visit.types';
import { getVisitLogPage, parseVisitPage } from '@/entities/visit/services/visit.services';
import { Button } from '@/shared/ui/button/button';
import Panel from '@/shared/ui/panel/Panel';

import { toDetailHref, toListHref, VISIT_LOG_MESSAGE } from '../model/visitLog.constants';
import type { ScreenTitleData } from '../model/visitLog.types';
import { toVisitLogRowList } from '../model/visitLog.utils';
import ValueText from './ValueText';
import VisitLogError from './VisitLogError';
import VisitLogTable from './VisitLogTable';

const LOAD_FAILED = 'LOAD_FAILED';

/** 조회에 실패하면 LOAD_FAILED 를 반환한다. 그 익명 ID 의 방문 기록이 없으면 null 을 반환한다 */
async function loadVisitLogPage(
    visitorId: string,
    page: number,
): Promise<VisitLogPageData | typeof LOAD_FAILED | null> {
    try {
        return await getVisitLogPage(visitorId, page);
    } catch (error) {
        console.error(error);
        return LOAD_FAILED;
    }
}

/**
 * 화면의 이름을 이을 프로젝트와 글. 프로젝트는 비공개를 포함한 전체, 글은 공개한 것이다.
 * 읽지 못해도 방문 기록은 그린다. 이을 대상이 없는 행처럼 경로만 적는다
 */
async function loadTitleLists(): Promise<[ScreenTitleData[], ScreenTitleData[]]> {
    try {
        return await Promise.all([getProjectOptionList(), getPostList()]);
    } catch (error) {
        console.error(error);
        return [[], []];
    }
}

/** 「목록」. 사용자 목록의 1페이지로 간다 */
function BackToList() {
    return (
        <Button asChild variant="outline" size="sm" className="items-center">
            <Link href={toListHref()}>{VISIT_LOG_MESSAGE.BACK_TO_LIST}</Link>
        </Button>
    );
}

interface OwnProps {
    /** 주소의 익명 ID. 형식은 entity 가 본다 */
    params: Promise<{ id: string }>;
    /** 페이지의 주소 쿼리. 페이지(`page`)를 읽는다 */
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/**
 * 사용자 상세(S-03 · S-04). 사용자 1명이 본 화면을 오래된 것부터 보여 준다. 읽기만 한다.
 * 익명 ID 의 형식이 아닌 주소와 보관 기간 안의 기록이 없는 사용자는 「방문 기록이 없음」 으로 그린다.
 * 캐시하지 않고 열 때마다 저장소에서 읽는다. 세션 쿠키를 읽은 뒤에 그리므로 AdminGuard 와 Suspense 안에 둔다.
 * (docs/plan/admin/logs/README.md 「사용자 상세」 · 「상태」)
 */
export default async function VisitLogDetail({ params, searchParams }: OwnProps) {
    const [{ id }, { page: pageParam }] = await Promise.all([params, searchParams]);
    const page = parseVisitPage(pageParam);
    const [data, [projects, posts]] = await Promise.all([
        loadVisitLogPage(id, page),
        loadTitleLists(),
    ]);
    const hasData = data !== null && data !== LOAD_FAILED;

    return (
        <main className="mx-auto flex max-w-page flex-col gap-8 px-gutter py-10">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <h1 className="text-section font-bold text-strong">
                        {VISIT_LOG_MESSAGE.DETAIL_TITLE}
                    </h1>
                    <p className="mt-1 text-body text-muted-foreground">
                        {VISIT_LOG_MESSAGE.DETAIL_DESCRIPTION}
                    </p>
                </div>
                {hasData ? <BackToList /> : null}
            </div>
            {data === LOAD_FAILED ? <VisitLogError retryHref={toDetailHref(id, page)} /> : null}
            {data === null ? (
                <Panel className="flex flex-col items-start gap-4 p-6">
                    <p className="text-body text-muted-foreground">
                        {VISIT_LOG_MESSAGE.DETAIL_EMPTY}
                    </p>
                    <BackToList />
                </Panel>
            ) : null}
            {hasData ? (
                <div className="flex flex-col gap-4">
                    <Panel className="p-6">
                        <dl className="grid gap-x-8 gap-y-4 text-body sm:grid-cols-2 lg:grid-cols-4">
                            <div className="flex flex-col gap-1 sm:col-span-2 lg:col-span-4">
                                <dt className="text-caption text-muted-foreground">익명 ID</dt>
                                <dd className="font-semibold break-all text-strong tabular-nums">
                                    {data.visitor.id}
                                </dd>
                            </div>
                            <div className="flex flex-col gap-1">
                                <dt className="text-caption text-muted-foreground">처음 방문</dt>
                                <dd className="tabular-nums">{data.visitor.firstSeenText}</dd>
                            </div>
                            <div className="flex flex-col gap-1">
                                <dt className="text-caption text-muted-foreground">최근 방문</dt>
                                <dd className="tabular-nums">{data.visitor.lastSeenText}</dd>
                            </div>
                            <div className="flex flex-col gap-1">
                                <dt className="text-caption text-muted-foreground">본 화면 수</dt>
                                <dd className="tabular-nums">
                                    {data.visitor.viewCount.toLocaleString('ko-KR')}
                                </dd>
                            </div>
                            <div className="flex flex-col gap-1">
                                <dt className="text-caption text-muted-foreground">
                                    머문 시간 합계
                                </dt>
                                <dd className="tabular-nums">
                                    <ValueText value={data.visitor.durationText} />
                                </dd>
                            </div>
                            <div className="flex flex-col gap-1">
                                <dt className="text-caption text-muted-foreground">기기</dt>
                                <dd>
                                    <ValueText value={data.visitor.deviceText} />
                                </dd>
                            </div>
                            <div className="flex flex-col gap-1 lg:col-span-3">
                                <dt className="text-caption text-muted-foreground">위치</dt>
                                <dd className="break-words">
                                    <ValueText value={data.visitor.locationText} />
                                </dd>
                            </div>
                        </dl>
                    </Panel>
                    <VisitLogTable
                        visitorId={data.visitor.id}
                        data={{
                            ...data.logs,
                            content: toVisitLogRowList(data.logs.content, projects, posts),
                        }}
                    />
                </div>
            ) : null}
        </main>
    );
}
