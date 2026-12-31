import { describe, expect, it } from 'vitest';

import { VISITOR_FILTER } from '@/entities/visit/model/visit.constants';
import type { VisitLogData } from '@/entities/visit/model/visit.types';

import { toDetailHref, toListHref } from '../visitLog.constants';
import { toPagerPage, toScreenName, toShortId, toVisitLogRowList } from '../visitLog.utils';

const PROJECTS = new Map([['abc123', '포트폴리오']]);
const POSTS = new Map([['post1', '캐시를 지우는 법']]);

function toLog(id: string, path: string): VisitLogData {
    return { id, path, enteredText: '2026.12.01 (09:30)', durationText: null };
}

describe('toShortId', () => {
    it('익명 ID 의 앞 8자를 낸다', () => {
        expect(toShortId('3f9a1c2e-7b1d-4c8a-9e2f-5a6b7c8d9e0f')).toBe('3f9a1c2e');
    });
});

describe('toScreenName', () => {
    it('메뉴의 화면은 메뉴 이름을 낸다', () => {
        expect(toScreenName('/', PROJECTS, POSTS)).toBe('Home');
        expect(toScreenName('/project', PROJECTS, POSTS)).toBe('Projects');
        expect(toScreenName('/guestbook', PROJECTS, POSTS)).toBe('Say Hi');
    });

    it('프로젝트 상세는 프로젝트 제목을 낸다', () => {
        expect(toScreenName('/project/abc123', PROJECTS, POSTS)).toBe('포트폴리오');
    });

    it('글 상세는 글 제목을 낸다', () => {
        expect(toScreenName('/blog/post1', PROJECTS, POSTS)).toBe('캐시를 지우는 법');
    });

    it('지운 프로젝트와 글은 이름이 없다', () => {
        expect(toScreenName('/project/gone', PROJECTS, POSTS)).toBeNull();
        expect(toScreenName('/blog/gone', PROJECTS, POSTS)).toBeNull();
    });

    it('프로젝트의 id 를 글에서 찾지 않는다', () => {
        expect(toScreenName('/blog/abc123', PROJECTS, POSTS)).toBeNull();
    });

    it('그 밖의 경로는 이름이 없다', () => {
        expect(toScreenName('/uses', PROJECTS, POSTS)).toBeNull();
        expect(toScreenName('/project/abc123/extra', PROJECTS, POSTS)).toBeNull();
    });
});

describe('toVisitLogRowList', () => {
    it('받은 순서대로 화면의 이름을 붙인다', () => {
        const rows = toVisitLogRowList(
            [toLog('v1', '/'), toLog('v2', '/project/abc123'), toLog('v3', '/uses')],
            [{ id: 'abc123', title: '포트폴리오' }],
            [],
        );

        expect(rows.map((row) => row.id)).toEqual(['v1', 'v2', 'v3']);
        expect(rows.map((row) => row.screenName)).toEqual(['Home', '포트폴리오', null]);
    });

    it('이을 목록이 비어도 경로는 그대로 둔다', () => {
        const rows = toVisitLogRowList([toLog('v1', '/blog/post1')], [], []);

        expect(rows).toEqual([{ ...toLog('v1', '/blog/post1'), screenName: null }]);
    });
});

describe('toPagerPage', () => {
    it('1페이지뿐이면 페이저를 그리지 않는다', () => {
        expect(toPagerPage(1, 1)).toBeNull();
    });

    it('페이지가 여럿이면 지금 페이지를 낸다', () => {
        expect(toPagerPage(2, 3)).toBe(2);
    });

    it('주소의 페이지가 전체보다 크면 돌아갈 수 있게 그린다', () => {
        expect(toPagerPage(4, 1)).toBe(4);
    });
});

describe('주소', () => {
    it('입력 있음 탭과 1페이지는 주소에 적지 않는다', () => {
        expect(toListHref()).toBe('/admin/logs');
        expect(toListHref(VISITOR_FILTER.INPUT, 2)).toBe('/admin/logs?page=2');
    });

    it('전체 탭은 주소에 적는다. 페이지와 함께 적는다', () => {
        expect(toListHref(VISITOR_FILTER.ALL)).toBe('/admin/logs?show=all');
        expect(toListHref(VISITOR_FILTER.ALL, 3)).toBe('/admin/logs?show=all&page=3');
    });

    it('상세의 주소에 익명 ID 와 페이지를 적는다', () => {
        expect(toDetailHref('3f9a1c2e-7b1d')).toBe('/admin/logs/3f9a1c2e-7b1d');
        expect(toDetailHref('3f9a1c2e-7b1d', 3)).toBe('/admin/logs/3f9a1c2e-7b1d?page=3');
    });
});
