import 'server-only';

import { createHash } from 'node:crypto';

/**
 * 방문자가 남기는 글에서 거르는 말. 글자 사이의 기호와 반복을 정리한 글에서 찾는다.(findBlockedContent)
 * 다른 낱말의 일부로 흔히 나오는 말은 넣지 않는다. 걸러 내지 못한 것은 AI 검수가 본다.
 * 처음 목록이다. 운영하면서 더하고 뺀다.(2026-12-02 사용자 결정)
 * 방명록과 댓글이 함께 쓴다.(2026-12-16 사용자 결정, docs/plan/comment/README.md 「검증」)
 */
export const BANNED_WORDS = [
    // 욕설
    '시발',
    '씨발',
    '씨바',
    'ㅅㅂ',
    'ㅆㅂ',
    '병신',
    'ㅂㅅ',
    '지랄',
    'ㅈㄹ',
    '좆',
    'ㅈ같',
    '개새끼',
    '개새',
    '미친놈',
    '미친년',
    '닥쳐',
    '엿먹',
    'fuck',
    'shit',
    'bitch',
    'asshole',
    // 비하
    '한남충',
    '김치녀',
    '틀딱',
    '급식충',
    '짱깨',
    '쪽바리',
    '느금마',
    '니애미',
    // 광고와 도박
    '카지노',
    '바카라',
    '토토사이트',
    '사설토토',
    '대출상담',
    '성인용품',
    '출장안마',
    '텔레그램',
    '카톡문의',
] as const;

/** 글에 있으면 받지 않는 내용의 갈래 */
export const BLOCKED_CONTENT = {
    /** 링크 · 전화번호 · 메일 주소 */
    CONTACT: 'CONTACT',
    /** 금칙어 */
    BANNED_WORD: 'BANNED_WORD',
} as const;
export type BlockedContent = (typeof BLOCKED_CONTENT)[keyof typeof BLOCKED_CONTENT];

/** 금칙어와 견줄 수 있게 글을 정리한다. 글자 사이의 기호와 공백을 지우고 되풀이한 글자를 하나로 줄인다 */
export function normalizeForBannedWords(text: string): string {
    return text
        .normalize('NFKC')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]/gu, '')
        .replace(/(.)\1+/gu, '$1');
}

const LINK_PATTERN =
    /https?:\/\/|www\.|[a-z0-9-]+\.(?:com|net|org|kr|io|co|me|xyz|shop|site|info)\b/i;
const MAIL_PATTERN = /[^\s@]+@[^\s@]+\.[^\s@]+/;
/**
 * 전화번호. 0 이나 +82 로 시작하는 번호와 15 · 16 · 18 로 시작하는 대표 번호다.
 * 숫자가 길게 이어지기만 한 글(`123123123`)은 전화번호로 보지 않는다. 그런 글을 전화번호로 잘못 거부했다.(2026-12-03 사용자 확인)
 */
const PHONE_PATTERN =
    /(?<!\d)(?:(?:\+82[-.\s]?|0)\d{1,2}[-.\s]?\d{3,4}[-.\s]?\d{4}|1[568]\d{2}[-.\s]?\d{4})(?!\d)/;

/**
 * 글에 든 금칙어를 찾는다. 방문자에게 무엇을 고쳐야 하는지 알릴 때 쓴다.(2026-12-29 사용자 결정)
 * @param texts - 볼 글. 이름과 글처럼 방문자가 적은 것 모두
 * @returns 처음 걸린 목록의 낱말. 방문자가 적은 글자가 아니다. 없으면 null
 */
export function findBannedWord(texts: readonly string[]): string | null {
    const normalized = texts.map(normalizeForBannedWords);
    return (
        BANNED_WORDS.find((word) => {
            const target = normalizeForBannedWords(word);
            return normalized.some((text) => text.includes(target));
        }) ?? null
    );
}

/**
 * 입력값 중 하나라도 금지된 내용을 포함하면 위반 유형을 반환한다. 연락처를 금칙어보다 먼저 검사한다
 * @param texts - 볼 글. 이름과 글처럼 방문자가 적은 것 모두
 * @returns 금지한 내용이 없으면 null
 */
export function findBlockedContent(texts: readonly string[]): BlockedContent | null {
    if (
        texts.some(
            (text) =>
                LINK_PATTERN.test(text) || MAIL_PATTERN.test(text) || PHONE_PATTERN.test(text),
        )
    ) {
        return BLOCKED_CONTENT.CONTACT;
    }
    return findBannedWord(texts) === null ? null : BLOCKED_CONTENT.BANNED_WORD;
}

/** 방문자의 IP 를 되돌릴 수 없는 값으로 바꾼다. IP 는 저장하지 않는다 */
export function toIpHash(ip: string, salt: string): string {
    return createHash('sha256').update(`${salt}:${ip}`).digest('hex');
}

/** 같은 글인지 견주는 값. 기호와 반복을 정리한 글로 만든다 */
export function toTextHash(text: string): string {
    return createHash('sha256').update(normalizeForBannedWords(text)).digest('hex');
}
