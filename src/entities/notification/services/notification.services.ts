import 'server-only';

import { notificationRepository } from '../repositories/notification.repositories';

/**
 * 알림을 마지막으로 확인한 시각. 캐시하지 않는다. 관리자는 지금의 상태를 본다
 * @returns ISO 8601. 한 번도 확인하지 않았으면 null
 */
export async function getNotificationCheckedAt(): Promise<string | null> {
    const state = await notificationRepository.getState();
    return state.checkedAt;
}

/**
 * 화면이 보낸 시각을 저장할 시각으로 바꾼다. 앞으로 올 알림까지 확인한 것으로 적지 않게 지금보다 늦은 시각은 지금으로 당긴다.
 * 이미 적어 둔 시각보다 이르면 적지 않는다. 다른 탭이 먼저 확인했다
 * @param readAt - 화면이 알림을 읽은 시각. 타입을 믿지 않는다
 * @param checkedAt - 이미 적어 둔 시각. 없으면 null
 * @param now - 지금 시각(ms)
 * @returns 저장할 시각(ISO 8601). 적지 않으면 null
 */
export function toNextCheckedAt(
    readAt: unknown,
    checkedAt: string | null,
    now: number,
): string | null {
    const time = typeof readAt === 'string' ? Date.parse(readAt) : NaN;
    if (Number.isNaN(time)) {
        return null;
    }
    const next = Math.min(time, now);
    if (checkedAt !== null && next <= Date.parse(checkedAt)) {
        return null;
    }
    return new Date(next).toISOString();
}

/**
 * 알림을 그 시각까지 확인한 것으로 적는다. 그 뒤에 생긴 알림은 새 알림으로 남는다
 * @param readAt - 화면이 알림을 읽은 시각. 타입을 믿지 않는다
 * @param now - 지금 시각(ms)
 * @returns 적었으면 true
 * @throws 저장소에 쓰지 못했을 때
 */
export async function markNotificationsChecked(readAt: unknown, now: number): Promise<boolean> {
    const next = toNextCheckedAt(readAt, await getNotificationCheckedAt(), now);
    if (next === null) {
        return false;
    }
    await notificationRepository.saveCheckedAt(next);
    return true;
}
