'use client';

import { useRouter } from 'next/navigation';

import { setPostPublishedAction } from '@/entities/post/actions/post.actions';
import { POST_SAVE_STATUS, type PostRowData } from '@/entities/post/model/post.types';
import { Button } from '@/shared/ui/button/button';
import { useToast } from '@/shared/ui/toast/ToastProvider';

import { MANAGER_MESSAGE } from '../model/postManager.constants';
import { usePostRowChange } from '../model/usePostRowChange';
import PostDeleteButton from './PostDeleteButton';

interface OwnProps {
    row: PostRowData;
}

/**
 * 글 1건의 버튼. 숨긴 글의 행은 「공개」, 공개한 글의 행은 「숨김」 이다. 확인 창 없이 바로 바꾼다.
 * 삭제는 되돌릴 수 없어 확인 창(P-01)을 거친다. 바꾸는 동안에는 이 행의 버튼과 홈 노출 스위치를 누를 수 없다.
 */
export default function PostRowActions({ row }: OwnProps) {
    const { isPending, startRowChange } = usePostRowChange(row.id);
    const router = useRouter();
    const toast = useToast();

    function hndlToggle() {
        startRowChange(async () => {
            const status = await setPostPublishedAction(row.id, !row.isPublished);
            if (status === POST_SAVE_STATUS.FAILED) {
                toast.error(MANAGER_MESSAGE.FAILED);
                return;
            }
            // 이미 없어진 글이어도 목록은 지금 상태로 맞춘다
            if (status === POST_SAVE_STATUS.SAVED) {
                toast.success(row.isPublished ? MANAGER_MESSAGE.HIDDEN : MANAGER_MESSAGE.PUBLISHED);
            } else {
                toast.warning(MANAGER_MESSAGE.NOT_FOUND);
            }
            router.refresh();
        });
    }

    return (
        <span className="flex items-center justify-center gap-2">
            <Button
                variant="outline"
                size="2xs"
                aria-label={`${row.title} ${row.isPublished ? '숨김' : '공개'}`}
                disabled={isPending}
                className="items-center"
                onClick={hndlToggle}
            >
                {row.isPublished ? '숨김' : '공개'}
            </Button>
            <PostDeleteButton
                id={row.id}
                title={row.title}
                size="2xs"
                disabled={isPending}
                // 아이콘만 한 네모로 좁힌다
                className="flex w-6.5 justify-center p-0"
            />
        </span>
    );
}
