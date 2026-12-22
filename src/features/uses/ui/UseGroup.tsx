import type { UseGroupData } from '@/entities/uses/model/uses.types';
import MarkerHeading from '@/shared/ui/markerHeading/MarkerHeading';

import { USE_GROUP_TITLE } from '../model/uses.constants';
import UseList from './UseList';

interface OwnProps {
    /** 묶음 1개. 페이지가 entity uses 에서 읽어 넘긴다 */
    group: UseGroupData;
}

/**
 * 도구 묶음 하나. 넓은 화면에서는 제목이 왼쪽 열, 항목 목록이 오른쪽 열이다.
 * 항목이 없으면 제목도 그리지 않는다
 */
export default function UseGroup({ group }: OwnProps) {
    if (group.items.length === 0) {
        return null;
    }

    return (
        <section
            id={group.key}
            // 열의 폭 260px 은 제작 과정의 섹션과 같은 값이다. 두 페이지의 배치를 맞춘다.
            // (src/features/colophon/ui/ColophonSection.tsx, 2026-12-22 사용자 결정)
            className="mx-auto mt-16 grid max-w-page scroll-mt-header gap-x-10 gap-y-6 px-gutter lg:grid-cols-[260px_minmax(0,1fr)]"
        >
            <MarkerHeading underline="primary">{USE_GROUP_TITLE[group.key]}</MarkerHeading>
            <UseList items={group.items} />
        </section>
    );
}
