import { USE_GROUP_KEY, USE_ITEMS, USES_SUMMARY } from '../../model/uses.constants';
import { getUsesData } from '../uses.services';

describe('getUsesData', () => {
    it('한 줄 소개를 낸다', () => {
        expect(getUsesData().summary).toBe(USES_SUMMARY);
    });

    it.each(Object.values(USE_GROUP_KEY))('묶음 %s 를 상수에 적은 순서대로 낸다', (key) => {
        const group = getUsesData().groups[key];

        expect(group.key).toBe(key);
        expect(group.items).toEqual(USE_ITEMS[key]);
    });

    it('묶음은 4개다', () => {
        expect(Object.keys(getUsesData().groups)).toEqual(['gear', 'apps', 'ai', 'infra']);
    });
});

describe('USE_ITEMS', () => {
    it.each(Object.values(USE_GROUP_KEY))('묶음 %s 의 항목에 빈 값이 없다', (key) => {
        for (const item of USE_ITEMS[key]) {
            expect(item.name.trim()).not.toBe('');
            expect(item.kind.trim()).not.toBe('');
            expect(item.note.trim()).not.toBe('');
        }
    });
});
