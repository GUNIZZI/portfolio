import type { LocaleMessages } from '@/config/locale';

const ko = {
    /** 줄의 이름 */
    group: '공유와 좋아요',
    /** 좋아요 버튼의 이름. 수를 읽었으면 뒤에 수를 붙여 읽는다 */
    like: '좋아요',
    /** 수를 읽은 뒤의 좋아요 버튼 이름 */
    likeWithCount: (count: number) => `좋아요 ${count}`,
    /** 공유 버튼의 이름. 누르면 공유 모달이 뜬다 */
    share: '공유',
    /** 공유 모달의 제목. 모달의 이름이 된다 */
    shareTitle: '공유하기',
    /** 공유 모달의 소제목. 주소 칸의 이름이 된다 */
    urlHeading: '주소',
    /** 공유 모달의 소제목. 수단의 줄의 이름이 된다 */
    targetHeading: '공유할 곳',
    /** 주소 칸 오른쪽 끝의 복사 버튼의 이름 */
    copy: '주소 복사',
    /** 수단의 이름표. 수단 버튼의 이름이 된다 */
    kakao: '카카오톡',
    x: 'X',
    facebook: '페이스북',
    /** 기기 공유 시트를 여는 수단의 이름표 */
    otherApp: '다른 앱',
    /** 스크린 리더에만 읽어 준다. 눈에는 복사 버튼의 체크로 알린다 */
    copied: '주소를 복사했습니다.',
    /** 주소 칸 아래에 적는다 */
    copyFailed: '주소를 복사하지 못했습니다.',
    kakaoFailed: '카카오톡 공유를 열지 못했습니다.',
    shareFailed: '공유 창을 열지 못했습니다.',
    likeFailed: '좋아요를 반영하지 못했습니다.',
    /** 앞뒤 글 링크 묶음의 이름 */
    pager: '다른 글',
    prev: '이전 글',
    next: '다음 글',
};

const en: typeof ko = {
    group: 'Share and like',
    like: 'Like',
    likeWithCount: (count: number) => `Like ${count}`,
    share: 'Share',
    shareTitle: 'Share',
    urlHeading: 'Link',
    targetHeading: 'Share to',
    copy: 'Copy link',
    kakao: 'KakaoTalk',
    x: 'X',
    facebook: 'Facebook',
    otherApp: 'Other apps',
    copied: 'Link copied.',
    copyFailed: 'Could not copy the link.',
    kakaoFailed: 'Could not open KakaoTalk sharing.',
    shareFailed: 'Could not open the share sheet.',
    likeFailed: 'Could not save your like.',
    pager: 'Other posts',
    prev: 'Previous post',
    next: 'Next post',
};

const ja: typeof ko = {
    group: '共有といいね',
    like: 'いいね',
    likeWithCount: (count: number) => `いいね ${count}`,
    share: '共有',
    shareTitle: '共有する',
    urlHeading: 'リンク',
    targetHeading: '共有先',
    copy: 'リンクをコピー',
    kakao: 'カカオトーク',
    x: 'X',
    facebook: 'Facebook',
    otherApp: '他のアプリ',
    copied: 'リンクをコピーしました。',
    copyFailed: 'リンクをコピーできませんでした。',
    kakaoFailed: 'カカオトークの共有を開けませんでした。',
    shareFailed: '共有画面を開けませんでした。',
    likeFailed: 'いいねを反映できませんでした。',
    pager: '他の記事',
    prev: '前の記事',
    next: '次の記事',
};

const zh: typeof ko = {
    group: '分享和点赞',
    like: '点赞',
    likeWithCount: (count: number) => `点赞 ${count}`,
    share: '分享',
    shareTitle: '分享',
    urlHeading: '链接',
    targetHeading: '分享到',
    copy: '复制链接',
    kakao: 'KakaoTalk',
    x: 'X',
    facebook: 'Facebook',
    otherApp: '其他应用',
    copied: '链接已复制。',
    copyFailed: '链接复制失败。',
    kakaoFailed: '无法打开 KakaoTalk 分享。',
    shareFailed: '无法打开分享面板。',
    likeFailed: '点赞保存失败。',
    pager: '其他文章',
    prev: '上一篇',
    next: '下一篇',
};

/**
 * 글 상세의 문구. 공유 · 좋아요 줄과 앞뒤 글 링크다.
 * 공유 · 좋아요 줄은 댓글과 같은 합니다체다.(docs/plan/blog/README.md 「화면 문구」)
 */
export const POST_DETAIL_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
