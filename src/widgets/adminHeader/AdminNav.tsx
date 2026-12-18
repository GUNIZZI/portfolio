'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import NavIndicator, {
    NAV_INDICATOR_FALLBACK_CLASS,
    NAV_INDICATOR_ROOT_CLASS,
} from '@/shared/ui/navIndicator/NavIndicator';
import { cn } from '@/shared/util/cn';
import { ADMIN_NAV_ITEMS } from '@/config/nav';

/**
 * 관리 화면의 메뉴. 지금 주소가 속한 메뉴를 강조하고, 밑줄 하나가 그 메뉴로 옮겨 간다.
 * 머리는 레이아웃에 있어 화면을 옮겨도 다시 그려지지 않으므로, 주소는 여기서 직접 읽는다.
 * 좁은 화면에서 메뉴가 한 줄에 다 들어가지 않으면 가로로 스크롤한다.(2026-12-18 사용자 결정, docs/plan/admin/README.md 「반응형」)
 */
export default function AdminNav() {
    const pathname = usePathname();
    const navRef = useRef<HTMLElement>(null);
    const currentHref =
        ADMIN_NAV_ITEMS.find(
            // 등록 · 수정처럼 메뉴에 없는 화면은 주소가 메뉴의 주소로 시작한다
            (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
        )?.href ?? null;

    // 스크롤 밖으로 밀린 메뉴에 들어가면 그 메뉴가 보이도록 메뉴 줄만 옮긴다. 페이지는 세로로 움직이지 않는다
    useEffect(() => {
        navRef.current
            ?.querySelector<HTMLElement>('[aria-current="page"]')
            ?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    }, [currentHref]);

    return (
        <nav
            ref={navRef}
            aria-label="관리 메뉴"
            // 좁은 화면에서는 메뉴만 아랫줄로 내려 가로로 스크롤한다. 윗줄에는 로고와 사이트 보기 · 로그아웃이 남는다.
            // 넘칠 때 왼쪽 끝이 잘리지 않도록 왼쪽부터 채운다. 스크롤바는 밑줄과 겹치므로 숨긴다
            className={cn(
                NAV_INDICATOR_ROOT_CLASS,
                'order-last flex w-full items-center gap-x-6 text-sm font-medium',
                '[scrollbar-width:none] overflow-x-auto [&::-webkit-scrollbar]:hidden',
                'md:order-0 md:w-auto md:overflow-visible',
            )}
        >
            {ADMIN_NAV_ITEMS.map((item) => {
                const isCurrent = item.href === currentHref;
                return (
                    <Link
                        key={item.href}
                        href={item.href}
                        aria-current={isCurrent ? 'page' : undefined}
                        className={cn(
                            // 배치와 모양. 아래 여백에 밑줄 자리를 미리 잡아 강조가 옮겨 가도 높이가 변하지 않는다.
                            // 「제작 과정」처럼 띄어 쓴 메뉴도 한 줄로 둔다
                            'shrink-0 pt-2 pb-2.5 whitespace-nowrap',
                            // 글자
                            'text-muted-foreground hover:text-strong',
                            // 상태
                            isCurrent && 'text-primary hover:text-primary',
                            isCurrent && NAV_INDICATOR_FALLBACK_CLASS,
                        )}
                    >
                        {item.label}
                    </Link>
                );
            })}
            <NavIndicator activeKey={currentHref} />
        </nav>
    );
}
