'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import type { ColumnDef } from '@tanstack/react-table';

import { POST_ADMIN_PAGE_SIZE } from '@/entities/post/model/post.constants';
import type {
    PostAdminPageData,
    PostRowData,
    PostStatusFilter,
} from '@/entities/post/model/post.types';
import { DataTable } from '@/shared/ui/dataTable/dataTable';
import Panel from '@/shared/ui/panel/Panel';
import { cn } from '@/shared/util/cn';

import { MANAGER_MESSAGE, toEditHref, toListHref } from '../model/postManager.constants';
import PostRowActions from './PostRowActions';

/** 글 목록의 열. 폭은 넓은 화면에서만 정하고, 좁은 화면에서는 내용에 맞춰 가로로 스크롤한다 */
const COLUMNS: ColumnDef<PostRowData>[] = [
    {
        id: 'title',
        header: '제목',
        // 제목은 길어 줄을 바꾼다. 칸은 기본이 한 줄이라, 그대로 두면 옆 칸의 글자를 덮는다
        meta: { className: 'px-4 whitespace-normal' },
        cell: ({ row }) => (
            <Link href={toEditHref(row.original.id)} className="font-semibold text-strong">
                {row.original.title}
            </Link>
        ),
    },
    {
        id: 'source',
        header: '출처',
        meta: { className: 'px-4 md:w-[14%] whitespace-normal' },
        cell: ({ row }) => row.original.source,
    },
    {
        id: 'tags',
        header: '태그',
        meta: { className: 'px-4 md:w-[18%] whitespace-normal' },
        cell: ({ row }) => (
            <span className="text-caption text-muted-foreground">
                {row.original.tags.length > 0 ? row.original.tags.join(' · ') : '—'}
            </span>
        ),
    },
    {
        id: 'status',
        header: '상태',
        meta: { className: 'px-4 md:w-20 text-center' },
        cell: ({ row }) => (
            <span
                className={cn(
                    'text-caption',
                    // 확인을 기다리는 숨긴 글만 도드라지게 적는다
                    row.original.isPublished
                        ? 'text-muted-foreground'
                        : 'font-semibold text-strong',
                )}
            >
                {row.original.isPublished ? '공개' : '숨김'}
            </span>
        ),
    },
    {
        id: 'createdAt',
        header: '작성일',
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
        cell: ({ row }) => <PostRowActions row={row.original} />,
    },
];

interface OwnProps {
    /** 지금 고른 탭. 페이지를 옮길 때 주소에 함께 적는다 */
    filter: PostStatusFilter;
    /** 이 페이지의 글과 건수. 페이지가 읽어 넘긴다 */
    data: PostAdminPageData;
}

/**
 * 글 목록(S-01). 작성 시각이 늦은 것부터 20건씩 보여 준다. 제목을 누르면 수정 화면으로 간다.
 * 페이지는 주소에 남긴다.
 */
export default function PostTable({ filter, data }: OwnProps) {
    const router = useRouter();

    return (
        <Panel>
            <DataTable
                columns={COLUMNS}
                data={{ content: data.rows, totalElements: data.totalElements, page: data.page }}
                opts={{ pageSize: POST_ADMIN_PAGE_SIZE, pagingLen: 5 }}
                page={data.page}
                hndlPage={(page) => {
                    router.push(toListHref(filter, page));
                }}
                emptyMessage={MANAGER_MESSAGE.EMPTY}
            />
        </Panel>
    );
}
