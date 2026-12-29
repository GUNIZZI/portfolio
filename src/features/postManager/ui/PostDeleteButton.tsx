'use client';

import { type ComponentProps, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { Trash2 } from 'lucide-react';

import { deleteTargetCommentsAction } from '@/entities/comment/actions/comment.actions';
import { COMMENT_TARGET } from '@/entities/comment/model/comment.constants';
import { deletePostAction } from '@/entities/post/actions/post.actions';
import { POST_SAVE_STATUS } from '@/entities/post/model/post.types';
import { useConfirmDialog } from '@/shared/ui/alertDialog/ConfirmDialogProvider';
import { Button } from '@/shared/ui/button/button';
import { useToast } from '@/shared/ui/toast/ToastProvider';
import { markAdminChanged } from '@/shared/util/adminFreshness';
import { cn } from '@/shared/util/cn';

import { MANAGER_MESSAGE, POST_MANAGER_ROUTE } from '../model/postManager.constants';

interface OwnProps {
    id: string;
    /** 지울 글의 제목. 버튼의 이름에 넣는다 */
    title: string;
    size: ComponentProps<typeof Button>['size'];
    /** 지운 뒤 글 목록으로 가는가. 수정 화면에서 켠다. 목록에서는 그대로 머문다 */
    isLeaving?: boolean;
    /** 다른 변경이 진행 중이라 누를 수 없는가. 목록의 행이 공개 여부를 바꾸는 동안 켠다 */
    disabled?: boolean;
    /** 버튼에 붙는다. 목록의 칸에서는 폭을 좁혀 아이콘만 한 네모로 그린다 */
    className?: string;
}

/**
 * 글 삭제 버튼. 누르면 확인 창(P-01)을 띄운다. 확인 창이 열리면 취소 버튼에 포커스를 두고, 닫히면 삭제 버튼으로 포커스를 되돌린다.
 * 삭제는 되돌릴 수 없다.(docs/plan/admin/posts/README.md 「삭제」)
 */
export default function PostDeleteButton({
    id,
    title,
    size,
    isLeaving = false,
    disabled = false,
    className,
}: OwnProps) {
    const [isPending, startTransition] = useTransition();
    const router = useRouter();
    const toast = useToast();
    const { addConfirmDialog } = useConfirmDialog();

    function hndlDelete() {
        startTransition(async () => {
            const status = await deletePostAction(id);
            markAdminChanged();
            if (status === POST_SAVE_STATUS.FAILED) {
                toast.error(MANAGER_MESSAGE.FAILED);
                return;
            }
            // 글의 댓글을 함께 지운다. 지우지 못해도 글은 이미 없어 화면에 나오지 않는다.
            // (docs/plan/comment/README.md 「댓글 관리」)
            await deleteTargetCommentsAction({ targetType: COMMENT_TARGET.POST, targetId: id });
            // 이미 지워진 글이어도 목록에서는 없어져야 한다. 화면을 지금 상태로 맞춘다
            if (status === POST_SAVE_STATUS.SAVED) {
                toast.success(MANAGER_MESSAGE.DELETED);
            } else {
                toast.warning(MANAGER_MESSAGE.NOT_FOUND);
            }
            if (isLeaving) {
                router.push(POST_MANAGER_ROUTE);
            } else {
                router.refresh();
            }
        });
    }

    function hndlAsk() {
        addConfirmDialog({
            variant: 'delete',
            title: MANAGER_MESSAGE.DELETE_TITLE,
            description: MANAGER_MESSAGE.DELETE_DESCRIPTION,
            confirmText: '삭제',
            cancelText: '취소',
            onConfirm: hndlDelete,
        });
    }

    return (
        <Button
            variant="destructive"
            size={size}
            aria-label={`${title} 삭제`}
            isLoading={isPending}
            disabled={disabled}
            className={cn('items-center', className)}
            onClick={hndlAsk}
        >
            {/* 크기는 버튼의 size 를 따른다 */}
            <Trash2 aria-hidden="true" />
        </Button>
    );
}
