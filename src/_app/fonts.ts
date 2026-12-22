import { Caveat, East_Sea_Dokdo, Noto_Sans_KR, Permanent_Marker } from 'next/font/google';

import { cn } from '@/shared/util/cn';

// 서체 선택의 근거는 docs/design.md 2절에 정리했다
const notoSansKr = Noto_Sans_KR({
    variable: '--font-noto-sans-kr',
    subsets: ['latin'],
    display: 'swap',
});
const permanentMarker = Permanent_Marker({
    variable: '--font-permanent-marker',
    weight: '400',
    subsets: ['latin'],
    display: 'swap',
});
const caveat = Caveat({
    variable: '--font-caveat',
    weight: '700',
    subsets: ['latin'],
    display: 'swap',
});

// 방명록의 낙서에만 쓴다. 한글 글꼴이라 미리 받지 않고, 쓰는 페이지에서 필요한 글자 묶음만 받는다
const eastSeaDokdo = East_Sea_Dokdo({
    variable: '--font-east-sea-dokdo',
    weight: '400',
    display: 'swap',
    preload: false,
});

/**
 * 서체의 CSS 변수를 정의하는 클래스. `<html>` 에 준다.
 * 루트 레이아웃과, 레이아웃을 대신 그리는 `app/global-error.tsx` 가 함께 쓴다
 */
export const FONT_CLASS = cn(
    notoSansKr.variable,
    permanentMarker.variable,
    caveat.variable,
    eastSeaDokdo.variable,
);
