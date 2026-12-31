'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';

import { Check, Globe } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';

import { cn } from '@/shared/util/cn';
import { useMessages } from '@/shared/util/useLocale';
import {
    DEFAULT_LOCALE,
    getPathLocale,
    type Locale,
    LOCALE_COOKIE,
    LOCALE_LABELS,
    LOCALES,
    stripLocale,
} from '@/config/locale';

import { HEADER_MESSAGES } from './model/header.messages';

interface OwnProps {
    className?: string;
}

/**
 * 고른 언어를 쿠키에 적는다. 쿠키가 있으면 proxy 가 브라우저의 언어에 맞는 주소로 보내지 않는다.
 * 영어 브라우저에서 한국어를 골랐을 때 영어 화면으로 되돌아가지 않게 한다 (src/proxy.ts)
 */
function saveLocale(locale: Locale) {
    document.cookie = `${LOCALE_COOKIE.NAME}=${locale}; path=/; max-age=${LOCALE_COOKIE.MAX_AGE}; samesite=lax`;
}

/**
 * 항목이 가리키는 주소. 한국어도 언어를 적는다.(`/ko/about`)
 * proxy 가 이 주소를 언어 없는 주소로 보내면서 쿠키에 한국어를 적는다.
 * 새 탭으로 열어 클릭 처리를 거치지 않아도, 영어 브라우저에서 영어 주소로 다시 보내지 않는다 (src/shared/util/locale.ts 의 `resolveLocaleRoute`)
 * @param path - 언어 없는 주소
 * @param suffix - 지금 주소의 `?` 뒤와 `#` 뒤
 */
function toSwitchHref(locale: Locale, path: string, suffix: string): string {
    return `/${locale}${path === '/' ? '' : path}${suffix}`;
}

/**
 * 언어를 고르는 버튼. 누르면 4개 언어의 목록이 열리고, 고르면 현재 페이지에 해당하는 언어 주소로 간다.(2027-01-01 사용자 결정)
 * 항목은 링크다. 브라우저가 문서를 새로 받아 html 의 lang 과 화면의 언어가 함께 바뀐다.
 * 지금 언어는 주소에서 읽는다. 「찾을 수 없음」 화면처럼 언어 라우트 밖에서 그려져도 주소의 언어를 나타낸다
 */
export default function LocaleSwitch({ className }: OwnProps) {
    const messages = useMessages(HEADER_MESSAGES);
    const pathname = usePathname();
    const currentLocale = getPathLocale(pathname) ?? DEFAULT_LOCALE;
    const path = stripLocale(pathname);
    /**
     * 지금 주소의 `?` 뒤와 `#` 뒤. 언어를 바꿔도 고른 분류와 보던 섹션이 남는다.
     * 서버는 `#` 뒤를 알지 못해 목록을 열 때 브라우저에서 읽는다
     */
    const [suffix, setSuffix] = useState('');

    function hndlOpenChange(isOpen: boolean) {
        if (isOpen) setSuffix(`${window.location.search}${window.location.hash}`);
    }

    return (
        // 목록이 열려 있어도 뒤의 화면을 스크롤하고 누를 수 있다. 헤더는 화면에 붙어 있다
        <DropdownMenu.Root modal={false} onOpenChange={hndlOpenChange}>
            <DropdownMenu.Trigger
                aria-label={messages.locale}
                title={messages.locale}
                className={cn(
                    'flex cursor-pointer items-center justify-center text-muted-foreground hover:text-strong',
                    // 목록이 열린 동안
                    'data-[state=open]:text-strong',
                    className,
                )}
            >
                <Globe aria-hidden="true" className="size-4" />
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
                <DropdownMenu.Content
                    align="end"
                    sideOffset={8}
                    // 떠 있는 면이라 Select 의 목록과 엘리베이션 단계 · 모양이 같다 (src/shared/ui/select/select.base.tsx)
                    className="z-overlay flex min-w-32 flex-col gap-0.5 rounded-card border border-input bg-popover p-1 text-popover-foreground"
                >
                    {LOCALES.map((locale) => {
                        const isCurrent = locale === currentLocale;
                        return (
                            <DropdownMenu.Item key={locale} asChild>
                                <a
                                    href={toSwitchHref(locale, path, suffix)}
                                    lang={locale}
                                    hrefLang={locale}
                                    aria-current={isCurrent ? 'true' : undefined}
                                    onClick={() => {
                                        saveLocale(locale);
                                    }}
                                    className={cn(
                                        // 배치와 모양
                                        'relative flex min-h-9 cursor-pointer items-center rounded-md py-1.5 pr-8 pl-2 select-none',
                                        // 글자
                                        'text-sm text-foreground',
                                        // 키보드와 마우스가 가리키는 항목. 포커스가 항목에 있어 전역 포커스 테두리 대신 면으로 알린다
                                        'outline-none data-highlighted:bg-state-hover',
                                        // 지금 언어
                                        isCurrent && 'bg-state-selected text-strong',
                                    )}
                                >
                                    {LOCALE_LABELS[locale]}
                                    {isCurrent ? (
                                        <Check
                                            aria-hidden="true"
                                            className="absolute right-2 size-4 text-strong"
                                        />
                                    ) : null}
                                </a>
                            </DropdownMenu.Item>
                        );
                    })}
                </DropdownMenu.Content>
            </DropdownMenu.Portal>
        </DropdownMenu.Root>
    );
}
