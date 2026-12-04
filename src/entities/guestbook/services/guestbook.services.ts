import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';

import { createHash } from 'node:crypto';

import { toUpdatedAtText } from '@/shared/util/dateText';
import { getServerEnv } from '@/shared/util/serverEnv';

import {
    GUESTBOOK_BANNED_WORDS,
    GUESTBOOK_CACHE_TAG,
    GUESTBOOK_LIMIT,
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

const DAY_MS = 24 * 60 * 60 * 1000;

const DATE_FORMAT = new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
});

function toDateParts(time: number | string): Record<string, string> {
    return Object.fromEntries(
        DATE_FORMAT.formatToParts(new Date(time)).map((part) => [part.type, part.value]),
    );
}

/** 남긴 날짜를 한국 날짜로 적는다. `2026.12.01` */
export function toDateText(createdAt: string | null): string {
    if (!createdAt) {
        return '';
    }
    const parts = toDateParts(createdAt);
    return `${parts['year']}.${parts['month']}.${parts['day']}`;
}

/** 하루를 가리키는 값. 한국 날짜로 나눈다. `2026-12-01` */
export function toDayKey(now: number): string {
    const parts = toDateParts(now);
    return `${parts['year']}-${parts['month']}-${parts['day']}`;
}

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

/** 금칙어와 견줄 수 있게 글을 정리한다. 글자 사이의 기호와 공백을 지우고 되풀이한 글자를 하나로 줄인다 */
export function normalizeForBannedWords(text: string): string {
    return text
        .normalize('NFKC')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]/gu, '')
        .replace(/(.)\1+/gu, '$1');
}

const LINK_PATTERN =
    /https?:\/\/|www\.|[a-z0-9-]+\.(?:com|net|org|kr|io|co|me|xyz|shop|site|info)\b/i;
const MAIL_PATTERN = /[^\s@]+@[^\s@]+\.[^\s@]+/;
/**
 * 전화번호. 0 이나 +82 로 시작하는 번호와 15 · 16 · 18 로 시작하는 대표 번호다.
 * 숫자가 길게 이어지기만 한 글(`123123123`)은 전화번호로 보지 않는다. 그런 글을 전화번호로 잘못 거부했다.(2026-12-03 사용자 확인)
 */
const PHONE_PATTERN =
    /(?<!\d)(?:(?:\+82[-.\s]?|0)\d{1,2}[-.\s]?\d{3,4}[-.\s]?\d{4}|1[568]\d{2}[-.\s]?\d{4})(?!\d)/;

/**
 * 이름이나 글에 금지한 내용이 있으면 그 이유를 낸다. 금칙어와 링크 · 전화번호 · 메일 주소다.
 * (docs/plan/guestbook/README.md 「검증」 4단계)
 * @returns 금지한 내용이 없으면 null
 */
export function toBlockedReason(input: GuestbookInputType): GuestbookSubmitReason | null {
    const texts = [input.name, input.message];
    if (
        texts.some(
            (text) =>
                LINK_PATTERN.test(text) || MAIL_PATTERN.test(text) || PHONE_PATTERN.test(text),
        )
    ) {
        return GUESTBOOK_SUBMIT_REASON.CONTACT;
    }
    const hasBannedWord = texts.some((text) => {
        const normalized = normalizeForBannedWords(text);
        return GUESTBOOK_BANNED_WORDS.some((word) =>
            normalized.includes(normalizeForBannedWords(word)),
        );
    });
    return hasBannedWord ? GUESTBOOK_SUBMIT_REASON.BANNED_WORD : null;
}

/** 이름이나 글에 금지한 내용이 있는지 본다 */
export function hasBlockedContent(input: GuestbookInputType): boolean {
    return toBlockedReason(input) !== null;
}

/** 방문자의 IP 를 되돌릴 수 없는 값으로 바꾼다. IP 는 저장하지 않는다 */
export function toIpHash(ip: string, salt: string): string {
    return createHash('sha256').update(`${salt}:${ip}`).digest('hex');
}

function toMessageHash(message: string): string {
    return createHash('sha256').update(normalizeForBannedWords(message)).digest('hex');
}

const MINUTE_MS = 60 * 1000;

/** 도배 한도에 걸린 이유 */
export interface GuestbookLimitBlock {
    reason: GuestbookSubmitReason;
    /** 다시 남길 수 있을 때까지 남은 시간(분) */
    waitMinutes?: number;
}

/**
 * 도배 기록으로 낙서를 더 받아도 되는지 보고, 받지 않으면 그 이유를 낸다.
 * 방문자가 스스로 풀 수 있는 이유를 먼저 본다
 * @returns 한도 안이면 null
 */
export function toLimitBlock(
    usage: GuestbookUsage,
    messageHash: string,
    now: number,
): GuestbookLimitBlock | null {
    const { visitor, daily } = usage;
    const todayPosts = visitor.postTimes.filter((time) => now - time < DAY_MS);
    const recentAiCalls = visitor.aiTimes.filter(
        (time) => now - time < GUESTBOOK_RATE.AI_WINDOW_MS,
    );
    /** 정해 둔 시간이 다 지날 때까지 남은 분. 올림한다 */
    const toWaitMinutes = (since: number, windowMs: number) =>
        Math.max(1, Math.ceil((windowMs - (now - since)) / MINUTE_MS));

    const lastPost = Math.max(...todayPosts);
    if (todayPosts.length > 0 && now - lastPost < GUESTBOOK_RATE.POST_INTERVAL_MS) {
        return {
            reason: GUESTBOOK_SUBMIT_REASON.TOO_SOON,
            waitMinutes: toWaitMinutes(lastPost, GUESTBOOK_RATE.POST_INTERVAL_MS),
        };
    }
    if (todayPosts.length >= GUESTBOOK_RATE.POSTS_PER_DAY) {
        return { reason: GUESTBOOK_SUBMIT_REASON.DAILY_LIMIT };
    }
    if (visitor.messageHashes.includes(messageHash)) {
        return { reason: GUESTBOOK_SUBMIT_REASON.DUPLICATE };
    }
    if (recentAiCalls.length >= GUESTBOOK_RATE.AI_CALLS_PER_WINDOW) {
        return {
            reason: GUESTBOOK_SUBMIT_REASON.TOO_MANY_TRIES,
            // 가장 오래된 시도가 창 밖으로 나가면 다시 받을 수 있다
            waitMinutes: toWaitMinutes(Math.min(...recentAiCalls), GUESTBOOK_RATE.AI_WINDOW_MS),
        };
    }
    if (
        daily.posts >= GUESTBOOK_RATE.TOTAL_POSTS_PER_DAY ||
        daily.aiCalls >= GUESTBOOK_RATE.TOTAL_AI_CALLS_PER_DAY
    ) {
        return { reason: GUESTBOOK_SUBMIT_REASON.WALL_FULL };
    }
    return null;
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
    return {
        visitor: {
            ...usage.visitor,
            postTimes: usage.visitor.postTimes.filter((time) => now - time < DAY_MS),
            aiTimes: [...usage.visitor.aiTimes.filter((time) => now - time < DAY_MS), now],
        },
        daily: { ...usage.daily, aiCalls: usage.daily.aiCalls + 1 },
    };
}

/** 낙서 1장을 남긴 것을 기록에 더한다 */
export function addPost(usage: GuestbookUsage, messageHash: string, now: number): GuestbookUsage {
    return {
        visitor: {
            ...usage.visitor,
            postTimes: [...usage.visitor.postTimes.filter((time) => now - time < DAY_MS), now],
            messageHashes: [...usage.visitor.messageHashes, messageHash].slice(
                -GUESTBOOK_RATE.REMEMBERED_MESSAGES,
            ),
        },
        daily: { ...usage.daily, posts: usage.daily.posts + 1 },
    };
}

/** AI 에 판정을 받는다. 판정하지 못했거나 응답이 없으면 unsure 다. 검수 없이 공개하지 않는다 */
async function getVerdict(input: GuestbookInputType) {
    try {
        return (await guestbookModerationRepository.getVerdict(input)) ?? 'unsure';
    } catch (error) {
        console.error(error);
        return 'unsure';
    }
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
    const messageHash = toMessageHash(input.message);

    // 4. 글. 저장소를 부르지 않는 검사라 도배 기록을 쓰기 전에 본다. 거부한 것은 한도에 세지 않는다
    const blockedReason = toBlockedReason(input);
    if (blockedReason) {
        return { status: GUESTBOOK_SUBMIT_STATUS.REJECTED, reason: blockedReason };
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
    const verdict = await getVerdict(input);
    if (verdict === 'reject') {
        return { status: GUESTBOOK_SUBMIT_STATUS.REJECTED, reason: GUESTBOOK_SUBMIT_REASON.AI };
    }

    const isPublic = verdict === 'allow';
    const note = await guestbookRepository.createNote({
        ...input,
        status: isPublic ? GUESTBOOK_STATUS.PUBLIC : GUESTBOOK_STATUS.HELD,
        ipHash,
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
    return { isSent: true, isHidden };
}

const STATUS_FILTERS: readonly GuestbookStatusFilter[] = [
    GUESTBOOK_STATUS.HELD,
    GUESTBOOK_STATUS.HIDDEN,
    GUESTBOOK_STATUS.PUBLIC,
    'all',
];

/**
 * 주소의 값을 관리 화면의 탭으로 읽는다. 4가지가 아닌 값은 보류다.
 * (docs/plan/admin/guestbook/README.md 「상태로 걸러 보기」)
 */
export function parseGuestbookStatusFilter(value: unknown): GuestbookStatusFilter {
    return STATUS_FILTERS.find((filter) => filter === value) ?? GUESTBOOK_STATUS.HELD;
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
