import { FieldValue, Timestamp } from 'firebase-admin/firestore';

import { VISIT_CHANGE_KIND } from '../../model/visit.constants';
import type { VisitChange, VisitorProfile } from '../../model/visit.types';
import { visitRepository } from '../visit.repositories';

type DocData = Record<string, unknown>;

interface DocRef {
    path: string;
}

/** 저장소를 흉내 낸 것. 문서를 `<컬렉션>/<id>` 로 간직한다. 실제 Firestore 에는 요청을 보내지 않는다 */
const store = vi.hoisted(() => new Map<string, Record<string, unknown>>());

vi.mock('@/shared/util/firebaseAdmin', () => {
    function toSnapshot(ref: DocRef) {
        const data = store.get(ref.path);
        return {
            exists: data !== undefined,
            data: () => data,
            get: (field: string) => data?.[field],
        };
    }
    const transaction = {
        get: (ref: DocRef) => Promise.resolve(toSnapshot(ref)),
        getAll: (...refs: DocRef[]) => Promise.resolve(refs.map(toSnapshot)),
        create: (ref: DocRef, data: DocData) => {
            store.set(ref.path, data);
        },
        update: (ref: DocRef, data: DocData) => {
            const next = { ...store.get(ref.path), ...data };
            // 실제 저장소처럼 지우라는 표식이 든 항목은 없앤다
            for (const [key, value] of Object.entries(next)) {
                if (value instanceof FieldValue) {
                    Reflect.deleteProperty(next, key);
                }
            }
            store.set(ref.path, next);
        },
        set: (ref: DocRef, data: DocData, options?: { merge?: boolean }) => {
            store.set(ref.path, options?.merge ? { ...store.get(ref.path), ...data } : data);
        },
    };
    const db = {
        collection: (name: string) => ({
            doc: (id: string) => {
                const ref: DocRef = { path: `${name}/${id}` };
                return { ...ref, get: () => Promise.resolve({ id, ...toSnapshot(ref) }) };
            },
        }),
        runTransaction: <T>(run: (value: typeof transaction) => Promise<T>) => run(transaction),
    };
    return { getFirestoreDb: () => db };
});

const VISITOR_ID = '22222222-2222-4222-9222-222222222222';
const DAY_KEY = '2026-12-29';
/** 한국 시각 2026-12-29 10:12 */
const NOW = Date.parse('2026-12-29T01:12:00.000Z');
const MINUTE_MS = 60 * 1000;
const SEOUL_MOBILE: VisitorProfile = {
    device: 'mobile',
    location: { country: 'KR', region: '11', city: 'Gangnam-gu' },
};
/** SEOUL_MOBILE 을 쓴 뒤 사용자의 문서에 남는 항목 */
const SEOUL_MOBILE_FIELDS = { device: 'mobile', country: 'KR', region: '11', city: 'Gangnam-gu' };

function toCreate(enteredAt: number, profile: VisitorProfile, hasInput = false): VisitChange {
    return {
        kind: VISIT_CHANGE_KIND.CREATE,
        path: '/project',
        visibleMs: null,
        enteredAt,
        expireAt: enteredAt + MINUTE_MS,
        profile,
        hasInput,
    };
}

/** 방문 기록 1건을 새로 만든다. 방문 ID 는 부를 때마다 달라야 한다 */
function createVisit(viewId: string, enteredAt: number, profile: VisitorProfile, hasInput = false) {
    return visitRepository.updateVisit(viewId, VISITOR_ID, DAY_KEY, () =>
        toCreate(enteredAt, profile, hasInput),
    );
}

function readVisitor(): DocData | undefined {
    return store.get(`visitors/${VISITOR_ID}`);
}

beforeEach(() => {
    store.clear();
});

describe('사용자에 기기와 위치 적기', () => {
    it('사용자를 처음 만들 때 받은 기기와 위치를 함께 적는다', async () => {
        await createVisit('view-1', NOW, SEOUL_MOBILE);

        expect(readVisitor()).toMatchObject(SEOUL_MOBILE_FIELDS);
    });

    it('받은 항목이 없으면 항목을 두지 않는다', async () => {
        await createVisit('view-1', NOW, {});

        expect(Object.keys(readVisitor() ?? {}).toSorted()).toEqual([
            'expireAt',
            'firstSeenAt',
            'lastSeenAt',
        ]);
    });

    it('더 늦은 방문이 오면 그 방문의 기기와 위치로 덮어쓴다', async () => {
        await createVisit('view-1', NOW, SEOUL_MOBILE);
        await createVisit('view-2', NOW + MINUTE_MS, {
            device: 'desktop',
            location: { country: 'US', region: 'CA', city: 'San Francisco' },
        });

        expect(readVisitor()).toMatchObject({
            device: 'desktop',
            country: 'US',
            region: 'CA',
            city: 'San Francisco',
            lastSeenAt: Timestamp.fromMillis(NOW + MINUTE_MS),
        });
    });

    it('위치는 묶음째 바꾼다. 국가만 받은 늦은 방문에 앞 방문의 시 · 도와 도시가 남지 않는다', async () => {
        await createVisit('view-1', NOW, SEOUL_MOBILE);
        await createVisit('view-2', NOW + MINUTE_MS, {
            device: 'desktop',
            location: { country: 'JP', region: null, city: null },
        });

        const visitor = readVisitor();
        expect(visitor).toMatchObject({ device: 'desktop', country: 'JP' });
        expect(visitor).not.toHaveProperty('region');
        expect(visitor).not.toHaveProperty('city');
    });

    it('위치를 받지 못한 늦은 방문은 저장된 위치를 그대로 두고 기기만 바꾼다', async () => {
        await createVisit('view-1', NOW, SEOUL_MOBILE);
        await createVisit('view-2', NOW + MINUTE_MS, { device: 'desktop' });

        expect(readVisitor()).toMatchObject({ ...SEOUL_MOBILE_FIELDS, device: 'desktop' });
    });

    it('사용자를 처음 만들 때 위치의 빈 항목은 두지 않는다', async () => {
        await createVisit('view-1', NOW, {
            location: { country: 'JP', region: null, city: null },
        });

        const visitor = readVisitor();
        expect(visitor).toMatchObject({ country: 'JP' });
        expect(visitor).not.toHaveProperty('region');
        expect(visitor).not.toHaveProperty('city');
    });

    it('기기와 위치를 하나도 받지 못한 늦은 방문은 저장된 값을 그대로 둔다', async () => {
        await createVisit('view-1', NOW, SEOUL_MOBILE);
        await createVisit('view-2', NOW + MINUTE_MS, {});

        expect(readVisitor()).toMatchObject({
            ...SEOUL_MOBILE_FIELDS,
            lastSeenAt: Timestamp.fromMillis(NOW + MINUTE_MS),
        });
    });

    it('최근 방문보다 이른 방문이 늦게 쓰이면 덮어쓰지 않는다. 처음 방문만 당긴다', async () => {
        await createVisit('view-1', NOW, SEOUL_MOBILE);
        await createVisit('view-2', NOW - MINUTE_MS, {
            device: 'desktop',
            location: { country: 'US', region: null, city: null },
        });

        expect(readVisitor()).toMatchObject({
            ...SEOUL_MOBILE_FIELDS,
            firstSeenAt: Timestamp.fromMillis(NOW - MINUTE_MS),
            lastSeenAt: Timestamp.fromMillis(NOW),
        });
    });

    it('최근 방문과 같은 시각의 방문은 덮어쓰지 않는다', async () => {
        await createVisit('view-1', NOW, SEOUL_MOBILE);
        await createVisit('view-2', NOW, {
            device: 'desktop',
            location: { country: 'US', region: null, city: null },
        });

        expect(readVisitor()).toMatchObject(SEOUL_MOBILE_FIELDS);
    });

    it('방문 기록에는 기기와 위치를 두지 않는다', async () => {
        await createVisit('view-1', NOW, SEOUL_MOBILE);

        expect(Object.keys(store.get('visitLogs/view-1') ?? {}).toSorted()).toEqual([
            'enteredAt',
            'expireAt',
            'path',
            'visitorId',
        ]);
    });

    it('머문 시간만 바꾸는 요청은 사용자를 건드리지 않는다', async () => {
        await createVisit('view-1', NOW, SEOUL_MOBILE);
        const saved = readVisitor();

        const isWritten = await visitRepository.updateVisit('view-1', VISITOR_ID, DAY_KEY, () => ({
            kind: VISIT_CHANGE_KIND.DURATION,
            visibleMs: 5000,
            hasInput: false,
        }));

        expect(isWritten).toBe(true);
        expect(readVisitor()).toBe(saved);
        expect(store.get('visitLogs/view-1')).toMatchObject({ visibleMs: 5000 });
    });
});

describe('사용자에 입력 표시 적기', () => {
    it('입력 표시가 없는 방문으로 만든 사용자에는 항목을 두지 않는다', async () => {
        await createVisit('view-1', NOW, SEOUL_MOBILE);

        expect(readVisitor()).not.toHaveProperty('hasInput');
    });

    it('입력 표시가 실린 방문으로 사용자를 만들면 함께 적는다', async () => {
        await createVisit('view-1', NOW, SEOUL_MOBILE, true);

        expect(readVisitor()).toMatchObject({ hasInput: true });
    });

    it('머문 시간을 바꾸는 요청에 입력 표시가 실렸으면 사용자에 적는다', async () => {
        await createVisit('view-1', NOW, SEOUL_MOBILE);

        const isWritten = await visitRepository.updateVisit('view-1', VISITOR_ID, DAY_KEY, () => ({
            kind: VISIT_CHANGE_KIND.DURATION,
            visibleMs: 5000,
            hasInput: true,
        }));

        expect(isWritten).toBe(true);
        expect(readVisitor()).toMatchObject({ hasInput: true, ...SEOUL_MOBILE_FIELDS });
        expect(store.get('visitLogs/view-1')).toMatchObject({ visibleMs: 5000 });
    });

    it('머문 시간이 바뀌지 않는 요청도 입력 표시만 적는다. 방문 기록은 건드리지 않는다', async () => {
        await createVisit('view-1', NOW, SEOUL_MOBILE);
        const savedLog = store.get('visitLogs/view-1');

        const isWritten = await visitRepository.updateVisit('view-1', VISITOR_ID, DAY_KEY, () => ({
            kind: VISIT_CHANGE_KIND.INPUT,
        }));

        expect(isWritten).toBe(true);
        expect(readVisitor()).toMatchObject({ hasInput: true });
        expect(store.get('visitLogs/view-1')).toBe(savedLog);
    });

    it('이미 표시가 있는 사용자는 다시 쓰지 않는다', async () => {
        await createVisit('view-1', NOW, SEOUL_MOBILE, true);
        const saved = readVisitor();

        const isWritten = await visitRepository.updateVisit('view-1', VISITOR_ID, DAY_KEY, () => ({
            kind: VISIT_CHANGE_KIND.INPUT,
        }));

        expect(isWritten).toBe(false);
        expect(readVisitor()).toBe(saved);
    });

    it('사용자의 문서가 없으면 입력 표시만으로 만들지 않는다', async () => {
        await createVisit('view-1', NOW, SEOUL_MOBILE);
        store.delete(`visitors/${VISITOR_ID}`);

        const isWritten = await visitRepository.updateVisit('view-1', VISITOR_ID, DAY_KEY, () => ({
            kind: VISIT_CHANGE_KIND.INPUT,
        }));

        expect(isWritten).toBe(false);
        expect(readVisitor()).toBeUndefined();
    });

    it('새 방문에 실린 입력 표시는 이미 있는 사용자에 적는다. 최근 방문보다 이른 방문이어도 적는다', async () => {
        await createVisit('view-1', NOW, SEOUL_MOBILE);
        await createVisit('view-2', NOW, {}, true);

        expect(readVisitor()).toMatchObject({ hasInput: true, ...SEOUL_MOBILE_FIELDS });
    });

    it('입력 표시가 없는 늦은 방문은 저장된 표시를 지우지 않는다', async () => {
        await createVisit('view-1', NOW, SEOUL_MOBILE, true);
        await createVisit('view-2', NOW + MINUTE_MS, {});

        expect(readVisitor()).toMatchObject({ hasInput: true });
    });

    it('표시가 없는 문서는 false 로, 있는 문서는 true 로 읽는다', async () => {
        await createVisit('view-1', NOW, SEOUL_MOBILE);
        expect(await visitRepository.getVisitor(VISITOR_ID)).toMatchObject({ hasInput: false });

        await createVisit('view-2', NOW + MINUTE_MS, {}, true);
        expect(await visitRepository.getVisitor(VISITOR_ID)).toMatchObject({ hasInput: true });
    });
});

describe('사용자 읽기', () => {
    it('저장된 기기와 위치를 읽는다', async () => {
        await createVisit('view-1', NOW, SEOUL_MOBILE);

        expect(await visitRepository.getVisitor(VISITOR_ID)).toMatchObject({
            id: VISITOR_ID,
            ...SEOUL_MOBILE_FIELDS,
        });
    });

    it('항목이 없는 사용자는 null 로 읽는다. 기기와 위치를 쌓기 전에 만든 문서다', async () => {
        await createVisit('view-1', NOW, {});

        expect(await visitRepository.getVisitor(VISITOR_ID)).toMatchObject({
            device: null,
            country: null,
            region: null,
            city: null,
        });
    });

    it('기기가 아는 값이 아니면 null 로 읽는다', async () => {
        store.set(`visitors/${VISITOR_ID}`, { device: 'tablet', country: '' });

        expect(await visitRepository.getVisitor(VISITOR_ID)).toMatchObject({
            device: null,
            country: null,
        });
    });
});
