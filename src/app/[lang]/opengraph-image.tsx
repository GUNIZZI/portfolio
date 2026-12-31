import { OG_IMAGE_CONTENT_TYPE, OG_IMAGE_SIZE, renderOgImage } from '@/_app/ogImage';
import { DEFAULT_LOCALE, isLocale, pickMessages } from '@/config/locale';
import { SITE, SITE_MESSAGES } from '@/config/site';

// 이미지의 설명은 값을 미리 적어야 해 언어마다 나누지 못한다. 한국어 제목을 쓴다
export const alt = SITE_MESSAGES.ko.title;
export const size = OG_IMAGE_SIZE;
export const contentType = OG_IMAGE_CONTENT_TYPE;

/**
 * 사이트 공통의 공유 미리보기 이미지. 자기 이미지가 없는 페이지가 모두 쓴다.
 * 이미지는 Route Handler 로 그려져 `next/root-params` 를 읽지 못한다. 언어를 params 에서 읽는다
 */
export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
    const { lang } = await params;
    const locale = isLocale(lang) ? lang : DEFAULT_LOCALE;
    const { description } = pickMessages(SITE_MESSAGES, locale);
    return renderOgImage({ label: SITE.role, title: description, locale });
}
