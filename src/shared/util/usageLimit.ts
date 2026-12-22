/*
 * 방문자가 남기는 글의 도배 한도를 판정한다. 방명록과 댓글이 함께 쓴다.
 * 판정만 한다. 기록을 읽고 쓰는 일은 entity 의 repositories 가 한다.(docs/architecture.md 4.5절)
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

/** 방문자 1명의 도배 기록. 시각은 모두 ms 다 */
export interface VisitorUsage {
    /** 글을 남긴 시각. 하루가 지난 것은 지운다 */
    postTimes: number[];
    /** AI 검수를 부른 시각. 하루가 지난 것은 지운다 */
    aiTimes: number[];
    /** 최근에 남긴 글의 해시 */
    messageHashes: string[];
}

/** 하루 동안 모든 방문자가 쓴 양 */
export interface DailyUsage {
    posts: number;
    aiCalls: number;
}

export interface UsageData {
    visitor: VisitorUsage;
    daily: DailyUsage;
}

/** 도배 한도의 값. entity 마다 정한다 */
export interface UsageRate {
    /** 같은 방문자가 1건을 남긴 뒤 다시 남길 수 있을 때까지 */
    POST_INTERVAL_MS: number;
    /** 같은 방문자가 하루에 남길 수 있는 수 */
    POSTS_PER_DAY: number;
    /** 모든 방문자가 하루에 남길 수 있는 수 */
    TOTAL_POSTS_PER_DAY: number;
    /** 같은 방문자의 AI 검수 횟수를 세는 구간 */
    AI_WINDOW_MS: number;
    AI_CALLS_PER_WINDOW: number;
    TOTAL_AI_CALLS_PER_DAY: number;
    /** 같은 내용인지 견주려고 기억해 두는 글의 수 */
    REMEMBERED_MESSAGES: number;
}

export const USAGE_BLOCK_REASON = {
    /** 앞의 글을 남기고 정해 둔 시간이 지나지 않았다 */
    TOO_SOON: 'TOO_SOON',
    /** 하루에 남길 수 있는 수를 채웠다 */
    DAILY_LIMIT: 'DAILY_LIMIT',
    /** 얼마 전에 남긴 글과 같다 */
    DUPLICATE: 'DUPLICATE',
    /** 짧은 시간에 여러 번 보냈다 */
    TOO_MANY_TRIES: 'TOO_MANY_TRIES',
    /** 사이트 전체가 하루에 받는 수를 채웠다 */
    TOTAL_LIMIT: 'TOTAL_LIMIT',
} as const;
export type UsageBlockReason = (typeof USAGE_BLOCK_REASON)[keyof typeof USAGE_BLOCK_REASON];

/** 도배 한도에 걸린 이유 */
export interface UsageBlock {
    reason: UsageBlockReason;
    /** 다시 남길 수 있을 때까지 남은 시간(분) */
    waitMinutes?: number;
}

/**
 * 정해 둔 시간이 다 지날 때까지 남은 분. 올림한다
 * @param since - 세기 시작한 시각(ms)
 * @param windowMs - 정해 둔 시간(ms)
 * @param now - 지금 시각(ms)
 */
export function toWaitMinutes(since: number, windowMs: number, now: number): number {
    return Math.max(1, Math.ceil((windowMs - (now - since)) / MINUTE_MS));
}

/**
 * 작성 기록을 바탕으로 추가 작성이 가능한지 확인하고, 제한에 걸리면 그 이유를 반환한다.
 * 방문자가 스스로 풀 수 있는 이유를 먼저 본다
 * @param usage - 지금까지의 기록
 * @param messageHash - 남기려는 글의 해시
 * @param now - 지금 시각(ms)
 * @param rate - 한도의 값
 * @returns 한도 안이면 null
 */
export function toUsageBlock(
    usage: UsageData,
    messageHash: string,
    now: number,
    rate: UsageRate,
): UsageBlock | null {
    const { visitor, daily } = usage;
    const todayPosts = visitor.postTimes.filter((time) => now - time < DAY_MS);
    const recentAiCalls = visitor.aiTimes.filter((time) => now - time < rate.AI_WINDOW_MS);

    const lastPost = Math.max(...todayPosts);
    if (todayPosts.length > 0 && now - lastPost < rate.POST_INTERVAL_MS) {
        return {
            reason: USAGE_BLOCK_REASON.TOO_SOON,
            waitMinutes: toWaitMinutes(lastPost, rate.POST_INTERVAL_MS, now),
        };
    }
    if (todayPosts.length >= rate.POSTS_PER_DAY) {
        return { reason: USAGE_BLOCK_REASON.DAILY_LIMIT };
    }
    if (visitor.messageHashes.includes(messageHash)) {
        return { reason: USAGE_BLOCK_REASON.DUPLICATE };
    }
    if (recentAiCalls.length >= rate.AI_CALLS_PER_WINDOW) {
        return {
            reason: USAGE_BLOCK_REASON.TOO_MANY_TRIES,
            // 가장 오래된 시도가 구간 밖으로 나가면 다시 받을 수 있다
            waitMinutes: toWaitMinutes(Math.min(...recentAiCalls), rate.AI_WINDOW_MS, now),
        };
    }
    if (daily.posts >= rate.TOTAL_POSTS_PER_DAY || daily.aiCalls >= rate.TOTAL_AI_CALLS_PER_DAY) {
        return { reason: USAGE_BLOCK_REASON.TOTAL_LIMIT };
    }
    return null;
}

/** AI 검수를 1번 부른 것을 기록에 더한다. 하루가 지난 시각은 버린다 */
export function addUsageAiCall<Usage extends UsageData>(usage: Usage, now: number): Usage {
    return {
        ...usage,
        visitor: {
            ...usage.visitor,
            postTimes: usage.visitor.postTimes.filter((time) => now - time < DAY_MS),
            aiTimes: [...usage.visitor.aiTimes.filter((time) => now - time < DAY_MS), now],
        },
        daily: { ...usage.daily, aiCalls: usage.daily.aiCalls + 1 },
    };
}

/** 글 1건을 남긴 것을 기록에 더한다 */
export function addUsagePost<Usage extends UsageData>(
    usage: Usage,
    messageHash: string,
    now: number,
    rate: UsageRate,
): Usage {
    return {
        ...usage,
        visitor: {
            ...usage.visitor,
            postTimes: [...usage.visitor.postTimes.filter((time) => now - time < DAY_MS), now],
            messageHashes: [...usage.visitor.messageHashes, messageHash].slice(
                -rate.REMEMBERED_MESSAGES,
            ),
        },
        daily: { ...usage.daily, posts: usage.daily.posts + 1 },
    };
}
