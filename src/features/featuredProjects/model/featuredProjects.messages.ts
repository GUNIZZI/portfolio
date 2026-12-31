import type { LocaleMessages } from '@/config/locale';

const ko = {
    /** 제목 아래 한 줄. 한국어 화면에서도 영어로 적고, 일본어 · 중국어 화면에서만 옮긴다.(2027-01-01 사용자 결정) */
    subtitle: 'Here are some of my recent projects.',
    /** 홈에 올린 프로젝트가 없을 때 */
    empty: '아직 소개할 프로젝트가 없어요.',
    /** 썸네일이 없는 카드의 그림 자리 이름 */
    noImage: '대표 이미지 없음',
    /** 썸네일이 없는 카드의 그림 자리에 적는 글 */
    imagePlaceholder: '[썸네일 이미지 교체]',
    /** 기간 · 역할 앞에서 스크린 리더에만 읽어 주는 이름 */
    period: '기간',
    role: '역할',
    /** 카드의 링크 이름 */
    open: (title: string) => `${title} 열기`,
};

const en: typeof ko = {
    subtitle: 'Here are some of my recent projects.',
    empty: 'No projects to show yet.',
    noImage: 'No cover image',
    imagePlaceholder: '[Thumbnail placeholder]',
    period: 'Period',
    role: 'Role',
    open: (title: string) => `Open ${title}`,
};

const ja: typeof ko = {
    subtitle: '最近のプロジェクトをいくつかご紹介します。',
    empty: '紹介できるプロジェクトはまだありません。',
    noImage: 'メイン画像なし',
    imagePlaceholder: '[サムネイル画像を差し替え]',
    period: '期間',
    role: '役割',
    open: (title: string) => `${title} を開く`,
};

const zh: typeof ko = {
    subtitle: '这里是我最近做的一些项目。',
    empty: '还没有可以展示的项目。',
    noImage: '没有封面图片',
    imagePlaceholder: '[缩略图占位]',
    period: '时间',
    role: '角色',
    open: (title: string) => `查看 ${title}`,
};

/** 작업 카드와 홈의 대표 작업 섹션 문구 */
export const FEATURED_PROJECTS_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
