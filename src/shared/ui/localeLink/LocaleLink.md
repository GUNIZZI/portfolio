# LocaleLink

지금 화면의 언어를 주소에 붙이는 링크다. 공개 화면에서 `next/link` 대신 쓴다.(2026-12-31 사용자 결정, `docs/architecture.md` 3.3절)

| prop         | 값                                                         | 기본    |
| ------------ | ---------------------------------------------------------- | ------- |
| `href`       | 언어 없는 주소. `/about`                                   | 필수    |
| `isDocument` | 참이면 `a` 로 그린다. 누르면 브라우저가 문서를 새로 받는다 | `false` |

그 밖의 prop 은 `next/link` 와 같다.

```tsx
import LocaleLink from '@/shared/ui/localeLink/LocaleLink';

<LocaleLink href="/about">About</LocaleLink>;
```

- 영어 화면(`/en/…`)에서는 `/en/about` 으로, 한국어 화면에서는 `/about` 으로 간다.(`src/config/locale.ts` 의 `toLocalePath`)
- `/` 로 시작하지 않는 주소는 그대로 쓴다. `#top` · `https://…` · `mailto:…` 가 그렇다.
- 언어는 `useLocale()` 로 읽는다. 관리 화면처럼 언어 라우트 밖에서는 한국어라 주소가 바뀌지 않는다.(`src/shared/util/useLocale.tsx`)

## 자주 하는 실수

- `href` 에 언어를 붙여 넘기지 않는다. `/en/about` 을 넘기면 영어 화면에서 `/en/en/about` 이 된다.
- 관리 화면(`/admin`)으로 가는 링크에는 쓰지 않는다. 관리 화면은 언어 라우트 밖에 있다.
