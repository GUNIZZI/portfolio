import 'server-only';

import { type Locale, pickMessages } from '@/config/locale';

import { USE_GROUP_KEY, type UseGroupKey } from '../model/uses.constants';
import { USES_MESSAGES } from '../model/uses.messages';
import type { UseGroupData, UseItemData, UsesData } from '../model/uses.types';

/** 묶음 1개를 화면의 모양으로 바꾼다 */
function toUseGroupData(key: UseGroupKey, items: readonly UseItemData[]): UseGroupData {
    return { key, items: items.map((item) => ({ ...item })) };
}

/**
 * 「사용 도구」 페이지가 그릴 내용. 원문이 코드의 상수라 저장소를 거치지 않고 바로 읽는다.
 * (docs/plan/uses/README.md 「데이터」)
 * @param locale - 화면의 언어
 */
export function getUsesData(locale: Locale): UsesData {
    const { summary, items } = pickMessages(USES_MESSAGES, locale);

    return {
        summary,
        groups: {
            gear: toUseGroupData(USE_GROUP_KEY.GEAR, items.gear),
            apps: toUseGroupData(USE_GROUP_KEY.APPS, items.apps),
            ai: toUseGroupData(USE_GROUP_KEY.AI, items.ai),
            infra: toUseGroupData(USE_GROUP_KEY.INFRA, items.infra),
        },
    };
}
