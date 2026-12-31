import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';

import { toUpdatedAtText } from '@/shared/util/dateText';
import {
    type LocalizedContentData,
    pickLocalized,
    toTranslationStateList,
    translateAllLocales,
} from '@/shared/util/translation';
import type { Locale } from '@/config/locale';

import {
    ABOUT_CACHE_TAG,
    ABOUT_SECTION,
    ABOUT_TRANSLATION_PATHS,
    type AboutSection,
} from '../model/about.constants';
import { ABOUT_SECTION_SCHEMAS } from '../model/about.schemas';
import type {
    AboutEditorData,
    AboutEditorSectionData,
    AboutHomeData,
    AboutIntroData,
    AboutPrincipleData,
    AboutResponse,
    AboutSectionResponse,
    AboutSkillGroupData,
} from '../model/about.types';
import { aboutRepository } from '../repositories/about.repositories';

/**
 * 소개 내용 전체를 읽는다. 결과를 캐시해 공개 화면이 요청마다 저장소를 부르지 않게 한다.
 * 관리 화면에서 저장하면 ABOUT_CACHE_TAG 의 캐시를 지운다
 */
export async function getAbout(): Promise<AboutResponse> {
    'use cache';
    cacheTag(ABOUT_CACHE_TAG);
    cacheLife('days');

    return aboutRepository.getAbout();
}

/** 소개 페이지의 인트로. 화면의 언어로 번역한 것이 있으면 그 번역을 낸다 */
export async function getAboutIntro(locale: Locale): Promise<LocalizedContentData<AboutIntroData>> {
    return pickLocalized((await getAbout()).intro, locale);
}

/** 일하는 방식 4가지 */
export async function getWorkPrincipleList(
    locale: Locale,
): Promise<LocalizedContentData<AboutPrincipleData[]>> {
    const { content, lang } = pickLocalized((await getAbout()).principles, locale);
    return { content: content.items, lang };
}

/** 기술 묶음 8개 */
export async function getSkillGroupList(
    locale: Locale,
): Promise<LocalizedContentData<AboutSkillGroupData[]>> {
    const { content, lang } = pickLocalized((await getAbout()).skillGroups, locale);
    return { content: content.items, lang };
}

/** 홈의 소개 섹션 */
export async function getAboutHome(locale: Locale): Promise<LocalizedContentData<AboutHomeData>> {
    return pickLocalized((await getAbout()).home, locale);
}

/** 섹션 1건을 관리 화면의 모양으로 바꾼다 */
function toEditorSection<Content>(
    section: AboutSection,
    response: AboutSectionResponse<Content>,
): AboutEditorSectionData<Content> {
    return {
        content: response.content,
        updatedAtText: toUpdatedAtText(response.updatedAt),
        translations: toTranslationStateList(
            response.translations,
            ABOUT_TRANSLATION_PATHS[section],
            response.content,
        ),
    };
}

/** 관리 화면에 표시할 소개 내용과 수정 일시 문구 · 번역 상태를 섹션별로 반환한다 */
export async function getAboutEditor(): Promise<AboutEditorData> {
    const about = await getAbout();
    return {
        intro: toEditorSection(ABOUT_SECTION.INTRO, about.intro),
        principles: toEditorSection(ABOUT_SECTION.PRINCIPLES, about.principles),
        skillGroups: toEditorSection(ABOUT_SECTION.SKILL_GROUPS, about.skillGroups),
        home: toEditorSection(ABOUT_SECTION.HOME, about.home),
    };
}

/**
 * 섹션 1건을 검증하고 저장한다
 * @param section - 저장할 섹션
 * @param content - 폼이 보낸 내용
 * @returns 규칙에 맞지 않아 저장하지 않았으면 false
 */
export async function saveAboutSection(section: AboutSection, content: unknown): Promise<boolean> {
    const parsed = ABOUT_SECTION_SCHEMAS[section].safeParse(content);
    if (!parsed.success) {
        return false;
    }
    await aboutRepository.saveSection(section, parsed.data);
    return true;
}

/**
 * 섹션 1건을 모든 언어로 번역해 저장한다. 원문은 캐시를 거치지 않고 저장소에서 다시 읽는다.
 * 검사를 통과한 언어만 번역을 저장하고, 실패한 언어는 이유만 남긴다.
 * (2026-12-31 사용자 결정, src/shared/util/translation.ts)
 * @throws 섹션 문서를 읽지 못하거나 결과를 쓰지 못할 때
 */
export async function translateAboutSection(section: AboutSection): Promise<void> {
    const source = await aboutRepository.getSection(section);
    await translateAllLocales(
        (locale) => aboutRepository.translateSection(section, source.content, locale),
        (locale, result) =>
            aboutRepository.saveTranslation(section, locale, result, source.updatedAt),
    );
}

/** 섹션의 이름이 맞는가. 서버 액션이 받은 값을 믿지 않고 확인한다 */
export function isAboutSection(value: unknown): value is AboutSection {
    return Object.values<unknown>(ABOUT_SECTION).includes(value);
}
