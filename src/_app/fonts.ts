import {
    Caveat,
    East_Sea_Dokdo,
    Noto_Sans_JP,
    Noto_Sans_KR,
    Noto_Sans_SC,
    Permanent_Marker,
} from 'next/font/google';

import { cn } from '@/shared/util/cn';

// 서체 선택의 근거는 docs/design.md 2절에 정리했다
const notoSansKr = Noto_Sans_KR({
    variable: '--font-noto-sans-kr',
    subsets: ['latin'],
    display: 'swap',
});
// 일본어 · 중국어 화면의 본문 서체. 글자 묶음이 잘게 나뉘어 있어, 그 글자가 화면에 있을 때만 파일을 받는다.
// 한국어 화면에서 미리 받지 않게 preload 를 끈다.(2027-01-01 사용자 결정, src/style/tokens/typography.css)
const notoSansJp = Noto_Sans_JP({
    variable: '--font-noto-sans-jp',
    display: 'swap',
    preload: false,
});
const notoSansSc = Noto_Sans_SC({
    variable: '--font-noto-sans-sc',
    display: 'swap',
    preload: false,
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
    notoSansJp.variable,
    notoSansSc.variable,
    permanentMarker.variable,
    caveat.variable,
    eastSeaDokdo.variable,
);
