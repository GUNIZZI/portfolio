import {
    VISIT_API_ROUTE,
    VISIT_DEVICE,
    VISIT_EXCLUDED_PATHS,
    VISIT_LIMIT,
    type VisitDevice,
} from '@/entities/visit/model/visit.constants';
import type { VisitPayloadType } from '@/entities/visit/model/visit.schemas';

import {
    ADMIN_MARK_STORAGE_KEY,
    ADMIN_MARK_VALUE,
    VISITOR_ID_PATTERN,
    VISITOR_ID_STORAGE_KEY,
} from './visitTracker.constants';
import type { VisibleClock, VisitView } from './visitTracker.types';

/**
 * 보인 시간을 세는 시계를 만든다
 * @param now - 지금 시각(ms)
 * @param isVisible - 화면이 보이는가. 보이지 않으면 멈춘 채로 만든다
 */
export function createClock(now: number, isVisible: boolean): VisibleClock {
    return { totalMs: 0, startedAt: isVisible ? now : null };
}

/**
 * 화면이 숨겨졌을 때 세기를 멈춘다. 그때까지 보인 시간을 합에 넣는다. 합은 30분을 넘지 않는다
 * @param clock - 지금의 시계. 이미 멈춰 있으면 그대로 낸다
 * @param now - 지금 시각(ms)
 */
export function pauseClock(clock: VisibleClock, now: number): VisibleClock {
    if (clock.startedAt === null) {
        return clock;
    }
    return { totalMs: toVisibleMs(clock, now), startedAt: null };
}

/**
 * 화면이 다시 보였을 때 이어서 센다
 * @param clock - 지금의 시계. 이미 세고 있으면 그대로 낸다
 * @param now - 지금 시각(ms)
 */
export function resumeClock(clock: VisibleClock, now: number): VisibleClock {
    if (clock.startedAt !== null) {
        return clock;
    }
    return { totalMs: clock.totalMs, startedAt: now };
}

/**
 * 그때까지 보인 시간의 합을 읽는다. 서버가 정수만 받아 반올림한다
 * @param clock - 지금의 시계
 * @param now - 지금 시각(ms)
 * @returns 0 이상 30분 이하의 정수(ms). 30분을 넘으면 30분에서 멈춘 값이다
 */
export function toVisibleMs(clock: VisibleClock, now: number): number {
    // 시각이 거꾸로 간 값을 받아도 합이 줄지 않게 한다
    const running = clock.startedAt === null ? 0 : Math.max(0, now - clock.startedAt);
    return Math.min(Math.round(clock.totalMs + running), VISIT_LIMIT.VISIBLE_MAX_MS);
}

/**
 * 쌓는 경로인지 본다. 서버가 버릴 경로는 보내지 않는다.
 * 기준은 entity `visit` 의 스키마와 같다.(src/entities/visit/model/visit.schemas.ts 의 `VisitPathSchema`)
 * @param path - 경로(`location.pathname`)
 */
export function isVisitPath(path: string): boolean {
    if (!path.startsWith('/') || path.length > VISIT_LIMIT.PATH_MAX || /[?#]/.test(path)) {
        return false;
    }
    return !VISIT_EXCLUDED_PATHS.some(
        (excluded) => path === excluded || path.startsWith(`${excluded}/`),
    );
}

/**
 * 사용자 에이전트로 모바일인지 데스크톱인지 가린다. `Mobi` 가 들어 있는지만 본다.
 * 태블릿은 사용자 에이전트에 `Mobi` 를 넣지 않는 것이 많아 데스크톱으로 가린다.
 * (2026-12-29 사용자 결정)
 * @param userAgent - 브라우저의 사용자 에이전트. 이 함수 밖으로 내보내지 않는다
 */
export function toVisitDevice(userAgent: string): VisitDevice {
    return userAgent.includes('Mobi') ? VISIT_DEVICE.MOBILE : VISIT_DEVICE.DESKTOP;
}

/**
 * 이 브라우저가 모바일인지 데스크톱인지 읽는다. 브라우저에서만 부른다.
 * 사용자 에이전트를 읽는 곳은 여기 하나다. 서버에는 판정한 한 단어만 보낸다
 */
export function readVisitDevice(): VisitDevice {
    return toVisitDevice(navigator.userAgent);
}

/**
 * 방문 기록 1건을 만든다
 * @param source - 방문 ID 와 익명 ID, 기기
 * @param path - 본 화면의 경로
 * @param now - 지금 시각(ms)
 * @param isVisible - 화면이 보이는가. 뒤에 있는 탭에서 열렸으면 거짓이다
 * @param hasInput - 화면을 열 때의 전송에 입력 표시를 싣는가. 앞 화면에서 입력을 받았으면 참이다
 */
export function createVisitView(
    source: Pick<VisitView, 'viewId' | 'visitorId' | 'device'>,
    path: string,
    now: number,
    isVisible: boolean,
    hasInput: boolean,
): VisitView {
    return {
        ...source,
        path,
        clock: createClock(now, isVisible),
        sentMs: null,
        sentInput: hasInput,
    };
}

/**
 * 화면을 열 때 보내는 값. 머문 시간을 넣지 않는다
 * @param view - 방문 기록
 * @param hasInput - 사람의 입력을 받은 적이 있는가. 참일 때만 입력 표시를 싣는다
 */
export function toOpenPayload(view: VisitView, hasInput: boolean): VisitPayloadType {
    return {
        viewId: view.viewId,
        visitorId: view.visitorId,
        path: view.path,
        device: view.device,
        ...(hasInput ? { hasInput: true } : {}),
    };
}

/**
 * 화면이 숨겨지거나 경로가 바뀔 때 보내는 값. 그때까지의 머문 시간 합을 넣는다.
 * 방문 기록을 만드는 데 필요한 값도 함께 넣는다. 이 요청이 먼저 닿으면 서버가 이 값으로 방문 기록을 만든다
 * @param view - 방문 기록
 * @param now - 지금 시각(ms)
 * @param hasInput - 사람의 입력을 받은 적이 있는가. 참일 때만 입력 표시를 싣는다
 * @returns 마지막으로 보낸 합과 같으면 null. 다시 보내지 않는다. 입력 표시를 아직 싣지 못했으면 합이 같아도 낸다
 */
export function toDurationPayload(
    view: VisitView,
    now: number,
    hasInput: boolean,
): VisitPayloadType | null {
    const visibleMs = toVisibleMs(view.clock, now);
    // 머문 시간이 30분 상한에 닿은 뒤에 처음 입력하면 합이 그대로다. 그때도 표시를 한 번은 보낸다
    const isInputPending = hasInput && !view.sentInput;
    if (visibleMs === view.sentMs && !isInputPending) {
        return null;
    }
    return { ...toOpenPayload(view, hasInput), visibleMs };
}

/**
 * 자동화 도구가 조종하는 브라우저인지 본다. 브라우저에서만 부른다.
 * `navigator.webdriver` 만 본다. 이 값을 숨긴 로봇은 걸러지지 않는다.
 * (docs/plan/admin/logs/README.md 「수집」)
 */
export function isAutomatedBrowser(): boolean {
    return navigator.webdriver;
}

/**
 * 익명 ID 를 읽는다. 없으면 만들어 저장한다. 브라우저에서만 부른다.
 * 순서는 localStorage 를 쓸 수 있는가, 관리자 표시가 있는가, 익명 ID 가 있는가다.(docs/plan/admin/logs/userflow.md 2절)
 * @returns 쌓지 않는 브라우저면 null. localStorage 를 쓸 수 없거나, 관리자 표시가 있거나, 무작위 값을 만들 수 없을 때다
 */
export function readVisitorId(): string | null {
    try {
        const storage = window.localStorage;
        if (storage.getItem(ADMIN_MARK_STORAGE_KEY) !== null) {
            return null;
        }
        const saved = storage.getItem(VISITOR_ID_STORAGE_KEY);
        if (saved !== null && VISITOR_ID_PATTERN.test(saved)) {
            return saved;
        }
        // 값이 없거나 모양이 틀렸다. 틀린 값을 그대로 두면 서버가 계속 버린다
        const id = createId();
        if (id === null) {
            return null;
        }
        storage.setItem(VISITOR_ID_STORAGE_KEY, id);
        return id;
    } catch {
        return null;
    }
}

/**
 * 이 브라우저에 관리자 표시가 있는가. 브라우저에서만 부른다.
 * 공개 화면을 열어 둔 채 다른 탭에서 관리자로 로그인하면 표시가 그 뒤에 생긴다
 * @returns localStorage 를 읽지 못하면 false
 */
export function hasAdminMark(): boolean {
    try {
        return window.localStorage.getItem(ADMIN_MARK_STORAGE_KEY) !== null;
    } catch {
        return false;
    }
}

/**
 * 방문 ID 와 익명 ID 로 쓸 무작위 값을 만든다
 * @returns 브라우저에 `crypto.randomUUID` 가 없으면 null. https 가 아닌 곳과 오래된 브라우저다
 */
export function createId(): string | null {
    if (typeof crypto === 'undefined' || typeof crypto.randomUUID !== 'function') {
        return null;
    }
    return crypto.randomUUID();
}

/**
 * 이 브라우저에 관리자 표시를 남긴다. 남기지 못해도 알리지 않는다.
 * localStorage 를 쓸 수 없는 브라우저는 익명 ID 도 두지 못해 방문이 쌓이지 않는다
 */
export function writeAdminMark(): void {
    try {
        window.localStorage.setItem(ADMIN_MARK_STORAGE_KEY, ADMIN_MARK_VALUE);
    } catch {
        // 남기지 못했다. 세션 쿠키가 있는 동안에는 서버가 뺀다
    }
}

/**
 * 방문 기록 1건을 쌓는 라우트로 보낸다. 응답을 읽지 않고, 보내지 못해도 알리지 않고 다시 보내지 않는다.
 * `sendBeacon` 으로 보낸다. 화면이 숨겨지거나 닫히는 중에도 브라우저가 맡아 보낸다.
 * 브라우저에 없거나 맡지 못하면 `fetch` 의 `keepalive` 로 보낸다.
 * 본문은 글이다. 라우트가 Content-Type 을 보지 않고 글로 읽는다.(src/app/api/visits/route.ts)
 * @param payload - 보낼 값
 */
export function sendVisit(payload: VisitPayloadType): void {
    const body = JSON.stringify(payload);
    try {
        if (
            typeof navigator.sendBeacon === 'function' &&
            navigator.sendBeacon(VISIT_API_ROUTE, body)
        ) {
            return;
        }
        void fetch(VISIT_API_ROUTE, { method: 'POST', body, keepalive: true }).catch(() => {
            // 보내지 못했다. 방문자의 화면에 알리지 않는다
        });
    } catch {
        // 광고 차단 도구가 막았을 때도 여기로 온다
    }
}
