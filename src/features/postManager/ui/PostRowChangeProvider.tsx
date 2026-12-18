'use client';

import { type ReactNode, useState } from 'react';

import { PostRowChangeContext } from '../model/postManager.contexts';

interface OwnProps {
    children: ReactNode;
}

/**
 * 목록의 행마다 바꾸는 중인지를 나눠 갖는다. 한 칸을 바꾸는 동안 같은 행의 다른 칸도 누를 수 없게 한다.
 * (docs/plan/admin/posts/README.md 「홈 노출」)
 */
export default function PostRowChangeProvider({ children }: OwnProps) {
    const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(() => new Set());

    function mark(id: string, isPending: boolean) {
        setPendingIds((previous) => {
            const next = new Set(previous);
            if (isPending) {
                next.add(id);
            } else {
                next.delete(id);
            }
            return next;
        });
    }

    return <PostRowChangeContext value={{ pendingIds, mark }}>{children}</PostRowChangeContext>;
}
