import type { NotificationRepository } from '../../repositories/notification.repositories';
import { markNotificationsChecked, toNextCheckedAt } from '../notification.services';

const repository = vi.hoisted(() => ({
    getState: vi.fn<NotificationRepository['getState']>(),
    saveCheckedAt: vi.fn<NotificationRepository['saveCheckedAt']>(),
}));

vi.mock('../../repositories/notification.repositories', () => ({
    notificationRepository: repository,
}));

const NOW = Date.parse('2026-12-17T03:00:00.000Z');

beforeEach(() => {
    vi.clearAllMocks();
});

describe('toNextCheckedAt', () => {
    it('확인한 적이 없으면 화면이 읽은 시각을 적는다', () => {
        expect(toNextCheckedAt('2026-12-17T02:00:00.000Z', null, NOW)).toBe(
            '2026-12-17T02:00:00.000Z',
        );
    });

    it('지금보다 늦은 시각은 지금으로 당긴다', () => {
        expect(toNextCheckedAt('2026-12-18T00:00:00.000Z', null, NOW)).toBe(
            '2026-12-17T03:00:00.000Z',
        );
    });

    it('이미 적어 둔 시각보다 늦지 않으면 적지 않는다', () => {
        const checkedAt = '2026-12-17T02:00:00.000Z';
        expect(toNextCheckedAt('2026-12-17T01:00:00.000Z', checkedAt, NOW)).toBeNull();
        expect(toNextCheckedAt(checkedAt, checkedAt, NOW)).toBeNull();
    });

    it('시각이 아닌 값은 적지 않는다', () => {
        expect(toNextCheckedAt('어제', null, NOW)).toBeNull();
        expect(toNextCheckedAt(1765940400000, null, NOW)).toBeNull();
        expect(toNextCheckedAt(undefined, null, NOW)).toBeNull();
    });
});

describe('markNotificationsChecked', () => {
    it('읽은 시각을 저장소에 적는다', async () => {
        repository.getState.mockResolvedValue({ checkedAt: '2026-12-16T00:00:00.000Z' });

        await expect(markNotificationsChecked('2026-12-17T02:00:00.000Z', NOW)).resolves.toBe(true);
        expect(repository.saveCheckedAt).toHaveBeenCalledWith('2026-12-17T02:00:00.000Z');
    });

    it('적을 시각이 없으면 저장소에 쓰지 않는다', async () => {
        repository.getState.mockResolvedValue({ checkedAt: '2026-12-17T02:30:00.000Z' });

        await expect(markNotificationsChecked('2026-12-17T02:00:00.000Z', NOW)).resolves.toBe(
            false,
        );
        expect(repository.saveCheckedAt).not.toHaveBeenCalled();
    });
});
