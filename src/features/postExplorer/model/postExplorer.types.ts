import type { ReactNode } from 'react';

/** 목록에 놓을 글 한 건 */
export interface PostFilterItem {
    /** 글의 id. 목록이 줄을 구분할 때 쓴다 */
    id: string;
    /** 거르는 기준. 출처 */
    source: string;
    /** 거르는 기준. 태그 */
    tags: string[];
    /** 서버에서 그린 글 줄 */
    row: ReactNode;
}
