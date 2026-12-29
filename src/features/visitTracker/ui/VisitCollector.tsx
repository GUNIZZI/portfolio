'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

import type { VisitView } from '../model/visitTracker.types';
import {
    createId,
    createVisitView,
    hasAdminMark,
    isVisitPath,
    pauseClock,
    readVisitDevice,
    readVisitorId,
    resumeClock,
    sendVisit,
    toDurationPayload,
    toOpenPayload,
} from '../model/visitTracker.utils';

/** 화면이 보이는가. 다른 탭으로 갔거나 창을 내렸으면 거짓이다 */
function isPageVisible(): boolean {
    return document.visibilityState === 'visible';
}

/**
 * 지금 화면의 방문 기록을 만들어 서버로 보낸다
 * @returns 쌓지 않는 브라우저나 경로면 null
 */
function openVisit(): VisitView | null {
    // 쿼리와 해시는 보내지 않는다
    const path = window.location.pathname;
    if (!isVisitPath(path)) {
        return null;
    }
    const visitorId = readVisitorId();
    const viewId = visitorId === null ? null : createId();
    if (visitorId === null || viewId === null) {
        return null;
    }
    const view = createVisitView(
        { viewId, visitorId, device: readVisitDevice() },
        path,
        performance.now(),
        isPageVisible(),
    );
    sendVisit(toOpenPayload(view));
    return view;
}

/**
 * 공개 화면의 방문을 모으는 수집기. 화면에 아무것도 그리지 않는다.
 * 화면을 열 때 방문 기록 1건을 보내고, 숨겨질 때마다 그때까지 보인 시간의 합을 보낸다.
 * 레이아웃에 있어 페이지를 옮겨도 남는다. 경로가 바뀌면 앞 화면의 합을 보내고 새 방문 기록을 보낸다.
 * 쿼리나 해시만 바뀌면 경로가 그대로라 이어서 센다.
 * (docs/plan/admin/logs/README.md 「전송」 · 「머문 시간」, userflow.md 2 · 3절)
 */
export default function VisitCollector() {
    const pathname = usePathname();

    useEffect(() => {
        let view = openVisit();

        /** 세기를 멈추고 그때까지의 합을 보낸다. 마지막으로 보낸 합과 같으면 보내지 않는다 */
        function sendDuration() {
            if (view === null) {
                return;
            }
            // 화면을 연 뒤에 다른 탭에서 관리자로 로그인했다. 이 방문은 더 보내지 않는다
            if (hasAdminMark()) {
                view = null;
                return;
            }
            const now = performance.now();
            view = { ...view, clock: pauseClock(view.clock, now) };
            const payload = toDurationPayload(view, now);
            if (payload?.visibleMs !== undefined) {
                sendVisit(payload);
                view = { ...view, sentMs: payload.visibleMs };
            }
        }

        function hndlVisibilityChange() {
            if (!isPageVisible()) {
                sendDuration();
                return;
            }
            if (view !== null) {
                view = { ...view, clock: resumeClock(view.clock, performance.now()) };
            }
        }

        function hndlPageShow(event: PageTransitionEvent) {
            // 뒤로 가기로 브라우저가 간직해 둔 화면을 그대로 다시 보여 줬다. 새 방문으로 센다.
            // 앞 방문의 합은 화면이 숨겨질 때 이미 보냈다
            if (event.persisted) {
                view = openVisit();
            }
        }

        document.addEventListener('visibilitychange', hndlVisibilityChange);
        // 화면을 떠날 때 visibilitychange 를 내지 않는 브라우저가 있다. 이미 보냈으면 다시 보내지 않는다
        window.addEventListener('pagehide', sendDuration);
        window.addEventListener('pageshow', hndlPageShow);
        return () => {
            document.removeEventListener('visibilitychange', hndlVisibilityChange);
            window.removeEventListener('pagehide', sendDuration);
            window.removeEventListener('pageshow', hndlPageShow);
            // 경로가 바뀌었거나 Next 가 이 레이아웃을 숨겼다. 앞 화면의 합을 보낸다
            sendDuration();
        };
        // 경로가 바뀔 때마다 새 방문 기록을 연다. 값은 location 에서 읽고 pathname 은 바뀐 것을 아는 데만 쓴다
    }, [pathname]);

    return null;
}
