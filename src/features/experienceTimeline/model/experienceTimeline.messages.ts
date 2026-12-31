import type { LocaleMessages } from '@/config/locale';

const ko = {
    /** 경력이 0건일 때의 문구. 초안이다.(docs/plan/admin/experiences/README.md 검토 필요 사항의 「경력이 0건일 때」) */
    empty: '등록된 경력이 없습니다.',
    /** 지금 다니는 회사에 붙는 표시 */
    current: '재직 중',
    /** 회사 줄의 프로젝트 수. 수의 문구는 entity experience 가 만든다. 그 문구가 낱말까지 담는 언어는 그대로 적는다 */
    projects: (countText: string) => `프로젝트 ${countText}`,
    /** 회사를 한 번에 여닫는 버튼 */
    openAll: '전체 펼치기',
    closeAll: '전체 닫기',
};

const en: typeof ko = {
    empty: 'No experience has been added yet.',
    current: 'Current',
    projects: (countText: string) => countText,
    openAll: 'Expand all',
    closeAll: 'Collapse all',
};

const ja: typeof ko = {
    empty: '登録された経歴はありません。',
    current: '在職中',
    projects: (countText: string) => `プロジェクト ${countText}`,
    openAll: 'すべて開く',
    closeAll: 'すべて閉じる',
};

const zh: typeof ko = {
    empty: '还没有添加经历。',
    current: '在职',
    projects: (countText: string) => countText,
    openAll: '全部展开',
    closeAll: '全部收起',
};

/** 경력 타임라인의 문구 */
export const EXPERIENCE_TIMELINE_MESSAGES: LocaleMessages<typeof ko> = { ko, en, ja, zh };
