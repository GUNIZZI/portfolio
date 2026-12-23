'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import type { ColumnDef } from '@tanstack/react-table';

import type { CommentAdminCountData } from '@/entities/comment/model/comment.types';
import { POST_ADMIN_PAGE_SIZE } from '@/entities/post/model/post.constants';
import type {
    PostAdminPageData,
    PostRowData,
    PostStatusFilter,
} from '@/entities/post/model/post.types';
import { DataTable } from '@/shared/ui/dataTable/dataTable';
import Icon from '@/shared/ui/icon/Icon';
import Panel from '@/shared/ui/panel/Panel';

import { MANAGER_MESSAGE, toEditHref, toListHref } from '../model/postManager.constants';
import PostFeaturedSwitch from './PostFeaturedSwitch';
import PostPublishedSwitch from './PostPublishedSwitch';
import PostRowActions from './PostRowActions';
import PostRowChangeProvider from './PostRowChangeProvider';

/**
 * 글 목록의 열. 폭은 넓은 화면에서만 정하고, 좁은 화면에서는 내용에 맞춰 가로로 스크롤한다
 * @param commentCounts - 글마다의 댓글 수. 글의 id 가 키다
 * @param likeCounts - 글마다의 좋아요 수. 글의 id 가 키다. 읽지 못했으면 null
 */
const toColumns = (
    commentCounts: Record<string, CommentAdminCountData>,
    likeCounts: Record<string, number> | null,
): ColumnDef<PostRowData>[] => [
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
        id: 'published',
        // 누르면 곧바로 공개 · 숨김을 바꾼다.(docs/plan/admin/posts/README.md 「공개 · 숨김」)
        header: '공개',
        meta: { className: 'px-4 md:w-20 text-center' },
        cell: ({ row }) => <PostPublishedSwitch row={row.original} />,
    },
    {
        id: 'featured',
        // 공개한 글을 홈의 기술 글에도 보일지 고른다.(docs/plan/admin/posts/README.md 「홈 노출」)
        header: '홈 노출',
        meta: { className: 'px-4 md:w-20 text-center' },
        cell: ({ row }) => <PostFeaturedSwitch row={row.original} />,
    },
    {
        id: 'likes',
        // 좋아요의 수다. 보기만 하고 누를 수 없다. 읽지 못했으면 줄을 긋는다.(docs/plan/admin/posts/README.md 「목록」)
        header: '좋아요',
        meta: { className: 'px-4 md:w-20 tabular-nums text-center' },
        cell: ({ row }) =>
            likeCounts ? (
                <span className="inline-flex items-center gap-1 text-caption text-muted-foreground">
                    <Icon name="heart" size={14} />
                    {/* 누른 적이 없는 글은 수의 문서가 없어 0 으로 적는다 */}
                    {likeCounts[row.original.id] ?? 0}
                </span>
            ) : (
                <span className="text-caption text-muted-foreground">—</span>
            ),
    },
    {
        id: 'comments',
        // 댓글의 수다. 확인할 댓글(보류 · 숨김)이 있으면 괄호 안에 적는다.(docs/plan/comment/README.md 「댓글 관리」)
        header: '댓글',
        meta: { className: 'px-4 md:w-20 tabular-nums text-center' },
        cell: ({ row }) => {
            const count = commentCounts[row.original.id];
            return count ? (
                <span className="text-caption text-muted-foreground">
                    {count.total}
                    {count.pending > 0 ? (
                        <strong className="ml-1 font-semibold text-strong">
                            ({count.pending})
                        </strong>
                    ) : null}
                </span>
            ) : (
                <span className="text-caption text-muted-foreground">—</span>
            );
        },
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
        id: 'delete',
        header: '삭제',
        meta: { className: 'px-4 md:w-20 text-center' },
        cell: ({ row }) => <PostRowActions row={row.original} />,
    },
];

interface OwnProps {
    /** 지금 고른 탭. 페이지를 옮길 때 주소에 함께 적는다 */
    filter: PostStatusFilter;
    /** 이 페이지의 글과 건수. 페이지가 읽어 넘긴다 */
    data: PostAdminPageData;
    /** 글마다의 댓글 수. 글의 id 가 키다. 없는 글은 0이다 */
    commentCounts: Record<string, CommentAdminCountData>;
    /** 글마다의 좋아요 수. 글의 id 가 키다. 없는 글은 0이다. 읽지 못했으면 null 이고 칸에 줄을 긋는다 */
    likeCounts: Record<string, number> | null;
}

/**
 * 글 목록(S-01). 작성 시각이 늦은 것부터 20건씩 보여 준다. 제목을 누르면 수정 화면으로 간다.
 * 페이지는 주소에 남긴다.
 */
export default function PostTable({ filter, data, commentCounts, likeCounts }: OwnProps) {
    const router = useRouter();
    const columns = useMemo(
        () => toColumns(commentCounts, likeCounts),
        [commentCounts, likeCounts],
    );

    return (
        <Panel>
            <PostRowChangeProvider>
                <DataTable
                    columns={columns}
                    data={{
                        content: data.rows,
                        totalElements: data.totalElements,
                        page: data.page,
                    }}
                    opts={{ pageSize: POST_ADMIN_PAGE_SIZE, pagingLen: 5 }}
                    page={data.page}
                    hndlPage={(page) => {
                        router.push(toListHref(filter, page));
                    }}
                    emptyMessage={MANAGER_MESSAGE.EMPTY}
                />
            </PostRowChangeProvider>
        </Panel>
    );
}
