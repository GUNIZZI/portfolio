import 'server-only';

import { Timestamp } from 'firebase-admin/firestore';

import { getFirestoreDb } from '@/shared/util/firebaseAdmin';

import {
    NOTIFICATION_STATE_COLLECTION,
    NOTIFICATION_STATE_DOC,
} from '../model/notification.constants';
import type { NotificationStateResponse } from '../model/notification.types';

export interface NotificationRepository {
    /**
     * 알림을 확인한 기록을 읽는다. 문서가 없으면 확인한 적이 없는 것으로 낸다
     * @see {@link NotificationStateResponse}
     */
    getState(): Promise<NotificationStateResponse>;

    /**
     * 알림을 마지막으로 확인한 시각을 적는다
     * @param checkedAt - 확인한 시각(ISO 8601)
     */
    saveCheckedAt(checkedAt: string): Promise<void>;
}

function getStateDoc() {
    return getFirestoreDb().collection(NOTIFICATION_STATE_COLLECTION).doc(NOTIFICATION_STATE_DOC);
}

export const notificationRepository: NotificationRepository = {
    async getState() {
        const snapshot = await getStateDoc().get();
        const checkedAt: unknown = snapshot.get('checkedAt');
        return {
            checkedAt: checkedAt instanceof Timestamp ? checkedAt.toDate().toISOString() : null,
        };
    },

    async saveCheckedAt(checkedAt) {
        await getStateDoc().set({ checkedAt: Timestamp.fromDate(new Date(checkedAt)) });
    },
};
