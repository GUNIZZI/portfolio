import {
    LIKED_POST_PROBE_KEY,
    LIKED_POST_STORAGE_KEY,
    SHARE_ENDPOINT,
} from './postDetail.constants';

/**
 * X 의 글쓰기 화면 주소를 만든다. 제목과 주소는 인코딩해 넘긴다
 * @param url - 공유하는 글의 주소
 * @param title - 글의 제목. 글쓰기 칸에 미리 적힌다
 */
export function toXShareUrl(url: string, title: string): string {
    return `${SHARE_ENDPOINT.X}?${new URLSearchParams({ text: title, url }).toString()}`;
}

/**
 * 페이스북의 공유 화면 주소를 만든다. 주소는 인코딩해 넘긴다
 * @param url - 공유하는 글의 주소
 */
export function toFacebookShareUrl(url: string): string {
    return `${SHARE_ENDPOINT.FACEBOOK}?${new URLSearchParams({ u: url }).toString()}`;
}

/**
 * 저장한 값에서 누른 글의 id 목록을 읽는다
 * @param raw - localStorage 에 둔 값. 없으면 null
 * @returns 모양이 맞지 않으면 빈 목록
 */
export function toLikedIdList(raw: string | null): string[] {
    if (!raw) return [];
    try {
        const value: unknown = JSON.parse(raw);
        return Array.isArray(value)
            ? value.filter((item): item is string => typeof item === 'string')
            : [];
    } catch {
        return [];
    }
}

/**
 * 누른 글의 id 목록에 글 1건을 넣거나 뺀다
 * @param list - 지금의 목록
 * @param id - 글의 id
 * @param isLiked - 넣으면 참, 빼면 거짓
 */
export function setLikedId(list: string[], id: string, isLiked: boolean): string[] {
    const rest = list.filter((item) => item !== id);
    return isLiked ? [...rest, id] : rest;
}

/** localStorage 를 읽고 쓸 수 있는가. 한 번 확인한 값을 둔다. 쓰다가 실패하면 거짓으로 바꾼다 */
let isStorageUsable: boolean | null = null;

/** 같은 탭에서 누른 표시가 바뀐 것을 듣는 곳. storage 이벤트는 다른 탭에만 온다 */
const listeners = new Set<() => void>();

function notify() {
    listeners.forEach((listener) => {
        listener();
    });
}

/** 읽기와 쓰기가 모두 되는지 확인한다. 표시를 남기지 못하면 다음 방문에서 취소할 수 없다 */
function checkStorage(): boolean {
    if (isStorageUsable === null) {
        try {
            window.localStorage.setItem(LIKED_POST_PROBE_KEY, '1');
            window.localStorage.removeItem(LIKED_POST_PROBE_KEY);
            isStorageUsable = true;
        } catch {
            isStorageUsable = false;
        }
    }
    return isStorageUsable;
}

/**
 * 누른 표시가 바뀌는 것을 듣는다. useSyncExternalStore 의 subscribe 다.
 * 다른 탭에서 바꾼 것도 듣는다
 */
export function subscribeLikedPost(listener: () => void): () => void {
    function hndlStorage(event: StorageEvent) {
        // key 가 null 이면 저장소를 통째로 비운 것이다
        if (event.key === null || event.key === LIKED_POST_STORAGE_KEY) {
            listener();
        }
    }

    listeners.add(listener);
    window.addEventListener('storage', hndlStorage);
    return () => {
        listeners.delete(listener);
        window.removeEventListener('storage', hndlStorage);
    };
}

/**
 * 누른 표시의 지금 값을 읽는다. 브라우저에서만 부른다
 * @returns localStorage 에 둔 값. 아직 없으면 빈 문자열. 저장소를 쓸 수 없으면 null
 */
export function readLikedPost(): string | null {
    if (!checkStorage()) return null;
    try {
        return window.localStorage.getItem(LIKED_POST_STORAGE_KEY) ?? '';
    } catch {
        return null;
    }
}

/**
 * 글 1건의 누른 표시를 남기거나 지운다. 쓰기 직전에 목록을 다시 읽어 다른 탭이 바꾼 것을 지우지 않는다
 * @param id - 글의 id
 * @param isLiked - 남기면 참, 지우면 거짓
 * @returns 썼으면 참. 쓰지 못했으면 그 뒤로 저장소를 쓸 수 없는 것으로 본다
 */
export function writeLikedPost(id: string, isLiked: boolean): boolean {
    let isWritten: boolean;
    try {
        const list = toLikedIdList(window.localStorage.getItem(LIKED_POST_STORAGE_KEY));
        window.localStorage.setItem(
            LIKED_POST_STORAGE_KEY,
            JSON.stringify(setLikedId(list, id, isLiked)),
        );
        isWritten = true;
    } catch {
        isStorageUsable = false;
        isWritten = false;
    }
    notify();
    return isWritten;
}
