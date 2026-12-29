import 'server-only';

import { after } from 'next/server';

import type { AdminMemoData } from './adminMemo';
import { sendKakaoMemo } from './kakaoMemo';
import { sendTelegramMemo } from './telegramMemo';

/**
 * 관리자에게 메시지 1건을 카카오톡과 텔레그램으로 보낸다.
 * 한 곳에 보내지 못해도 다른 곳에는 보낸다. 보내지 못한 곳은 오류만 기록한다.
 * @param now - 지금 시각(ms)
 */
export async function sendAdminMemo(memo: AdminMemoData, now: number): Promise<void> {
    const results = await Promise.allSettled([sendKakaoMemo(memo, now), sendTelegramMemo(memo)]);
    for (const result of results) {
        if (result.status === 'rejected') {
            console.error(result.reason);
        }
    }
}

/**
 * 응답을 보낸 뒤에 관리자에게 메시지 1건을 보낸다. 방명록과 댓글이 함께 쓴다.
 * 방문자를 기다리게 하지 않고, 보내지 못해도 낙서와 댓글의 저장은 그대로 끝난다.
 * @param memo - 보낼 메시지. 저장소를 읽어야 만들 수 있으면 함수로 넘긴다. null 을 내면 보내지 않는다
 */
export function notifyAdmin(memo: AdminMemoData | (() => Promise<AdminMemoData | null>)): void {
    after(async () => {
        try {
            const resolved = typeof memo === 'function' ? await memo() : memo;
            if (resolved) {
                await sendAdminMemo(resolved, Date.now());
            }
        } catch (error) {
            console.error(error);
        }
    });
}
