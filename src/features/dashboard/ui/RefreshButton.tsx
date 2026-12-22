'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { RotateCw } from 'lucide-react';

import { refreshAnalyticsAction } from '@/entities/analytics/actions/analytics.actions';
import type { AnalyticsPeriodDays } from '@/entities/analytics/model/analytics.constants';
import { ANALYTICS_REFRESH_STATUS } from '@/entities/analytics/model/analytics.types';
import { Button } from '@/shared/ui/button/button';
import { useToast } from '@/shared/ui/toast/ToastProvider';

import { DASHBOARD_MESSAGE } from '../model/dashboard.constants';

interface OwnProps {
    /** 지금 고른 기간. 이 기간의 값만 다시 받는다 */
    days: AnalyticsPeriodDays;
}

/**
 * 새로 고침을 누르면 GA 에서 데이터를 다시 불러온다. 요청이 끝날 때까지 추가 클릭은 무시한다.
 * 요청이 실패하면 기존 캐시를 유지한다. 결과는 토스트(role="status")로 알린다.
 * (docs/plan/admin/dashboard/README.md 「갱신」 · 「받지 못했을 때」)
 */
export default function RefreshButton({ days }: OwnProps) {
    const [isPending, startTransition] = useTransition();
    const router = useRouter();
    const toast = useToast();

    function hndlRefresh() {
        startTransition(async () => {
            const status = await refreshAnalyticsAction(days);
            if (status === ANALYTICS_REFRESH_STATUS.FAILED) {
                toast.error(DASHBOARD_MESSAGE.REFRESH_FAILED_TITLE, {
                    description: DASHBOARD_MESSAGE.REFRESH_FAILED_DESCRIPTION,
                });
                return;
            }
            toast.success(DASHBOARD_MESSAGE.REFRESHED);
            router.refresh();
        });
    }

    return (
        <Button
            variant="outline"
            size="xs"
            icon={<RotateCw aria-hidden="true" />}
            isLoading={isPending}
            className="items-center"
            onClick={hndlRefresh}
        >
            새로 고침
        </Button>
    );
}
