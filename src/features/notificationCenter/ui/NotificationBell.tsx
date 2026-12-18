import Link from 'next/link';

import { Bell } from 'lucide-react';

import { getCommentRecentList } from '@/entities/comment/services/comment.services';
import { getGuestbookRecentList } from '@/entities/guestbook/services/guestbook.services';
import { getNotificationCheckedAt } from '@/entities/notification/services/notification.services';

import {
    CENTER_MESSAGE,
    NOTIFICATION_LIST_SIZE,
    NOTIFICATION_ROUTE,
} from '../model/notificationCenter.constants';
import { toBadgeText, toNotificationCenterData } from '../model/notificationCenter.utils';

/** 새 알림의 수를 읽는다. 읽지 못하면 0 이다. 종은 수 없이 그대로 둔다 */
async function loadNewCount(): Promise<number> {
    try {
        const [notes, comments, checkedAt] = await Promise.all([
            getGuestbookRecentList(NOTIFICATION_LIST_SIZE),
            getCommentRecentList(NOTIFICATION_LIST_SIZE),
            getNotificationCheckedAt(),
        ]);
        return toNotificationCenterData(notes, comments, checkedAt, NOTIFICATION_LIST_SIZE)
            .newCount;
    } catch (error) {
        console.error(error);
        return 0;
    }
}

interface OwnProps {
    /** 수를 읽지 않고 종만 그린다. 수를 읽는 동안 자리를 지킨다 */
    isPlaceholder?: boolean;
}

/**
 * 관리 화면의 머리에 두는 종. 알림 화면으로 가는 링크이고, 마지막으로 확인한 뒤에 생긴 알림의 수를 적는다.
 * 머리는 레이아웃이 한 번 그려, 수는 화면을 새로 읽거나 관리 화면에서 무언가를 바꿔 다시 그릴 때 바뀐다.
 * 저장소를 읽으므로 Suspense 안에 둔다.(2026-12-17 사용자 결정)
 */
export default async function NotificationBell({ isPlaceholder = false }: OwnProps) {
    const badgeText = isPlaceholder ? null : toBadgeText(await loadNewCount());

    return (
        <Link
            href={NOTIFICATION_ROUTE}
            className="relative text-sm text-muted-foreground hover:text-strong"
            title={CENTER_MESSAGE.TITLE}
        >
            <Bell aria-hidden="true" className="size-4" />
            <span className="sr-only">{CENTER_MESSAGE.TITLE}</span>
            {badgeText ? (
                <span
                    className={
                        // 종의 오른쪽 위에 겹쳐 둔다. 수가 길어져도 머리의 다른 버튼을 밀지 않는다
                        'absolute -top-2 left-2.5 min-w-4 rounded-full bg-primary px-1 text-center text-2xs font-semibold text-primary-foreground tabular-nums'
                    }
                >
                    <span className="sr-only">{CENTER_MESSAGE.NEW} </span>
                    {badgeText}
                </span>
            ) : null}
        </Link>
    );
}
