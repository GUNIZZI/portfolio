import 'server-only';

import { z } from 'zod';

const ServerEnvSchema = z.object({
    FIREBASE_PROJECT_ID: z.string().min(1),
    // 서비스 계정의 주소다. 로그인에 쓰는 관리자 메일을 넣으면 Firebase 가 계정을 찾지 못한다
    FIREBASE_CLIENT_EMAIL: z.string().endsWith('.gserviceaccount.com'),
    // .env 에는 줄바꿈을 \n 글자로 적는다. 키로 쓰려면 실제 줄바꿈으로 되돌려야 한다
    FIREBASE_PRIVATE_KEY: z
        .string()
        .min(1)
        .transform((key) => key.replaceAll('\\n', '\n')),
    FIREBASE_WEB_API_KEY: z.string().min(1),
    ADMIN_UID: z.string().min(1),
    // GA4 속성의 숫자 id 다. G- 로 시작하는 측정 id 가 아니다. 없어도 다른 관리 화면은 동작하고 대시보드만 값을 받지 못한다
    GA_PROPERTY_ID: z.string().regex(/^\d+$/).optional(),
    // 방명록과 댓글이 방문자의 IP 를 해시로 바꿀 때 섞는 비밀 값. 없으면 낙서와 댓글을 남기지 못하고 다른 화면은 동작한다
    GUESTBOOK_IP_SALT: z.string().min(16).optional(),
    // 'true' 면 방명록과 댓글이 도배 한도를 보지 않는다. 시험할 때만 켠다. 배포한 곳에는 넣지 않는다
    GUESTBOOK_SKIP_RATE_LIMIT: z.enum(['true', 'false']).optional(),
    // 방명록과 댓글의 AI 검수가 쓰는 Claude API 키. 없으면 남긴 낙서와 댓글이 모두 보류된다
    ANTHROPIC_API_KEY: z.string().min(1).optional(),
    // 블로그의 등록 API 가 요청을 받을지 정하는 비밀 값. 없으면 등록 API 가 모든 요청을 거절하고 다른 화면은 동작한다
    POST_API_TOKEN: z.string().min(32).optional(),
    // 휴대폰 알림(카카오톡 나에게 보내기)이 쓰는 카카오 앱의 REST API 키. 없으면 알림을 보내지 않고 다른 화면은 동작한다
    KAKAO_REST_API_KEY: z.string().min(1).optional(),
    // 카카오 앱의 클라이언트 시크릿. 콘솔에서 켜 두었을 때만 넣는다
    KAKAO_CLIENT_SECRET: z.string().min(1).optional(),
    // 휴대폰 알림(텔레그램)이 쓰는 봇의 토큰. BotFather 가 준다. 대화 id 와 함께 있어야 보낸다
    // 두 값의 형식은 여기서 보지 않는다. 잘못 적어도 텔레그램 발송만 실패해야 한다(src/shared/util/telegramMemo.ts)
    TELEGRAM_BOT_TOKEN: z.string().optional(),
    // 봇이 메시지를 보낼 대화의 id. pnpm telegram-connect 가 알려 준다
    TELEGRAM_CHAT_ID: z.string().optional(),
});

export type ServerEnvType = z.infer<typeof ServerEnvSchema>;

let cached: ServerEnvType | null = null;

/**
 * 서버 전용 환경 변수를 검증해 반환한다.
 * 처음 부를 때 읽는다. 모듈을 불러올 때 읽으면 환경 변수가 없는 곳에서 빌드가 실패한다.
 */
export function getServerEnv(): ServerEnvType {
    cached ??= ServerEnvSchema.parse(process.env);
    return cached;
}
