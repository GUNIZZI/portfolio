import 'server-only';

import { type DocumentReference, FieldValue } from 'firebase-admin/firestore';
import type { ZodType } from 'zod';

import { translateContent } from '@/shared/util/aiTranslate';
import { getFirestoreDb } from '@/shared/util/firebaseAdmin';
import {
    parseTranslations,
    toPendingTranslations,
    type TranslationLocale,
    type TranslationResultData,
} from '@/shared/util/translation';
import {
    saveTranslationEntry,
    toIsoString,
    TRANSLATIONS_FIELD,
} from '@/shared/util/translationStore';

import {
    COLOPHON_COLLECTION,
    COLOPHON_SECTION,
    COLOPHON_TRANSLATION_CONTEXT,
    COLOPHON_TRANSLATION_PATHS,
    type ColophonSection,
} from '../model/colophon.constants';
import { COLOPHON_SECTION_SCHEMAS } from '../model/colophon.schemas';
import type {
    ColophonResponse,
    ColophonSectionContent,
    ColophonSectionResponse,
} from '../model/colophon.types';

export interface ColophonRepository {
    /**
     * 섹션 7개를 모두 읽고 스키마로 검증한다. 문서가 없는 섹션은 null 로 낸다
     * @throws 섹션 문서가 스키마에 맞지 않을 때
     * @see {@link ColophonResponse}
     */
    getColophon(): Promise<ColophonResponse>;

    /**
     * 섹션 1건을 읽고 스키마로 검증한다. 번역할 원문을 캐시를 거치지 않고 읽을 때 쓴다
     * @returns 문서가 없으면 null
     * @throws 섹션 문서가 스키마에 맞지 않을 때
     */
    getSection<Section extends ColophonSection>(
        section: Section,
    ): Promise<ColophonSectionResponse<ColophonSectionContent[Section]> | null>;

    /**
     * 섹션 1건을 저장한다. 저장한 시각은 서버가 기록한다.
     * 문서를 통째로 바꿔 앞선 번역을 지우고, 모든 언어를 번역하는 중으로 적는다
     * @param section - 저장할 섹션
     * @param content - 스키마로 검증을 마친 내용
     */
    saveSection<Section extends ColophonSection>(
        section: Section,
        content: ColophonSectionContent[Section],
    ): Promise<void>;

    /**
     * 섹션 1건의 내용을 AI 로 번역하고 검사한 결과를 낸다. 던지지 않는다
     * @param content - 번역할 원문
     */
    translateSection<Section extends ColophonSection>(
        section: Section,
        content: ColophonSectionContent[Section],
        locale: TranslationLocale,
    ): Promise<TranslationResultData<ColophonSectionContent[Section]>>;

    /**
     * 한 언어의 번역 결과를 저장한다. 번역하는 사이에 원문을 다시 저장했으면 쓰지 않는다
     * @param sourceUpdatedAt - 번역을 시작할 때 읽은 원문의 저장 시각
     */
    saveTranslation<Section extends ColophonSection>(
        section: Section,
        locale: TranslationLocale,
        result: TranslationResultData<ColophonSectionContent[Section]>,
        sourceUpdatedAt: string | null,
    ): Promise<void>;
}

/** 섹션마다 스키마가 달라 타입이 하나로 좁혀지지 않는다. 섹션과 내용의 짝은 ColophonSectionContent 가 맞춘다 */
type SectionSchema<Section extends ColophonSection> = ZodType<ColophonSectionContent[Section]>;

function getSectionDoc(section: ColophonSection): DocumentReference {
    return getFirestoreDb().collection(COLOPHON_COLLECTION).doc(section);
}

/** 섹션 1건을 읽고 검증한다. 문서가 없으면 null */
async function readSection<Section extends ColophonSection>(
    section: Section,
): Promise<ColophonSectionResponse<ColophonSectionContent[Section]> | null> {
    const snapshot = await getSectionDoc(section).get();
    const data = snapshot.data();
    if (!data) {
        return null;
    }
    const schema = COLOPHON_SECTION_SCHEMAS[section] as unknown as SectionSchema<Section>;
    const updatedAt = toIsoString(data['updatedAt']);
    return {
        content: schema.parse(data),
        updatedAt,
        translations: parseTranslations(data[TRANSLATIONS_FIELD], schema, updatedAt),
    };
}

export const colophonRepository: ColophonRepository = {
    async getColophon() {
        const [head, process, design, develop, guards, human, stack] = await Promise.all([
            readSection(COLOPHON_SECTION.HEAD),
            readSection(COLOPHON_SECTION.PROCESS),
            readSection(COLOPHON_SECTION.DESIGN),
            readSection(COLOPHON_SECTION.DEVELOP),
            readSection(COLOPHON_SECTION.GUARDS),
            readSection(COLOPHON_SECTION.HUMAN),
            readSection(COLOPHON_SECTION.STACK),
        ]);
        return { head, process, design, develop, guards, human, stack };
    },

    getSection(section) {
        return readSection(section);
    },

    async saveSection(section, content) {
        await getSectionDoc(section).set({
            ...content,
            updatedAt: FieldValue.serverTimestamp(),
            [TRANSLATIONS_FIELD]: toPendingTranslations(),
        });
    },

    translateSection<Section extends ColophonSection>(
        section: Section,
        content: ColophonSectionContent[Section],
        locale: TranslationLocale,
    ) {
        return translateContent({
            source: content,
            paths: COLOPHON_TRANSLATION_PATHS[section],
            locale,
            schema: COLOPHON_SECTION_SCHEMAS[section] as unknown as SectionSchema<Section>,
            context: COLOPHON_TRANSLATION_CONTEXT[section],
        });
    },

    async saveTranslation(section, locale, result, sourceUpdatedAt) {
        await saveTranslationEntry(getSectionDoc(section), locale, result, sourceUpdatedAt);
    },
};
