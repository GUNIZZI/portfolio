'use server';

import { requireSession } from '@/entities/session/services/session.services';

import { markNotificationsChecked } from '../services/notification.services';

/**
 * 알림을 그 시각까지 확인한 것으로 적는다. 알림 화면이 열리면서 부른다
 * @param readAt - 화면이 알림을 읽은 시각. 서버에서 다시 검증하므로 타입을 믿지 않는다
 * @returns 적었으면 true. 적을 것이 없었거나 저장소에 쓰지 못했으면 false
 */
export async function markNotificationsCheckedAction(readAt: unknown): Promise<boolean> {
    await requireSession();
    try {
        return await markNotificationsChecked(readAt, Date.now());
    } catch (error) {
        console.error(error);
        return false;
    }
}
