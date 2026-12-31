/** 방문 기록을 두는 Firestore 컬렉션. 문서 1개가 화면 1번이고 문서의 id 는 방문 ID 다 */
export const VISIT_LOG_COLLECTION = 'visitLogs';

/** 사용자를 두는 컬렉션. 문서 1개가 익명 ID 1개다. 사용자 목록의 1행이 된다 */
export const VISITOR_COLLECTION = 'visitors';

/** 하루에 쌓은 건수를 두는 컬렉션. 문서 1개가 하루이고 문서의 id 는 한국 시각의 날짜(`2026-12-29`)다 */
export const VISIT_USAGE_COLLECTION = 'visitUsage';

/** 방문 기록을 받는 라우트의 주소. 수집기가 이 주소로 보낸다 */
export const VISIT_API_ROUTE = '/api/visits';

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;

/** 쌓고 읽는 한도.(docs/plan/admin/logs/README.md 「머문 시간」 · 「하루 상한」 · 「보관」 · 「사용자 목록」) */
export const VISIT_LIMIT = {
    /** 보관 기간. 60일이다. 만료 시각을 적을 때와 읽을 때의 하한에 쓴다 */
    RETENTION_MS: 60 * DAY_MS,
    /** 화면 1번의 머문 시간 상한. 30분이다. 넘는 값은 이 값으로 줄여 남긴다 */
    VISIBLE_MAX_MS: 30 * MINUTE_MS,
    /** 하루에 쌓는 방문 기록의 수 */
    LOGS_PER_DAY: 3000,
    /** 관리 화면의 한 페이지 */
    PAGE_SIZE: 20,
    /** 경로의 글자 수 상한. 이 사이트의 가장 긴 경로(`/project/<문서 id>`)는 30자 안팎이다 */
    PATH_MAX: 200,
    /**
     * 요청 본문의 크기 상한(바이트).
     * 가장 큰 본문은 UUID 2개(72) · 경로(200) · 머문 시간(7) · 기기(7) · 항목 이름과 기호(약 70)로 360바이트 안팎이다
     */
    BODY_MAX_BYTES: 1024,
    /** 국가 코드의 글자 수 상한. ISO 3166-1 의 2글자 코드다 */
    COUNTRY_MAX: 2,
    /** 시 · 도 코드의 글자 수 상한. ISO 3166-2 의 뒷부분이고 3글자까지다 */
    REGION_MAX: 3,
    /** 도시 이름의 글자 수 상한. 디코딩한 뒤의 길이로 센다 */
    CITY_MAX: 100,
} as const;

/** 접속한 기기의 구분. 수집기가 이 한 단어만 보낸다. 사용자 에이전트는 보내지도 쌓지도 않는다.(2026-12-29 사용자 결정) */
export const VISIT_DEVICE = { MOBILE: 'mobile', DESKTOP: 'desktop' } as const;
export type VisitDevice = (typeof VISIT_DEVICE)[keyof typeof VISIT_DEVICE];

/** 화면에 적는 기기의 이름 */
export const VISIT_DEVICE_LABEL: Record<VisitDevice, string> = {
    [VISIT_DEVICE.MOBILE]: '모바일',
    [VISIT_DEVICE.DESKTOP]: '데스크톱',
};

/**
 * 접속자의 위치를 읽는 요청 헤더. Vercel 이 요청마다 붙인다. 로컬과 다른 호스팅에는 없다.
 * IP 가 든 헤더는 읽지 않는다.(2026-12-29 사용자 결정)
 * 이름과 값의 모양은 Vercel 문서의 Request headers 를 따랐다.(https://vercel.com/docs/headers/request-headers, 2026-12-29 확인)
 * 시 · 도는 3글자까지이고, 도시는 ASCII 가 아닌 글자만 RFC 3986 으로 인코딩되어 온다
 */
export const VISIT_LOCATION_HEADER = {
    /** 국가. ISO 3166-1 의 2글자 코드(`KR`) */
    COUNTRY: 'x-vercel-ip-country',
    /** 시 · 도. ISO 3166-2 코드의 뒷부분(`11`) */
    REGION: 'x-vercel-ip-country-region',
    /** 도시. ASCII 가 아닌 글자는 인코딩되어 온다(`Gangnam-gu`) */
    CITY: 'x-vercel-ip-city',
} as const;

/** 시 · 도의 이름 표를 둔 국가. 다른 나라의 시 · 도는 받은 코드를 그대로 적는다 */
export const VISIT_REGION_NAME_COUNTRY = 'KR';

/** 한국 17개 시 · 도의 이름. 키는 ISO 3166-2:KR 코드의 뒷부분이다 */
export const VISIT_REGION_NAME: Readonly<Record<string, string>> = {
    '11': '서울',
    '26': '부산',
    '27': '대구',
    '28': '인천',
    '29': '광주',
    '30': '대전',
    '31': '울산',
    '41': '경기',
    '42': '강원',
    '43': '충북',
    '44': '충남',
    '45': '전북',
    '46': '전남',
    '47': '경북',
    '48': '경남',
    '49': '제주',
    '50': '세종',
};

/**
 * 사용자 목록의 탭. 주소의 `show` 에 적는 값이다.(docs/plan/admin/logs/README.md 「사용자 목록」)
 * 관리 화면의 클라이언트 컴포넌트도 읽는다
 */
export const VISITOR_FILTER = {
    /** 입력 표시가 있는 사용자. 처음 탭이다 */
    INPUT: 'input',
    /** 입력 표시가 있든 없든 모든 사용자 */
    ALL: 'all',
} as const;
export type VisitorFilter = (typeof VISITOR_FILTER)[keyof typeof VISITOR_FILTER];

/** 쌓지 않는 경로. 이 경로와 그 아래의 경로를 버린다.(docs/plan/admin/logs/README.md 「전송」) */
export const VISIT_EXCLUDED_PATHS = ['/admin', '/api', '/plan'] as const;

/** 방문 기록 1건을 받아 저장소에 할 일 */
export const VISIT_CHANGE_KIND = {
    /** 방문 기록을 만들고 사용자를 갱신하고 그날의 건수를 1 올린다 */
    CREATE: 'CREATE',
    /** 이미 있는 방문 기록의 머문 시간을 바꾼다 */
    DURATION: 'DURATION',
    /** 머문 시간은 그대로 두고 사용자에 입력 표시만 남긴다 */
    INPUT: 'INPUT',
    /** 그날의 문서에 하루 상한을 넘었다고 적는다 */
    EXCEEDED: 'EXCEEDED',
} as const;
export type VisitChangeKind = (typeof VISIT_CHANGE_KIND)[keyof typeof VISIT_CHANGE_KIND];
