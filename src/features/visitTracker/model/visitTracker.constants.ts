/**
 * 익명 ID 를 두는 localStorage 의 키. 값은 `crypto.randomUUID()` 가 만든 값이다.
 * 첫 방문 때 만들어 넣고, 그 뒤의 방문 기록에 같은 값을 붙인다.(docs/plan/admin/logs/README.md 「사용자 식별」)
 */
export const VISITOR_ID_STORAGE_KEY = 'portfolio:visitorId';

/**
 * 관리자 표시를 두는 localStorage 의 키. 이 키가 있으면 수집기가 서버로 보내지 않는다.
 * 로그인을 뺀 관리 화면을 그릴 때 남기고, 로그아웃해도 지우지 않는다.(docs/plan/admin/logs/README.md 「관리자 방문 제외」)
 */
export const ADMIN_MARK_STORAGE_KEY = 'portfolio:adminMark';

/** 관리자 표시의 값. 수집기는 값을 읽지 않고 키가 있는지만 본다 */
export const ADMIN_MARK_VALUE = '1';

/**
 * 사람의 입력으로 보는 이벤트. 하나라도 받으면 그 뒤의 전송에 입력 표시를 싣는다.
 * scroll 은 넣지 않는다. 스크립트가 화면을 내려도 생긴다.(docs/plan/admin/logs/README.md 「입력 표시」)
 */
export const INPUT_EVENTS = [
    'pointerdown',
    'pointermove',
    'wheel',
    'keydown',
    'touchstart',
] as const;

/**
 * 익명 ID 의 모양. `crypto.randomUUID()` 가 만드는 소문자 UUID v4 다.
 * entity `visit` 의 스키마와 같은 모양이다. 스키마를 가져오면 zod 가 모든 공개 화면의 번들에 들어가 다시 적었다. 함께 고친다.
 * (src/entities/visit/model/visit.schemas.ts 의 `UUID_PATTERN`)
 */
export const VISITOR_ID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
