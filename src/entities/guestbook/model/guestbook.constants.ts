/** 낙서를 두는 Firestore 컬렉션. 낙서 1건이 문서 1개다 */
export const GUESTBOOK_COLLECTION = 'guestbook';

/**
 * 도배 한도를 세는 기록을 두는 컬렉션. 낙서와 따로 둔다.
 * 거부한 낙서는 저장하지 않아, 낙서만 세면 AI 검수를 부른 횟수를 알 수 없다.(docs/plan/guestbook/README.md 「데이터」)
 */
export const GUESTBOOK_USAGE_COLLECTION = 'guestbookUsage';

/** 낙서의 캐시 태그. 낙서를 남기거나 상태를 바꾸면 이 태그의 캐시를 지운다 */
export const GUESTBOOK_CACHE_TAG = 'guestbook';

/** 낙서의 상태. 공개만 낙서 벽에 보인다 */
export const GUESTBOOK_STATUS = {
    PUBLIC: 'public',
    /** AI 검수가 판정하지 못해 관리자의 확인을 기다린다 */
    HELD: 'held',
    /** 신고가 쌓였거나 관리자가 가렸다 */
    HIDDEN: 'hidden',
} as const;
export type GuestbookStatus = (typeof GUESTBOOK_STATUS)[keyof typeof GUESTBOOK_STATUS];

/** 입력과 목록의 한도.(docs/plan/guestbook/README.md 요구사항 7 · 「낙서 벽」, docs/plan/admin/guestbook/README.md 「목록」) */
export const GUESTBOOK_LIMIT = {
    NAME_MAX: 12,
    MESSAGE_MAX: 80,
    /** 낙서 벽이 한 번에 보여 주는 수 */
    WALL_PAGE_SIZE: 24,
    /** 관리 화면의 한 페이지 */
    ADMIN_PAGE_SIZE: 20,
    /** 이 수만큼 신고가 쌓이면 숨긴다 */
    REPORT_HIDE_COUNT: 3,
    /** 페이지를 연 뒤 이 시간 안에 보낸 것은 자동 입력으로 본다 */
    MIN_FILL_MS: 3000,
} as const;

const MINUTE_MS = 60 * 1000;

/** 도배 한도.(docs/plan/guestbook/README.md 요구사항 7 · 「AI 검수」) */
export const GUESTBOOK_RATE = {
    /** 같은 방문자가 낙서 1장을 남긴 뒤 다시 남길 수 있을 때까지 */
    POST_INTERVAL_MS: 10 * MINUTE_MS,
    /** 같은 방문자가 하루에 남길 수 있는 수 */
    POSTS_PER_DAY: 5,
    /** 모든 방문자가 하루에 남길 수 있는 수 */
    TOTAL_POSTS_PER_DAY: 200,
    /** 같은 방문자의 AI 검수 횟수를 세는 구간 */
    AI_WINDOW_MS: 10 * MINUTE_MS,
    AI_CALLS_PER_WINDOW: 5,
    TOTAL_AI_CALLS_PER_DAY: 500,
    /** 같은 내용인지 견주려고 기억해 두는 글의 수 */
    REMEMBERED_MESSAGES: 5,
} as const;

/**
 * 항목이 규칙에 맞지 않을 때의 오류 문구. GuestbookInputSchema 가 낸다. 폼은 이 문구를 그대로 그린다.
 * 공개 화면이라 해요체로 적는다.(docs/plan/guestbook/README.md 「화면 문구」)
 */
export const GUESTBOOK_FIELD_ERROR = {
    NAME_REQUIRED: '이름을 적어 주세요',
    NAME_MAX: `이름은 ${GUESTBOOK_LIMIT.NAME_MAX}자까지 적을 수 있어요`,
    MESSAGE_REQUIRED: '남길 말을 적어 주세요',
    MESSAGE_MAX: `남길 말은 ${GUESTBOOK_LIMIT.MESSAGE_MAX}자까지 적을 수 있어요`,
} as const;

/** AI 검수에 쓰는 모델과 기다리는 시간. 응답이 늦으면 판정하지 못한 것으로 보고 보류한다 */
export const GUESTBOOK_MODERATION = {
    MODEL: 'claude-haiku-5-5',
    TIMEOUT_MS: 5000,
    MAX_TOKENS: 256,
} as const;

/**
 * 금칙어. 글자 사이의 기호와 반복을 정리한 글에서 찾는다.(services 의 findBlockedContent)
 * 다른 낱말의 일부로 흔히 나오는 말은 넣지 않는다. 걸러 내지 못한 것은 AI 검수가 본다.
 * 처음 목록이다. 운영하면서 더하고 뺀다.(2026-12-02 사용자 결정)
 */
export const GUESTBOOK_BANNED_WORDS = [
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
