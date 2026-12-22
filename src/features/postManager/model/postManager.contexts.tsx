'use client';

import { createContext } from 'react';

export interface PostRowChangeData {
    /** 바꾸는 중인 글의 id */
    pendingIds: ReadonlySet<string>;
    /** 글 1건을 바꾸는 중인지 적는다 */
    mark: (id: string, isPending: boolean) => void;
}

/**
 * 목록의 행마다 바꾸는 중인지. 공개 · 홈 노출 · 삭제가 다른 칸이라 이 값을 나눠 갖는다.
 * PostRowChangeProvider 가 넣고 usePostRowChange 가 읽는다
 */
export const PostRowChangeContext = createContext<PostRowChangeData | null>(null);
