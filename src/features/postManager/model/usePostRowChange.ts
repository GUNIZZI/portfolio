'use client';

import { use, useTransition } from 'react';

import { PostRowChangeContext } from './postManager.contexts';

/**
 * 글 1건을 바꾸는 동작. 같은 행의 다른 칸에도 바꾸는 중임을 알린다
 * @param id - 바꿀 글의 id
 * @returns isPending - 이 행을 바꾸는 중인가. startRowChange - 바꾸기를 시작한다
 */
export function usePostRowChange(id: string) {
    const context = use(PostRowChangeContext);
    if (!context) {
        throw new Error('행의 칸은 PostRowChangeProvider 안에서만 쓴다');
    }
    const [isPending, startTransition] = useTransition();

    /** 바꾸기를 전환으로 실행한다. 첫 await 앞에서 낙관적 값을 적을 수 있다 */
    function startRowChange(change: () => Promise<void>) {
        context?.mark(id, true);
        startTransition(async () => {
            try {
                await change();
            } finally {
                context?.mark(id, false);
            }
        });
    }

    return { isPending: isPending || context.pendingIds.has(id), startRowChange };
}
