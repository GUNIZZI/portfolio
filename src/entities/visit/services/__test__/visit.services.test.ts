import { VISIT_CHANGE_KIND, VISIT_LIMIT, VISITOR_FILTER } from '../../model/visit.constants';
import { VisitPayloadSchema, type VisitPayloadType } from '../../model/visit.schemas';
import type {
    VisitLocation,
    VisitLogResponse,
    VisitorResponse,
    VisitState,
    VisitUsageResponse,
} from '../../model/visit.types';
import type { VisitRepository } from '../../repositories/visit.repositories';
import {
    getVisitLogPage,
    getVisitorPage,
    isVisitCollected,
    parseVisitBody,
    parseVisitorFilter,
    parseVisitPage,
    readVisitLocation,
    saveVisit,
    toVisitChange,
    toVisitDurationText,
    toVisitLocationText,
} from '../visit.services';

const repository = vi.hoisted(() => ({
    getVisitorList: vi.fn<VisitRepository['getVisitorList']>(),
    countVisitorList: vi.fn<VisitRepository['countVisitorList']>(),
    getVisitor: vi.fn<VisitRepository['getVisitor']>(),
    getLogList: vi.fn<VisitRepository['getLogList']>(),
    getSummary: vi.fn<VisitRepository['getSummary']>(),
    getUsage: vi.fn<VisitRepository['getUsage']>(),
    updateVisit: vi.fn<VisitRepository['updateVisit']>(),
}));

vi.mock('../../repositories/visit.repositories', () => ({ visitRepository: repository }));

/** 한국 시각 2026-12-29 10:12 */
const NOW = Date.parse('2026-12-29T01:12:00.000Z');
const SINCE = NOW - VISIT_LIMIT.RETENTION_MS;
const VIEW_ID = '11111111-1111-4111-8111-111111111111';
const VISITOR_ID = '22222222-2222-4222-9222-222222222222';
const OTHER_VISITOR_ID = '33333333-3333-4333-a333-333333333333';
const PAYLOAD: VisitPayloadType = { viewId: VIEW_ID, visitorId: VISITOR_ID, path: '/project' };
const EMPTY_USAGE: VisitUsageResponse = { count: 0, isExceeded: false };
const NEW_STATE: VisitState = { log: null, usage: EMPTY_USAGE };
/** 헤더가 없는 요청의 위치. 로컬과 다른 호스팅이다 */
const NO_LOCATION: VisitLocation = { country: null, region: null, city: null };
const SEOUL: VisitLocation = { country: 'KR', region: '11', city: 'Gangnam-gu' };

function toLogState(visibleMs: number | null): VisitState {
    return { log: { visitorId: VISITOR_ID, path: '/project', visibleMs } };
}

function toVisitor(overrides: Partial<VisitorResponse> = {}): VisitorResponse {
    return {
        id: VISITOR_ID,
        firstSeenAt: '2026-12-01T00:30:00.000Z',
        lastSeenAt: '2026-12-29T01:12:00.000Z',
        device: 'mobile',
        country: 'KR',
        region: '11',
        city: 'Gangnam-gu',
        hasInput: true,
        ...overrides,
    };
}

function toLog(overrides: Partial<VisitLogResponse> = {}): VisitLogResponse {
    return {
        id: VIEW_ID,
        visitorId: VISITOR_ID,
        path: '/project',
        enteredAt: '2026-12-29T01:12:00.000Z',
        visibleMs: 65_000,
        ...overrides,
    };
}

beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('VERCEL_ENV', 'production');
    repository.updateVisit.mockImplementation((_viewId, _visitorId, _dayKey, decide) =>
        Promise.resolve(decide(NEW_STATE) !== null),
    );
    repository.getVisitorList.mockResolvedValue([toVisitor()]);
    repository.countVisitorList.mockResolvedValue(1);
    repository.getVisitor.mockResolvedValue(toVisitor());
    repository.getLogList.mockResolvedValue([toLog()]);
    repository.getSummary.mockResolvedValue({ viewCount: 3, visibleMs: 760_000 });
    repository.getUsage.mockResolvedValue(EMPTY_USAGE);
});

afterEach(() => {
    vi.unstubAllEnvs();
});

describe('전송 값의 형식', () => {
    it('화면을 열 때의 값과 머문 시간이 붙은 값을 받는다', () => {
        expect(VisitPayloadSchema.safeParse(PAYLOAD).success).toBe(true);
        expect(VisitPayloadSchema.safeParse({ ...PAYLOAD, visibleMs: 0 }).success).toBe(true);
    });

    it.each([
        ['UUID 가 아닌 방문 ID', { viewId: 'view-1' }],
        ['UUID 가 아닌 익명 ID', { visitorId: '../visitors' }],
        ['대문자 UUID', { visitorId: OTHER_VISITOR_ID.toUpperCase() }],
        ['/ 로 시작하지 않는 경로', { path: 'project' }],
        ['관리 화면의 경로', { path: '/admin/logs' }],
        ['관리 화면의 첫 경로', { path: '/admin' }],
        ['라우트 핸들러의 경로', { path: '/api/visits' }],
        ['기획 뷰어의 경로', { path: '/plan/index.html' }],
        ['쿼리가 붙은 경로', { path: '/blog?tag=css' }],
        ['해시가 붙은 경로', { path: '/about#career' }],
        ['상한보다 긴 경로', { path: `/${'a'.repeat(VISIT_LIMIT.PATH_MAX)}` }],
        ['음수인 머문 시간', { visibleMs: -1 }],
        ['정수가 아닌 머문 시간', { visibleMs: 1.5 }],
        ['글자인 머문 시간', { visibleMs: '1000' }],
    ])('%s 는 받지 않는다', (_label, override) => {
        expect(VisitPayloadSchema.safeParse({ ...PAYLOAD, ...override }).success).toBe(false);
    });

    it('기기는 mobile 과 desktop 만 받는다', () => {
        expect(VisitPayloadSchema.parse({ ...PAYLOAD, device: 'mobile' }).device).toBe('mobile');
        expect(VisitPayloadSchema.parse({ ...PAYLOAD, device: 'desktop' }).device).toBe('desktop');
    });

    it.each([
        ['다른 낱말', 'tablet'],
        ['사용자 에이전트 문자열', 'Mozilla/5.0 (iPhone) Mobile/15E148'],
        ['대문자', 'MOBILE'],
        ['숫자', 1],
        ['null', null],
    ])('기기가 %s 여도 요청을 버리지 않고 기기 없이 받는다', (_label, device) => {
        const parsed = VisitPayloadSchema.safeParse({ ...PAYLOAD, visibleMs: 3000, device });

        expect(parsed.success).toBe(true);
        expect(parsed.data).toEqual({ ...PAYLOAD, visibleMs: 3000 });
    });

    it('기기가 없는 값도 받는다', () => {
        expect(VisitPayloadSchema.parse(PAYLOAD).device).toBeUndefined();
    });

    it('쌓지 않는 경로와 앞 글자만 같은 경로는 받는다', () => {
        expect(VisitPayloadSchema.safeParse({ ...PAYLOAD, path: '/administrator' }).success).toBe(
            true,
        );
        expect(VisitPayloadSchema.safeParse({ ...PAYLOAD, path: '/planning' }).success).toBe(true);
    });
});

describe('요청 본문 읽기', () => {
    it('JSON 을 값으로 읽는다', () => {
        expect(parseVisitBody(JSON.stringify(PAYLOAD))).toEqual(PAYLOAD);
    });

    it('JSON 이 아니면 버린다', () => {
        expect(parseVisitBody('viewId=1')).toBeNull();
        expect(parseVisitBody('')).toBeNull();
    });

    it('크기 상한을 넘으면 버린다. 글자 수가 아니라 바이트로 센다', () => {
        const withinLimit = JSON.stringify({ pad: 'a'.repeat(VISIT_LIMIT.BODY_MAX_BYTES - 10) });
        const overLimit = JSON.stringify({ pad: 'a'.repeat(VISIT_LIMIT.BODY_MAX_BYTES) });
        const multiByte = JSON.stringify({ pad: '가'.repeat(VISIT_LIMIT.BODY_MAX_BYTES / 2) });

        expect(parseVisitBody(withinLimit)).not.toBeNull();
        expect(parseVisitBody(overLimit)).toBeNull();
        expect(multiByte.length).toBeLessThan(VISIT_LIMIT.BODY_MAX_BYTES);
        expect(parseVisitBody(multiByte)).toBeNull();
    });
});

describe('방문 기록이 없을 때의 판정', () => {
    it('방문 기록을 만든다. 연 시각은 서버의 지금이고 만료 시각은 60일 뒤다', () => {
        expect(toVisitChange(NEW_STATE, PAYLOAD, NO_LOCATION, NOW)).toEqual({
            kind: VISIT_CHANGE_KIND.CREATE,
            path: '/project',
            visibleMs: null,
            enteredAt: NOW,
            expireAt: NOW + 60 * 24 * 60 * 60 * 1000,
            profile: {},
            hasInput: false,
        });
    });

    it('받은 기기와 위치를 사용자에 적을 값으로 함께 낸다', () => {
        expect(
            toVisitChange(NEW_STATE, { ...PAYLOAD, device: 'mobile' }, SEOUL, NOW),
        ).toMatchObject({
            kind: VISIT_CHANGE_KIND.CREATE,
            profile: {
                device: 'mobile',
                location: { country: 'KR', region: '11', city: 'Gangnam-gu' },
            },
        });
    });

    it('머문 시간이 먼저 닿아 만드는 방문 기록에도 기기와 위치를 낸다', () => {
        const payload: VisitPayloadType = { ...PAYLOAD, visibleMs: 4000, device: 'desktop' };

        expect(toVisitChange(NEW_STATE, payload, SEOUL, NOW)).toMatchObject({
            kind: VISIT_CHANGE_KIND.CREATE,
            visibleMs: 4000,
            profile: { device: 'desktop', location: { country: 'KR' } },
        });
    });

    it('위치는 하나라도 받았으면 묶음째 낸다. 빈 항목은 null 로 두어 저장된 값을 지우게 한다', () => {
        const location: VisitLocation = { country: 'US', region: null, city: null };
        const change = toVisitChange(NEW_STATE, PAYLOAD, location, NOW);

        expect(change).toMatchObject({ kind: VISIT_CHANGE_KIND.CREATE });
        expect(change?.kind === VISIT_CHANGE_KIND.CREATE ? change.profile : null).toEqual({
            location: { country: 'US', region: null, city: null },
        });
    });

    it('입력 표시가 실린 요청으로 방문 기록을 만들면 표시를 함께 낸다', () => {
        expect(
            toVisitChange(NEW_STATE, { ...PAYLOAD, hasInput: true }, NO_LOCATION, NOW),
        ).toMatchObject({ kind: VISIT_CHANGE_KIND.CREATE, hasInput: true });
    });

    it('하루 상한에 막힌 요청은 입력 표시를 내지 않는다', () => {
        const full: VisitState = { log: null, usage: { count: 3000, isExceeded: true } };

        expect(toVisitChange(full, { ...PAYLOAD, hasInput: true }, NO_LOCATION, NOW)).toBeNull();
    });

    it('머문 시간이 먼저 닿으면 그 값으로 방문 기록을 만든다', () => {
        expect(
            toVisitChange(NEW_STATE, { ...PAYLOAD, visibleMs: 4000 }, NO_LOCATION, NOW),
        ).toMatchObject({
            kind: VISIT_CHANGE_KIND.CREATE,
            visibleMs: 4000,
        });
    });

    it('30분을 넘는 머문 시간은 30분으로 줄인다', () => {
        const change = toVisitChange(
            NEW_STATE,
            { ...PAYLOAD, visibleMs: 31 * 60 * 1000 },
            NO_LOCATION,
            NOW,
        );

        expect(change).toMatchObject({ visibleMs: 30 * 60 * 1000 });
    });

    it('하루 2,999건까지는 만든다', () => {
        const state: VisitState = { log: null, usage: { count: 2999, isExceeded: false } };

        expect(toVisitChange(state, PAYLOAD, NO_LOCATION, NOW)).toMatchObject({
            kind: VISIT_CHANGE_KIND.CREATE,
        });
    });

    it('3,000건을 채운 뒤 처음 막을 때는 넘었다고 적는다', () => {
        const state: VisitState = { log: null, usage: { count: 3000, isExceeded: false } };

        expect(toVisitChange(state, PAYLOAD, NO_LOCATION, NOW)).toEqual({
            kind: VISIT_CHANGE_KIND.EXCEEDED,
        });
    });

    it('넘었다고 적은 뒤에 막는 요청은 아무것도 쓰지 않는다', () => {
        const state: VisitState = { log: null, usage: { count: 3000, isExceeded: true } };

        expect(toVisitChange(state, PAYLOAD, NO_LOCATION, NOW)).toBeNull();
    });
});

describe('방문 기록이 있을 때의 판정', () => {
    it('머문 시간을 처음 받으면 적는다. 0 도 받은 값이다', () => {
        expect(
            toVisitChange(toLogState(null), { ...PAYLOAD, visibleMs: 0 }, NO_LOCATION, NOW),
        ).toEqual({
            kind: VISIT_CHANGE_KIND.DURATION,
            visibleMs: 0,
            hasInput: false,
        });
    });

    it('더 큰 머문 시간으로 바꾼다', () => {
        expect(
            toVisitChange(toLogState(3000), { ...PAYLOAD, visibleMs: 9000 }, NO_LOCATION, NOW),
        ).toEqual({
            kind: VISIT_CHANGE_KIND.DURATION,
            visibleMs: 9000,
            hasInput: false,
        });
    });

    it('늦게 닿은 작은 값과 같은 값은 버린다', () => {
        expect(
            toVisitChange(toLogState(9000), { ...PAYLOAD, visibleMs: 3000 }, NO_LOCATION, NOW),
        ).toBeNull();
        expect(
            toVisitChange(toLogState(9000), { ...PAYLOAD, visibleMs: 9000 }, NO_LOCATION, NOW),
        ).toBeNull();
    });

    it('화면을 열 때의 전송이 겹치면 방문 기록을 다시 만들지 않는다', () => {
        expect(toVisitChange(toLogState(null), PAYLOAD, NO_LOCATION, NOW)).toBeNull();
        expect(toVisitChange(toLogState(9000), PAYLOAD, NO_LOCATION, NOW)).toBeNull();
    });

    it('30분을 넘는 값은 30분으로 줄여 견준다', () => {
        const max = VISIT_LIMIT.VISIBLE_MAX_MS;

        expect(
            toVisitChange(toLogState(3000), { ...PAYLOAD, visibleMs: max * 2 }, NO_LOCATION, NOW),
        ).toEqual({
            kind: VISIT_CHANGE_KIND.DURATION,
            visibleMs: max,
            hasInput: false,
        });
        expect(
            toVisitChange(toLogState(max), { ...PAYLOAD, visibleMs: max * 2 }, NO_LOCATION, NOW),
        ).toBeNull();
    });

    it('다른 익명 ID 나 다른 경로가 오면 버린다', () => {
        const state = toLogState(3000);

        expect(
            toVisitChange(
                state,
                { ...PAYLOAD, visitorId: OTHER_VISITOR_ID, visibleMs: 9000 },
                NO_LOCATION,
                NOW,
            ),
        ).toBeNull();
        expect(
            toVisitChange(state, { ...PAYLOAD, path: '/about', visibleMs: 9000 }, NO_LOCATION, NOW),
        ).toBeNull();
    });

    it('머문 시간만 바꾸는 요청은 기기와 위치를 내지 않는다', () => {
        const payload: VisitPayloadType = { ...PAYLOAD, visibleMs: 9000, device: 'mobile' };

        expect(toVisitChange(toLogState(3000), payload, SEOUL, NOW)).toEqual({
            kind: VISIT_CHANGE_KIND.DURATION,
            visibleMs: 9000,
            hasInput: false,
        });
    });

    it('하루 상한을 넘은 뒤에도 머문 시간은 받는다. 그날의 건수를 보지 않는다', () => {
        expect(
            toVisitChange(toLogState(null), { ...PAYLOAD, visibleMs: 5000 }, NO_LOCATION, NOW),
        ).toEqual({
            kind: VISIT_CHANGE_KIND.DURATION,
            visibleMs: 5000,
            hasInput: false,
        });
    });

    it('입력 표시가 실린 요청은 머문 시간과 함께 표시를 낸다', () => {
        const payload: VisitPayloadType = { ...PAYLOAD, visibleMs: 9000, hasInput: true };

        expect(toVisitChange(toLogState(3000), payload, NO_LOCATION, NOW)).toEqual({
            kind: VISIT_CHANGE_KIND.DURATION,
            visibleMs: 9000,
            hasInput: true,
        });
    });

    it('머문 시간이 바뀌지 않아도 입력 표시가 실렸으면 표시만 남긴다', () => {
        const input = { kind: VISIT_CHANGE_KIND.INPUT };

        expect(
            toVisitChange(toLogState(9000), { ...PAYLOAD, hasInput: true }, NO_LOCATION, NOW),
        ).toEqual(input);
        expect(
            toVisitChange(
                toLogState(9000),
                { ...PAYLOAD, visibleMs: 3000, hasInput: true },
                NO_LOCATION,
                NOW,
            ),
        ).toEqual(input);
    });

    it('남의 방문 ID 로 보낸 입력 표시는 버린다', () => {
        const state: VisitState = {
            log: { visitorId: OTHER_VISITOR_ID, path: '/project', visibleMs: null },
        };

        expect(toVisitChange(state, { ...PAYLOAD, hasInput: true }, NO_LOCATION, NOW)).toBeNull();
    });
});

describe('쌓기', () => {
    it('운영 배포에서 받은 값을 한국 날짜의 건수와 함께 저장소에 넘긴다', async () => {
        await saveVisit(PAYLOAD, false, NO_LOCATION, NOW);

        expect(repository.updateVisit).toHaveBeenCalledWith(
            VIEW_ID,
            VISITOR_ID,
            '2026-12-29',
            expect.any(Function),
        );
    });

    it('받은 위치와 기기를 판정에 넘긴다', async () => {
        let change: ReturnType<typeof toVisitChange> = null;
        repository.updateVisit.mockImplementation((_viewId, _visitorId, _dayKey, decide) => {
            change = decide(NEW_STATE);
            return Promise.resolve(true);
        });

        await saveVisit({ ...PAYLOAD, device: 'mobile' }, false, SEOUL, NOW);

        expect(change).toMatchObject({
            profile: {
                device: 'mobile',
                location: { country: 'KR', region: '11', city: 'Gangnam-gu' },
            },
        });
    });

    it('입력 표시의 값이 틀려도 방문 기록은 쌓는다. 표시 없이 쌓는다', async () => {
        await saveVisit({ ...PAYLOAD, hasInput: 'yes' }, false, NO_LOCATION, NOW);

        expect(repository.updateVisit).toHaveBeenCalledTimes(1);
        expect(VisitPayloadSchema.parse({ ...PAYLOAD, hasInput: 'yes' })).not.toHaveProperty(
            'hasInput',
            true,
        );
        expect(VisitPayloadSchema.parse({ ...PAYLOAD, hasInput: false }).hasInput).toBeUndefined();
        expect(VisitPayloadSchema.parse({ ...PAYLOAD, hasInput: true }).hasInput).toBe(true);
    });

    it('기기의 값이 틀려도 방문 기록은 쌓는다', async () => {
        await saveVisit({ ...PAYLOAD, device: 'tablet' }, false, NO_LOCATION, NOW);

        expect(repository.updateVisit).toHaveBeenCalledTimes(1);
    });

    it('한국 시각으로 날이 바뀌면 다음 날의 건수에 센다', async () => {
        // 한국 시각 2026-12-30 00:30
        await saveVisit(PAYLOAD, false, NO_LOCATION, Date.parse('2026-12-29T15:30:00.000Z'));

        expect(repository.updateVisit).toHaveBeenCalledWith(
            VIEW_ID,
            VISITOR_ID,
            '2026-12-30',
            expect.any(Function),
        );
    });

    it.each([
        ['개발 서버', undefined],
        ['미리보기 배포', 'preview'],
        ['개발 배포', 'development'],
    ])('%s 에서는 버린다', async (_label, vercelEnv) => {
        vi.stubEnv('VERCEL_ENV', vercelEnv);

        await saveVisit(PAYLOAD, false, NO_LOCATION, NOW);

        expect(isVisitCollected()).toBe(false);
        expect(repository.updateVisit).not.toHaveBeenCalled();
    });

    it('세션 쿠키가 있으면 버린다', async () => {
        await saveVisit(PAYLOAD, true, NO_LOCATION, NOW);

        expect(repository.updateVisit).not.toHaveBeenCalled();
    });

    it('형식이 어긋난 값과 읽지 못한 본문은 버린다', async () => {
        await saveVisit({ ...PAYLOAD, path: '/admin/dashboard' }, false, NO_LOCATION, NOW);
        await saveVisit(null, false, NO_LOCATION, NOW);

        expect(repository.updateVisit).not.toHaveBeenCalled();
    });

    it('저장소에 쓰지 못하면 던진다. 같은 응답을 주는 것은 라우트가 한다', async () => {
        repository.updateVisit.mockRejectedValue(new Error('unavailable'));

        await expect(saveVisit(PAYLOAD, false, NO_LOCATION, NOW)).rejects.toThrow('unavailable');
    });
});

describe('위치 헤더 읽기', () => {
    it('Vercel 이 붙인 헤더 3개를 읽는다', () => {
        const headers = new Headers({
            'x-vercel-ip-country': 'KR',
            'x-vercel-ip-country-region': '11',
            'x-vercel-ip-city': 'Gangnam-gu',
        });

        expect(readVisitLocation(headers)).toEqual(SEOUL);
    });

    it('URL 인코딩된 도시 이름을 푼다', () => {
        const headers = new Headers({
            'x-vercel-ip-country': 'BR',
            'x-vercel-ip-country-region': 'SP',
            'x-vercel-ip-city': 'S%C3%A3o%20Paulo',
        });

        expect(readVisitLocation(headers)).toEqual({
            country: 'BR',
            region: 'SP',
            city: 'São Paulo',
        });
    });

    it('헤더가 없으면 모두 null 이다. 로컬과 다른 호스팅이다', () => {
        expect(readVisitLocation(new Headers())).toEqual(NO_LOCATION);
    });

    it('IP 가 든 헤더는 읽지 않는다', () => {
        const headers = new Headers({
            'x-forwarded-for': '203.0.113.7',
            'x-real-ip': '203.0.113.7',
        });

        expect(readVisitLocation(headers)).toEqual(NO_LOCATION);
    });

    it('풀지 못한 도시는 그 항목만 비운다', () => {
        const headers = new Headers({
            'x-vercel-ip-country': 'KR',
            'x-vercel-ip-country-region': '11',
            'x-vercel-ip-city': '%E0%A4%A',
        });

        expect(readVisitLocation(headers)).toEqual({ ...SEOUL, city: null });
    });

    it('상한보다 긴 값은 그 항목만 비운다. 도시는 푼 뒤의 글자 수로 센다', () => {
        const withinLimit = encodeURIComponent('가'.repeat(VISIT_LIMIT.CITY_MAX));
        const overLimit = encodeURIComponent('가'.repeat(VISIT_LIMIT.CITY_MAX + 1));

        expect(
            readVisitLocation(
                new Headers({ 'x-vercel-ip-country': 'KR', 'x-vercel-ip-city': withinLimit }),
            ),
        ).toEqual({ country: 'KR', region: null, city: '가'.repeat(VISIT_LIMIT.CITY_MAX) });
        expect(
            readVisitLocation(
                new Headers({
                    'x-vercel-ip-country': 'KOR',
                    'x-vercel-ip-country-region': '1100',
                    'x-vercel-ip-city': overLimit,
                }),
            ),
        ).toEqual(NO_LOCATION);
    });

    it('빈 값과 빈칸뿐인 값은 비운다', () => {
        const headers = new Headers({
            'x-vercel-ip-country': '',
            'x-vercel-ip-country-region': ' ',
            'x-vercel-ip-city': '%20',
        });

        expect(readVisitLocation(headers)).toEqual(NO_LOCATION);
    });
});

describe('위치의 표기', () => {
    it('국가 · 시도 · 도시를 가운뎃점으로 잇는다. 한국의 시 · 도는 이름으로 바꾼다', () => {
        expect(toVisitLocationText(SEOUL)).toBe('KR · 서울 · Gangnam-gu');
    });

    it.each([
        ['11', '서울'],
        ['26', '부산'],
        ['27', '대구'],
        ['28', '인천'],
        ['29', '광주'],
        ['30', '대전'],
        ['31', '울산'],
        ['41', '경기'],
        ['42', '강원'],
        ['43', '충북'],
        ['44', '충남'],
        ['45', '전북'],
        ['46', '전남'],
        ['47', '경북'],
        ['48', '경남'],
        ['49', '제주'],
        ['50', '세종'],
    ])('한국의 %s 는 %s 다', (region, name) => {
        expect(toVisitLocationText({ country: 'KR', region, city: null })).toBe(`KR · ${name}`);
    });

    it('다른 나라의 시 · 도는 받은 코드를 그대로 적는다. 한국의 코드와 같아도 바꾸지 않는다', () => {
        expect(toVisitLocationText({ country: 'US', region: 'CA', city: 'San Francisco' })).toBe(
            'US · CA · San Francisco',
        );
        expect(toVisitLocationText({ country: 'JP', region: '11', city: null })).toBe('JP · 11');
    });

    it('표에 없는 한국의 코드는 그대로 적는다', () => {
        expect(toVisitLocationText({ country: 'KR', region: '99', city: null })).toBe('KR · 99');
    });

    it('없는 항목은 뺀다', () => {
        expect(toVisitLocationText({ country: 'KR', region: null, city: 'Seoul' })).toBe(
            'KR · Seoul',
        );
        expect(toVisitLocationText({ country: null, region: '11', city: null })).toBe('11');
    });

    it('받은 항목이 하나도 없으면 null 이다', () => {
        expect(toVisitLocationText(NO_LOCATION)).toBeNull();
    });
});

describe('머문 시간의 표기', () => {
    it.each([
        [65_000, '1분 05초'],
        [760_000, '12분 40초'],
        [42_000, '42초'],
        [0, '0초'],
        [1_800_000, '30분 00초'],
        [3_725_000, '62분 05초'],
    ])('%i 밀리초는 %s 다', (visibleMs, text) => {
        expect(toVisitDurationText(visibleMs)).toBe(text);
    });

    it('받지 못했으면 null 이다', () => {
        expect(toVisitDurationText(null)).toBeNull();
    });
});

describe('페이지 번호 읽기', () => {
    it('1 이상의 정수만 받고 그 밖의 값은 1 이다', () => {
        expect(parseVisitPage('3')).toBe(3);
        expect(parseVisitPage('0')).toBe(1);
        expect(parseVisitPage('1.5')).toBe(1);
        expect(parseVisitPage('abc')).toBe(1);
        expect(parseVisitPage(undefined)).toBe(1);
        expect(parseVisitPage(['2'])).toBe(1);
    });
});

describe('탭 읽기', () => {
    it('all 만 전체 탭이고 그 밖의 값은 입력 있음 탭이다', () => {
        expect(parseVisitorFilter('all')).toBe(VISITOR_FILTER.ALL);
        expect(parseVisitorFilter('input')).toBe(VISITOR_FILTER.INPUT);
        expect(parseVisitorFilter('ALL')).toBe(VISITOR_FILTER.INPUT);
        expect(parseVisitorFilter(undefined)).toBe(VISITOR_FILTER.INPUT);
        expect(parseVisitorFilter(['all'])).toBe(VISITOR_FILTER.INPUT);
    });
});

describe('사용자 목록', () => {
    it('60일 하한으로 읽고 화면에 적을 문구로 바꾼다', async () => {
        const page = await getVisitorPage(1, VISITOR_FILTER.INPUT, NOW);

        expect(repository.getVisitorList).toHaveBeenCalledWith(SINCE, VISITOR_FILTER.INPUT, 0, 20);
        expect(repository.countVisitorList).toHaveBeenCalledWith(SINCE, VISITOR_FILTER.INPUT);
        expect(repository.countVisitorList).toHaveBeenCalledWith(SINCE, VISITOR_FILTER.ALL);
        expect(repository.getSummary).toHaveBeenCalledWith(VISITOR_ID, SINCE);
        expect(page).toEqual({
            content: [
                {
                    id: VISITOR_ID,
                    lastSeenText: '2026.12.29 (10:12)',
                    firstSeenText: '2026.12.01 (09:30)',
                    isNew: false,
                    viewCount: 3,
                    durationText: '12분 40초',
                    deviceText: '모바일',
                    locationText: 'KR · 서울 · Gangnam-gu',
                },
            ],
            totalElements: 1,
            page: 1,
            totalPages: 1,
            counts: { input: 1, all: 1 },
            isLimitExceeded: false,
        });
    });

    it('전체 탭은 모든 사용자를 읽고 그 탭의 수로 페이지를 센다', async () => {
        repository.countVisitorList.mockImplementation((_since, filter) =>
            Promise.resolve(filter === VISITOR_FILTER.ALL ? 41 : 3),
        );

        const page = await getVisitorPage(1, VISITOR_FILTER.ALL, NOW);

        expect(repository.getVisitorList).toHaveBeenCalledWith(SINCE, VISITOR_FILTER.ALL, 0, 20);
        expect(page).toMatchObject({
            totalElements: 41,
            totalPages: 3,
            counts: { input: 3, all: 41 },
        });
    });

    it('입력 있음 탭은 입력 표시가 있는 사용자의 수로 페이지를 센다', async () => {
        repository.countVisitorList.mockImplementation((_since, filter) =>
            Promise.resolve(filter === VISITOR_FILTER.ALL ? 41 : 3),
        );

        const page = await getVisitorPage(1, VISITOR_FILTER.INPUT, NOW);

        expect(page).toMatchObject({ totalElements: 3, totalPages: 1 });
    });

    it('고르지 않은 탭의 수를 읽지 못하면 그 수만 비우고 목록을 낸다. 색인을 걸기 전의 전체 탭이다', async () => {
        repository.countVisitorList.mockImplementation((_since, filter) =>
            filter === VISITOR_FILTER.ALL
                ? Promise.resolve(41)
                : Promise.reject(new Error('index required')),
        );

        const page = await getVisitorPage(1, VISITOR_FILTER.ALL, NOW);

        expect(page).toMatchObject({ totalElements: 41, counts: { input: null, all: 41 } });
        expect(page.content).toHaveLength(1);
    });

    it('고른 탭의 수를 읽지 못하면 던진다', async () => {
        repository.countVisitorList.mockImplementation((_since, filter) =>
            filter === VISITOR_FILTER.ALL
                ? Promise.resolve(41)
                : Promise.reject(new Error('index required')),
        );

        await expect(getVisitorPage(1, VISITOR_FILTER.INPUT, NOW)).rejects.toThrow(
            'index required',
        );
    });

    it('입력 표시가 없는 사용자는 처음 방문이 24시간 안이어도 신규 방문자가 아니다', async () => {
        repository.getVisitorList.mockResolvedValue([
            toVisitor({ firstSeenAt: '2026-12-28T01:12:00.001Z', hasInput: false }),
        ]);

        const page = await getVisitorPage(1, VISITOR_FILTER.ALL, NOW);

        expect(page.content[0]?.isNew).toBe(false);
    });

    it('2페이지는 20건을 건너뛰고 읽는다', async () => {
        repository.countVisitorList.mockResolvedValue(41);

        const page = await getVisitorPage(2, VISITOR_FILTER.INPUT, NOW);

        expect(repository.getVisitorList).toHaveBeenCalledWith(SINCE, VISITOR_FILTER.INPUT, 20, 20);
        expect(page.page).toBe(2);
        expect(page.totalPages).toBe(3);
    });

    it('처음 방문이 24시간 안인 사용자만 신규 방문자다', async () => {
        repository.getVisitorList.mockResolvedValue([
            toVisitor({ firstSeenAt: '2026-12-28T01:12:00.001Z' }),
            toVisitor({ id: OTHER_VISITOR_ID, firstSeenAt: '2026-12-28T01:12:00.000Z' }),
            toVisitor({ id: 'no-first-seen', firstSeenAt: null }),
        ]);

        const page = await getVisitorPage(1, VISITOR_FILTER.INPUT, NOW);

        expect(page.content.map((visitor) => visitor.isNew)).toEqual([true, false, false]);
    });

    it('받은 머문 시간이 하나도 없는 사용자의 합계는 null 이다', async () => {
        repository.getSummary.mockResolvedValue({ viewCount: 2, visibleMs: null });

        const page = await getVisitorPage(1, VISITOR_FILTER.INPUT, NOW);

        expect(page.content[0]).toMatchObject({ viewCount: 2, durationText: null });
    });

    it('기기와 위치를 받지 못한 사용자는 둘 다 null 이다', async () => {
        repository.getVisitorList.mockResolvedValue([
            toVisitor({ device: null, country: null, region: null, city: null }),
        ]);

        const page = await getVisitorPage(1, VISITOR_FILTER.INPUT, NOW);

        expect(page.content[0]).toMatchObject({ deviceText: null, locationText: null });
    });

    it('데스크톱은 「데스크톱」 으로 적는다', async () => {
        repository.getVisitorList.mockResolvedValue([toVisitor({ device: 'desktop' })]);

        const page = await getVisitorPage(1, VISITOR_FILTER.INPUT, NOW);

        expect(page.content[0]?.deviceText).toBe('데스크톱');
    });

    it('사용자가 없어도 1페이지다', async () => {
        repository.getVisitorList.mockResolvedValue([]);
        repository.countVisitorList.mockResolvedValue(0);

        const page = await getVisitorPage(1, VISITOR_FILTER.INPUT, NOW);

        expect(page).toMatchObject({ content: [], totalElements: 0, totalPages: 1 });
        expect(repository.getSummary).not.toHaveBeenCalled();
    });

    it('오늘 하루 상한을 넘었으면 알린다. 한국 날짜의 문서를 읽는다', async () => {
        repository.getUsage.mockResolvedValue({ count: 3000, isExceeded: true });

        const page = await getVisitorPage(1, VISITOR_FILTER.INPUT, NOW);

        expect(repository.getUsage).toHaveBeenCalledWith('2026-12-29');
        expect(page.isLimitExceeded).toBe(true);
    });

    it('3,000건을 채우기만 한 날에는 알리지 않는다', async () => {
        repository.getUsage.mockResolvedValue({ count: 3000, isExceeded: false });

        expect((await getVisitorPage(1, VISITOR_FILTER.INPUT, NOW)).isLimitExceeded).toBe(false);
    });

    it('오늘의 건수를 읽지 못하면 안내 없이 목록을 낸다', async () => {
        repository.getUsage.mockRejectedValue(new Error('unavailable'));

        const page = await getVisitorPage(1, VISITOR_FILTER.INPUT, NOW);

        expect(page.isLimitExceeded).toBe(false);
        expect(page.content).toHaveLength(1);
    });

    it('사용자를 읽지 못하면 던진다', async () => {
        repository.getVisitorList.mockRejectedValue(new Error('unavailable'));

        await expect(getVisitorPage(1, VISITOR_FILTER.INPUT, NOW)).rejects.toThrow('unavailable');
    });
});

describe('사용자 상세', () => {
    it('60일 하한으로 읽고 머리와 행을 함께 낸다', async () => {
        repository.getLogList.mockResolvedValue([
            toLog(),
            toLog({ id: 'view-2', visibleMs: null }),
        ]);

        const page = await getVisitLogPage(VISITOR_ID, 1, NOW);

        expect(repository.getLogList).toHaveBeenCalledWith(VISITOR_ID, SINCE, 0, 20);
        expect(repository.getSummary).toHaveBeenCalledWith(VISITOR_ID, SINCE);
        expect(page).toEqual({
            visitor: {
                id: VISITOR_ID,
                lastSeenText: '2026.12.29 (10:12)',
                firstSeenText: '2026.12.01 (09:30)',
                isNew: false,
                viewCount: 3,
                durationText: '12분 40초',
                deviceText: '모바일',
                locationText: 'KR · 서울 · Gangnam-gu',
            },
            logs: {
                content: [
                    {
                        id: VIEW_ID,
                        path: '/project',
                        enteredText: '2026.12.29 (10:12)',
                        durationText: '1분 05초',
                    },
                    {
                        id: 'view-2',
                        path: '/project',
                        enteredText: '2026.12.29 (10:12)',
                        durationText: null,
                    },
                ],
                totalElements: 3,
                page: 1,
                totalPages: 1,
            },
        });
    });

    it('익명 ID 의 형식이 아니면 저장소를 부르지 않고 null 이다', async () => {
        expect(await getVisitLogPage('not-a-uuid', 1, NOW)).toBeNull();
        expect(repository.getVisitor).not.toHaveBeenCalled();
        expect(repository.getLogList).not.toHaveBeenCalled();
    });

    it('사용자가 없으면 null 이다', async () => {
        repository.getVisitor.mockResolvedValue(null);

        expect(await getVisitLogPage(VISITOR_ID, 1, NOW)).toBeNull();
    });

    it('보관 기간 안의 방문 기록이 없으면 null 이다. TTL 이 사용자를 아직 지우지 않았어도 그렇다', async () => {
        repository.getSummary.mockResolvedValue({ viewCount: 0, visibleMs: null });
        repository.getLogList.mockResolvedValue([]);

        expect(await getVisitLogPage(VISITOR_ID, 1, NOW)).toBeNull();
    });
});
