import { z } from 'zod';

import { VISIT_DEVICE, VISIT_EXCLUDED_PATHS, VISIT_LIMIT } from './visit.constants';

/** `crypto.randomUUID()` 가 만드는 값의 모양. 소문자 UUID v4 다 */
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** 익명 ID. 사용자 상세의 주소에 적힌 값을 가릴 때도 쓴다 */
export const VisitorIdSchema = z.string().regex(UUID_PATTERN);

/** 쌓지 않는 경로이거나 그 아래의 경로인지 본다. `/administrator` 는 `/admin` 아래가 아니다 */
function isExcludedPath(path: string): boolean {
    return VISIT_EXCLUDED_PATHS.some(
        (excluded) => path === excluded || path.startsWith(`${excluded}/`),
    );
}

/** 본 화면의 경로. 쿼리와 해시가 붙은 값은 받지 않는다 */
const VisitPathSchema = z
    .string()
    .max(VISIT_LIMIT.PATH_MAX)
    .startsWith('/')
    .refine((path) => !/[?#]/.test(path) && !isExcludedPath(path));

/**
 * 수집기가 쌓는 라우트로 보내는 값. 화면을 열 때와 숨겨질 때의 모양이 같다.
 * 서버가 이 스키마로 검증한다. 수집기는 타입만 가져오고, ID 의 모양과 경로 판정은 features/visitTracker 에 다시 적었다. 함께 고친다.
 * (docs/plan/admin/logs/README.md 「전송 값」)
 */
export const VisitPayloadSchema = z.object({
    /** 방문 ID */
    viewId: z.string().regex(UUID_PATTERN),
    /** 익명 ID */
    visitorId: VisitorIdSchema,
    /** 경로(`location.pathname`) */
    path: VisitPathSchema,
    /** 그때까지의 머문 시간 합(밀리초). 화면을 열 때는 넣지 않는다 */
    visibleMs: z.number().int().min(0).optional(),
    /**
     * 모바일인지 데스크톱인지. 두 전송에 모두 싣는다.
     * 값이 없거나 틀려도 요청을 버리지 않고 기기 없이 쌓는다
     */
    device: z.enum([VISIT_DEVICE.MOBILE, VISIT_DEVICE.DESKTOP]).optional().catch(undefined),
    /**
     * 입력 표시. 수집기는 사람의 입력을 받은 뒤에만 보내고 언제나 `true` 로 싣는다.
     * 값이 없거나 `true` 가 아니면 요청을 버린다. 화면만 열고 떠나는 로봇의 방문을 쌓지 않는다.
     * 저장소에는 적지 않는다.(2026-12-31 사용자 결정)
     */
    hasInput: z.literal(true),
});
export type VisitPayloadType = z.infer<typeof VisitPayloadSchema>;
