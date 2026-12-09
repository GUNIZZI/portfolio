import { POST_API_ERROR } from '@/entities/post/model/post.constants';
import { POST_SAVE_STATUS } from '@/entities/post/model/post.types';
import { isPostApiToken, uploadPostImage } from '@/entities/post/services/post.services';

/**
 * 글의 본문에 넣을 이미지 1장을 받아 이미지 저장소에 올린다. 작성 스킬(/blog-write)이 글을 보내기 전에 부른다.
 * 요청의 본문이 파일의 내용이다. 파일의 이름은 주소의 `name` 으로 받는다.
 * 글 등록과 같은 등록 토큰을 검사한다.(docs/plan/admin/posts/README.md 「등록 API」)
 */
export async function POST(request: Request): Promise<Response> {
    if (!isPostApiToken(request.headers.get('authorization'))) {
        return Response.json({ error: POST_API_ERROR.UNAUTHORIZED }, { status: 401 });
    }

    const bytes = new Uint8Array(await request.arrayBuffer());
    const fileName = new URL(request.url).searchParams.get('name') ?? 'image';
    let result;
    try {
        result = await uploadPostImage(bytes, fileName);
    } catch (error) {
        console.error(error);
        return Response.json({ error: POST_API_ERROR.IMAGE_UPLOAD }, { status: 500 });
    }
    if (result.status === POST_SAVE_STATUS.INVALID) {
        return Response.json({ error: result.message }, { status: 400 });
    }
    return Response.json({ src: result.src }, { status: 201 });
}
