import type { LocaleMessages } from '@/config/locale';

const ko = {
    /** 제목 아래 한 줄. 한국어 화면에서도 영어로 적고, 일본어 · 중국어 화면에서만 옮긴다.(2027-01-01 사용자 결정) */
    subtitle: 'Problems I solved in real projects.',
    /** 홈에 올린 글이 없을 때 */
    empty: '아직 소개할 글이 없어요.',
};

const en: typeof ko = {
    subtitle: 'Problems I solved in real projects.',
    empty: 'No posts to show yet.',
};

const ja: typeof ko = {
    subtitle: '実際のプロジェクトで解決した問題の記録です。',
    empty: '紹介できる記事はまだありません。',
};

const zh: typeof ko = {
    subtitle: '我在实际项目中解决过的问题。',
    empty: '还没有可以展示的文章。',
};

/** 홈의 기술 글 섹션 문구 */
export const FEATURED_POSTS_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
