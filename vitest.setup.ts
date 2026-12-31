import '@testing-library/jest-dom/vitest';

import { vi } from 'vitest';

// next/root-params 는 Next 의 컴파일러가 채우는 모듈이라 테스트에서는 던진다.
// 언어 라우트 밖과 같게 값이 없는 것으로 둔다. 문구는 한국어로 나온다 (src/shared/util/getMessages.ts)
vi.mock('next/root-params', () => ({ lang: () => Promise.resolve(undefined) }));

// jsdom 에는 matchMedia 가 없다. reduced-motion 분기를 테스트하려면 필요하다.
Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
    }),
});
