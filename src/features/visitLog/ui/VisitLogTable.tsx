'use client';

import { useRouter } from 'next/navigation';

import type { ColumnDef } from '@tanstack/react-table';

import { VISIT_LIMIT } from '@/entities/visit/model/visit.constants';
import { DataTable } from '@/shared/ui/dataTable/dataTable';
import type { DataTablePage } from '@/shared/ui/dataTable/dataTable.types';
import Panel from '@/shared/ui/panel/Panel';

import { PAGING_LENGTH, toDetailHref, VISIT_LOG_MESSAGE } from '../model/visitLog.constants';
import type { VisitLogRowData } from '../model/visitLog.types';
import { toPagerPage } from '../model/visitLog.utils';
import ValueText from './ValueText';

/** 방문 기록의 열. 폭은 넓은 화면에서만 정하고, 좁은 화면에서는 내용에 맞춰 가로로 스크롤한다 */
const COLUMNS: ColumnDef<VisitLogRowData>[] = [
    {
        id: 'screen',
        header: '화면',
        meta: { className: 'px-4' },
        // 이름을 찾지 못한 화면은 경로만 적는다. 지운 프로젝트와 글이 그렇다
        cell: ({ row }) => (
            <span className="flex flex-col gap-1">
                {row.original.screenName ? (
                    <span className="font-semibold text-strong">{row.original.screenName}</span>
                ) : null}
                <span className="text-caption break-all text-muted-foreground">
                    {row.original.path}
                </span>
            </span>
        ),
    },
    {
        id: 'entered',
        header: '연 시각',
        meta: { className: 'px-4 md:w-[24%] tabular-nums text-center' },
        cell: ({ row }) => row.original.enteredText,
    },
    {
        id: 'duration',
        header: '머문 시간',
        meta: { className: 'px-4 md:w-[18%] tabular-nums text-center' },
        cell: ({ row }) => <ValueText value={row.original.durationText} />,
    },
];

interface OwnProps {
    /** 익명 ID 전체. 페이지를 옮길 때 주소에 적는다 */
    visitorId: string;
    /** 이 페이지의 방문 기록과 건수. 서버가 화면의 이름을 붙여 넘긴다 */
    data: Required<DataTablePage<VisitLogRowData>>;
}

/**
 * 방문 기록의 표(S-03). 방문 기록 1건이 1행이고, 연 시각이 오래된 것부터 20건씩 보여 준다.
 * 행을 눌러도 옮겨 가는 화면이 없다. 페이지는 주소에 남긴다.
 */
export default function VisitLogTable({ visitorId, data }: OwnProps) {
    const router = useRouter();

    return (
        <Panel>
            <DataTable
                columns={COLUMNS}
                data={data}
                opts={{ pageSize: VISIT_LIMIT.PAGE_SIZE, pagingLen: PAGING_LENGTH }}
                page={toPagerPage(data.page, data.totalPages)}
                hndlPage={(page) => {
                    router.push(toDetailHref(visitorId, page));
                }}
                emptyMessage={VISIT_LOG_MESSAGE.DETAIL_EMPTY}
            />
        </Panel>
    );
}
