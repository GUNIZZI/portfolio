import type { VisitLogData } from '@/entities/visit/model/visit.types';

/** 화면의 이름을 이을 대상 1건. 프로젝트와 글이 같은 모양으로 들어온다 */
export interface ScreenTitleData {
    id: string;
    title: string;
}

/** 사용자 상세의 표가 그리는 1행. 방문 기록에 화면의 이름을 붙였다 */
export interface VisitLogRowData extends VisitLogData {
    /** 화면의 이름. 메뉴 이름 · 프로젝트 제목 · 글 제목이다. 찾지 못하면 null 이고 경로만 적는다 */
    screenName: string | null;
}
