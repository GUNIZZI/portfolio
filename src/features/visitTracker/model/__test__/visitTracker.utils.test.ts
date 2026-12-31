import { VISIT_API_ROUTE, VISIT_DEVICE, VISIT_LIMIT } from '@/entities/visit/model/visit.constants';
import { VisitPayloadSchema } from '@/entities/visit/model/visit.schemas';

import { ADMIN_MARK_STORAGE_KEY, VISITOR_ID_STORAGE_KEY } from '../visitTracker.constants';
import type { VisitView } from '../visitTracker.types';
import {
    createClock,
    createId,
    createVisitView,
    hasAdminMark,
    isAutomatedBrowser,
    isVisitPath,
    pauseClock,
    readVisitDevice,
    readVisitorId,
    resumeClock,
    sendVisit,
    toDurationPayload,
    toOpenPayload,
    toVisibleMs,
    toVisitDevice,
    writeAdminMark,
} from '../visitTracker.utils';

const VIEW_ID = '11111111-1111-4111-8111-111111111111';
const VISITOR_ID = '22222222-2222-4222-9222-222222222222';
const MAX_MS = VISIT_LIMIT.VISIBLE_MAX_MS;

function createView(now: number, isVisible = true, hasInput = false): VisitView {
    return createVisitView(
        { viewId: VIEW_ID, visitorId: VISITOR_ID, device: VISIT_DEVICE.MOBILE },
        '/project',
        now,
        isVisible,
        hasInput,
    );
}

describe('기기의 판정', () => {
    it.each([
        [
            'iPhone 의 Safari',
            'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
        ],
        [
            'Android 의 Chrome',
            'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
        ],
    ])('%s 는 모바일이다', (_label, userAgent) => {
        expect(toVisitDevice(userAgent)).toBe(VISIT_DEVICE.MOBILE);
    });

    it.each([
        [
            'macOS 의 Chrome',
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        ],
        [
            'Windows 의 Firefox',
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
        ],
        [
            'Mobi 가 없는 Android 태블릿',
            'Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        ],
        ['빈 값', ''],
    ])('%s 는 데스크톱이다', (_label, userAgent) => {
        expect(toVisitDevice(userAgent)).toBe(VISIT_DEVICE.DESKTOP);
    });

    it('브라우저의 사용자 에이전트를 읽어 판정한 한 단어만 낸다', () => {
        vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (iPhone) Mobile/15E148' });

        expect(readVisitDevice()).toBe(VISIT_DEVICE.MOBILE);

        vi.unstubAllGlobals();
    });
});

describe('보인 시간을 세는 시계', () => {
    it('보이는 화면에서 만들면 바로 센다', () => {
        expect(toVisibleMs(createClock(1000, true), 4000)).toBe(3000);
    });

    it('숨겨진 화면에서 만들면 세지 않는다', () => {
        expect(toVisibleMs(createClock(1000, false), 4000)).toBe(0);
    });

    it('숨겨진 동안은 세지 않고 다시 보이면 이어서 센다', () => {
        const paused = pauseClock(createClock(0, true), 2000);
        expect(toVisibleMs(paused, 9000)).toBe(2000);

        const resumed = resumeClock(paused, 9000);
        expect(toVisibleMs(resumed, 10500)).toBe(3500);
    });

    it('이미 멈춘 시계를 다시 멈춰도 합이 그대로다', () => {
        const paused = pauseClock(createClock(0, true), 2000);
        expect(pauseClock(paused, 5000)).toBe(paused);
    });

    it('세고 있는 시계를 다시 이어도 시작한 시각이 그대로다', () => {
        const clock = createClock(0, true);
        expect(resumeClock(clock, 5000)).toBe(clock);
    });

    it('30분에서 세기를 멈춘다', () => {
        const clock = createClock(0, true);
        expect(toVisibleMs(clock, MAX_MS + 60_000)).toBe(MAX_MS);
        expect(pauseClock(clock, MAX_MS + 60_000).totalMs).toBe(MAX_MS);
    });

    it('30분을 채운 뒤에는 다시 보여도 늘지 않는다', () => {
        const full = pauseClock(createClock(0, true), MAX_MS + 1);
        expect(toVisibleMs(resumeClock(full, MAX_MS + 10), MAX_MS + 5000)).toBe(MAX_MS);
    });

    it('소수로 받은 시각을 정수로 낸다', () => {
        expect(toVisibleMs(createClock(0.4, true), 1000.9)).toBe(1001);
    });

    it('시각이 거꾸로 가도 음수를 내지 않는다', () => {
        expect(toVisibleMs(createClock(5000, true), 1000)).toBe(0);
    });
});

describe('isVisitPath', () => {
    it('공개 화면의 경로를 받는다', () => {
        expect(isVisitPath('/')).toBe(true);
        expect(isVisitPath('/project/abc')).toBe(true);
    });

    it('관리 화면 · API · 기획 뷰어와 그 아래의 경로를 버린다', () => {
        expect(isVisitPath('/admin')).toBe(false);
        expect(isVisitPath('/admin/logs')).toBe(false);
        expect(isVisitPath('/api/visits')).toBe(false);
        expect(isVisitPath('/plan/index.html')).toBe(false);
    });

    it('이름이 비슷한 다른 경로는 받는다', () => {
        expect(isVisitPath('/administrator')).toBe(true);
    });

    it('쿼리나 해시가 붙은 값과 너무 긴 경로를 버린다', () => {
        expect(isVisitPath('/blog?tag=a')).toBe(false);
        expect(isVisitPath('/blog#top')).toBe(false);
        expect(isVisitPath(`/${'a'.repeat(VISIT_LIMIT.PATH_MAX)}`)).toBe(false);
    });

    it('서버의 스키마와 같은 판정을 낸다', () => {
        const paths = ['/', '/project/abc', '/admin', '/admin/logs', '/administrator', '/blog?x=1'];
        for (const path of paths) {
            const parsed = VisitPayloadSchema.safeParse({
                viewId: VIEW_ID,
                visitorId: VISITOR_ID,
                path,
            });
            expect(isVisitPath(path)).toBe(parsed.success);
        }
    });
});

describe('보내는 값', () => {
    it('화면을 열 때는 머문 시간을 넣지 않는다. 기기는 넣는다', () => {
        expect(toOpenPayload(createView(0), false)).toEqual({
            viewId: VIEW_ID,
            visitorId: VISITOR_ID,
            path: '/project',
            device: VISIT_DEVICE.MOBILE,
        });
    });

    it('숨겨질 때는 그때까지의 합과 방문 기록을 만드는 값을 함께 넣는다. 기기도 넣는다', () => {
        expect(toDurationPayload(createView(0), 65_000, false)).toEqual({
            viewId: VIEW_ID,
            visitorId: VISITOR_ID,
            path: '/project',
            device: VISIT_DEVICE.MOBILE,
            visibleMs: 65_000,
        });
    });

    it('마지막으로 보낸 합과 같으면 다시 보내지 않는다', () => {
        const view = createView(0);
        const hidden = { ...view, clock: pauseClock(view.clock, 3000), sentMs: 3000 };
        expect(toDurationPayload(hidden, 8000, false)).toBeNull();
    });

    it('다시 보인 뒤에 숨겨지면 늘어난 합을 보낸다', () => {
        const view = createView(0);
        const hidden = { ...view, clock: pauseClock(view.clock, 3000), sentMs: 3000 };
        const shown = { ...hidden, clock: resumeClock(hidden.clock, 10_000) };
        expect(toDurationPayload(shown, 12_000, false)?.visibleMs).toBe(5000);
    });

    it('한 번도 보이지 않은 화면도 처음에는 0 을 보낸다', () => {
        expect(toDurationPayload(createView(0, false), 5000, false)?.visibleMs).toBe(0);
    });

    it('서버의 스키마를 통과한다', () => {
        const view = createView(0.5);
        expect(VisitPayloadSchema.safeParse(toOpenPayload(view, true)).success).toBe(true);
        expect(VisitPayloadSchema.safeParse(toDurationPayload(view, 1234.7, true)).success).toBe(
            true,
        );
    });

    it('입력을 받기 전에는 입력 표시를 넣지 않는다', () => {
        expect(toOpenPayload(createView(0), false)).not.toHaveProperty('hasInput');
        expect(toDurationPayload(createView(0), 1000, false)).not.toHaveProperty('hasInput');
    });

    it('입력을 받은 뒤에는 두 전송에 모두 입력 표시를 넣는다', () => {
        expect(toOpenPayload(createView(0), true)).toMatchObject({ hasInput: true });
        expect(toDurationPayload(createView(0), 1000, true)).toMatchObject({
            hasInput: true,
            visibleMs: 1000,
        });
    });
});

describe('머문 시간이 그대로일 때의 입력 표시', () => {
    it('합이 같아도 입력 표시를 아직 싣지 못했으면 한 번 보낸다. 30분 상한에 닿은 뒤의 첫 입력이다', () => {
        const view = createView(0);
        const capped = { ...view, clock: pauseClock(view.clock, MAX_MS), sentMs: MAX_MS };

        expect(toDurationPayload(capped, MAX_MS + 5000, false)).toBeNull();
        expect(toDurationPayload(capped, MAX_MS + 5000, true)).toMatchObject({
            visibleMs: MAX_MS,
            hasInput: true,
        });
    });

    it('입력 표시를 이미 실었으면 합이 같을 때 다시 보내지 않는다', () => {
        const view = createView(0);
        const sent = {
            ...view,
            clock: pauseClock(view.clock, 3000),
            sentMs: 3000,
            sentInput: true,
        };

        expect(toDurationPayload(sent, 8000, true)).toBeNull();
    });

    it('화면을 열 때 입력 표시를 실었으면 실은 것으로 기억한다', () => {
        expect(createView(0, true, true).sentInput).toBe(true);
        expect(createView(0).sentInput).toBe(false);
    });
});

describe('자동화 브라우저', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('navigator.webdriver 가 참이면 자동화 브라우저다', () => {
        vi.stubGlobal('navigator', { webdriver: true });
        expect(isAutomatedBrowser()).toBe(true);
    });

    it('거짓이면 자동화 브라우저가 아니다', () => {
        vi.stubGlobal('navigator', { webdriver: false });
        expect(isAutomatedBrowser()).toBe(false);
    });
});

describe('익명 ID 와 관리자 표시', () => {
    beforeEach(() => {
        window.localStorage.clear();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('첫 방문에는 익명 ID 를 만들어 저장한다', () => {
        const id = readVisitorId();
        expect(id).not.toBeNull();
        expect(window.localStorage.getItem(VISITOR_ID_STORAGE_KEY)).toBe(id);
        expect(
            VisitPayloadSchema.safeParse({ viewId: createId(), visitorId: id, path: '/' }).success,
        ).toBe(true);
    });

    it('그 뒤의 방문에는 같은 값을 읽는다', () => {
        window.localStorage.setItem(VISITOR_ID_STORAGE_KEY, VISITOR_ID);
        expect(readVisitorId()).toBe(VISITOR_ID);
    });

    it('모양이 틀린 값은 새로 만들어 바꾼다', () => {
        window.localStorage.setItem(VISITOR_ID_STORAGE_KEY, 'broken');
        const id = readVisitorId();
        expect(id).not.toBe('broken');
        expect(window.localStorage.getItem(VISITOR_ID_STORAGE_KEY)).toBe(id);
    });

    it('관리자 표시가 있으면 익명 ID 를 내지 않고 만들지도 않는다', () => {
        writeAdminMark();
        expect(window.localStorage.getItem(ADMIN_MARK_STORAGE_KEY)).not.toBeNull();
        expect(readVisitorId()).toBeNull();
        expect(window.localStorage.getItem(VISITOR_ID_STORAGE_KEY)).toBeNull();
    });

    it('관리자 표시는 익명 ID 가 이미 있어도 방문을 뺀다', () => {
        window.localStorage.setItem(VISITOR_ID_STORAGE_KEY, VISITOR_ID);
        writeAdminMark();
        expect(readVisitorId()).toBeNull();
    });

    it('hasAdminMark 는 표시를 남긴 뒤에만 참이다', () => {
        expect(hasAdminMark()).toBe(false);
        writeAdminMark();
        expect(hasAdminMark()).toBe(true);
    });

    it('localStorage 를 읽지 못하면 관리자 표시가 없는 것으로 본다', () => {
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new Error('denied');
        });
        expect(hasAdminMark()).toBe(false);
    });

    it('localStorage 를 읽지 못하면 익명 ID 를 내지 않는다', () => {
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new Error('denied');
        });
        expect(readVisitorId()).toBeNull();
    });

    it('localStorage 에 쓰지 못하면 익명 ID 를 내지 않는다', () => {
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('denied');
        });
        expect(readVisitorId()).toBeNull();
        expect(() => {
            writeAdminMark();
        }).not.toThrow();
    });
});

describe('sendVisit', () => {
    const payload = { viewId: VIEW_ID, visitorId: VISITOR_ID, path: '/project', visibleMs: 1200 };

    afterEach(() => {
        vi.unstubAllGlobals();
        Reflect.deleteProperty(navigator, 'sendBeacon');
    });

    function stubBeacon(sendBeacon: unknown) {
        Object.defineProperty(navigator, 'sendBeacon', { value: sendBeacon, configurable: true });
    }

    it('sendBeacon 으로 쌓는 라우트에 JSON 글을 보낸다', () => {
        const sendBeacon = vi.fn(() => true);
        const fetchMock = vi.fn();
        stubBeacon(sendBeacon);
        vi.stubGlobal('fetch', fetchMock);

        sendVisit(payload);

        expect(sendBeacon).toHaveBeenCalledWith(VISIT_API_ROUTE, JSON.stringify(payload));
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('sendBeacon 이 맡지 못하면 fetch 의 keepalive 로 보낸다', () => {
        const fetchMock = vi.fn(() => Promise.resolve(new Response(null)));
        stubBeacon(vi.fn(() => false));
        vi.stubGlobal('fetch', fetchMock);

        sendVisit(payload);

        expect(fetchMock).toHaveBeenCalledWith(VISIT_API_ROUTE, {
            method: 'POST',
            body: JSON.stringify(payload),
            keepalive: true,
        });
    });

    it('sendBeacon 이 없는 브라우저에서도 fetch 로 보낸다', () => {
        const fetchMock = vi.fn(() => Promise.resolve(new Response(null)));
        stubBeacon(undefined);
        vi.stubGlobal('fetch', fetchMock);

        sendVisit(payload);

        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('보내지 못해도 던지지 않는다', () => {
        stubBeacon(
            vi.fn(() => {
                throw new Error('blocked');
            }),
        );
        vi.stubGlobal(
            'fetch',
            vi.fn(() => Promise.reject(new Error('offline'))),
        );

        expect(() => {
            sendVisit(payload);
        }).not.toThrow();
    });
});
