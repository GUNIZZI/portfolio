import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';

import { toModerationOutcome } from '@/shared/util/aiModeration';
import { toDateText, toDayKey, toUpdatedAtText } from '@/shared/util/dateText';
import {
    BLOCKED_CONTENT,
    findBannedWord,
    findBlockedContent,
    normalizeForBannedWords,
    toIpHash,
    toTextHash,
} from '@/shared/util/moderation';
import { notifyAdmin } from '@/shared/util/notifyAdmin';
import { getServerEnv } from '@/shared/util/serverEnv';
import {
    addUsageAiCall,
    addUsagePost,
    toUsageBlock,
    USAGE_BLOCK_REASON,
    type UsageBlockReason,
} from '@/shared/util/usageLimit';

import {
    GUESTBOOK_CACHE_TAG,
    GUESTBOOK_LIMIT,
    GUESTBOOK_MEMO_TITLE,
    GUESTBOOK_RATE,
    GUESTBOOK_STATUS,
    type GuestbookStatus,
} from '../model/guestbook.constants';
import { type GuestbookInputType, GuestbookSubmitSchema } from '../model/guestbook.schemas';
import {
    GUESTBOOK_CHANGE_STATUS,
    GUESTBOOK_SUBMIT_REASON,
    GUESTBOOK_SUBMIT_STATUS,
    type GuestbookAdminPageData,
    type GuestbookChangeStatus,
    type GuestbookNoteData,
    type GuestbookPageData,
    type GuestbookRecentData,
    type GuestbookReportResult,
    type GuestbookResponse,
    type GuestbookRowData,
    type GuestbookStatusFilter,
    type GuestbookSubmitReason,
    type GuestbookSubmitResult,
    type GuestbookUsage,
} from '../model/guestbook.types';
import {
    guestbookModerationRepository,
    guestbookRepository,
} from '../repositories/guestbook.repositories';

// 금칙어 · 연락처 검사, IP 해시, 날짜는 댓글과 함께 쓴다. 이 파일을 부르던 곳이 그대로 쓰게 다시 내보낸다
export { normalizeForBannedWords, toDateText, toDayKey, toIpHash };

export function toGuestbookNoteData(note: GuestbookResponse): GuestbookNoteData {
    return {
        id: note.id,
        name: note.name,
        message: note.message,
        dateText: toDateText(note.createdAt),
    };
}

export function toGuestbookRowData(note: GuestbookResponse): GuestbookRowData {
    return {
        id: note.id,
        name: note.name,
        message: note.message,
        status: note.status,
        reportCount: note.reportCount,
        createdAtText: toUpdatedAtText(note.createdAt),
        holdReason: toHoldReason(note),
    };
}

/**
 * 낙서 벽의 한 묶음. 최근 것부터 24건이다. 결과를 캐시해 공개 화면이 요청마다 저장소를 부르지 않게 한다.
 * 낙서를 남기거나 상태를 바꾸면 GUESTBOOK_CACHE_TAG 의 캐시를 지운다
 * @param cursor - 앞 묶음이 준 nextCursor. 처음이면 null
 */
export async function getGuestbookPage(cursor: string | null): Promise<GuestbookPageData> {
    'use cache';
    cacheTag(GUESTBOOK_CACHE_TAG);
    cacheLife('days');

    const size = GUESTBOOK_LIMIT.WALL_PAGE_SIZE;
    // 다음 묶음이 있는지 알려고 1건을 더 읽는다
    const list = await guestbookRepository.getPublicList(size + 1, cursor);
    const page = list.slice(0, size);
    return {
        notes: page.map(toGuestbookNoteData),
        nextCursor: list.length > size ? (page.at(-1)?.createdAt ?? null) : null,
    };
}

/** 금지한 내용의 갈래를 방문자에게 알릴 이유로 바꾼다 */
const BLOCKED_REASON = {
    [BLOCKED_CONTENT.CONTACT]: GUESTBOOK_SUBMIT_REASON.CONTACT,
    [BLOCKED_CONTENT.BANNED_WORD]: GUESTBOOK_SUBMIT_REASON.BANNED_WORD,
} as const;

/** 도배 한도에 걸린 이유를 방문자에게 알릴 이유로 바꾼다 */
const LIMIT_REASON: Record<UsageBlockReason, GuestbookSubmitReason> = {
    [USAGE_BLOCK_REASON.TOO_SOON]: GUESTBOOK_SUBMIT_REASON.TOO_SOON,
    [USAGE_BLOCK_REASON.DAILY_LIMIT]: GUESTBOOK_SUBMIT_REASON.DAILY_LIMIT,
    [USAGE_BLOCK_REASON.DUPLICATE]: GUESTBOOK_SUBMIT_REASON.DUPLICATE,
    [USAGE_BLOCK_REASON.TOO_MANY_TRIES]: GUESTBOOK_SUBMIT_REASON.TOO_MANY_TRIES,
    [USAGE_BLOCK_REASON.TOTAL_LIMIT]: GUESTBOOK_SUBMIT_REASON.WALL_FULL,
};

/**
 * 이름이나 본문에 금칙어, 링크, 전화번호 또는 이메일 주소가 있으면 거부 사유를 반환한다.
 * (docs/plan/guestbook/README.md 「검증」 4단계, src/shared/util/moderation.ts)
 * @returns 금지한 내용이 없으면 null
 */
export function toBlockedReason(input: GuestbookInputType): GuestbookSubmitReason | null {
    const blocked = findBlockedContent([input.name, input.message]);
    return blocked ? BLOCKED_REASON[blocked] : null;
}

/** 금칙어로 거부했으면 걸린 낱말을 결과에 싣는다. 무엇을 고칠지 방문자에게 알린다 */
function toBannedWordDetail(
    reason: GuestbookSubmitReason,
    input: GuestbookInputType,
): { bannedWord?: string } {
    if (reason !== GUESTBOOK_SUBMIT_REASON.BANNED_WORD) {
        return {};
    }
    const bannedWord = findBannedWord([input.name, input.message]);
    return bannedWord ? { bannedWord } : {};
}

/** 이름이나 글에 금지한 내용이 있는지 본다 */
export function hasBlockedContent(input: GuestbookInputType): boolean {
    return toBlockedReason(input) !== null;
}

/** 도배 한도에 걸린 이유 */
export interface GuestbookLimitBlock {
    reason: GuestbookSubmitReason;
    /** 다시 남길 수 있을 때까지 남은 시간(분) */
    waitMinutes?: number;
}

/**
 * 작성 기록을 바탕으로 낙서를 더 남길 수 있는지 확인하고, 제한에 걸리면 그 이유를 반환한다.
 * 판정은 댓글과 함께 쓰는 함수가 한다.(src/shared/util/usageLimit.ts)
 * @returns 한도 안이면 null
 */
export function toLimitBlock(
    usage: GuestbookUsage,
    messageHash: string,
    now: number,
): GuestbookLimitBlock | null {
    const block = toUsageBlock(usage, messageHash, now, GUESTBOOK_RATE);
    return block ? { ...block, reason: LIMIT_REASON[block.reason] } : null;
}

/**
 * 낙서를 더 받아도 되는지 도배 기록으로 판정한다
 * @returns 한도 안이면 true
 */
export function isWithinLimit(usage: GuestbookUsage, messageHash: string, now: number): boolean {
    return toLimitBlock(usage, messageHash, now) === null;
}

/** AI 검수를 1번 부른 것을 기록에 더한다. 하루가 지난 시각은 버린다 */
export function addAiCall(usage: GuestbookUsage, now: number): GuestbookUsage {
    return addUsageAiCall(usage, now);
}

/** 낙서 1장을 남긴 것을 기록에 더한다 */
export function addPost(usage: GuestbookUsage, messageHash: string, now: number): GuestbookUsage {
    return addUsagePost(usage, messageHash, now, GUESTBOOK_RATE);
}

/** 지금 보류인 낙서의 보류한 이유. 공개하거나 숨긴 뒤에는 보여 주지 않는다 */
function toHoldReason(note: GuestbookResponse): string | null {
    return note.status === GUESTBOOK_STATUS.HELD ? note.holdReason : null;
}

/**
 * 낙서 1건을 검증하고 남긴다. 형식 → 자동 입력 → 도배 → 글 → AI 검수 순으로 본다.
 * 비용이 드는 AI 검수를 마지막에 둔다.(docs/plan/guestbook/README.md 「검증」)
 * @param submission - 폼이 보낸 값. 타입을 믿지 않는다
 * @param ip - 방문자의 IP. 알 수 없으면 null
 * @param now - 지금 시각(ms)
 * @throws 저장소에 쓰지 못했을 때, IP 해시에 섞을 비밀 값이 없을 때
 */
export async function submitGuestbook(
    submission: unknown,
    ip: string | null,
    now: number,
): Promise<GuestbookSubmitResult> {
    // 1. 형식
    const parsed = GuestbookSubmitSchema.safeParse(submission);
    if (!parsed.success) {
        const fieldErrors: GuestbookSubmitResult['fieldErrors'] = {};
        for (const issue of parsed.error.issues) {
            const field = issue.path[0];
            if (field === 'name' || field === 'message') {
                fieldErrors[field] ??= issue.message;
            }
        }
        // 낙서의 내용이 아닌 값이 틀렸으면 폼이 보낸 요청이 아니다
        const isFormError = Object.keys(fieldErrors).length > 0;
        return isFormError
            ? { status: GUESTBOOK_SUBMIT_STATUS.INVALID, fieldErrors }
            : { status: GUESTBOOK_SUBMIT_STATUS.FAILED };
    }
    const { website, elapsedMs, ...input } = parsed.data;

    // 2. 자동 입력
    if (website !== '' || elapsedMs < GUESTBOOK_LIMIT.MIN_FILL_MS || !ip) {
        return { status: GUESTBOOK_SUBMIT_STATUS.FAILED };
    }

    const env = getServerEnv();
    const salt = env.GUESTBOOK_IP_SALT;
    // 시험하는 동안 연달아 남길 수 있게 한도를 끌 수 있다. 기록은 그대로 남긴다
    const isLimitOff = env.GUESTBOOK_SKIP_RATE_LIMIT === 'true';
    if (!salt) {
        throw new Error('GUESTBOOK_IP_SALT 가 없어 낙서를 받을 수 없다');
    }
    const ipHash = toIpHash(ip, salt);
    const dayKey = toDayKey(now);
    const messageHash = toTextHash(input.message);

    // 4. 글. 저장소를 부르지 않는 검사라 도배 기록을 쓰기 전에 본다. 거부한 것은 한도에 세지 않는다
    const blockedReason = toBlockedReason(input);
    if (blockedReason) {
        return {
            status: GUESTBOOK_SUBMIT_STATUS.REJECTED,
            reason: blockedReason,
            ...toBannedWordDetail(blockedReason, input),
        };
    }

    // 3. 도배. 한도 안이면 AI 검수를 1번 부르는 것으로 적어 둔다
    /** 판정을 콜백 밖으로 꺼내는 그릇 */
    const limit: { block: GuestbookLimitBlock | null } = { block: null };
    const isAllowed = await guestbookRepository.updateUsage(ipHash, dayKey, (usage) => {
        // 저장소가 이 판정을 다시 부를 수 있다. 마지막 판정이 남는다
        limit.block = isLimitOff ? null : toLimitBlock(usage, messageHash, now);
        return limit.block ? null : addAiCall(usage, now);
    });
    if (!isAllowed) {
        return { status: GUESTBOOK_SUBMIT_STATUS.RATE_LIMITED, ...limit.block };
    }

    // 5. AI 검수
    const { verdict, holdReason } = await toModerationOutcome(() =>
        guestbookModerationRepository.getVerdict(input),
    );
    if (verdict === 'reject') {
        return { status: GUESTBOOK_SUBMIT_STATUS.REJECTED, reason: GUESTBOOK_SUBMIT_REASON.AI };
    }

    const isPublic = verdict === 'allow';
    const note = await guestbookRepository.createNote({
        ...input,
        status: isPublic ? GUESTBOOK_STATUS.PUBLIC : GUESTBOOK_STATUS.HELD,
        ipHash,
        holdReason,
    });
    // 저장한 낙서는 도배 기록을 적지 못해도 알린다
    notifyAdmin({
        title: isPublic ? GUESTBOOK_MEMO_TITLE.CREATED : GUESTBOOK_MEMO_TITLE.HELD,
        name: note.name,
        message: note.message,
        ...(holdReason ? { reason: holdReason } : {}),
    });
    await guestbookRepository.updateUsage(ipHash, dayKey, (usage) =>
        addPost(usage, messageHash, now),
    );

    return isPublic
        ? { status: GUESTBOOK_SUBMIT_STATUS.PUBLISHED, note: toGuestbookNoteData(note) }
        : { status: GUESTBOOK_SUBMIT_STATUS.HELD };
}

/**
 * 낙서 1건을 신고한다. 같은 방문자는 1번만 세고, 3번 쌓이면 숨긴다
 * @param id - 신고할 낙서의 id
 * @param ip - 방문자의 IP. 알 수 없으면 세지 않는다
 */
export async function reportGuestbook(
    id: string,
    ip: string | null,
): Promise<GuestbookReportResult> {
    const salt = getServerEnv().GUESTBOOK_IP_SALT;
    if (!ip || !salt || !id) {
        return { isSent: true, isHidden: false };
    }
    const isHidden = await guestbookRepository.addReport(
        id,
        toIpHash(ip, salt),
        GUESTBOOK_LIMIT.REPORT_HIDE_COUNT,
    );
    if (isHidden) {
        // 낙서를 읽는 일은 응답을 보낸 뒤로 미룬다. 읽지 못해도 신고는 그대로 끝난다
        notifyAdmin(async () => {
            const note = await guestbookRepository.getNote(id);
            return (
                note && {
                    title: GUESTBOOK_MEMO_TITLE.REPORTED,
                    name: note.name,
                    message: note.message,
                }
            );
        });
    }
    return { isSent: true, isHidden };
}

const STATUS_FILTERS: readonly GuestbookStatusFilter[] = [
    GUESTBOOK_STATUS.HELD,
    GUESTBOOK_STATUS.HIDDEN,
    GUESTBOOK_STATUS.PUBLIC,
    'all',
];

/**
 * 주소의 값을 관리 화면의 탭으로 읽는다. 4가지가 아닌 값은 전체다.
 * (docs/plan/admin/guestbook/README.md 「상태로 걸러 보기」)
 */
export function parseGuestbookStatusFilter(value: unknown): GuestbookStatusFilter {
    return STATUS_FILTERS.find((filter) => filter === value) ?? 'all';
}

/** 주소의 값을 페이지 번호로 읽는다. 1 이상의 정수가 아니면 1 이다 */
export function parseGuestbookPage(value: unknown): number {
    const page = typeof value === 'string' ? Number(value) : NaN;
    return Number.isInteger(page) && page >= 1 ? page : 1;
}

/**
 * 관리 화면의 한 페이지. 최근 것부터 20건이고, 탭마다의 건수를 함께 낸다
 * @param filter - 고른 탭
 * @param page - 페이지 번호. 1부터 센다
 */
export async function getGuestbookAdminPage(
    filter: GuestbookStatusFilter,
    page: number,
): Promise<GuestbookAdminPageData> {
    const status = filter === 'all' ? null : filter;
    const size = GUESTBOOK_LIMIT.ADMIN_PAGE_SIZE;
    const [list, held, hidden, published] = await Promise.all([
        guestbookRepository.getList(status, (page - 1) * size, size),
        guestbookRepository.countList(GUESTBOOK_STATUS.HELD),
        guestbookRepository.countList(GUESTBOOK_STATUS.HIDDEN),
        guestbookRepository.countList(GUESTBOOK_STATUS.PUBLIC),
    ]);
    const counts = { held, hidden, public: published, all: held + hidden + published };
    return { rows: list.map(toGuestbookRowData), totalElements: counts[filter], page, counts };
}

/**
 * 관리 화면의 알림이 읽는 낙서. 최근에 남긴 것과 최근에 신고로 숨겨진 것을 한 번씩만 싣는다.
 * 캐시하지 않는다. 순서는 정하지 않는다
 * @param limit - 갈래마다 읽을 수
 */
export async function getGuestbookRecentList(limit: number): Promise<GuestbookRecentData[]> {
    const [created, reportHidden] = await Promise.all([
        guestbookRepository.getList(null, 0, limit),
        guestbookRepository.getReportHiddenList(limit),
    ]);
    const notes = new Map<string, GuestbookRecentData>();
    for (const note of [...created, ...reportHidden]) {
        notes.set(note.id, {
            id: note.id,
            name: note.name,
            message: note.message,
            status: note.status,
            createdAt: note.createdAt,
            reportHiddenAt: note.reportHiddenAt,
            holdReason: toHoldReason(note),
        });
    }
    return [...notes.values()];
}

/**
 * 낙서 1건의 상태를 바꾼다. 관리자는 공개와 숨김으로만 바꾼다
 * @param id - 바꿀 낙서의 id
 * @param status - 바꿀 상태
 */
export async function setGuestbookStatus(
    id: string,
    status: GuestbookStatus,
): Promise<GuestbookChangeStatus> {
    if (status !== GUESTBOOK_STATUS.PUBLIC && status !== GUESTBOOK_STATUS.HIDDEN) {
        return GUESTBOOK_CHANGE_STATUS.FAILED;
    }
    const isUpdated = await guestbookRepository.updateStatus(id, status);
    return isUpdated ? GUESTBOOK_CHANGE_STATUS.SAVED : GUESTBOOK_CHANGE_STATUS.NOT_FOUND;
}

/**
 * 낙서 1건을 지운다. 되돌릴 수 없다
 * @param id - 지울 낙서의 id
 */
export async function deleteGuestbook(id: string): Promise<GuestbookChangeStatus> {
    const isDeleted = await guestbookRepository.deleteNote(id);
    return isDeleted ? GUESTBOOK_CHANGE_STATUS.SAVED : GUESTBOOK_CHANGE_STATUS.NOT_FOUND;
}
