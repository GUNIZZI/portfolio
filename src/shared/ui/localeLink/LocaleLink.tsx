'use client';

import type { ComponentProps } from 'react';
import Link from 'next/link';

import { useLocale } from '@/shared/util/useLocale';
import { toLocalePath } from '@/config/locale';

interface OwnProps extends Omit<ComponentProps<typeof Link>, 'href'> {
    /** 언어 없는 주소. `/about`. 사이트 밖의 주소와 `#top` 같은 주소는 그대로 쓴다 */
    href: string;
    /** 참이면 `a` 로 그린다. 누르면 브라우저가 문서를 새로 받는다 */
    isDocument?: boolean;
}

/**
 * 지금 화면의 언어를 주소에 붙이는 링크. 공개 화면에서 `next/link` 대신 쓴다.
 * 영어 화면(`/en/…`)에서 `/about` 으로 가는 링크는 `/en/about` 이 된다. 한국어 화면에서는 주소가 그대로다
 */
export default function LocaleLink({ href, isDocument = false, ...props }: OwnProps) {
    const localeHref = toLocalePath(useLocale(), href);

    if (isDocument) {
        return <a href={localeHref} {...props} />;
    }
    return <Link href={localeHref} {...props} />;
}
