import type { LocaleMessages } from '@/config/locale';

const ko = {
    /** 공개한 글이 하나도 없을 때 */
    empty: '아직 글이 없습니다.',
    /** 고른 출처와 태그에 맞는 글이 없을 때 */
    noMatch: '조건에 맞는 글이 없습니다.',
    /** 글 줄의 좋아요 수 앞에서 스크린 리더에만 읽어 주는 이름 */
    likeCount: '좋아요',
    /** 글 줄의 댓글 수 앞에서 스크린 리더에만 읽어 주는 이름 */
    commentCount: '댓글',
    /** 필터 줄의 이름 */
    source: '출처',
    tag: '태그',
    /** 필터의 첫 버튼. 거르지 않는다 */
    all: '전체',
    /** 필터 버튼 묶음의 이름 */
    select: (label: string) => `${label} 선택`,
};

const en: typeof ko = {
    empty: 'No posts yet.',
    noMatch: 'No posts match these filters.',
    likeCount: 'Likes',
    commentCount: 'Comments',
    source: 'Source',
    tag: 'Tag',
    all: 'All',
    select: (label: string) => `Choose ${label.toLowerCase()}`,
};

const ja: typeof ko = {
    empty: '記事はまだありません。',
    noMatch: '条件に合う記事がありません。',
    likeCount: 'いいね',
    commentCount: 'コメント',
    source: '出典',
    tag: 'タグ',
    all: 'すべて',
    select: (label: string) => `${label}を選択`,
};

const zh: typeof ko = {
    empty: '还没有文章。',
    noMatch: '没有符合条件的文章。',
    likeCount: '点赞',
    commentCount: '评论',
    source: '来源',
    tag: '标签',
    all: '全部',
    select: (label: string) => `选择${label}`,
};

/** 블로그의 목록이 띄우는 문구와 필터의 문구.(docs/plan/blog/README.md 「화면 문구」) */
export const POST_EXPLORER_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
