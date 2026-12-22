import { getCommentRecentList } from '@/entities/comment/services/comment.services';
import { getGuestbookRecentList } from '@/entities/guestbook/services/guestbook.services';
import { getNotificationCheckedAt } from '@/entities/notification/services/notification.services';
import { Button } from '@/shared/ui/button/button';
import Panel from '@/shared/ui/panel/Panel';

import {
    CENTER_MESSAGE,
    NOTIFICATION_LIST_SIZE,
    NOTIFICATION_ROUTE,
} from '../model/notificationCenter.constants';
import type { NotificationCenterData } from '../model/notificationCenter.types';
import { toNotificationCenterData } from '../model/notificationCenter.utils';
import NotificationList from './NotificationList';

/** 알림과 그것을 읽은 시각 */
interface LoadedData extends NotificationCenterData {
    /** 저장소를 읽기 시작한 시각(ISO 8601). 이 뒤에 생긴 알림은 다음에 새 알림으로 보인다 */
    readAt: string;
}

/** 데이터를 불러오지 못하면 null 을 반환하고 화면에 오류를 표시한다 */
async function loadCenter(): Promise<LoadedData | null> {
    try {
        const readAt = new Date().toISOString();
        const [notes, comments, checkedAt] = await Promise.all([
            getGuestbookRecentList(NOTIFICATION_LIST_SIZE),
            getCommentRecentList(NOTIFICATION_LIST_SIZE),
            getNotificationCheckedAt(),
        ]);
        return {
            ...toNotificationCenterData(notes, comments, checkedAt, NOTIFICATION_LIST_SIZE),
            readAt,
        };
    } catch (error) {
        console.error(error);
        return null;
    }
}

/**
 * 알림 화면. 방명록의 낙서와 글 · 프로젝트의 댓글에 새로 생긴 일을 최근 것부터 30건 보여 준다.
 * 새로 남긴 것, 보류된 것, 신고로 숨겨진 것이 알림이다. 화면을 열면 모두 확인한 것이 된다.
 * 알림을 따로 저장하지 않고 낙서와 댓글에서 바로 읽는다. 캐시하지 않는다.(2026-12-17 사용자 결정)
 * 세션 쿠키를 읽은 뒤에 그리므로 AdminGuard 와 Suspense 안에 둔다.
 */
export default async function NotificationCenter() {
    const data = await loadCenter();

    return (
        <main className="mx-auto flex max-w-page flex-col gap-8 px-gutter py-10">
            <div>
                <h1 className="text-section font-bold text-strong">{CENTER_MESSAGE.TITLE}</h1>
                <p className="mt-1 text-body text-muted-foreground">{CENTER_MESSAGE.DESCRIPTION}</p>
            </div>
            {data === null ? (
                <Panel role="alert" className="flex flex-col items-start gap-4 p-6">
                    <div>
                        <p className="text-lead font-bold text-strong">
                            {CENTER_MESSAGE.LOAD_FAILED_TITLE}
                        </p>
                        <p className="mt-1 text-body text-muted-foreground">
                            {CENTER_MESSAGE.LOAD_FAILED_DESCRIPTION}
                        </p>
                    </div>
                    <Button asChild variant="outline" size="sm" className="items-center">
                        <a href={NOTIFICATION_ROUTE}>다시 시도</a>
                    </Button>
                </Panel>
            ) : null}
            {data?.notifications.length === 0 ? (
                <Panel className="p-6">
                    <p className="text-body text-muted-foreground">{CENTER_MESSAGE.EMPTY}</p>
                </Panel>
            ) : null}
            {data && data.notifications.length > 0 ? (
                <Panel className="px-3 py-2">
                    <NotificationList
                        notifications={data.notifications}
                        hasNew={data.newCount > 0}
                        readAt={data.readAt}
                    />
                </Panel>
            ) : null}
        </main>
    );
}
