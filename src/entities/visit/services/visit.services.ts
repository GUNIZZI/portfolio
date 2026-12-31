import 'server-only';

import { toDayKey, toUpdatedAtText } from '@/shared/util/dateText';
import { isInNewPeriod } from '@/shared/util/newPeriod';

import {
    VISIT_CHANGE_KIND,
    VISIT_DEVICE_LABEL,
    VISIT_LIMIT,
    VISIT_LOCATION_HEADER,
    VISIT_REGION_NAME,
    VISIT_REGION_NAME_COUNTRY,
    VISITOR_FILTER,
    type VisitorFilter,
} from '../model/visit.constants';
import { VisitorIdSchema, VisitPayloadSchema, type VisitPayloadType } from '../model/visit.schemas';
import type {
    VisitChange,
    VisitLocation,
    VisitLogData,
    VisitLogPageData,
    VisitLogResponse,
    VisitorData,
    VisitorPageData,
    VisitorProfile,
    VisitorResponse,
    VisitState,
    VisitSummaryResponse,
} from '../model/visit.types';
import { visitRepository } from '../repositories/visit.repositories';

/**
 * 방문 기록을 쌓는 배포인지 본다. 운영 배포에서만 쌓는다.
 * Vercel 이 배포마다 넣는 `VERCEL_ENV` 로 가린다. 개발 서버에는 이 값이 없고 미리보기 배포에서는 `preview` 다.
 * 수집기를 그릴지 정하는 레이아웃과 쌓는 라우트가 함께 읽는다.(docs/plan/admin/logs/README.md 「수집」)
 */
export function isVisitCollected(): boolean {
    return process.env['VERCEL_ENV'] === 'production';
}

/**
 * 요청 본문을 값으로 읽는다. 크기 상한을 넘거나 JSON 이 아니면 버린다
 * @param text - 요청 본문의 글
 * @returns 읽지 못했으면 null
 */
export function parseVisitBody(text: string): unknown {
    if (new TextEncoder().encode(text).length > VISIT_LIMIT.BODY_MAX_BYTES) {
        return null;
    }
    try {
        return JSON.parse(text);
    } catch {
        return null;
    }
}

/**
 * 헤더의 값 1개를 다듬는다. 앞뒤의 빈칸을 떼고, 비었거나 상한보다 길면 버린다
 * @returns 쌓지 않을 값이면 null
 */
function toLocationPart(value: string | null, max: number): string | null {
    const text = value?.trim() ?? '';
    return text === '' || text.length > max ? null : text;
}

/** URL 인코딩된 값을 푼다. 풀지 못하면 null 이다 */
function decodeHeaderValue(value: string | null): string | null {
    if (value === null) {
        return null;
    }
    try {
        return decodeURIComponent(value);
    } catch {
        return null;
    }
}

/**
 * 요청 헤더에서 접속자의 위치를 읽는다. Vercel 이 붙이는 헤더 3개만 읽고 IP 는 읽지 않는다.
 * 헤더가 없는 로컬과 다른 호스팅에서는 모두 null 이다. 읽지 못한 항목은 그 항목만 비운다.
 * (2026-12-29 사용자 결정)
 * @param headers - 요청의 헤더
 */
export function readVisitLocation(headers: Pick<Headers, 'get'>): VisitLocation {
    return {
        country: toLocationPart(
            headers.get(VISIT_LOCATION_HEADER.COUNTRY),
            VISIT_LIMIT.COUNTRY_MAX,
        ),
        region: toLocationPart(headers.get(VISIT_LOCATION_HEADER.REGION), VISIT_LIMIT.REGION_MAX),
        // 도시만 URL 인코딩되어 온다. 길이는 푼 뒤의 글자 수로 센다
        city: toLocationPart(
            decodeHeaderValue(headers.get(VISIT_LOCATION_HEADER.CITY)),
            VISIT_LIMIT.CITY_MAX,
        ),
    };
}

/**
 * 사용자의 문서에 적을 기기와 위치를 모은다. 받지 못한 것은 넣지 않아 저장된 값을 덮어쓰지 않는다.
 * 위치는 3개 가운데 하나라도 받았으면 묶음째 넣는다. 하나도 받지 못했으면(로컬, 다른 호스팅) 넣지 않는다
 */
function toVisitorProfile(payload: VisitPayloadType, location: VisitLocation): VisitorProfile {
    const hasLocation =
        location.country !== null || location.region !== null || location.city !== null;
    return {
        ...(payload.device === undefined ? {} : { device: payload.device }),
        ...(hasLocation ? { location } : {}),
    };
}

/**
 * 받은 값과 저장소의 지금 상태로 할 일을 판정한다. 도착 순서가 바뀌거나 같은 전송이 겹쳐도 결과가 같다.
 * (docs/plan/admin/logs/README.md 「전송」 · 「하루 상한」)
 * @param state - 그 방문 ID 의 기록과, 기록이 없을 때의 그날 건수
 * @param payload - 검증을 마친 전송 값
 * @param location - 요청 헤더에서 읽은 위치
 * @param now - 지금 시각(ms)
 * @returns 쓸 것이 없으면 null
 */
export function toVisitChange(
    state: VisitState,
    payload: VisitPayloadType,
    location: VisitLocation,
    now: number,
): VisitChange | null {
    const visibleMs =
        payload.visibleMs === undefined
            ? null
            : Math.min(payload.visibleMs, VISIT_LIMIT.VISIBLE_MAX_MS);
    const hasInput = payload.hasInput === true;

    if (state.log) {
        // 남의 방문 ID 로 보낸 값이다. 이미 있는 기록을 바꾸지 못하게 한다
        if (state.log.visitorId !== payload.visitorId || state.log.path !== payload.path) {
            return null;
        }
        // 큰 값만 남긴다. 늦게 닿은 작은 값이 큰 값을 덮지 않는다
        if (
            visibleMs === null ||
            (state.log.visibleMs !== null && state.log.visibleMs >= visibleMs)
        ) {
            // 머문 시간이 바뀌지 않아도 입력 표시는 남긴다
            return hasInput ? { kind: VISIT_CHANGE_KIND.INPUT } : null;
        }
        return { kind: VISIT_CHANGE_KIND.DURATION, visibleMs, hasInput };
    }

    if (state.usage.count >= VISIT_LIMIT.LOGS_PER_DAY) {
        // 처음 막을 때만 넘었다고 적는다. 그 뒤에 막는 요청은 문서를 바꾸지 않는다
        return state.usage.isExceeded ? null : { kind: VISIT_CHANGE_KIND.EXCEEDED };
    }
    return {
        kind: VISIT_CHANGE_KIND.CREATE,
        path: payload.path,
        visibleMs,
        enteredAt: now,
        expireAt: now + VISIT_LIMIT.RETENTION_MS,
        // 기기와 위치는 방문 기록이 아니라 사용자에 적는다. 머문 시간만 바꾸는 요청에서는 적지 않는다
        profile: toVisitorProfile(payload, location),
        hasInput,
    };
}

/**
 * 수집기가 보낸 값 1건을 검증하고 쌓는다. 쌓지 않은 이유는 알리지 않는다.
 * 운영 배포 → 세션 쿠키 → 형식 순으로 보고, 방문 기록이 있는지와 하루 상한은 저장소의 트랜잭션 안에서 본다.
 * (docs/plan/admin/logs/userflow.md 2 · 3절)
 * @param payload - 수집기가 보낸 값. 타입을 믿지 않는다
 * @param hasSession - 요청에 세션 쿠키가 있는가. 있으면 관리자의 방문이라 쌓지 않는다
 * @param location - 요청 헤더에서 읽은 위치. 사용자에 적는다
 * @param now - 지금 시각(ms)
 * @throws 저장소에 쓰지 못했을 때
 */
export async function saveVisit(
    payload: unknown,
    hasSession: boolean,
    location: VisitLocation,
    now: number = Date.now(),
): Promise<void> {
    if (!isVisitCollected() || hasSession) {
        return;
    }
    const parsed = VisitPayloadSchema.safeParse(payload);
    if (!parsed.success) {
        return;
    }
    const visit = parsed.data;
    await visitRepository.updateVisit(visit.viewId, visit.visitorId, toDayKey(now), (state) =>
        toVisitChange(state, visit, location, now),
    );
}

/**
 * 머문 시간을 `12분 40초` · `1분 05초` · `42초` 로 적는다. 대시보드의 평균 참여 시간과 같은 표기다.
 * (src/entities/analytics/services/analytics.services.ts 의 toDurationText)
 * @param visibleMs - 머문 시간(밀리초). 받지 못했으면 null
 * @returns 받지 못했으면 null
 */
export function toVisitDurationText(visibleMs: number | null): string | null {
    if (visibleMs === null) {
        return null;
    }
    const total = Math.round(visibleMs / 1000);
    const minutes = Math.floor(total / 60);
    const rest = total % 60;
    return minutes > 0 ? `${minutes}분 ${String(rest).padStart(2, '0')}초` : `${rest}초`;
}

/**
 * 위치를 `KR · 서울 · Gangnam-gu` 로 적는다. 국가 · 시도 · 도시를 가운뎃점으로 잇고 없는 항목은 뺀다.
 * 한국의 시 · 도는 코드를 이름으로 바꾼다. 다른 나라와 표에 없는 코드는 받은 그대로 적는다
 * @param location - 저장된 위치
 * @returns 받은 항목이 하나도 없으면 null
 */
export function toVisitLocationText(location: VisitLocation): string | null {
    const region =
        location.region !== null && location.country === VISIT_REGION_NAME_COUNTRY
            ? (VISIT_REGION_NAME[location.region] ?? location.region)
            : location.region;
    const parts = [location.country, region, location.city].filter((part) => part !== null);
    return parts.length > 0 ? parts.join(' · ') : null;
}

/**
 * 사용자 1명을 화면의 모양으로 바꾼다. 처음 방문이 24시간 안이고 입력 표시가 있으면 신규 방문자다.
 * (docs/plan/admin/logs/README.md 「사용자 목록」)
 * @param now - 지금 시각(ms). 신규 방문자를 가린다
 */
export function toVisitorData(
    visitor: VisitorResponse,
    summary: VisitSummaryResponse,
    now: number,
): VisitorData {
    return {
        id: visitor.id,
        lastSeenText: toUpdatedAtText(visitor.lastSeenAt) ?? '',
        firstSeenText: toUpdatedAtText(visitor.firstSeenAt) ?? '',
        isNew: visitor.hasInput && isInNewPeriod(visitor.firstSeenAt, now),
        viewCount: summary.viewCount,
        durationText: toVisitDurationText(summary.visibleMs),
        deviceText: visitor.device === null ? null : VISIT_DEVICE_LABEL[visitor.device],
        locationText: toVisitLocationText(visitor),
    };
}

export function toVisitLogData(log: VisitLogResponse): VisitLogData {
    return {
        id: log.id,
        path: log.path,
        enteredText: toUpdatedAtText(log.enteredAt) ?? '',
        durationText: toVisitDurationText(log.visibleMs),
    };
}

/** 주소의 값을 페이지 번호로 읽는다. 1 이상의 정수가 아니면 1 이다 */
export function parseVisitPage(value: unknown): number {
    const page = typeof value === 'string' ? Number(value) : NaN;
    return Number.isInteger(page) && page >= 1 ? page : 1;
}

/**
 * 주소의 값을 사용자 목록의 탭으로 읽는다. `all` 이 아니면 처음 탭인 입력 있음이다.
 * (docs/plan/admin/logs/README.md 「사용자 목록」)
 */
export function parseVisitorFilter(value: unknown): VisitorFilter {
    return value === VISITOR_FILTER.ALL ? VISITOR_FILTER.ALL : VISITOR_FILTER.INPUT;
}

/** 전체 건수로 페이지의 수를 센다. 1건도 없어도 1페이지다 */
function toTotalPages(totalElements: number): number {
    return Math.max(1, Math.ceil(totalElements / VISIT_LIMIT.PAGE_SIZE));
}

/** 읽을 때의 하한. 이 시각보다 이른 기록은 TTL 이 아직 지우지 않았어도 읽지 않는다 */
function toRetentionStart(now: number): number {
    return now - VISIT_LIMIT.RETENTION_MS;
}

/**
 * 사용자 목록의 한 페이지. 고른 탭의 사용자를 최근 방문이 늦은 순으로 20건 낸다. 캐시하지 않는다.
 * 본 화면 수와 머문 시간 합계는 저장해 두지 않고 사용자마다 방문 기록을 세어 읽는다.
 * (docs/plan/admin/logs/README.md 「사용자 목록」 · 「보관」)
 * @param page - 페이지 번호. 1부터 센다
 * @param filter - 고른 탭
 * @param now - 지금 시각(ms)
 * @throws 사용자나 방문 기록, 고른 탭의 수를 읽지 못했을 때. 오늘의 건수와 고르지 않은 탭의 수를 읽지 못한 것은 던지지 않는다
 */
export async function getVisitorPage(
    page: number,
    filter: VisitorFilter,
    now: number = Date.now(),
): Promise<VisitorPageData> {
    const since = toRetentionStart(now);
    const size = VISIT_LIMIT.PAGE_SIZE;
    const otherFilter = filter === VISITOR_FILTER.INPUT ? VISITOR_FILTER.ALL : VISITOR_FILTER.INPUT;
    const [visitors, totalElements, otherCount, isLimitExceeded] = await Promise.all([
        visitRepository.getVisitorList(since, filter, (page - 1) * size, size),
        visitRepository.countVisitorList(since, filter),
        // 탭마다 사용자의 수를 적는다. 고르지 않은 탭의 수를 읽지 못하면 그 수만 비우고 목록은 그린다.
        // 입력 있음 탭의 복합 색인을 걸기 전에도 전체 탭은 열려야 한다
        visitRepository.countVisitorList(since, otherFilter).catch(() => null),
        // 오늘의 건수를 읽지 못하면 안내 없이 목록을 그린다
        visitRepository.getUsage(toDayKey(now)).then(
            (usage) => usage.isExceeded,
            () => false,
        ),
    ]);
    const summaries = await Promise.all(
        visitors.map((visitor) => visitRepository.getSummary(visitor.id, since)),
    );
    const counts =
        filter === VISITOR_FILTER.INPUT
            ? { [VISITOR_FILTER.INPUT]: totalElements, [VISITOR_FILTER.ALL]: otherCount }
            : { [VISITOR_FILTER.INPUT]: otherCount, [VISITOR_FILTER.ALL]: totalElements };
    return {
        content: visitors.map((visitor, index) =>
            toVisitorData(visitor, summaries[index] ?? { viewCount: 0, visibleMs: null }, now),
        ),
        totalElements,
        page,
        totalPages: toTotalPages(totalElements),
        counts,
        isLimitExceeded,
    };
}

/**
 * 사용자 상세의 한 페이지. 그 사용자가 본 화면을 오래된 것부터 20건 낸다. 캐시하지 않는다.
 * (docs/plan/admin/logs/README.md 「사용자 상세」 · 「상태」)
 * @param visitorId - 주소에 적힌 익명 ID. 형식을 믿지 않는다
 * @param page - 페이지 번호. 1부터 센다
 * @param now - 지금 시각(ms)
 * @returns 익명 ID 의 형식이 아니거나, 사용자가 없거나, 보관 기간 안의 방문 기록이 없으면 null
 * @throws 저장소를 읽지 못했을 때
 */
export async function getVisitLogPage(
    visitorId: string,
    page: number,
    now: number = Date.now(),
): Promise<VisitLogPageData | null> {
    if (!VisitorIdSchema.safeParse(visitorId).success) {
        return null;
    }
    const since = toRetentionStart(now);
    const size = VISIT_LIMIT.PAGE_SIZE;
    const [visitor, summary, logs] = await Promise.all([
        visitRepository.getVisitor(visitorId),
        visitRepository.getSummary(visitorId, since),
        visitRepository.getLogList(visitorId, since, (page - 1) * size, size),
    ]);
    if (!visitor || summary.viewCount === 0) {
        return null;
    }
    return {
        visitor: toVisitorData(visitor, summary, now),
        logs: {
            content: logs.map(toVisitLogData),
            totalElements: summary.viewCount,
            page,
            totalPages: toTotalPages(summary.viewCount),
        },
    };
}
