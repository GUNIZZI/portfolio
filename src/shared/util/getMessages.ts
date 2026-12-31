import { lang } from 'next/root-params';

import {
    DEFAULT_LOCALE,
    isLocale,
    type Locale,
    type LocaleMessages,
    pickMessages,
} from '@/config/locale';

/**
 * 지금 그리는 화면의 언어. 서버 컴포넌트와 서버의 함수가 부른다.
 * 주소의 언어를 `next/root-params` 로 읽어, 부르는 쪽이 언어를 받아 넘기지 않아도 된다.
 * (node_modules/next/dist/docs/01-app/03-api-reference/04-functions/next-root-params.md)
 * 클라이언트 컴포넌트는 `useLocale` 을 쓴다.(`src/shared/util/useLocale.tsx`)
 * @returns 언어 라우트 밖(관리 화면)에서는 한국어
 */
export async function getLocale(): Promise<Locale> {
    const locale = await lang();
    return isLocale(locale) ? locale : DEFAULT_LOCALE;
}

/**
 * 지금 화면의 언어로 된 문구 묶음. 서버 컴포넌트가 부른다.
 * 클라이언트 컴포넌트는 `useMessages` 를 쓴다.(`src/shared/util/useLocale.tsx`)
 */
export async function getMessages<Messages>(messages: LocaleMessages<Messages>): Promise<Messages> {
    return pickMessages(messages, await getLocale());
}
