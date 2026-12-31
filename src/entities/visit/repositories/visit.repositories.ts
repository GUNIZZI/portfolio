import 'server-only';

import { AggregateField, FieldValue, Timestamp } from 'firebase-admin/firestore';

import { getFirestoreDb } from '@/shared/util/firebaseAdmin';

import {
    VISIT_CHANGE_KIND,
    VISIT_DEVICE,
    VISIT_LOG_COLLECTION,
    VISIT_USAGE_COLLECTION,
    type VisitDevice,
    VISITOR_COLLECTION,
    VISITOR_FILTER,
    type VisitorFilter,
} from '../model/visit.constants';
import type {
    VisitChange,
    VisitLogResponse,
    VisitorProfile,
    VisitorResponse,
    VisitState,
    VisitSummaryResponse,
    VisitUsageResponse,
} from '../model/visit.types';

export interface VisitRepository {
    /**
     * 최근 방문이 늦은 사용자부터 읽는다
     * @param since - 최근 방문이 이 시각(ms)보다 이른 사용자는 읽지 않는다
     * @param filter - 고른 탭. 입력 표시가 있는 사용자만 읽을지 정한다
     * @param offset - 건너뛸 수
     * @param limit - 읽을 수
     * @see {@link VisitorResponse}
     */
    getVisitorList(
        since: number,
        filter: VisitorFilter,
        offset: number,
        limit: number,
    ): Promise<VisitorResponse[]>;

    /**
     * 사용자의 수를 센다
     * @param since - 최근 방문이 이 시각(ms)보다 이른 사용자는 세지 않는다
     * @param filter - 셀 탭. 입력 표시가 있는 사용자만 셀지 정한다
     */
    countVisitorList(since: number, filter: VisitorFilter): Promise<number>;

    /**
     * 사용자 1명을 읽는다
     * @param id - 익명 ID
     * @returns 그 익명 ID 의 사용자가 없으면 null
     */
    getVisitor(id: string): Promise<VisitorResponse | null>;

    /**
     * 사용자 1명의 방문 기록을 오래된 것부터 읽는다
     * @param visitorId - 익명 ID
     * @param since - 연 시각이 이 시각(ms)보다 이른 기록은 읽지 않는다
     * @param offset - 건너뛸 수
     * @param limit - 읽을 수
     * @see {@link VisitLogResponse}
     */
    getLogList(
        visitorId: string,
        since: number,
        offset: number,
        limit: number,
    ): Promise<VisitLogResponse[]>;

    /**
     * 사용자 1명의 방문 기록 건수와 머문 시간의 합을 센다. 문서를 읽지 않고 집계 조회로 센다
     * @param visitorId - 익명 ID
     * @param since - 연 시각이 이 시각(ms)보다 이른 기록은 세지 않는다
     */
    getSummary(visitorId: string, since: number): Promise<VisitSummaryResponse>;

    /**
     * 하루에 쌓은 건수를 읽는다
     * @param dayKey - 하루를 가리키는 값. `2026-12-29`
     * @returns 그날의 문서가 없으면 0건이고 넘지 않은 것이다
     */
    getUsage(dayKey: string): Promise<VisitUsageResponse>;

    /**
     * 방문 기록 1건의 지금 상태를 읽어 판정한 대로 쓴다. 읽고 쓰는 사이에 다른 요청이 끼어들지 못한다
     * @param viewId - 방문 ID
     * @param visitorId - 익명 ID
     * @param dayKey - 하루를 가리키는 값. `2026-12-29`
     * @param decide - 지금 상태를 바탕으로 할 일을 반환한다. null 을 반환하면 쓰지 않는다
     * @returns 저장소에 썼으면 true
     */
    updateVisit(
        viewId: string,
        visitorId: string,
        dayKey: string,
        decide: (state: VisitState) => VisitChange | null,
    ): Promise<boolean>;
}

function toIsoString(value: unknown): string | null {
    return value instanceof Timestamp ? value.toDate().toISOString() : null;
}

function toNumber(value: unknown): number | null {
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function toString(value: unknown): string {
    return typeof value === 'string' ? value : '';
}

/** 항목이 없거나 빈 글이면 null 이다. 기기와 위치를 쌓기 전에 만든 사용자에는 항목이 없다 */
function toFilledString(value: unknown): string | null {
    return typeof value === 'string' && value !== '' ? value : null;
}

function toDevice(value: unknown): VisitDevice | null {
    return value === VISIT_DEVICE.MOBILE || value === VISIT_DEVICE.DESKTOP ? value : null;
}

function toLogResponse(id: string, data: FirebaseFirestore.DocumentData): VisitLogResponse {
    return {
        id,
        visitorId: toString(data['visitorId']),
        path: toString(data['path']),
        enteredAt: toIsoString(data['enteredAt']),
        visibleMs: toNumber(data['visibleMs']),
    };
}

function toVisitorResponse(id: string, data: FirebaseFirestore.DocumentData): VisitorResponse {
    return {
        id,
        firstSeenAt: toIsoString(data['firstSeenAt']),
        lastSeenAt: toIsoString(data['lastSeenAt']),
        device: toDevice(data['device']),
        country: toFilledString(data['country']),
        region: toFilledString(data['region']),
        city: toFilledString(data['city']),
        hasInput: data['hasInput'] === true,
    };
}

function toUsageResponse(data: FirebaseFirestore.DocumentData | undefined): VisitUsageResponse {
    return { count: toNumber(data?.['count']) ?? 0, isExceeded: data?.['exceeded'] === true };
}

/**
 * 기기와 위치를 사용자의 문서에 쓸 항목으로 바꾼다. 위치는 묶음째 바꾼다
 * @param profile - 받은 기기와 위치. 받지 못한 것은 들어 있지 않다
 * @param isUpdate - 이미 있는 문서를 고치는가. 그러면 위치의 빈 항목을 지워 앞 방문의 값이 남지 않게 한다
 */
function toProfileFields(profile: VisitorProfile, isUpdate: boolean): Record<string, unknown> {
    const fields: Record<string, unknown> = {};
    if (profile.device !== undefined) {
        fields['device'] = profile.device;
    }
    if (profile.location !== undefined) {
        for (const [key, value] of Object.entries(profile.location)) {
            if (value !== null) {
                fields[key] = value;
            } else if (isUpdate) {
                fields[key] = FieldValue.delete();
            }
        }
    }
    return fields;
}

/**
 * 최근 방문이 보관 기간 안인 사용자를 최근 방문이 늦은 순으로 읽는 조회. 목록과 건수가 같은 조건을 쓴다.
 * 전체 탭은 항목 하나로 걸러 정렬해 복합 색인이 필요 없다.
 * 입력 있음 탭은 hasInput 까지 걸러 복합 색인(hasInput 오름차순 · lastSeenAt 내림차순)이 있어야 한다.
 * 건수를 세는 조회에도 같은 정렬을 두어 색인 하나를 함께 쓴다
 */
function getVisitorQuery(since: number, filter: VisitorFilter) {
    const collection = getFirestoreDb().collection(VISITOR_COLLECTION);
    const base =
        filter === VISITOR_FILTER.INPUT ? collection.where('hasInput', '==', true) : collection;
    return base
        .where('lastSeenAt', '>=', Timestamp.fromMillis(since))
        .orderBy('lastSeenAt', 'desc');
}

/** 사용자 1명의 보관 기간 안 방문 기록. 목록과 두 집계 조회가 같은 조건을 쓴다 */
function getLogQuery(visitorId: string, since: number) {
    return getFirestoreDb()
        .collection(VISIT_LOG_COLLECTION)
        .where('visitorId', '==', visitorId)
        .where('enteredAt', '>=', Timestamp.fromMillis(since));
}

export const visitRepository: VisitRepository = {
    async getVisitorList(since, filter, offset, limit) {
        const snapshot = await getVisitorQuery(since, filter).offset(offset).limit(limit).get();
        return snapshot.docs.map((doc) => toVisitorResponse(doc.id, doc.data()));
    },

    async countVisitorList(since, filter) {
        const snapshot = await getVisitorQuery(since, filter).count().get();
        return snapshot.data().count;
    },

    async getVisitor(id) {
        const snapshot = await getFirestoreDb().collection(VISITOR_COLLECTION).doc(id).get();
        const data = snapshot.data();
        return data ? toVisitorResponse(snapshot.id, data) : null;
    },

    async getLogList(visitorId, since, offset, limit) {
        // visitorId 와 enteredAt 을 함께 쓰는 조회라 복합 색인(visitorId 오름차순 · enteredAt 오름차순)이 있어야 한다
        const snapshot = await getLogQuery(visitorId, since)
            .orderBy('enteredAt', 'asc')
            .offset(offset)
            .limit(limit)
            .get();
        return snapshot.docs.map((doc) => toLogResponse(doc.id, doc.data()));
    },

    async getSummary(visitorId, since) {
        const query = getLogQuery(visitorId, since);
        /*
         * 건수와 합을 조회 하나로 묶지 않는다. 합을 세는 조회는 visibleMs 까지 든 색인
         * (visitorId · enteredAt · visibleMs 오름차순)을 쓰고, 그 색인에는 머문 시간을 받지 못한 기록이 없다.
         * 묶으면 그런 기록이 건수에서 빠진다.(2026-12-29 저장소에 조회를 보내 필요한 색인을 확인)
         */
        const [count, duration] = await Promise.all([
            query.count().get(),
            query
                .aggregate({
                    sum: AggregateField.sum('visibleMs'),
                    // 합은 받은 값이 없어도 0 이다. 평균이 null 인지로 받은 값이 있는지 가린다
                    average: AggregateField.average('visibleMs'),
                })
                .get(),
        ]);
        const { sum, average } = duration.data();
        return { viewCount: count.data().count, visibleMs: average === null ? null : sum };
    },

    async getUsage(dayKey) {
        const snapshot = await getFirestoreDb()
            .collection(VISIT_USAGE_COLLECTION)
            .doc(dayKey)
            .get();
        return toUsageResponse(snapshot.data());
    },

    async updateVisit(viewId, visitorId, dayKey, decide) {
        const db = getFirestoreDb();
        const logDoc = db.collection(VISIT_LOG_COLLECTION).doc(viewId);
        const visitorDoc = db.collection(VISITOR_COLLECTION).doc(visitorId);
        const usageDoc = db.collection(VISIT_USAGE_COLLECTION).doc(dayKey);
        return db.runTransaction(async (transaction) => {
            const log = await transaction.get(logDoc);
            const logData = log.data();
            if (logData) {
                // 머문 시간을 바꾸는 요청은 방문 기록 1개만 읽고 쓴다. 그날의 건수는 건드리지 않는다
                const change = decide({
                    log: {
                        visitorId: toString(logData['visitorId']),
                        path: toString(logData['path']),
                        visibleMs: toNumber(logData['visibleMs']),
                    },
                });
                const isDuration = change?.kind === VISIT_CHANGE_KIND.DURATION;
                const hasInput =
                    change?.kind === VISIT_CHANGE_KIND.INPUT || (isDuration && change.hasInput);
                // 입력 표시가 실린 요청에서만 사용자를 읽는다. 트랜잭션은 쓰기 전에 모두 읽어야 한다
                const visitor = hasInput ? await transaction.get(visitorDoc) : null;
                // 표시는 한 번만 적는다. 사용자의 문서가 없으면 만들지 않는다
                const isMarking = visitor?.exists === true && visitor.get('hasInput') !== true;
                if (isDuration) {
                    transaction.update(logDoc, { visibleMs: change.visibleMs });
                }
                if (isMarking) {
                    transaction.update(visitorDoc, { hasInput: true });
                }
                return isDuration || isMarking;
            }

            // 트랜잭션은 쓰기 전에 모두 읽어야 한다. 사용자가 있는지도 여기서 읽는다
            const [usage, visitor] = await transaction.getAll(usageDoc, visitorDoc);
            const change = decide({ log: null, usage: toUsageResponse(usage?.data()) });
            if (change?.kind === VISIT_CHANGE_KIND.EXCEEDED) {
                transaction.set(usageDoc, { exceeded: true }, { merge: true });
                return true;
            }
            if (change?.kind !== VISIT_CHANGE_KIND.CREATE) {
                return false;
            }

            const enteredAt = Timestamp.fromMillis(change.enteredAt);
            const expireAt = Timestamp.fromMillis(change.expireAt);
            transaction.create(logDoc, {
                visitorId,
                path: change.path,
                enteredAt,
                expireAt,
                // 머문 시간을 받기 전에는 항목을 두지 않는다
                ...(change.visibleMs === null ? {} : { visibleMs: change.visibleMs }),
            });
            if (visitor?.exists) {
                // 같은 사용자의 두 방문이 요청과 반대 순서로 쓰일 수 있다. 처음 방문은 이른 값을, 최근 방문과 만료는 늦은 값을 남긴다
                const savedFirst: unknown = visitor.get('firstSeenAt');
                const savedLast: unknown = visitor.get('lastSeenAt');
                const isEarlier =
                    savedFirst instanceof Timestamp && change.enteredAt < savedFirst.toMillis();
                const isLater =
                    !(savedLast instanceof Timestamp) || change.enteredAt > savedLast.toMillis();
                // 입력 표시는 방문의 순서와 상관없이 남긴다. 이미 있으면 다시 적지 않는다
                const isMarking = change.hasInput && visitor.get('hasInput') !== true;
                const next = {
                    ...(isEarlier ? { firstSeenAt: enteredAt } : {}),
                    ...(isMarking ? { hasInput: true } : {}),
                    // 기기와 위치는 최근 방문의 것이다. 받지 못한 것은 저장된 값이 남는다
                    ...(isLater
                        ? {
                              lastSeenAt: enteredAt,
                              expireAt,
                              ...toProfileFields(change.profile, true),
                          }
                        : {}),
                };
                if (isEarlier || isLater || isMarking) {
                    transaction.update(visitorDoc, next);
                }
            } else {
                transaction.set(visitorDoc, {
                    firstSeenAt: enteredAt,
                    lastSeenAt: enteredAt,
                    expireAt,
                    ...toProfileFields(change.profile, false),
                    // 입력을 받기 전에는 항목을 두지 않는다
                    ...(change.hasInput ? { hasInput: true } : {}),
                });
            }
            transaction.set(
                usageDoc,
                { count: toUsageResponse(usage?.data()).count + 1 },
                { merge: true },
            );
            return true;
        });
    },
};
