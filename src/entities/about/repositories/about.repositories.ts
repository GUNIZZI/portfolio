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
    ABOUT_COLLECTION,
    ABOUT_SECTION,
    ABOUT_TRANSLATION_CONTEXT,
    ABOUT_TRANSLATION_PATHS,
    type AboutSection,
} from '../model/about.constants';
import { ABOUT_SECTION_SCHEMAS } from '../model/about.schemas';
import type {
    AboutResponse,
    AboutSectionContent,
    AboutSectionResponse,
} from '../model/about.types';

export interface AboutRepository {
    /**
     * 소개 내용의 섹션 4개를 모두 읽고 스키마로 검증한다
     * @throws 섹션 문서가 없거나 스키마에 맞지 않을 때
     * @see {@link AboutResponse}
     */
    getAbout(): Promise<AboutResponse>;

    /**
     * 섹션 1건을 읽고 스키마로 검증한다. 번역할 원문을 캐시를 거치지 않고 읽을 때 쓴다
     * @throws 섹션 문서가 없거나 스키마에 맞지 않을 때
     */
    getSection<Section extends AboutSection>(
        section: Section,
    ): Promise<AboutSectionResponse<AboutSectionContent[Section]>>;

    /**
     * 섹션 1건을 저장한다. 저장한 시각은 서버가 기록한다.
     * 문서를 통째로 바꿔 앞선 번역을 지우고, 모든 언어를 번역하는 중으로 적는다
     * @param section - 저장할 섹션
     * @param content - 스키마로 검증을 마친 내용
     */
    saveSection<Section extends AboutSection>(
        section: Section,
        content: AboutSectionContent[Section],
    ): Promise<void>;

    /**
     * 섹션 1건의 내용을 AI 로 번역하고 검사한 결과를 낸다. 던지지 않는다
     * @param content - 번역할 원문
     */
    translateSection<Section extends AboutSection>(
        section: Section,
        content: AboutSectionContent[Section],
        locale: TranslationLocale,
    ): Promise<TranslationResultData<AboutSectionContent[Section]>>;

    /**
     * 한 언어의 번역 결과를 저장한다. 번역하는 사이에 원문을 다시 저장했으면 쓰지 않는다
     * @param sourceUpdatedAt - 번역을 시작할 때 읽은 원문의 저장 시각
     */
    saveTranslation<Section extends AboutSection>(
        section: Section,
        locale: TranslationLocale,
        result: TranslationResultData<AboutSectionContent[Section]>,
        sourceUpdatedAt: string | null,
    ): Promise<void>;
}

/** 섹션마다 스키마가 달라 타입이 하나로 좁혀지지 않는다. 섹션과 내용의 짝은 AboutSectionContent 가 맞춘다 */
type SectionSchema<Section extends AboutSection> = ZodType<AboutSectionContent[Section]>;

function getSectionDoc(section: AboutSection): DocumentReference {
    return getFirestoreDb().collection(ABOUT_COLLECTION).doc(section);
}

/** 섹션 1건을 읽고 검증한다 */
async function readSection<Section extends AboutSection>(
    section: Section,
): Promise<AboutSectionResponse<AboutSectionContent[Section]>> {
    const snapshot = await getSectionDoc(section).get();
    const data = snapshot.data();
    if (!data) {
        throw new Error(`소개 내용의 ${section} 문서가 저장소에 없다`);
    }
    const schema = ABOUT_SECTION_SCHEMAS[section] as unknown as SectionSchema<Section>;
    const updatedAt = toIsoString(data['updatedAt']);
    return {
        content: schema.parse(data),
        updatedAt,
        translations: parseTranslations(data[TRANSLATIONS_FIELD], schema, updatedAt),
    };
}

export const aboutRepository: AboutRepository = {
    async getAbout() {
        const [intro, principles, skillGroups, home] = await Promise.all([
            readSection(ABOUT_SECTION.INTRO),
            readSection(ABOUT_SECTION.PRINCIPLES),
            readSection(ABOUT_SECTION.SKILL_GROUPS),
            readSection(ABOUT_SECTION.HOME),
        ]);
        return { intro, principles, skillGroups, home };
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

    translateSection<Section extends AboutSection>(
        section: Section,
        content: AboutSectionContent[Section],
        locale: TranslationLocale,
    ) {
        return translateContent({
            source: content,
            paths: ABOUT_TRANSLATION_PATHS[section],
            locale,
            schema: ABOUT_SECTION_SCHEMAS[section] as unknown as SectionSchema<Section>,
            context: ABOUT_TRANSLATION_CONTEXT[section],
        });
    },

    async saveTranslation(section, locale, result, sourceUpdatedAt) {
        await saveTranslationEntry(getSectionDoc(section), locale, result, sourceUpdatedAt);
    },
};
