import { render, screen, within } from '@testing-library/react';

import type { PostAdminPageData, PostRowData } from '@/entities/post/model/post.types';

import PostTable from '../PostTable';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock('@/shared/ui/toast/ToastProvider', () => ({
    useToast: () => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn() }),
}));
vi.mock('@/shared/ui/alertDialog/ConfirmDialogProvider', () => ({
    useConfirmDialog: () => ({ addConfirmDialog: vi.fn() }),
}));
vi.mock('@/entities/post/actions/post.actions', () => ({
    setPostPublishedAction: vi.fn(() => Promise.resolve('SAVED')),
    setPostFeaturedAction: vi.fn(() => Promise.resolve('SAVED')),
    deletePostAction: vi.fn(() => Promise.resolve('SAVED')),
}));

const ROWS: PostRowData[] = [
    {
        id: 'a',
        title: '빌드 오류',
        source: 'portfolio',
        tags: ['Next.js'],
        isPublished: true,
        isFeatured: false,
        createdAtText: '2026.12.08 (10:12)',
    },
    {
        id: 'b',
        title: '숨긴 글',
        source: 'portfolio',
        tags: [],
        isPublished: false,
        isFeatured: false,
        createdAtText: null,
    },
];

const DATA: PostAdminPageData = {
    rows: ROWS,
    totalElements: ROWS.length,
    page: 1,
    counts: { all: 2, public: 1, hidden: 1 },
    featuredCount: 0,
};

/** 열의 이름을 왼쪽부터 읽는다 */
function getHeaders() {
    return screen.getAllByRole('columnheader').map((header) => header.textContent);
}

/** 제목으로 찾은 줄의 좋아요 칸 */
function getLikeCell(title: string) {
    const row = screen.getByRole('link', { name: title }).closest('tr');
    const cell = row ? within(row).getAllByRole('cell')[getHeaders().indexOf('좋아요')] : null;
    if (!cell) {
        throw new Error(`좋아요 칸이 없다: ${title}`);
    }
    return cell;
}

describe('PostTable', () => {
    it('좋아요 열을 홈 노출 열과 댓글 열의 사이에 둔다', () => {
        render(<PostTable filter="all" data={DATA} commentCounts={{}} likeCounts={{}} />);
        const headers = getHeaders();
        expect(headers.indexOf('좋아요')).toBe(headers.indexOf('홈 노출') + 1);
        expect(headers.indexOf('댓글')).toBe(headers.indexOf('좋아요') + 1);
    });

    it('좋아요 수를 숫자로 적는다', () => {
        render(<PostTable filter="all" data={DATA} commentCounts={{}} likeCounts={{ a: 12 }} />);
        expect(getLikeCell('빌드 오류')).toHaveTextContent(/^12$/);
    });

    it('좋아요를 받은 적이 없는 글은 0 을 적는다', () => {
        render(<PostTable filter="all" data={DATA} commentCounts={{}} likeCounts={{ a: 12 }} />);
        expect(getLikeCell('숨긴 글')).toHaveTextContent(/^0$/);
    });

    it('숨긴 글에도 남아 있는 수를 적는다', () => {
        render(<PostTable filter="all" data={DATA} commentCounts={{}} likeCounts={{ b: 3 }} />);
        expect(getLikeCell('숨긴 글')).toHaveTextContent(/^3$/);
    });

    it('수를 읽지 못하면 줄을 긋고 목록은 그대로 그린다', () => {
        render(<PostTable filter="all" data={DATA} commentCounts={{}} likeCounts={null} />);
        expect(getLikeCell('빌드 오류')).toHaveTextContent(/^—$/);
        expect(getLikeCell('숨긴 글')).toHaveTextContent(/^—$/);
        expect(getLikeCell('빌드 오류').querySelector('svg')).not.toBeInTheDocument();
    });

    it('좋아요 수는 버튼이 아니고 하트는 읽어 주지 않는다', () => {
        render(<PostTable filter="all" data={DATA} commentCounts={{}} likeCounts={{ a: 12 }} />);
        const cell = getLikeCell('빌드 오류');
        expect(within(cell).queryByRole('button')).not.toBeInTheDocument();
        expect(cell.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    });
});
