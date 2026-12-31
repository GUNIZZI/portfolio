'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import type { ColumnDef } from '@tanstack/react-table';

import { VISIT_LIMIT, type VisitorFilter } from '@/entities/visit/model/visit.constants';
import type { VisitorData, VisitorPageData } from '@/entities/visit/model/visit.types';
import { DataTable } from '@/shared/ui/dataTable/dataTable';
import NewBadge from '@/shared/ui/newBadge/NewBadge';
import Panel from '@/shared/ui/panel/Panel';

import {
    PAGING_LENGTH,
    toDetailHref,
    toListHref,
    VISIT_LOG_MESSAGE,
} from '../model/visitLog.constants';
import { toPagerPage, toShortId } from '../model/visitLog.utils';
import ValueText from './ValueText';

/** 사용자 목록의 열. 폭은 넓은 화면에서만 정하고, 좁은 화면에서는 내용에 맞춰 가로로 스크롤한다 */
const COLUMNS: ColumnDef<VisitorData>[] = [
    {
        id: 'id',
        header: '익명 ID',
        meta: { className: 'px-4 tabular-nums' },
        // 행을 눌러도 상세로 가지만, 키보드로 갈 수 있게 링크를 남긴다
        // 처음 방문이 24시간 안이고 입력 표시가 있는 사용자는 익명 ID 옆에 N 을 붙인다.(2026-12-29 · 2026-12-31 사용자 결정)
        cell: ({ row }) => {
            const shortId = toShortId(row.original.id);
            return (
                <span className="inline-flex items-center gap-1.5">
                    <Link
                        href={toDetailHref(row.original.id)}
                        aria-label={`${shortId} 사용자의 방문 기록 보기`}
                        onClick={(event) => {
                            event.stopPropagation();
                        }}
                        className="font-semibold text-strong hover:underline"
                    >
                        {shortId}
                    </Link>
                    {row.original.isNew ? <NewBadge label={VISIT_LOG_MESSAGE.NEW_VISITOR} /> : null}
                </span>
            );
        },
    },
    {
        id: 'device',
        header: '기기',
        meta: { className: 'px-4 md:w-[9%] text-center' },
        cell: ({ row }) => <ValueText value={row.original.deviceText} />,
    },
    {
        id: 'location',
        header: '위치',
        // 도시 이름이 길 수 있다. 넓은 화면에서는 열의 폭에서 자르고 전체는 title 로 본다
        meta: { className: 'px-4 md:w-[20%] text-center truncate' },
        cell: ({ row }) => (
            <span title={row.original.locationText ?? undefined}>
                <ValueText value={row.original.locationText} />
            </span>
        ),
    },
    {
        id: 'lastSeen',
        header: '최근 방문',
        meta: { className: 'px-4 md:w-[17%] tabular-nums text-center' },
        cell: ({ row }) => row.original.lastSeenText,
    },
    {
        id: 'firstSeen',
        header: '처음 방문',
        meta: { className: 'px-4 md:w-[17%] tabular-nums text-center' },
        cell: ({ row }) => row.original.firstSeenText,
    },
    {
        id: 'viewCount',
        header: '본 화면 수',
        meta: { className: 'px-4 md:w-[10%] tabular-nums text-center' },
        cell: ({ row }) => row.original.viewCount.toLocaleString('ko-KR'),
    },
    {
        id: 'duration',
        header: '머문 시간 합계',
        meta: { className: 'px-4 md:w-[13%] tabular-nums text-center' },
        cell: ({ row }) => <ValueText value={row.original.durationText} />,
    },
];

interface OwnProps {
    /** 이 페이지의 사용자와 건수. 서버가 읽어 넘긴다 */
    data: VisitorPageData;
    /** 지금 고른 탭. 페이지를 옮겨도 남긴다 */
    filter: VisitorFilter;
}

/**
 * 사용자 목록의 표(S-01). 익명 ID 1개가 1행이고, 고른 탭의 사용자를 최근 방문이 늦은 순으로 20건씩 보여 준다.
 * 행을 누르면 사용자 상세로 간다. 페이지는 주소에 남긴다.
 */
export default function VisitorTable({ data, filter }: OwnProps) {
    const router = useRouter();

    return (
        <Panel>
            <DataTable
                columns={COLUMNS}
                data={data}
                opts={{ pageSize: VISIT_LIMIT.PAGE_SIZE, pagingLen: PAGING_LENGTH }}
                page={toPagerPage(data.page, data.totalPages)}
                hndlPage={(page) => {
                    router.push(toListHref(filter, page));
                }}
                hndlRowClick={(visitor) => {
                    router.push(toDetailHref(visitor.id));
                }}
                emptyMessage={VISIT_LOG_MESSAGE.LIST_EMPTY}
            />
        </Panel>
    );
}
