'use server';

import { revalidateTag, updateTag } from 'next/cache';
import { after } from 'next/server';

import { requireSession } from '@/entities/session/services/session.services';

import { ABOUT_CACHE_TAG, type AboutSection } from '../model/about.constants';
import { ABOUT_SAVE_STATUS, type AboutSaveStatus } from '../model/about.types';
import {
    isAboutSection,
    saveAboutSection,
    translateAboutSection,
} from '../services/about.services';

/**
 * 소개 내용의 섹션 1건을 저장한다.
 * 세션을 다시 검사하고 스키마로 검증한 뒤 저장한다. 저장하면 공개 화면의 캐시를 지운다.
 * 번역은 응답을 보낸 뒤에 이어서 한다. 저장 버튼은 번역을 기다리지 않는다.(2026-12-31 사용자 결정)
 * @param section - 저장할 섹션
 * @param content - 폼이 보낸 내용. 서버에서 다시 검증하므로 타입을 믿지 않는다
 * @returns 저장했는지, 규칙에 맞지 않았는지, 저장소에 쓰지 못했는지
 */
export async function saveAboutSectionAction(
    section: AboutSection,
    content: unknown,
): Promise<AboutSaveStatus> {
    await requireSession();

    let isSaved: boolean;
    try {
        isSaved = await saveAboutSection(section, content);
    } catch (error) {
        console.error(error);
        return ABOUT_SAVE_STATUS.FAILED;
    }
    if (!isSaved) {
        return ABOUT_SAVE_STATUS.INVALID;
    }

    updateTag(ABOUT_CACHE_TAG);
    after(async () => {
        try {
            await translateAboutSection(section);
        } catch (error) {
            console.error(error);
        }
        // 응답을 보낸 뒤라 updateTag 를 쓸 수 없다. 번역을 바로 보이게 유예 없이 지운다
        revalidateTag(ABOUT_CACHE_TAG, { expire: 0 });
    });
    return ABOUT_SAVE_STATUS.SAVED;
}

/**
 * 섹션 1건을 다시 번역한다. 번역이 실패했거나 한 번도 번역하지 않았을 때 관리 화면에서 부른다.
 * 번역을 마칠 때까지 기다렸다가 캐시를 지운다
 * @returns 번역을 돌렸으면 true. 언어마다의 결과는 화면이 다시 읽은 번역 상태에 있다
 */
export async function retranslateAboutSectionAction(section: AboutSection): Promise<boolean> {
    await requireSession();
    if (!isAboutSection(section)) {
        return false;
    }

    let isDone = true;
    try {
        await translateAboutSection(section);
    } catch (error) {
        console.error(error);
        isDone = false;
    }
    updateTag(ABOUT_CACHE_TAG);
    return isDone;
}
