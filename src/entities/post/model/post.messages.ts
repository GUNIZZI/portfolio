import type { LocaleMessages } from '@/config/locale';

const ko = {
    /** 태그 목록의 이름. 스크린 리더에만 읽어 준다 */
    tags: '태그',
};

const en: typeof ko = {
    tags: 'Tags',
};

const ja: typeof ko = {
    tags: 'タグ',
};

const zh: typeof ko = {
    tags: '标签',
};

/** 글을 화면에 그릴 때 붙이는 문구 */
export const POST_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
