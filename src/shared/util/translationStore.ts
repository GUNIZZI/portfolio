import 'server-only';

import { type DocumentReference, Timestamp } from 'firebase-admin/firestore';

import {
    TRANSLATION_STATUS,
    type TranslationEntryData,
    type TranslationLocale,
    type TranslationResultData,
} from './translation';

/** 섹션 문서에서 번역을 두는 필드. 언어마다 TranslationEntryData 1건을 둔다 */
export const TRANSLATIONS_FIELD = 'translations';

/** 저장한 시각을 직렬화할 수 있는 문자열로 바꾼다. 캐시에는 Timestamp 를 담을 수 없다 */
export function toIsoString(value: unknown): string | null {
    return value instanceof Timestamp ? value.toDate().toISOString() : null;
}

/**
 * 한 언어의 번역 결과를 섹션 문서에 쓴다.
 * 번역하는 사이에 원문을 다시 저장했으면 쓰지 않는다. 옛 원문의 번역이 새 원문의 번역을 덮지 않게 한다.
 * 같은 원문으로 마친 번역이 이미 있으면 실패로 덮지 않는다. 저장 뒤의 번역과 「다시 번역」 이 겹쳤을 때다
 * @param doc - 섹션 문서
 * @param sourceUpdatedAt - 번역을 시작할 때 읽은 원문의 저장 시각
 * @returns 썼으면 true
 */
export async function saveTranslationEntry<Content>(
    doc: DocumentReference,
    locale: TranslationLocale,
    result: TranslationResultData<Content>,
    sourceUpdatedAt: string | null,
): Promise<boolean> {
    return doc.firestore.runTransaction(async (transaction) => {
        const snapshot = await transaction.get(doc);
        const data = snapshot.data();
        if (
            !data ||
            sourceUpdatedAt === null ||
            toIsoString(data['updatedAt']) !== sourceUpdatedAt
        ) {
            return false;
        }
        const translations: unknown = data[TRANSLATIONS_FIELD];
        const saved: unknown =
            translations !== null && typeof translations === 'object'
                ? (translations as Record<string, unknown>)[locale]
                : null;
        const hasDone =
            saved !== null &&
            typeof saved === 'object' &&
            (saved as Record<string, unknown>)['status'] === TRANSLATION_STATUS.DONE &&
            (saved as Record<string, unknown>)['sourceUpdatedAt'] === sourceUpdatedAt;
        if (hasDone && result.status === TRANSLATION_STATUS.FAILED) {
            return false;
        }
        const entry: TranslationEntryData<Content> = { ...result, sourceUpdatedAt };
        transaction.update(doc, { [`${TRANSLATIONS_FIELD}.${locale}`]: entry });
        return true;
    });
}
