import type { NextRequest } from 'next/server';

import { SESSION_COOKIE_NAME } from '@/entities/session/model/session.constants';
import {
    isVisitCollected,
    parseVisitBody,
    readVisitLocation,
    saveVisit,
} from '@/entities/visit/services/visit.services';

/**
 * 공개 화면의 수집기가 보낸 방문 기록 1건을 받아 쌓는다. 화면을 열 때와 숨겨질 때 부른다.
 * 서버 액션이 아니라 라우트인 것은 화면이 숨겨지거나 닫힐 때의 전송을 주소로 보내야 해서다.
 * 세션을 검사하지 않는다. 누구나 부르고, 세션 쿠키가 있으면 관리자의 방문이라 버린다.
 * 쿠키는 있는지만 본다. src/proxy.ts 의 1차 검사와 같은 기준이다.
 * 쌓았든 버렸든 쓰지 못했든 같은 응답을 준다. 버린 이유를 알리지 않는다.
 * (docs/plan/admin/logs/README.md 「전송」 · 「관리자 방문 제외」)
 */
export async function POST(request: NextRequest): Promise<Response> {
    try {
        const hasSession = request.cookies.has(SESSION_COOKIE_NAME);
        // 쌓지 않을 요청은 본문을 읽지 않는다
        if (!isVisitCollected() || hasSession) {
            return new Response(null, { status: 204 });
        }
        // 본문을 글로 읽는다. 수집기가 Content-Type 을 무엇으로 보내도 받는다
        // 위치는 Vercel 이 붙인 헤더에서 읽는다. IP 는 읽지 않는다
        await saveVisit(
            parseVisitBody(await request.text()),
            hasSession,
            readVisitLocation(request.headers),
        );
    } catch (error) {
        console.error(error);
    }
    return new Response(null, { status: 204 });
}
