'use client';

import type { PostRowData } from '@/entities/post/model/post.types';

import { usePostRowChange } from '../model/usePostRowChange';
import PostDeleteButton from './PostDeleteButton';

interface OwnProps {
    row: PostRowData;
}

/**
 * 글 1건의 삭제 버튼. 되돌릴 수 없어 확인 창(P-01)을 거친다.
 * 같은 행의 공개 · 홈 노출 스위치를 바꾸는 동안에는 누를 수 없다.
 */
export default function PostRowActions({ row }: OwnProps) {
    const { isPending } = usePostRowChange(row.id);

    return (
        <PostDeleteButton
            id={row.id}
            title={row.title}
            size="2xs"
            disabled={isPending}
            // 프로젝트 목록의 삭제 칸과 같은 네모로 맞추고 칸의 가운데에 놓는다
            className="mx-auto flex w-6.5 items-center justify-center p-0"
        />
    );
}
