import { act, render } from '@testing-library/react';

import { VISIT_API_ROUTE } from '@/entities/visit/model/visit.constants';
import type { VisitPayloadType } from '@/entities/visit/model/visit.schemas';

import { ADMIN_MARK_STORAGE_KEY, INPUT_EVENTS } from '../../model/visitTracker.constants';
import VisitCollector from '../VisitCollector';

const navigation = vi.hoisted(() => ({ pathname: '/' }));

vi.mock('next/navigation', () => ({ usePathname: () => navigation.pathname }));

type InputListener = (event: Pick<Event, 'isTrusted'>) => void;

/** 수집기가 window 에 건 입력 리스너. jsdom 이 만든 이벤트는 isTrusted 가 거짓이라 리스너를 직접 부른다 */
let inputListeners: Map<string, InputListener>;
let sendBeacon: ReturnType<typeof vi.fn<(url: string, body: string) => boolean>>;
/** 수집기가 리스너를 건 기록. 건 옵션을 본다 */
let addListenerSpy: ReturnType<typeof vi.spyOn<Window, 'addEventListener'>>;

function readSent(): VisitPayloadType[] {
    return sendBeacon.mock.calls.map(([, body]) => JSON.parse(body) as VisitPayloadType);
}

/** 브라우저가 만든 입력 1번 */
function input(type: (typeof INPUT_EVENTS)[number], isTrusted = true) {
    act(() => {
        inputListeners.get(type)?.({ isTrusted });
    });
}

/** 화면을 숨기거나 다시 보인다 */
function setVisibility(state: DocumentVisibilityState) {
    Object.defineProperty(document, 'visibilityState', { value: state, configurable: true });
    act(() => {
        document.dispatchEvent(new Event('visibilitychange'));
    });
}

function setPath(path: string) {
    navigation.pathname = path;
    window.history.replaceState(null, '', path);
}

beforeEach(() => {
    window.localStorage.clear();
    setPath('/');
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    Object.defineProperty(navigator, 'webdriver', { value: false, configurable: true });
    sendBeacon = vi.fn<(url: string, body: string) => boolean>(() => true);
    Object.defineProperty(navigator, 'sendBeacon', { value: sendBeacon, configurable: true });

    inputListeners = new Map();
    const inputTypes: readonly string[] = INPUT_EVENTS;
    const addEventListener = window.addEventListener.bind(window);
    const removeEventListener = window.removeEventListener.bind(window);
    addListenerSpy = vi.spyOn(window, 'addEventListener');
    addListenerSpy.mockImplementation((type, listener, options) => {
        if (inputTypes.includes(type) && typeof listener === 'function') {
            inputListeners.set(type, listener as InputListener);
            return;
        }
        addEventListener(type, listener, options);
    });
    vi.spyOn(window, 'removeEventListener').mockImplementation((type, listener, options) => {
        if (inputTypes.includes(type)) {
            // 브라우저처럼 등록할 때의 콜백과 capture 값이 같을 때만 지운다
            const isCapture = typeof options === 'boolean' ? options : options?.capture === true;
            if (inputListeners.get(type) === listener && isCapture) {
                inputListeners.delete(type);
            }
            return;
        }
        removeEventListener(type, listener, options);
    });
});

afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(navigator, 'sendBeacon');
    Reflect.deleteProperty(navigator, 'webdriver');
    Reflect.deleteProperty(document, 'visibilityState');
});

describe('사람의 입력을 받기 전', () => {
    it('화면을 열기만 해서는 아무것도 보내지 않는다', () => {
        render(<VisitCollector />);

        expect(sendBeacon).not.toHaveBeenCalled();
    });

    it('입력 없이 화면이 숨겨지거나 닫혀도 보내지 않는다', () => {
        const { unmount } = render(<VisitCollector />);

        setVisibility('hidden');
        setVisibility('visible');
        unmount();

        expect(sendBeacon).not.toHaveBeenCalled();
    });

    it('입력 없이 경로가 바뀌어도 앞 화면과 새 화면 모두 보내지 않는다', () => {
        const { rerender } = render(<VisitCollector />);

        setPath('/project');
        rerender(<VisitCollector />);

        expect(sendBeacon).not.toHaveBeenCalled();
    });

    it('스크립트가 만든 이벤트는 입력으로 보지 않는다', () => {
        render(<VisitCollector />);

        input('keydown', false);
        setVisibility('hidden');

        expect(sendBeacon).not.toHaveBeenCalled();
    });

    it('입력으로 보는 이벤트 5가지를 캡처 단계에서 듣는다', () => {
        render(<VisitCollector />);

        expect([...inputListeners.keys()].sort()).toEqual([...INPUT_EVENTS].sort());
        for (const type of INPUT_EVENTS) {
            expect(addListenerSpy).toHaveBeenCalledWith(type, expect.any(Function), {
                passive: true,
                capture: true,
            });
        }
    });
});

describe('사람의 입력을 받은 뒤', () => {
    it('처음 입력을 받으면 그 화면의 방문 기록 1건을 보낸다. 입력 표시를 싣는다', () => {
        render(<VisitCollector />);

        input('pointermove');

        expect(sendBeacon).toHaveBeenCalledTimes(1);
        expect(sendBeacon.mock.calls[0]?.[0]).toBe(VISIT_API_ROUTE);
        expect(readSent()[0]).toMatchObject({ path: '/', hasInput: true });
        expect(readSent()[0]).not.toHaveProperty('visibleMs');
    });

    it('한 번 받으면 더 듣지 않는다. 방문 기록을 다시 보내지 않는다', () => {
        render(<VisitCollector />);

        input('touchstart');

        expect(inputListeners.size).toBe(0);
        expect(sendBeacon).toHaveBeenCalledTimes(1);
    });

    it('화면이 숨겨지면 같은 방문 ID 로 머문 시간을 보낸다', () => {
        render(<VisitCollector />);

        input('wheel');
        setVisibility('hidden');

        const [opened, duration] = readSent();
        expect(sendBeacon).toHaveBeenCalledTimes(2);
        expect(duration).toMatchObject({ viewId: opened?.viewId, path: '/', hasInput: true });
        expect(duration?.visibleMs).toEqual(expect.any(Number));
    });

    it('경로가 바뀌면 앞 화면의 머문 시간을 보내고 새 화면은 열 때 바로 보낸다', () => {
        const { rerender } = render(<VisitCollector />);
        input('pointerdown');

        setPath('/project');
        rerender(<VisitCollector />);

        const [opened, duration, next] = readSent();
        expect(sendBeacon).toHaveBeenCalledTimes(3);
        expect(duration).toMatchObject({ viewId: opened?.viewId, path: '/' });
        expect(next).toMatchObject({ path: '/project', hasInput: true });
        expect(next?.viewId).not.toBe(opened?.viewId);
        expect(next).not.toHaveProperty('visibleMs');
    });

    it('숨겨진 동안 입력 없이 지난 화면도 돌아와 입력하면 보낸다', () => {
        render(<VisitCollector />);

        setVisibility('hidden');
        setVisibility('visible');
        input('keydown');

        expect(readSent()).toHaveLength(1);
        expect(readSent()[0]).toMatchObject({ path: '/', hasInput: true });
    });
});

describe('보내지 않는 브라우저', () => {
    it('자동화 브라우저는 입력을 받아도 보내지 않고 익명 ID 도 만들지 않는다', () => {
        Object.defineProperty(navigator, 'webdriver', { value: true, configurable: true });
        render(<VisitCollector />);

        input('pointermove');
        setVisibility('hidden');

        expect(sendBeacon).not.toHaveBeenCalled();
        expect(window.localStorage.length).toBe(0);
    });

    it('관리자 표시가 있는 브라우저는 입력을 받아도 보내지 않는다', () => {
        window.localStorage.setItem(ADMIN_MARK_STORAGE_KEY, '1');
        render(<VisitCollector />);

        input('pointermove');
        setVisibility('hidden');

        expect(sendBeacon).not.toHaveBeenCalled();
    });

    it('화면을 연 뒤에 관리자 표시가 생기면 입력을 받아도 보내지 않는다', () => {
        render(<VisitCollector />);
        window.localStorage.setItem(ADMIN_MARK_STORAGE_KEY, '1');

        input('pointermove');

        expect(sendBeacon).not.toHaveBeenCalled();
    });
});
