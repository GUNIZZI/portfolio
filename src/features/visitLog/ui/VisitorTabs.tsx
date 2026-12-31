import Link from 'next/link';

import type { VisitorFilter } from '@/entities/visit/model/visit.constants';
import type { VisitorPageData } from '@/entities/visit/model/visit.types';
import { cn } from '@/shared/util/cn';

import { toListHref, VISIT_LOG_MESSAGE, VISITOR_TABS } from '../model/visitLog.constants';

interface OwnProps {
    /** 지금 고른 탭 */
    filter: VisitorFilter;
    /** 탭마다의 사용자 수. 목록을 불러오지 못했으면 null 이고 수를 적지 않는다 */
    counts: VisitorPageData['counts'] | null;
}

/**
 * 사용자 목록의 탭. 입력 있음 · 전체의 링크다. 고른 탭은 주소에 남아, 상태를 따로 두지 않는다.
 * 탭을 바꾸면 1페이지로 돌아간다. 지금 고른 값은 aria-current 로 알린다.
 * 수를 읽지 못한 탭은 이름만 적는다. 목록을 불러오지 못한 화면에서도 그려 다른 탭으로 갈 수 있게 한다.
 * 모양은 블로그 관리의 탭과 같다.(src/features/postManager/ui/StatusTabs.tsx)
 */
export default function VisitorTabs({ filter, counts }: OwnProps) {
    return (
        <nav
            aria-label={VISIT_LOG_MESSAGE.TABS_LABEL}
            className="flex w-fit gap-1 rounded-full border border-border p-1"
        >
            {VISITOR_TABS.map((tab) => {
                const isCurrent = tab.filter === filter;
                const count = counts?.[tab.filter] ?? null;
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
                        {tab.label}
                        {count === null ? null : <span className="ml-1">{count}</span>}
                    </Link>
                );
            })}
        </nav>
    );
}
