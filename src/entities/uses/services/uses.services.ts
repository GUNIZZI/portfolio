import 'server-only';

import { USE_GROUP_KEY, USE_ITEMS, type UseGroupKey, USES_SUMMARY } from '../model/uses.constants';
import type { UseGroupData, UsesData } from '../model/uses.types';

/** 묶음 1개를 화면의 모양으로 바꾼다 */
function toUseGroupData(key: UseGroupKey): UseGroupData {
    return { key, items: USE_ITEMS[key].map((item) => ({ ...item })) };
}

/**
 * 「사용 도구」 페이지가 그릴 내용. 원문이 코드의 상수라 저장소를 거치지 않고 바로 읽는다.
 * (docs/plan/uses/README.md 「데이터」)
 */
export function getUsesData(): UsesData {
    return {
        summary: USES_SUMMARY,
        groups: {
            gear: toUseGroupData(USE_GROUP_KEY.GEAR),
            apps: toUseGroupData(USE_GROUP_KEY.APPS),
            ai: toUseGroupData(USE_GROUP_KEY.AI),
            infra: toUseGroupData(USE_GROUP_KEY.INFRA),
        },
    };
}
