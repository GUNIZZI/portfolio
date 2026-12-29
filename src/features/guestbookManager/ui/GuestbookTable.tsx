'use client';

import { useRouter } from 'next/navigation';

import type { ColumnDef } from '@tanstack/react-table';

import { GUESTBOOK_LIMIT, GUESTBOOK_STATUS } from '@/entities/guestbook/model/guestbook.constants';
import type {
    GuestbookAdminPageData,
    GuestbookRowData,
    GuestbookStatusFilter,
} from '@/entities/guestbook/model/guestbook.types';
import { DataTable } from '@/shared/ui/dataTable/dataTable';
import Panel from '@/shared/ui/panel/Panel';
import { HOLD_REASON_LABEL } from '@/shared/util/adminMemo';
import { cn } from '@/shared/util/cn';

import { MANAGER_MESSAGE, STATUS_LABEL, toListHref } from '../model/guestbookManager.constants';
import GuestbookRowActions from './GuestbookRowActions';

/** 낙서 목록의 열. 폭은 넓은 화면에서만 정하고, 좁은 화면에서는 내용에 맞춰 가로로 스크롤한다 */
const COLUMNS: ColumnDef<GuestbookRowData>[] = [
    {
        id: 'message',
        header: '글',
        meta: { className: 'px-4' },
        // 글은 80자까지라 줄이지 않고 모두 보여 준다
        cell: ({ row }) => (
            <span className="flex flex-col gap-1">
                <span className="text-strong">{row.original.message}</span>
                {row.original.holdReason ? (
                    <span className="text-caption text-muted-foreground">
                        {HOLD_REASON_LABEL}: {row.original.holdReason}
                    </span>
                ) : null}
            </span>
        ),
    },
    {
        id: 'name',
        header: '이름',
        meta: { className: 'px-4 md:w-[16%]' },
        cell: ({ row }) => row.original.name,
    },
    {
        id: 'status',
        header: '상태',
        meta: { className: 'px-4 md:w-20 text-center' },
        cell: ({ row }) => (
            <span
                className={cn(
                    'text-caption',
                    // 확인을 기다리는 보류만 경고 색으로 도드라지게 적는다.(2026-12-29 사용자 결정)
                    row.original.status === GUESTBOOK_STATUS.HELD
                        ? 'font-semibold text-warning'
                        : 'text-muted-foreground',
                )}
            >
                {STATUS_LABEL[row.original.status]}
            </span>
        ),
    },
    {
        id: 'reports',
        header: '신고',
        meta: { className: 'px-4 md:w-16 tabular-nums text-center' },
        cell: ({ row }) => row.original.reportCount,
    },
    {
        id: 'createdAt',
        header: '남긴 일시',
        meta: { className: 'px-4 md:w-[18%] tabular-nums text-center' },
        cell: ({ row }) => (
            <span className="text-caption text-muted-foreground">
                {row.original.createdAtText ?? '—'}
            </span>
        ),
    },
    {
        id: 'actions',
        header: '동작',
        meta: { className: 'px-4 md:w-28 text-center' },
        cell: ({ row }) => <GuestbookRowActions row={row.original} />,
    },
];

interface OwnProps {
    /** 지금 고른 탭. 페이지를 옮길 때 주소에 함께 적는다 */
    filter: GuestbookStatusFilter;
    /** 이 페이지의 낙서와 건수. 페이지가 읽어 넘긴다 */
    data: GuestbookAdminPageData;
}

/**
 * 낙서 목록(S-01). 남긴 일시가 늦은 것부터 20건씩 보여 준다. 상세 화면이 없어 행을 눌러도 옮겨 가지 않는다.
 * 페이지는 주소에 남긴다.
 */
export default function GuestbookTable({ filter, data }: OwnProps) {
    const router = useRouter();

    return (
        <Panel>
            <DataTable
                columns={COLUMNS}
                data={{ content: data.rows, totalElements: data.totalElements, page: data.page }}
                opts={{ pageSize: GUESTBOOK_LIMIT.ADMIN_PAGE_SIZE, pagingLen: 5 }}
                page={data.page}
                hndlPage={(page) => {
                    router.push(toListHref(filter, page));
                }}
                emptyMessage={MANAGER_MESSAGE.EMPTY}
            />
        </Panel>
    );
}
