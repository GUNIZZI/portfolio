'use client';

import { createContext, type ReactNode, useContext } from 'react';

import { DEFAULT_LOCALE, type Locale, type LocaleMessages, pickMessages } from '@/config/locale';

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

interface OwnProps {
    locale: Locale;
    children: ReactNode;
}

/**
 * 지금 화면의 언어를 클라이언트 컴포넌트에 알린다. 언어 라우트의 루트 레이아웃이 감싼다.(`src/app/[lang]/layout.tsx`)
 * 주소에서 읽지 않는다. 주소를 읽는 컴포넌트는 값을 모르는 동적 경로를 미리 그릴 때 Suspense 가 있어야 한다
 */
export function LocaleProvider({ locale, children }: OwnProps) {
    return <LocaleContext value={locale}>{children}</LocaleContext>;
}

/**
 * 지금 화면의 언어를 읽는다
 * @returns 언어 라우트 밖(관리 화면)에서는 한국어
 */
export function useLocale(): Locale {
    return useContext(LocaleContext);
}

/**
 * 지금 화면의 언어로 된 문구 묶음. 클라이언트 컴포넌트가 부른다.
 * 서버 컴포넌트는 `getMessages` 를 쓴다.(`src/shared/util/getMessages.ts`)
 */
export function useMessages<Messages>(messages: LocaleMessages<Messages>): Messages {
    return pickMessages(messages, useLocale());
}
