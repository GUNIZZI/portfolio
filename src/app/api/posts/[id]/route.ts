import { revalidateTag } from 'next/cache';

import { POST_API_ERROR, POST_CACHE_TAG } from '@/entities/post/model/post.constants';
import { POST_SAVE_STATUS } from '@/entities/post/model/post.types';
import {
    getPostDraft,
    isPostApiToken,
    updatePostDraft,
} from '@/entities/post/services/post.services';

/**
 * 공개 여부와 관계없이 블로그 글 한 편을 반환한다. 작성 스킬(/blog-write)이 수정 전에 원문을 조회할 때 사용한다.
 * 글 등록과 같은 등록 토큰을 검사한다.(docs/plan/admin/posts/README.md 「조회 · 수정 API」)
 */
export async function GET(
    request: Request,
    context: RouteContext<'/api/posts/[id]'>,
): Promise<Response> {
    if (!isPostApiToken(request.headers.get('authorization'))) {
        return Response.json({ error: POST_API_ERROR.UNAUTHORIZED }, { status: 401 });
    }

    const { id } = await context.params;
    const post = await getPostDraft(id);
    if (!post) {
        return Response.json({ error: POST_API_ERROR.NOT_FOUND }, { status: 404 });
    }
    return Response.json(post);
}

/**
 * 블로그의 글 1건을 고친다. 작성 스킬(/blog-write)이 부른다. 공개 여부는 바꾸지 않는다.
 * 글 등록과 같은 등록 토큰을 검사한다.(docs/plan/admin/posts/README.md 「조회 · 수정 API」)
 */
export async function PUT(
    request: Request,
    context: RouteContext<'/api/posts/[id]'>,
): Promise<Response> {
    if (!isPostApiToken(request.headers.get('authorization'))) {
        return Response.json({ error: POST_API_ERROR.UNAUTHORIZED }, { status: 401 });
    }

    let draft: unknown;
    try {
        draft = await request.json();
    } catch {
        return Response.json({ error: POST_API_ERROR.INVALID_JSON }, { status: 400 });
    }

    const { id } = await context.params;
    const result = await updatePostDraft(id, draft);
    if (result.status === POST_SAVE_STATUS.INVALID) {
        return Response.json({ error: result.message }, { status: 400 });
    }
    if (result.status === POST_SAVE_STATUS.NOT_FOUND) {
        return Response.json({ error: POST_API_ERROR.NOT_FOUND }, { status: 404 });
    }
    // 공개한 글이면 공개 화면이, 숨긴 글이면 관리 화면이 고친 내용을 바로 그리게 낡은 캐시를 내주지 않는다.
    // 라우트에서는 updateTag 를 부를 수 없다.(node_modules/next/dist/docs/01-app/03-api-reference/04-functions/updateTag.md)
    revalidateTag(POST_CACHE_TAG, { expire: 0 });
    return Response.json({ id });
}
