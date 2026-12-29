import { Suspense } from 'react';

import { isVisitCollected } from '@/entities/visit/services/visit.services';

import VisitCollector from './VisitCollector';

/**
 * 공개 화면의 방문을 모으는 수집기를 놓는다. 공개 화면의 레이아웃에만 둔다. 관리 화면에는 두지 않는다.
 * 운영 배포가 아니면 아무것도 그리지 않는다. 개발 서버와 미리보기 배포의 방문은 보내지 않는다.
 * (docs/plan/admin/logs/README.md 「수집」)
 */
export default function VisitTracker() {
    if (!isVisitCollected()) {
        return null;
    }
    return (
        // 수집기가 주소를 읽는다. 미리 그려 두지 않은 상세의 틀을 만들 때 빌드가 막히지 않게 Suspense 안에 둔다
        <Suspense fallback={null}>
            <VisitCollector />
        </Suspense>
    );
}
