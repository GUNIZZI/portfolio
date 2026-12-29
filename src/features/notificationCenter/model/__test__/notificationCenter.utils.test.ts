import { COMMENT_STATUS, COMMENT_TARGET } from '@/entities/comment/model/comment.constants';
import type { CommentRecentData } from '@/entities/comment/model/comment.types';
import { GUESTBOOK_STATUS } from '@/entities/guestbook/model/guestbook.constants';
import type { GuestbookRecentData } from '@/entities/guestbook/model/guestbook.types';

import { NOTIFICATION_KIND, NOTIFICATION_SOURCE } from '../notificationCenter.types';
import { toBadgeText, toNotificationCenterData } from '../notificationCenter.utils';

function toNote(overrides: Partial<GuestbookRecentData> = {}): GuestbookRecentData {
    return {
        id: 'note-1',
        name: '지나가던 개발자',
        message: '반가워요!',
        status: GUESTBOOK_STATUS.PUBLIC,
        createdAt: '2026-12-17T01:00:00.000Z',
        reportHiddenAt: null,
        holdReason: null,
        ...overrides,
    };
}

function toComment(overrides: Partial<CommentRecentData> = {}): CommentRecentData {
    return {
        id: 'c1',
        targetType: COMMENT_TARGET.POST,
        targetId: 'post-1',
        name: '독자',
        message: '잘 읽었습니다.',
        status: COMMENT_STATUS.PUBLIC,
        createdAt: '2026-12-17T02:00:00.000Z',
        reportHiddenAt: null,
        holdReason: null,
        ...overrides,
    };
}

describe('toNotificationCenterData', () => {
    it('낙서와 댓글을 섞어 최근 것부터 놓는다', () => {
        const data = toNotificationCenterData(
            [toNote()],
            [toComment(), toComment({ id: 'c2', createdAt: '2026-12-17T00:30:00.000Z' })],
            null,
            30,
        );

        expect(data.notifications.map((notification) => notification.id)).toEqual([
            'post:c1:created',
            'guestbook:note-1:created',
            'post:c2:created',
        ]);
        expect(data.notifications[0]?.timeText).toBe('2026.12.17 (11:00)');
    });

    it('보류한 것은 보류의 알림으로, 신고로 숨겨진 것은 알림 1건을 더 만든다', () => {
        const data = toNotificationCenterData(
            [
                toNote({ id: 'held', status: GUESTBOOK_STATUS.HELD }),
                toNote({
                    id: 'reported',
                    status: GUESTBOOK_STATUS.HIDDEN,
                    createdAt: '2026-12-16T01:00:00.000Z',
                    reportHiddenAt: '2026-12-17T02:00:00.000Z',
                }),
            ],
            [],
            null,
            30,
        );

        expect(
            data.notifications.map((notification) => [notification.id, notification.kind]),
        ).toEqual([
            ['guestbook:reported:reported', NOTIFICATION_KIND.REPORTED],
            ['guestbook:held:created', NOTIFICATION_KIND.HELD],
            ['guestbook:reported:created', NOTIFICATION_KIND.CREATED],
        ]);
    });

    it('마지막으로 확인한 뒤에 생긴 것만 새 알림이다', () => {
        const data = toNotificationCenterData(
            [toNote()],
            [toComment()],
            '2026-12-17T01:30:00.000Z',
            30,
        );

        expect(data.notifications.map((notification) => notification.isNew)).toEqual([true, false]);
        expect(data.newCount).toBe(1);
    });

    it('확인한 적이 없으면 모두 새 알림이다', () => {
        const data = toNotificationCenterData([toNote()], [toComment()], null, 30);

        expect(data.newCount).toBe(2);
    });

    it('목록에 싣지 못한 것도 새 알림으로 센다', () => {
        const data = toNotificationCenterData([toNote()], [toComment()], null, 1);

        expect(data.notifications).toHaveLength(1);
        expect(data.newCount).toBe(2);
    });

    it('알림은 그 낙서나 댓글을 처리하는 관리 화면을 가리킨다', () => {
        const data = toNotificationCenterData(
            [
                toNote({ id: 'public' }),
                toNote({ id: 'held', status: GUESTBOOK_STATUS.HELD }),
                toNote({
                    id: 'reported',
                    createdAt: null,
                    reportHiddenAt: '2026-12-17T02:00:00.000Z',
                }),
            ],
            [
                toComment(),
                toComment({ id: 'c2', targetType: COMMENT_TARGET.PROJECT, targetId: 'project-1' }),
            ],
            null,
            30,
        );
        const hrefs = Object.fromEntries(
            data.notifications.map((notification) => [notification.id, notification.href]),
        );

        expect(hrefs).toEqual({
            'guestbook:public:created': '/admin/guestbook?status=public',
            'guestbook:held:created': '/admin/guestbook',
            'guestbook:reported:reported': '/admin/guestbook?status=hidden',
            'post:c1:created': '/admin/posts/post-1',
            'project:c2:created': '/admin/projects/project-1',
        });
        expect(data.notifications.find(({ id }) => id === 'project:c2:created')?.source).toBe(
            NOTIFICATION_SOURCE.PROJECT,
        );
    });

    it('남긴 시각이 없는 것은 알림으로 만들지 않는다', () => {
        const data = toNotificationCenterData([toNote({ createdAt: null })], [], null, 30);

        expect(data.notifications).toEqual([]);
        expect(data.newCount).toBe(0);
    });
});

describe('보류한 이유', () => {
    it('보류 알림에만 싣는다. 신고로 숨겨진 알림과 공개된 것에는 싣지 않는다', () => {
        const { notifications } = toNotificationCenterData(
            [
                toNote({
                    id: 'held',
                    status: GUESTBOOK_STATUS.HELD,
                    holdReason: '광고인지 가리기 어렵다',
                }),
                toNote({ id: 'public', holdReason: '옛 이유' }),
            ],
            [],
            null,
            30,
        );

        expect(notifications.find((item) => item.id === 'guestbook:held:created')?.holdReason).toBe(
            '광고인지 가리기 어렵다',
        );
        expect(
            notifications.find((item) => item.id === 'guestbook:public:created')?.holdReason,
        ).toBeNull();
    });
});

describe('toBadgeText', () => {
    it('새 알림이 없으면 적지 않는다', () => {
        expect(toBadgeText(0)).toBeNull();
    });

    it('99 를 넘으면 99+ 로 적는다', () => {
        expect(toBadgeText(3)).toBe('3');
        expect(toBadgeText(99)).toBe('99');
        expect(toBadgeText(100)).toBe('99+');
    });
});
