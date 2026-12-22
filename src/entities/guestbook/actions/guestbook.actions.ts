'use server';

import { updateTag } from 'next/cache';
import { headers } from 'next/headers';

import { requireSession } from '@/entities/session/services/session.services';

import { GUESTBOOK_CACHE_TAG, type GuestbookStatus } from '../model/guestbook.constants';
import {
    GUESTBOOK_CHANGE_STATUS,
    GUESTBOOK_SUBMIT_STATUS,
    type GuestbookChangeStatus,
    type GuestbookPageData,
    type GuestbookReportResult,
    type GuestbookSubmitResult,
} from '../model/guestbook.types';
import {
    deleteGuestbook,
    getGuestbookPage,
    reportGuestbook,
    setGuestbookStatus,
    submitGuestbook,
} from '../services/guestbook.services';

/**
 * 요청을 보낸 방문자의 IP. 앞단이 여러 개면 맨 앞의 값이 방문자다
 * @returns 알 수 없으면 null
 */
async function getVisitorIp(): Promise<string | null> {
    const headerList = await headers();
    const forwarded = headerList.get('x-forwarded-for')?.split(',')[0]?.trim();
    if (forwarded) {
        return forwarded;
    }
    return headerList.get('x-real-ip');
}

/**
 * 낙서 1건을 남긴다. 로그인 없이 누구나 부른다. 공개로 저장했으면 낙서 벽의 캐시를 지운다
 * @param submission - 폼이 보낸 값. 서버에서 다시 검증하므로 타입을 믿지 않는다
 */
export async function submitGuestbookAction(submission: unknown): Promise<GuestbookSubmitResult> {
    let result: GuestbookSubmitResult;
    try {
        result = await submitGuestbook(submission, await getVisitorIp(), Date.now());
    } catch (error) {
        console.error(error);
        return { status: GUESTBOOK_SUBMIT_STATUS.FAILED };
    }
    if (result.status === GUESTBOOK_SUBMIT_STATUS.PUBLISHED) {
        updateTag(GUESTBOOK_CACHE_TAG);
    }
    return result;
}

/**
 * 낙서 벽의 다음 묶음을 읽는다. 더 보기 버튼이 부른다
 * @param cursor - 앞 묶음이 준 nextCursor
 * @returns 읽지 못하면 null
 */
export async function loadGuestbookPageAction(cursor: unknown): Promise<GuestbookPageData | null> {
    if (typeof cursor !== 'string' || Number.isNaN(Date.parse(cursor))) {
        return null;
    }
    try {
        return await getGuestbookPage(cursor);
    } catch (error) {
        console.error(error);
        return null;
    }
}

/**
 * 낙서 1건을 신고한다. 이 신고로 낙서를 숨겼으면 낙서 벽의 캐시를 지운다
 * @param id - 신고할 낙서의 id
 */
export async function reportGuestbookAction(id: unknown): Promise<GuestbookReportResult> {
    if (typeof id !== 'string') {
        return { isSent: false, isHidden: false };
    }
    try {
        const result = await reportGuestbook(id, await getVisitorIp());
        if (result.isHidden) {
            updateTag(GUESTBOOK_CACHE_TAG);
        }
        return result;
    } catch (error) {
        console.error(error);
        return { isSent: false, isHidden: false };
    }
}

/**
 * 세션을 다시 검사하고 변경 1건을 실행한다. 저장소가 바뀌었으면 낙서 벽의 캐시를 지운다
 * @param change - 실행할 변경. 저장에 실패하면 예외를 던진다
 */
async function runChange(
    change: () => Promise<GuestbookChangeStatus>,
): Promise<GuestbookChangeStatus> {
    await requireSession();

    let status: GuestbookChangeStatus;
    try {
        status = await change();
    } catch (error) {
        console.error(error);
        return GUESTBOOK_CHANGE_STATUS.FAILED;
    }
    if (status === GUESTBOOK_CHANGE_STATUS.SAVED) {
        updateTag(GUESTBOOK_CACHE_TAG);
    }
    return status;
}

/**
 * 관리자가 낙서 1건을 공개하거나 숨긴다
 * @param id - 바꿀 낙서의 id
 * @param status - 바꿀 상태. 공개와 숨김만 받는다
 */
export async function setGuestbookStatusAction(
    id: string,
    status: GuestbookStatus,
): Promise<GuestbookChangeStatus> {
    return runChange(() => setGuestbookStatus(id, status));
}

/**
 * 관리자가 낙서 1건을 지운다
 * @param id - 지울 낙서의 id
 */
export async function deleteGuestbookAction(id: string): Promise<GuestbookChangeStatus> {
    return runChange(() => deleteGuestbook(id));
}
