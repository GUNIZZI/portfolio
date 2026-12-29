'use client';

import { useOptimistic } from 'react';
import { useRouter } from 'next/navigation';

import { setPostFeaturedAction } from '@/entities/post/actions/post.actions';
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
 * 홈 노출 칸의 스위치. 누르면 곧바로 저장한다. 숨긴 글은 켤 수 없다.
 * 화면을 먼저 바꿔 두고, 저장하지 못하면 이전 값으로 되돌린다.(docs/plan/admin/posts/README.md 「홈 노출」)
 */
export default function PostFeaturedSwitch({ row }: OwnProps) {
    const { isPending, startRowChange } = usePostRowChange(row.id);
    const [isFeatured, setOptimisticFeatured] = useOptimistic(row.isFeatured);
    const router = useRouter();
    const toast = useToast();

    function hndlChange(checked: boolean) {
        startRowChange(async () => {
            setOptimisticFeatured(checked);
            const status = await setPostFeaturedAction(row.id, checked);
            markAdminChanged();
            if (status === POST_SAVE_STATUS.SAVED) {
                toast.success(checked ? MANAGER_MESSAGE.FEATURED : MANAGER_MESSAGE.UNFEATURED);
            } else if (status === POST_SAVE_STATUS.NOT_FOUND) {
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
            aria-label={`${row.title} 홈 노출`}
            checked={isFeatured}
            disabled={!row.isPublished || isPending}
            onCheckedChange={hndlChange}
        />
    );
}
