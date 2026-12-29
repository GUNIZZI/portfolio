'use client';

import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

import Loader from '@/shared/ui/loader/Loader';
import { getAdminVersion } from '@/shared/util/adminFreshness';

/** 다시 읽은 내용을 기다리는 시간(ms). 넘으면 로더를 거둔다 */
const REFRESH_WAIT_MS = 8000;

interface OwnProps {
    children: ReactNode;
}

/**
 * 뒤로 가기 · 앞으로 가기로 돌아온 화면을, 그사이 관리 화면이 바꾼 것이 있을 때만 다시 읽는다.
 * 다시 읽는 동안에는 예전 내용 대신 로더를 그린다. 바뀐 것이 없으면 서버를 부르지 않는다.
 */
function ReturnBoundary({ children }: OwnProps) {
    const router = useRouter();
    const [isStale, setIsStale] = useState(false);
    /** 이 화면의 내용이 반영한 횟수. 떠날 때와 새 내용을 받았을 때 적는다 */
    const seenRef = useRef(getAdminVersion());
    /** 다시 읽는 중인 횟수. 새 내용을 받으면 비운다 */
    const requestedRef = useRef<number | null>(null);
    /** 마지막으로 그린 내용. 서버가 다시 읽어 주면 다른 것으로 바뀐다 */
    const childrenRef = useRef(children);

    // 새 내용을 받았다. 그리기 전에 로더를 거둬 새 내용만 보이게 한다.
    // 화면이 숨겨진 사이에 받았으면 다시 보일 때 여기서 알아챈다. 그래서 아래의 효과보다 먼저 둔다
    useLayoutEffect(() => {
        if (childrenRef.current === children) {
            return;
        }
        childrenRef.current = children;
        if (requestedRef.current !== null) {
            seenRef.current = requestedRef.current;
            requestedRef.current = null;
            setIsStale(false);
        }
    }, [children]);

    // Next 는 떠난 화면을 없애지 않고 숨긴다. 숨길 때 정리 함수가, 다시 보일 때 이 효과가 돈다.
    // 그리기 전에 견줘야 예전 내용이 잠깐 보이지 않는다.(node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md)
    useLayoutEffect(() => {
        const current = getAdminVersion();
        // 다시 읽는 중에 떠났다가 돌아왔으면 응답이 버려졌을 수 있다. 다시 읽는다
        const isFresh = requestedRef.current === null && seenRef.current === current;
        if (isFresh) {
            return () => {
                // 보이는 동안 바꾼 것은 화면이 스스로 다시 읽었다. 떠나는 때까지를 본 것으로 적는다
                if (requestedRef.current === null) {
                    seenRef.current = getAdminVersion();
                }
            };
        }
        requestedRef.current = current;
        setIsStale(true);
        router.refresh();
        // 응답이 끝내 오지 않으면 예전 내용이라도 보여 준다. 다음에 돌아올 때 다시 읽는다
        const timer = setTimeout(() => {
            setIsStale(false);
        }, REFRESH_WAIT_MS);
        return () => {
            clearTimeout(timer);
        };
    }, [router]);

    return (
        <>
            {isStale ? (
                <div role="status" aria-busy="true" className="flex justify-center py-24">
                    <span className="sr-only">불러오는 중</span>
                    <Loader />
                </div>
            ) : null}
            {/* 화면의 상태를 잃지 않게 없애지 않고 숨긴다 */}
            <div className={isStale ? 'hidden' : 'contents'}>{children}</div>
        </>
    );
}

/**
 * 관리 화면의 목록 페이지를 감싼다. 뒤로 가기로 돌아왔을 때 그사이 바꾼 것이 있으면 다시 읽는다.
 * 입력 폼이 있는 수정 화면에는 쓰지 않는다. 다시 읽은 값이 적던 내용에 닿지 않게 한다.(2026-12-29 사용자 결정)
 * 링크를 눌러 새로 들어오면 Next 가 이미 새로 읽는다. 그때는 `bfcacheId` 가 바뀌어 처음부터 다시 그린다.
 */
export default function RefreshOnReturn({ children }: OwnProps) {
    const { bfcacheId } = useRouter();
    return <ReturnBoundary key={bfcacheId}>{children}</ReturnBoundary>;
}
