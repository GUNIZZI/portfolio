import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { PostData } from '@/entities/post/model/post.types';

import { POST_EXPLORER_MESSAGES } from '../../model/postExplorer.messages';
import type { PostFilterItem } from '../../model/postExplorer.types';
import PostFilterListView from '../PostFilterListView';
import PostRow from '../PostRow';

// 글 줄은 서버 컴포넌트라 직접 불러 결과를 넘긴다
async function toItem(
    post: Pick<PostData, 'id' | 'title' | 'source' | 'tags'>,
): Promise<PostFilterItem> {
    const data: PostData = {
        ...post,
        summary: `${post.title} 요약`,
        href: `/blog/${post.id}`,
        dateText: '2026.12.08',
        dateTime: '2026-12-08T01:00:00.000Z',
    };
    return {
        id: post.id,
        source: post.source,
        tags: post.tags,
        row: await PostRow({ post: data, no: 1, likeCount: 0, commentCount: 0 }),
    };
}

const ITEMS = await Promise.all([
    toItem({ id: 'a', title: '빌드 오류', source: 'portfolio', tags: ['Next.js'] }),
    toItem({ id: 'b', title: '색인 오류', source: 'Kozipsa', tags: ['Firestore'] }),
]);
const SOURCES = ['portfolio', 'Kozipsa'];
const TAGS = ['Next.js', 'Firestore'];

describe('PostFilterListView', () => {
    it('글 줄은 상세로 가는 링크이고 제목 · 출처 · 태그 · 작성일을 적는다', () => {
        render(
            <PostFilterListView
                items={ITEMS}
                sources={SOURCES}
                tags={TAGS}
                source={null}
                tag={null}
            />,
        );
        const link = screen.getByRole('link', { name: /빌드 오류/ });
        expect(link).toHaveAttribute('href', '/blog/a');
        expect(link).toHaveTextContent('portfolio');
        expect(link).toHaveTextContent('Next.js');
        expect(link).toHaveTextContent('2026.12.08');
        expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(2);
    });

    it('고른 출처와 태그에 맞는 글만 그리고, 고른 버튼을 aria-pressed 로 알린다', () => {
        render(
            <PostFilterListView
                items={ITEMS}
                sources={SOURCES}
                tags={TAGS}
                source="Kozipsa"
                tag={null}
                onSelectSource={vi.fn()}
                onSelectTag={vi.fn()}
            />,
        );
        expect(screen.queryByRole('link', { name: /빌드 오류/ })).not.toBeInTheDocument();
        expect(screen.getByRole('link', { name: /색인 오류/ })).toBeInTheDocument();
        const group = screen.getByRole('group', { name: '출처 선택' });
        expect(group).toContainElement(
            screen.getByRole('button', { name: 'Kozipsa', pressed: true }),
        );
    });

    it('버튼을 누르면 고른 값을 알리고, 전체는 null 을 알린다', async () => {
        const onSelectSource = vi.fn();
        const onSelectTag = vi.fn();
        render(
            <PostFilterListView
                items={ITEMS}
                sources={SOURCES}
                tags={TAGS}
                source="Kozipsa"
                tag={null}
                onSelectSource={onSelectSource}
                onSelectTag={onSelectTag}
            />,
        );
        await userEvent.click(screen.getByRole('button', { name: 'Firestore' }));
        expect(onSelectTag).toHaveBeenCalledWith('Firestore');
        const sourceGroup = screen.getByRole('group', { name: '출처 선택' });
        await userEvent.click(within(sourceGroup).getByRole('button', { name: '전체' }));
        expect(onSelectSource).toHaveBeenCalledWith(null);
    });

    it('맞는 글이 없으면 문구를 그리고, 주소를 읽기 전에는 버튼을 누를 수 없다', () => {
        render(
            <PostFilterListView
                items={ITEMS}
                sources={SOURCES}
                tags={TAGS}
                source="portfolio"
                tag="Firestore"
            />,
        );
        expect(screen.getByText(POST_EXPLORER_MESSAGES.ko.noMatch)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Kozipsa' })).toBeDisabled();
    });
});
