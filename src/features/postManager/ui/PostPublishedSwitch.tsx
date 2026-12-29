'use client';

import { useOptimistic } from 'react';
import { useRouter } from 'next/navigation';

import { setPostPublishedAction } from '@/entities/post/actions/post.actions';
import { POST_SAVE_STATUS, type PostRowData } from '@/entities/post/model/post.types';
import { Switch } from '@/shared/ui/switch/switch';
import { useToast } from '@/shared/ui/toast/ToastProvider';
import { markAdminChanged } from '@/shared/util/adminFreshness';

import { MANAGER_MESSAGE } from '../model/postManager.constants';
import { usePostRowChange } from '../model/usePostRowChange';

interface OwnProps {
    row: PostRowData;
}

/**
 * 공개 칸의 스위치. 누르면 확인 창 없이 곧바로 저장한다. 프로젝트 목록과 같다.
 * 화면을 먼저 바꿔 두고, 저장하지 못하면 이전 값으로 되돌린다.(docs/plan/admin/posts/README.md 「공개 · 숨김」)
 */
export default function PostPublishedSwitch({ row }: OwnProps) {
    const { isPending, startRowChange } = usePostRowChange(row.id);
    const [isPublished, setOptimisticPublished] = useOptimistic(row.isPublished);
    const router = useRouter();
    const toast = useToast();

    function hndlChange(checked: boolean) {
        startRowChange(async () => {
            setOptimisticPublished(checked);
            const status = await setPostPublishedAction(row.id, checked);
            markAdminChanged();
            if (status === POST_SAVE_STATUS.SAVED) {
                toast.success(checked ? MANAGER_MESSAGE.PUBLISHED : MANAGER_MESSAGE.HIDDEN);
            } else if (status === POST_SAVE_STATUS.NOT_FOUND) {
                // 이미 없어진 글이어도 목록은 지금 상태로 맞춘다
                toast.warning(MANAGER_MESSAGE.NOT_FOUND);
            } else {
                // 전환이 끝나면 낙관적 값이 사라져 스위치가 이전 값으로 돌아간다
                toast.error(MANAGER_MESSAGE.FAILED);
                return;
            }
            router.refresh();
        });
    }

    return (
        <Switch
            aria-label={`${row.title} 공개`}
            checked={isPublished}
            disabled={isPending}
            onCheckedChange={hndlChange}
        />
    );
}
