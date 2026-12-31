'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

import { INPUT_EVENTS } from '../model/visitTracker.constants';
import type { VisitView } from '../model/visitTracker.types';
import {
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
} from '../model/visitTracker.utils';

/** 화면이 보이는가. 다른 탭으로 갔거나 창을 내렸으면 거짓이다 */
function isPageVisible(): boolean {
    return document.visibilityState === 'visible';
}

/**
 * 지금 화면의 방문 기록을 만든다. 사람의 입력을 이미 받았으면 서버로 보낸다.
 * 받기 전이면 만들어 두기만 한다. 보인 시간은 이때부터 센다
 * @param hasInput - 사람의 입력을 받은 적이 있는가. 경로가 바뀐 뒤에 여는 화면에서는 참일 수 있다
 * @returns 쌓지 않는 브라우저나 경로면 null
 */
function openVisit(hasInput: boolean): VisitView | null {
    // 자동화 브라우저의 방문은 보내지 않는다. 익명 ID 도 만들지 않는다
    if (isAutomatedBrowser()) {
        return null;
    }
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
        hasInput,
    );
    if (hasInput) {
        sendVisit(toOpenPayload(view));
    }
    return view;
}

/**
 * 공개 화면의 방문을 모으는 수집기. 화면에 아무것도 그리지 않는다.
 * 사람의 입력을 한 번이라도 받기 전에는 아무것도 보내지 않는다. 화면만 열고 떠나는 로봇의 방문을 쌓지 않는다.
 * 입력을 처음 받으면 그 화면의 방문 기록 1건을 보내고, 그 뒤로는 화면을 열 때 보낸다.
 * 숨겨질 때마다 그때까지 보인 시간의 합을 보낸다.
 * 레이아웃에 있어 페이지를 옮겨도 남는다. 경로가 바뀌면 앞 화면의 합을 보내고 새 방문 기록을 보낸다.
 * 쿼리나 해시만 바뀌면 경로가 그대로라 이어서 센다.
 * (docs/plan/admin/logs/README.md 「전송」 · 「머문 시간」 · 「입력 표시」, userflow.md 2 · 3절)
 */
export default function VisitCollector() {
    const pathname = usePathname();
    // 사람의 입력을 받은 적이 있는가. 경로가 바뀌어도 남는다. 화면을 그리는 데 쓰지 않아 ref 에 둔다
    const hasInputRef = useRef(false);
    // 지금 화면의 방문 기록. 입력을 듣는 쪽과 머문 시간을 보내는 쪽이 함께 읽는다
    const viewRef = useRef<VisitView | null>(null);

    useEffect(() => {
        if (hasInputRef.current) {
            return;
        }
        function removeListeners() {
            for (const type of INPUT_EVENTS) {
                window.removeEventListener(type, hndlInput, { capture: true });
            }
        }
        function hndlInput(event: Event) {
            // 스크립트가 만든 이벤트는 세지 않는다
            if (!event.isTrusted) {
                return;
            }
            hasInputRef.current = true;
            // 한 번 받으면 더 듣지 않는다
            removeListeners();
            // 만들어 두기만 한 지금 화면의 방문 기록을 이제 보낸다
            const view = viewRef.current;
            if (view !== null && !view.isOpened && !hasAdminMark()) {
                sendVisit(toOpenPayload(view));
                viewRef.current = { ...view, isOpened: true };
            }
        }
        for (const type of INPUT_EVENTS) {
            // 화면의 스크롤을 막지 않게 passive 로 건다.
            // 하위 요소가 전파를 멈춰도 받게 캡처 단계에서 듣는다
            window.addEventListener(type, hndlInput, { passive: true, capture: true });
        }
        return removeListeners;
    }, []);

    useEffect(() => {
        viewRef.current = openVisit(hasInputRef.current);

        /** 세기를 멈추고 그때까지의 합을 보낸다. 마지막으로 보낸 합과 같으면 보내지 않는다 */
        function sendDuration() {
            const view = viewRef.current;
            if (view === null) {
                return;
            }
            // 화면을 연 뒤에 다른 탭에서 관리자로 로그인했다. 이 방문은 더 보내지 않는다
            if (hasAdminMark()) {
                viewRef.current = null;
                return;
            }
            const now = performance.now();
            const paused = { ...view, clock: pauseClock(view.clock, now) };
            viewRef.current = paused;
            // 사람의 입력을 받기 전에는 보내지 않는다. 세기만 멈춘다
            if (!hasInputRef.current) {
                return;
            }
            const payload = toDurationPayload(paused, now);
            if (payload?.visibleMs !== undefined) {
                sendVisit(payload);
                // 머문 시간의 전송에도 방문 기록을 만드는 값이 함께 간다
                viewRef.current = { ...paused, sentMs: payload.visibleMs, isOpened: true };
            }
        }

        function hndlVisibilityChange() {
            if (!isPageVisible()) {
                sendDuration();
                return;
            }
            const view = viewRef.current;
            if (view !== null) {
                viewRef.current = { ...view, clock: resumeClock(view.clock, performance.now()) };
            }
        }

        function hndlPageShow(event: PageTransitionEvent) {
            // 뒤로 가기로 브라우저가 간직해 둔 화면을 그대로 다시 보여 줬다. 새 방문으로 센다.
            // 앞 방문의 합은 화면이 숨겨질 때 이미 보냈다
            if (event.persisted) {
                viewRef.current = openVisit(hasInputRef.current);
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
