import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';

import { toUpdatedAtText } from '@/shared/util/dateText';
import {
    type LocalizedContentData,
    pickLocalized,
    toTranslationStateList,
    translateAllLocales,
} from '@/shared/util/translation';
import { CONTENT_LANG, type Locale } from '@/config/locale';

import {
    COLOPHON_CACHE_TAG,
    COLOPHON_DEFAULT_CONTENT,
    COLOPHON_SECTION,
    COLOPHON_TRANSLATION_PATHS,
    type ColophonSection,
} from '../model/colophon.constants';
import { COLOPHON_SECTION_SCHEMAS } from '../model/colophon.schemas';
import type {
    ColophonData,
    ColophonEditorData,
    ColophonEditorSectionData,
    ColophonResponse,
    ColophonSectionResponse,
    ColophonTeaserData,
} from '../model/colophon.types';
import { colophonRepository } from '../repositories/colophon.repositories';

/**
 * 저장소의 내용 전체를 읽는다. 결과를 캐시해 공개 화면이 요청마다 저장소를 부르지 않게 한다.
 * 관리 화면에서 저장하면 COLOPHON_CACHE_TAG 의 캐시를 지운다
 */
export async function getColophon(): Promise<ColophonResponse> {
    'use cache';
    cacheTag(COLOPHON_CACHE_TAG);
    cacheLife('days');

    return colophonRepository.getColophon();
}

/** 섹션 1건을 화면의 언어에 맞춰 고른다. 저장한 적이 없으면 처음 값이고, 처음 값에는 번역이 없다 */
function pickSection<Content>(
    response: ColophonSectionResponse<Content> | null,
    defaultContent: Content,
    locale: Locale,
): LocalizedContentData<Content> {
    return response
        ? pickLocalized(response, locale)
        : { content: defaultContent, lang: CONTENT_LANG };
}

/**
 * 공개 화면이 그릴 내용. 한 번도 저장하지 않은 섹션은 처음 값으로 채운다.
 * 섹션마다 화면의 언어로 번역한 것이 있으면 그 번역을 낸다
 */
export async function getColophonData(locale: Locale): Promise<ColophonData> {
    const colophon = await getColophon();
    const head = pickSection(colophon.head, COLOPHON_DEFAULT_CONTENT.head, locale);
    const process = pickSection(colophon.process, COLOPHON_DEFAULT_CONTENT.process, locale);
    const design = pickSection(colophon.design, COLOPHON_DEFAULT_CONTENT.design, locale);
    const develop = pickSection(colophon.develop, COLOPHON_DEFAULT_CONTENT.develop, locale);
    const guards = pickSection(colophon.guards, COLOPHON_DEFAULT_CONTENT.guards, locale);
    const human = pickSection(colophon.human, COLOPHON_DEFAULT_CONTENT.human, locale);
    const stack = pickSection(colophon.stack, COLOPHON_DEFAULT_CONTENT.stack, locale);
    return {
        head: head.content,
        process: process.content,
        design: design.content,
        develop: develop.content,
        guards: guards.content,
        human: human.content,
        stack: stack.content,
        lang: {
            head: head.lang,
            process: process.lang,
            design: design.lang,
            develop: develop.lang,
            guards: guards.lang,
            human: human.lang,
            stack: stack.lang,
        },
    };
}

/** 홈의 제작 과정 섹션이 그릴 값. 머리의 한 줄 요약과 과정의 단계다 */
export async function getColophonTeaser(locale: Locale): Promise<ColophonTeaserData> {
    const { head, process, lang } = await getColophonData(locale);
    return {
        summary: head.summary,
        summaryLang: lang.head,
        steps: process.items,
        stepsLang: lang.process,
    };
}

/** 섹션 1건을 관리 화면의 모양으로 바꾼다. 저장한 적이 없으면 처음 값을 내고 수정 일시는 비운다 */
function toEditorSection<Content>(
    section: ColophonSection,
    response: ColophonSectionResponse<Content> | null,
    defaultContent: Content,
): ColophonEditorSectionData<Content> {
    return {
        content: response?.content ?? defaultContent,
        updatedAtText: toUpdatedAtText(response?.updatedAt ?? null),
        translations: toTranslationStateList(
            response?.translations,
            COLOPHON_TRANSLATION_PATHS[section],
            response?.content,
        ),
    };
}

/** 관리 화면이 그릴 내용. 섹션마다 내용과 수정 일시 문구 · 번역 상태를 낸다 */
export async function getColophonEditor(): Promise<ColophonEditorData> {
    const colophon = await getColophon();
    return {
        head: toEditorSection(COLOPHON_SECTION.HEAD, colophon.head, COLOPHON_DEFAULT_CONTENT.head),
        process: toEditorSection(
            COLOPHON_SECTION.PROCESS,
            colophon.process,
            COLOPHON_DEFAULT_CONTENT.process,
        ),
        design: toEditorSection(
            COLOPHON_SECTION.DESIGN,
            colophon.design,
            COLOPHON_DEFAULT_CONTENT.design,
        ),
        develop: toEditorSection(
            COLOPHON_SECTION.DEVELOP,
            colophon.develop,
            COLOPHON_DEFAULT_CONTENT.develop,
        ),
        guards: toEditorSection(
            COLOPHON_SECTION.GUARDS,
            colophon.guards,
            COLOPHON_DEFAULT_CONTENT.guards,
        ),
        human: toEditorSection(
            COLOPHON_SECTION.HUMAN,
            colophon.human,
            COLOPHON_DEFAULT_CONTENT.human,
        ),
        stack: toEditorSection(
            COLOPHON_SECTION.STACK,
            colophon.stack,
            COLOPHON_DEFAULT_CONTENT.stack,
        ),
    };
}

/**
 * 섹션 1건을 검증하고 저장한다
 * @param section - 저장할 섹션
 * @param content - 폼이 보낸 내용
 * @returns 규칙에 맞지 않아 저장하지 않았으면 false
 */
export async function saveColophonSection(
    section: ColophonSection,
    content: unknown,
): Promise<boolean> {
    const parsed = COLOPHON_SECTION_SCHEMAS[section].safeParse(content);
    if (!parsed.success) {
        return false;
    }
    // 섹션마다 스키마가 달라 타입이 하나로 좁혀지지 않는다. 위에서 그 섹션의 스키마로 검증했다
    await colophonRepository.saveSection(section, parsed.data);
    return true;
}

/**
 * 섹션 1건을 모든 언어로 번역해 저장한다. 원문은 캐시를 거치지 않고 저장소에서 다시 읽는다.
 * 검사를 통과한 언어만 번역을 저장하고, 실패한 언어는 이유만 남긴다.
 * (2026-12-31 사용자 결정, src/shared/util/translation.ts)
 * @returns 저장한 적이 없는 섹션이라 번역하지 않았으면 false. 번역을 둘 문서가 없다
 * @throws 섹션 문서를 읽지 못하거나 결과를 쓰지 못할 때
 */
export async function translateColophonSection(section: ColophonSection): Promise<boolean> {
    const source = await colophonRepository.getSection(section);
    if (!source) {
        return false;
    }
    await translateAllLocales(
        (locale) => colophonRepository.translateSection(section, source.content, locale),
        (locale, result) =>
            colophonRepository.saveTranslation(section, locale, result, source.updatedAt),
    );
    return true;
}

/** 섹션의 이름이 맞는가. 서버 액션이 받은 값을 믿지 않고 확인한다 */
export function isColophonSection(value: unknown): value is ColophonSection {
    return Object.values<unknown>(COLOPHON_SECTION).includes(value);
}
