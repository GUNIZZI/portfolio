import { OG_IMAGE_CONTENT_TYPE, OG_IMAGE_SIZE, renderOgImage } from '@/_app/ogImage';
import { PAGE_MESSAGES } from '@/_app/page.messages';
import { getPost } from '@/entities/post/services/post.services';
import { DEFAULT_LOCALE, isLocale, pickMessages } from '@/config/locale';
import { SITE_MESSAGES } from '@/config/site';

export const size = OG_IMAGE_SIZE;
export const contentType = OG_IMAGE_CONTENT_TYPE;

/**
 * 글의 제목을 적은 공유 미리보기 이미지. 글이 없으면 사이트의 소개를 적는다.
 * 이미지는 Route Handler 로 그려져 `next/root-params` 를 읽지 못한다. 언어를 params 에서 읽는다
 */
export default async function Image({ params }: { params: Promise<{ lang: string; id: string }> }) {
    const { lang, id } = await params;
    const locale = isLocale(lang) ? lang : DEFAULT_LOCALE;
    const post = await getPost(id);
    return renderOgImage({
        label: pickMessages(PAGE_MESSAGES, locale).blog.title,
        title: post?.title ?? pickMessages(SITE_MESSAGES, locale).description,
        locale,
    });
}
