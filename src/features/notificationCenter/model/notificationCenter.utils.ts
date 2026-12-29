import { COMMENT_STATUS, COMMENT_TARGET } from '@/entities/comment/model/comment.constants';
import type { CommentRecentData } from '@/entities/comment/model/comment.types';
import { GUESTBOOK_STATUS } from '@/entities/guestbook/model/guestbook.constants';
import type { GuestbookRecentData } from '@/entities/guestbook/model/guestbook.types';
import { toUpdatedAtText } from '@/shared/util/dateText';

import { NOTIFICATION_BADGE_MAX, NOTIFICATION_TARGET_ROUTE } from './notificationCenter.constants';
import {
    NOTIFICATION_KIND,
    NOTIFICATION_SOURCE,
    type NotificationCenterData,
    type NotificationData,
    type NotificationKind,
    type NotificationSource,
} from './notificationCenter.types';

/** 알림 1건과 그 알림이 생긴 시각. 순서를 정하고 새것을 가린 뒤 시각은 문구로 바꾼다 */
interface NotificationEvent extends Omit<NotificationData, 'timeText' | 'isNew'> {
    /** 알림이 생긴 시각(ISO 8601) */
    time: string;
}

/** 낙서나 댓글 1건에서 알림을 만드는 데 쓰는 값 */
interface EventSource {
    source: NotificationSource;
    id: string;
    name: string;
    message: string;
    isHeld: boolean;
    holdReason: string | null;
    createdAt: string | null;
    reportHiddenAt: string | null;
    /** 갈래마다 가리키는 주소 */
    toHref: (kind: NotificationKind) => string;
}

/** 1건에서 알림을 만든다. 남긴 것 1건, 신고로 숨겨졌으면 1건이 더 있다. 시각이 없는 것은 만들지 않는다 */
function toEvents(item: EventSource): NotificationEvent[] {
    const base = { source: item.source, name: item.name, message: item.message };
    const events: NotificationEvent[] = [];
    if (item.createdAt) {
        const kind = item.isHeld ? NOTIFICATION_KIND.HELD : NOTIFICATION_KIND.CREATED;
        events.push({
            ...base,
            id: `${item.source}:${item.id}:created`,
            kind,
            holdReason: item.isHeld ? item.holdReason : null,
            time: item.createdAt,
            href: item.toHref(kind),
        });
    }
    if (item.reportHiddenAt) {
        const kind = NOTIFICATION_KIND.REPORTED;
        events.push({
            ...base,
            id: `${item.source}:${item.id}:reported`,
            kind,
            holdReason: null,
            time: item.reportHiddenAt,
            href: item.toHref(kind),
        });
    }
    return events;
}

/**
 * 낙서의 알림이 가리키는 주소. 방명록 관리의 그 상태의 탭이다. 보류는 처음 탭이라 주소에 적지 않는다.
 * (src/features/guestbookManager/model/guestbookManager.constants.ts 의 toListHref)
 */
function toGuestbookHref(kind: NotificationKind): string {
    const route = NOTIFICATION_TARGET_ROUTE[NOTIFICATION_SOURCE.GUESTBOOK];
    if (kind === NOTIFICATION_KIND.HELD) {
        return route;
    }
    const status =
        kind === NOTIFICATION_KIND.REPORTED ? GUESTBOOK_STATUS.HIDDEN : GUESTBOOK_STATUS.PUBLIC;
    return `${route}?status=${status}`;
}

/**
 * 낙서와 댓글을 알림으로 바꾼다. 최근 것부터 놓고, 마지막으로 확인한 뒤에 생긴 것을 새 알림으로 가린다.
 * 댓글의 알림은 그 댓글이 달린 글이나 프로젝트의 수정 화면을 가리킨다. 댓글 구역이 거기에 있다
 * @param notes - 알림이 읽는 낙서. 순서는 상관없다
 * @param comments - 알림이 읽는 댓글. 순서는 상관없다
 * @param checkedAt - 마지막으로 확인한 시각(ISO 8601). 확인한 적이 없으면 null 이고 모두 새 알림이다
 * @param listSize - 목록에 싣는 수
 */
export function toNotificationCenterData(
    notes: readonly GuestbookRecentData[],
    comments: readonly CommentRecentData[],
    checkedAt: string | null,
    listSize: number,
): NotificationCenterData {
    const events = [
        ...notes.flatMap((note) =>
            toEvents({
                ...note,
                source: NOTIFICATION_SOURCE.GUESTBOOK,
                isHeld: note.status === GUESTBOOK_STATUS.HELD,
                toHref: toGuestbookHref,
            }),
        ),
        ...comments.flatMap((comment) => {
            const source =
                comment.targetType === COMMENT_TARGET.PROJECT
                    ? NOTIFICATION_SOURCE.PROJECT
                    : NOTIFICATION_SOURCE.POST;
            return toEvents({
                ...comment,
                source,
                isHeld: comment.status === COMMENT_STATUS.HELD,
                toHref: () => `${NOTIFICATION_TARGET_ROUTE[source]}/${comment.targetId}`,
            });
        }),
    ].toSorted((a, b) => Date.parse(b.time) - Date.parse(a.time));

    const checkedTime = checkedAt === null ? null : Date.parse(checkedAt);
    const isNew = (event: NotificationEvent) =>
        checkedTime === null || Date.parse(event.time) > checkedTime;

    return {
        notifications: events.slice(0, listSize).map(({ time, ...event }) => ({
            ...event,
            timeText: toUpdatedAtText(time),
            isNew: isNew({ ...event, time }),
        })),
        newCount: events.filter(isNew).length,
    };
}

/**
 * 종에 적는 수
 * @returns 새 알림이 없으면 null
 */
export function toBadgeText(newCount: number): string | null {
    if (newCount <= 0) {
        return null;
    }
    return newCount > NOTIFICATION_BADGE_MAX ? `${NOTIFICATION_BADGE_MAX}+` : String(newCount);
}
