import type { LocaleMessages } from '@/config/locale';

const ko = {
    /** 썸네일이 없을 때 그림 자리의 이름과 그 자리에 적는 글 */
    noImage: '대표 이미지 없음',
    noImageText: '대표 이미지가 없습니다.',
    /** 본문을 적지 않았을 때 */
    noBody: '아직 프로젝트 상세 내용이 없습니다.',
    /** 메타 칸의 항목 이름 */
    team: '팀',
    role: '역할',
    scope: '담당 범위',
    period: '기간',
    stack: '기술',
    links: '링크',
    /** 새 탭으로 열리는 링크의 이름 */
    newTab: (label: string) => `${label} (새 탭)`,
    /** 앞뒤 프로젝트 링크 묶음의 이름 */
    pager: '다른 프로젝트',
    prev: '이전 프로젝트',
    next: '다음 프로젝트',
};

const en: typeof ko = {
    noImage: 'No cover image',
    noImageText: 'There is no cover image.',
    noBody: 'Project details have not been written yet.',
    team: 'Team',
    role: 'Role',
    scope: 'Scope',
    period: 'Period',
    stack: 'Stack',
    links: 'Links',
    newTab: (label: string) => `${label} (opens in a new tab)`,
    pager: 'Other projects',
    prev: 'Previous project',
    next: 'Next project',
};

const ja: typeof ko = {
    noImage: 'メイン画像なし',
    noImageText: 'メイン画像がありません。',
    noBody: 'プロジェクトの詳細はまだありません。',
    team: 'チーム',
    role: '役割',
    scope: '担当範囲',
    period: '期間',
    stack: '技術',
    links: 'リンク',
    newTab: (label: string) => `${label}（新しいタブ）`,
    pager: '他のプロジェクト',
    prev: '前のプロジェクト',
    next: '次のプロジェクト',
};

const zh: typeof ko = {
    noImage: '没有封面图片',
    noImageText: '没有封面图片。',
    noBody: '项目详情还没有写。',
    team: '团队',
    role: '角色',
    scope: '负责范围',
    period: '时间',
    stack: '技术栈',
    links: '链接',
    newTab: (label: string) => `${label}（在新标签页打开）`,
    pager: '其他项目',
    prev: '上一个项目',
    next: '下一个项目',
};

/** 프로젝트 상세의 문구. 제목 · 요약 · 본문 · 역할 이름은 저장소에서 읽는다 */
export const PROJECT_DETAIL_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
