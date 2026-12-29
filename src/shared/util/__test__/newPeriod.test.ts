import { describe, expect, it } from 'vitest';

import { isInNewPeriod, NEW_PERIOD_MS } from '../newPeriod';

const NOW = Date.parse('2026-12-29T03:00:00.000Z');

function toTime(elapsed: number): string {
    return new Date(NOW - elapsed).toISOString();
}

describe('isInNewPeriod', () => {
    it('24시간이 지나지 않았으면 신규다', () => {
        expect(isInNewPeriod(toTime(0), NOW)).toBe(true);
        expect(isInNewPeriod(toTime(NEW_PERIOD_MS - 1), NOW)).toBe(true);
    });

    it('24시간이 지났으면 신규가 아니다', () => {
        expect(isInNewPeriod(toTime(NEW_PERIOD_MS), NOW)).toBe(false);
        expect(isInNewPeriod(toTime(NEW_PERIOD_MS * 3), NOW)).toBe(false);
    });

    it('서버와 시계가 어긋나 지금보다 늦은 시각도 신규다', () => {
        expect(isInNewPeriod(toTime(-1000), NOW)).toBe(true);
    });

    it('기록이 없거나 읽지 못하는 시각이면 신규가 아니다', () => {
        expect(isInNewPeriod(null, NOW)).toBe(false);
        expect(isInNewPeriod('', NOW)).toBe(false);
        expect(isInNewPeriod('not-a-date', NOW)).toBe(false);
    });
});
