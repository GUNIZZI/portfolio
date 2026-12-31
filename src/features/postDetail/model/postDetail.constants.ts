/**
 * 누른 표시를 두는 localStorage 의 키. 값은 누른 글의 id 를 담은 JSON 배열이다.
 * 서버로 보내지 않는다.(docs/plan/blog/README.md 「좋아요」)
 */
export const LIKED_POST_STORAGE_KEY = 'portfolio:likedPosts';

/** localStorage 에 쓸 수 있는지 확인할 때 잠깐 썼다 지우는 키 */
export const LIKED_POST_PROBE_KEY = 'portfolio:likedPosts:probe';

/** 복사한 뒤 복사 버튼의 아이콘을 체크로 두는 시간(ms).(docs/plan/blog/README.md 「공유」) */
export const COPIED_MARK_MS = 2000;

/**
 * X 와 페이스북의 공유 화면 주소. 값은 쿼리로 붙인다.(postDetail.utils.ts 의 toXShareUrl · toFacebookShareUrl)
 * X 는 Post Web Intent 다. text 와 url 을 받는다.
 * (https://docs.x.com/x-for-websites/post-button/guides/web-intent, 2026-12-23 확인)
 * 페이스북은 주소를 u 로 받는다. 공식 문서의 공유 대화상자(dialog/share)는 앱 ID 가 있어야 해서 쓰지 않았다.
 * 이 주소는 공식 문서에서 확인하지 못했다.(https://developers.facebook.com/docs/sharing/reference/share-dialog, 2026-12-23 확인)
 */
export const SHARE_ENDPOINT = {
    X: 'https://x.com/intent/tweet',
    FACEBOOK: 'https://www.facebook.com/sharer/sharer.php',
} as const;

/**
 * 카카오 JavaScript SDK. 주소 · 버전 · integrity 는 카카오 개발자 문서의 「JavaScript SDK 다운로드」 에 적힌 값이다.
 * 버전을 올릴 때는 integrity 를 함께 바꾼다. 값이 맞지 않으면 브라우저가 SDK 를 실행하지 않는다.
 * (https://developers.kakao.com/docs/latest/ko/javascript/download, 2026-12-23 확인)
 */
export const KAKAO_SDK = {
    SRC: 'https://t1.kakaocdn.net/kakao_js_sdk/2.8.5/kakao.min.js',
    INTEGRITY: 'sha384-v6JKY3z4FUkWq21oZDHZe74YvuPk/WUrVLrDHTBojHXClOSa3iXy7sCXPY1jkFbj',
} as const;
