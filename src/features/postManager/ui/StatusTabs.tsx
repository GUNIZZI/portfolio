import Link from 'next/link';

import type { PostAdminPageData, PostStatusFilter } from '@/entities/post/model/post.types';
import { cn } from '@/shared/util/cn';

import { STATUS_TABS, toListHref } from '../model/postManager.constants';

interface OwnProps {
    /** 지금 고른 탭 */
    filter: PostStatusFilter;
    /** 탭마다의 건수 */
    counts: PostAdminPageData['counts'];
}

/**
 * 상태 탭. 전체 · 공개 · 숨김의 링크다. 고른 탭은 주소에 남아, 상태를 따로 두지 않는다.
 * 탭을 바꾸면 1페이지로 돌아간다. 지금 고른 값은 aria-current 로 알린다.
 * 모양은 방명록 관리의 탭과 같다.(src/features/guestbookManager/ui/StatusTabs.tsx)
 */
export default function StatusTabs({ filter, counts }: OwnProps) {
    return (
        <nav aria-label="상태" className="flex w-fit gap-1 rounded-full border border-border p-1">
            {STATUS_TABS.map((tab) => {
                const isCurrent = tab.filter === filter;
                return (
                    <Link
                        key={tab.filter}
                        href={toListHref(tab.filter)}
                        aria-current={isCurrent ? 'true' : undefined}
                        className={cn(
                            'rounded-full px-4 py-1 text-caption tabular-nums',
                            isCurrent
                                ? 'bg-state-selected font-semibold text-strong'
                                : 'text-muted-foreground hover:text-strong',
                        )}
                    >
                        {tab.label} <span className="ml-1">{counts[tab.filter]}</span>
                    </Link>
                );
            })}
        </nav>
    );
}
