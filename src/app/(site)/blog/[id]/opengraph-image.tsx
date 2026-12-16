import { OG_IMAGE_CONTENT_TYPE, OG_IMAGE_SIZE, renderOgImage } from '@/_app/ogImage';
import { getPost } from '@/entities/post/services/post.services';
import { SITE } from '@/config/site';

export const size = OG_IMAGE_SIZE;
export const contentType = OG_IMAGE_CONTENT_TYPE;

/** 글의 제목을 적은 공유 미리보기 이미지. 글이 없으면 사이트의 소개를 적는다 */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const post = await getPost(id);
    return renderOgImage({ label: '블로그', title: post?.title ?? SITE.description });
}
