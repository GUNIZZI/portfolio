import { revalidateTag } from 'next/cache';

import { POST_API_ERROR, POST_CACHE_TAG } from '@/entities/post/model/post.constants';
import { POST_SAVE_STATUS } from '@/entities/post/model/post.types';
import { createPost, isPostApiToken } from '@/entities/post/services/post.services';

/**
 * 블로그의 글 1건을 받아 숨김으로 등록한다. 작성 스킬(/blog-write)이 부른다.
 * 세션이 아니라 등록 토큰을 검사한다. 다른 저장소에서 부르는 요청이라 로그인한 브라우저가 없다.
 * 서버 액션이 아니라 라우트인 것도 같은 이유다.(docs/plan/admin/posts/README.md 「등록 API」)
 */
export async function POST(request: Request): Promise<Response> {
    if (!isPostApiToken(request.headers.get('authorization'))) {
        return Response.json({ error: POST_API_ERROR.UNAUTHORIZED }, { status: 401 });
    }

    let draft: unknown;
    try {
        draft = await request.json();
    } catch {
        return Response.json({ error: POST_API_ERROR.INVALID_JSON }, { status: 400 });
    }

    const result = await createPost(draft);
    if (result.status === POST_SAVE_STATUS.INVALID) {
        return Response.json({ error: result.message }, { status: 400 });
    }
    // 관리 화면의 목록이 등록한 글을 바로 그리게, 낡은 캐시를 내주지 않는다.
    // 라우트에서는 updateTag 를 부를 수 없다.(node_modules/next/dist/docs/01-app/03-api-reference/04-functions/updateTag.md)
    revalidateTag(POST_CACHE_TAG, { expire: 0 });
    return Response.json({ id: result.id }, { status: 201 });
}
