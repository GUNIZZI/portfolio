import { USE_GROUP_KEY } from '../../model/uses.constants';
import { USES_MESSAGES } from '../../model/uses.messages';
import { getUsesData } from '../uses.services';

describe('getUsesData', () => {
    it('한 줄 소개를 낸다', () => {
        expect(getUsesData('ko').summary).toBe(USES_MESSAGES.ko.summary);
    });

    it.each(Object.values(USE_GROUP_KEY))('묶음 %s 를 상수에 적은 순서대로 낸다', (key) => {
        const group = getUsesData('ko').groups[key];

        expect(group.key).toBe(key);
        expect(group.items).toEqual(USES_MESSAGES.ko.items[key]);
    });

    it('화면의 언어에 맞는 원문을 낸다', () => {
        expect(getUsesData('zh').summary).toBe(USES_MESSAGES.zh.summary);
        expect(getUsesData('zh').groups.gear.items).toEqual(USES_MESSAGES.zh.items.gear);
    });

    it('묶음은 4개다', () => {
        expect(Object.keys(getUsesData('ko').groups)).toEqual(['gear', 'apps', 'ai', 'infra']);
    });
});

describe('USES_MESSAGES', () => {
    it.each(Object.values(USE_GROUP_KEY))('묶음 %s 의 항목에 빈 값이 없다', (key) => {
        for (const item of USES_MESSAGES.ko.items[key]) {
            expect(item.name.trim()).not.toBe('');
            expect(item.kind.trim()).not.toBe('');
            expect(item.note.trim()).not.toBe('');
        }
    });
});
