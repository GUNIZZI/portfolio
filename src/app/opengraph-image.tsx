import { OG_IMAGE_CONTENT_TYPE, OG_IMAGE_SIZE, renderOgImage } from '@/_app/ogImage';
import { SITE } from '@/config/site';

export const alt = SITE.title;
export const size = OG_IMAGE_SIZE;
export const contentType = OG_IMAGE_CONTENT_TYPE;

/** 사이트 공통의 공유 미리보기 이미지. 자기 이미지가 없는 페이지가 모두 쓴다 */
export default function Image() {
    return renderOgImage({ label: SITE.role, title: SITE.description });
}
