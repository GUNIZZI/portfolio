'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { Trash2 } from 'lucide-react';

import {
    deleteGuestbookAction,
    setGuestbookStatusAction,
} from '@/entities/guestbook/actions/guestbook.actions';
import { GUESTBOOK_STATUS } from '@/entities/guestbook/model/guestbook.constants';
import {
    GUESTBOOK_CHANGE_STATUS,
    type GuestbookChangeStatus,
    type GuestbookRowData,
} from '@/entities/guestbook/model/guestbook.types';
import { useConfirmDialog } from '@/shared/ui/alertDialog/ConfirmDialogProvider';
import { Button } from '@/shared/ui/button/button';
import { useToast } from '@/shared/ui/toast/ToastProvider';
import { markAdminChanged } from '@/shared/util/adminFreshness';

import { MANAGER_MESSAGE } from '../model/guestbookManager.constants';

interface OwnProps {
    row: GuestbookRowData;
}

/**
 * 낙서 1건의 버튼. 보류와 숨김의 행은 「공개」, 공개의 행은 「숨김」 이다. 확인 창 없이 바로 바꾼다.
 * 삭제는 되돌릴 수 없어 확인 창(P-01)을 거친다. 바꾸는 동안에는 이 행의 버튼을 누를 수 없다.
 */
export default function GuestbookRowActions({ row }: OwnProps) {
    const [isPending, startTransition] = useTransition();
    const router = useRouter();
    const toast = useToast();
    const { addConfirmDialog } = useConfirmDialog();
    const isPublic = row.status === GUESTBOOK_STATUS.PUBLIC;

    function run(change: () => Promise<GuestbookChangeStatus>, savedMessage: string) {
        startTransition(async () => {
            const status = await change();
            markAdminChanged();
            if (status === GUESTBOOK_CHANGE_STATUS.FAILED) {
                toast.error(MANAGER_MESSAGE.FAILED);
                return;
            }
            // 이미 없어진 낙서여도 목록은 지금 상태로 맞춘다
            if (status === GUESTBOOK_CHANGE_STATUS.SAVED) {
                toast.success(savedMessage);
            } else {
                toast.warning(MANAGER_MESSAGE.NOT_FOUND);
            }
            router.refresh();
        });
    }

    function hndlToggle() {
        const next = isPublic ? GUESTBOOK_STATUS.HIDDEN : GUESTBOOK_STATUS.PUBLIC;
        run(
            () => setGuestbookStatusAction(row.id, next),
            isPublic ? MANAGER_MESSAGE.HIDDEN : MANAGER_MESSAGE.PUBLISHED,
        );
    }

    function hndlAskDelete() {
        addConfirmDialog({
            variant: 'delete',
            title: MANAGER_MESSAGE.DELETE_TITLE,
            description: MANAGER_MESSAGE.DELETE_DESCRIPTION,
            confirmText: '삭제',
            cancelText: '취소',
            onConfirm: () => {
                run(() => deleteGuestbookAction(row.id), MANAGER_MESSAGE.DELETED);
            },
        });
    }

    return (
        <span className="flex items-center justify-center gap-2">
            <Button
                variant="outline"
                size="2xs"
                aria-label={`${row.name}의 낙서 ${isPublic ? '숨김' : '공개'}`}
                disabled={isPending}
                className="items-center"
                onClick={hndlToggle}
            >
                {isPublic ? '숨김' : '공개'}
            </Button>
            <Button
                variant="destructive"
                size="2xs"
                aria-label={`${row.name}의 낙서 삭제`}
                disabled={isPending}
                // 아이콘만 한 네모로 좁힌다
                className="flex w-6.5 items-center justify-center p-0"
                onClick={hndlAskDelete}
            >
                <Trash2 aria-hidden="true" />
            </Button>
        </span>
    );
}
