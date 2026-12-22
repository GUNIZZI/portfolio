import type { UseGroupKey } from './uses.constants';

/** 도구 1개 */
export interface UseItemData {
    /** 도구 이름 */
    name: string;
    /** 종류. 노트북 · 편집기 같은 말 */
    kind: string;
    /** 어디에 어떻게 쓰는지 한 줄 */
    note: string;
}

/** 묶음 1개 */
export interface UseGroupData {
    /** 섹션의 id 와 같다 */
    key: UseGroupKey;
    /** 적은 순서 그대로다 */
    items: UseItemData[];
}

/** 「사용 도구」 페이지가 그리는 내용 전체 */
export interface UsesData {
    /** 머리의 한 줄 소개 */
    summary: string;
    /** 묶음. 그리는 순서는 페이지가 정한다 */
    groups: Record<UseGroupKey, UseGroupData>;
}
