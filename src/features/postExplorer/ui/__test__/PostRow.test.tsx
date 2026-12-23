import { render, screen, within } from '@testing-library/react';

import type { PostData } from '@/entities/post/model/post.types';

import { POST_EXPLORER_TEXT } from '../../model/postExplorer.constants';
import PostRow from '../PostRow';

const POST: PostData = {
    id: 'a',
    title: '빌드 오류',
    summary: '빌드 오류 요약',
    source: 'portfolio',
    tags: ['Next.js'],
    href: '/blog/a',
    dateText: '2026.12.08',
    dateTime: '2026-12-08T01:00:00.000Z',
};

describe('PostRow', () => {
    it('좋아요 수를 이름과 함께 적는다', () => {
        render(<PostRow post={POST} no={1} likeCount={12} commentCount={3} />);
        const name = screen.getByText(POST_EXPLORER_TEXT.LIKE_COUNT);
        expect(name).toHaveClass('sr-only');
        expect(name.parentElement).toHaveTextContent(`${POST_EXPLORER_TEXT.LIKE_COUNT}12`);
    });

    it('좋아요가 없는 글도 0 을 숫자로 적는다', () => {
        render(<PostRow post={POST} no={1} likeCount={0} commentCount={3} />);
        const name = screen.getByText(POST_EXPLORER_TEXT.LIKE_COUNT);
        expect(name.parentElement).toHaveTextContent(`${POST_EXPLORER_TEXT.LIKE_COUNT}0`);
    });

    it('좋아요 수를 댓글 수의 앞에 둔다', () => {
        render(<PostRow post={POST} no={1} likeCount={12} commentCount={3} />);
        const like = screen.getByText(POST_EXPLORER_TEXT.LIKE_COUNT);
        const comment = screen.getByText('댓글');
        expect(like.compareDocumentPosition(comment)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });

    it('좋아요 수는 버튼이 아니고 하트는 읽어 주지 않는다', () => {
        render(<PostRow post={POST} no={1} likeCount={12} commentCount={3} />);
        const link = screen.getByRole('link', { name: /빌드 오류/ });
        expect(within(link).queryByRole('button')).not.toBeInTheDocument();
        const count = screen.getByText(POST_EXPLORER_TEXT.LIKE_COUNT).parentElement;
        expect(count).not.toHaveAttribute('tabindex');
        expect(count?.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    });
});
