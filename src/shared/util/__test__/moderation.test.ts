import { BLOCKED_CONTENT, findBannedWord, findBlockedContent } from '../moderation';

describe('findBannedWord', () => {
    it('기호를 끼워 적어도 목록의 낱말로 알린다', () => {
        expect(findBannedWord(['손님', '텔-레-그램 봇 테스트'])).toBe('텔레그램');
    });

    it('이름에 있는 것도 찾는다', () => {
        expect(findBannedWord(['병 신', '안녕하세요'])).toBe('병신');
    });

    it('금칙어가 없으면 null 이다', () => {
        expect(findBannedWord(['손님', '잘 보고 갑니다'])).toBeNull();
    });
});

describe('findBlockedContent', () => {
    it('연락처를 금칙어보다 먼저 본다', () => {
        expect(findBlockedContent(['손님', '텔레그램 www.spam.kr'])).toBe(BLOCKED_CONTENT.CONTACT);
        expect(findBlockedContent(['손님', '텔레그램 문의'])).toBe(BLOCKED_CONTENT.BANNED_WORD);
        expect(findBlockedContent(['손님', '잘 보고 갑니다'])).toBeNull();
    });
});
