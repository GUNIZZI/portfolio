import { connection } from 'next/server';

import { getPostLikeCount } from '@/entities/post/services/post.services';

import PostLikeButton from './PostLikeButton';

interface OwnProps {
    /** 글의 id */
    id: string;
}

/**
 * 읽지 못하면 null 을 반환한다. 읽지 못한 화면은 미리 그려 두지 않는다.
 * 미리 그려 두면 저장소가 돌아온 뒤에도 좋아요 버튼이 없는 화면이 남는다.
 * 댓글 영역과 같은 방식이다.(src/features/commentThread/ui/CommentThread.tsx)
 */
async function loadCount(id: string): Promise<number | null> {
    try {
        return await getPostLikeCount(id);
    } catch (error) {
        console.error(error);
        // 요청마다 다시 읽게 한다
        await connection();
        return null;
    }
}

/**
 * 좋아요의 수를 읽어 버튼을 그린다. 본문과 따로 읽으므로 Suspense 안에 둔다.
 * 수를 읽지 못하면 좋아요 버튼을 그리지 않는다. 본문과 공유 버튼은 그대로다.(docs/plan/blog/README.md 「좋아요」)
 */
export default async function PostLike({ id }: OwnProps) {
    const count = await loadCount(id);
    if (count === null) return null;

    return <PostLikeButton id={id} count={count} />;
}
