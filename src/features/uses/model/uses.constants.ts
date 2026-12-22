/**
 * 「사용 도구」 페이지에서 코드가 갖는 값. 화면의 제목과 섹션의 제목 · id 다.
 * 한 줄 소개와 도구 목록은 entity uses 가 갖는다.(src/entities/uses/README.md)
 * 구성은 docs/plan/uses/README.md 「구성」 을 따른다.
 */

import { USE_GROUP_KEY, type UseGroupKey } from '@/entities/uses/model/uses.constants';

/** 화면의 제목. 제목의 폰트가 영문 폰트라 영문으로 적는다 */
export const USES_TITLE = 'WHAT I USE';

/** 섹션의 id. 값을 entity 의 묶음 이름에서 가져와 둘이 어긋나지 않게 한다 */
export const USE_SECTION_ID = {
    GEAR: USE_GROUP_KEY.GEAR,
    APPS: USE_GROUP_KEY.APPS,
    AI: USE_GROUP_KEY.AI,
    INFRA: USE_GROUP_KEY.INFRA,
} as const;

/** 묶음의 제목 */
export const USE_GROUP_TITLE = {
    gear: 'GEAR',
    apps: 'DEV APPS',
    ai: 'AI TOOLS',
    infra: 'INFRA',
} as const satisfies Record<UseGroupKey, string>;
