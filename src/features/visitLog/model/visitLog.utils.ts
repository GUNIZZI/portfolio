import type { VisitLogData } from '@/entities/visit/model/visit.types';
import { NAV_ITEMS } from '@/config/nav';

import { SHORT_ID_LENGTH } from './visitLog.constants';
import type { ScreenTitleData, VisitLogRowData } from './visitLog.types';

/** 프로젝트 상세의 경로. `/project/<id>` */
const PROJECT_PATH = /^\/project\/([^/]+)$/;

/** 글 상세의 경로. `/blog/<id>` */
const POST_PATH = /^\/blog\/([^/]+)$/;

/** 사용자 목록에 적는 익명 ID. 앞 8자다 */
export function toShortId(visitorId: string): string {
    return visitorId.slice(0, SHORT_ID_LENGTH);
}

/** 경로가 상세의 것이면 그 id 의 제목을 찾는다 */
function findTitle(
    path: string,
    pattern: RegExp,
    titles: ReadonlyMap<string, string>,
): string | null {
    const id = pattern.exec(path)?.[1];
    return id === undefined ? null : (titles.get(id) ?? null);
}

/**
 * 경로에서 화면의 이름을 찾는다. 메뉴의 화면은 메뉴 이름, 프로젝트와 글의 상세는 제목이다.
 * (docs/plan/admin/logs/README.md 「사용자 상세」)
 * @param path - 방문 기록의 경로. 쿼리와 해시가 없다
 * @param projectTitles - 프로젝트의 id 와 제목
 * @param postTitles - 글의 id 와 제목
 * @returns 그 밖의 경로와 지운 프로젝트 · 글은 null. 화면은 경로만 적는다
 */
export function toScreenName(
    path: string,
    projectTitles: ReadonlyMap<string, string>,
    postTitles: ReadonlyMap<string, string>,
): string | null {
    const menu = NAV_ITEMS.find((item) => item.href === path);
    if (menu) {
        return menu.label;
    }
    return findTitle(path, PROJECT_PATH, projectTitles) ?? findTitle(path, POST_PATH, postTitles);
}

/**
 * 방문 기록에 화면의 이름을 붙인다. 순서는 받은 그대로다.
 * entity 끼리는 서로 부르지 않아 여기서 합친다.(docs/architecture.md 3절)
 * @param logs - 사용자 상세의 한 페이지
 * @param projects - 제목을 이을 프로젝트
 * @param posts - 제목을 이을 글
 */
export function toVisitLogRowList(
    logs: readonly VisitLogData[],
    projects: readonly ScreenTitleData[],
    posts: readonly ScreenTitleData[],
): VisitLogRowData[] {
    const projectTitles = new Map(projects.map((project) => [project.id, project.title]));
    const postTitles = new Map(posts.map((post) => [post.id, post.title]));

    return logs.map((log) => ({
        ...log,
        screenName: toScreenName(log.path, projectTitles, postTitles),
    }));
}

/**
 * 페이저에 넘길 페이지. 1페이지뿐이면 페이저를 그리지 않는다.
 * 주소의 페이지가 전체보다 크면 돌아갈 번호가 있어야 해 그린다
 * @returns 페이저를 그리지 않으면 null
 */
export function toPagerPage(page: number, totalPages: number): number | null {
    return totalPages > 1 || page > 1 ? page : null;
}
