# Icon

선으로 그린 24px 아이콘이다. 모양은 디자인 원본(`sample/`)의 SVG 그대로다.
서비스의 로고를 그리는 `BrandIcon` 도 같은 폴더에 있어 이 문서의 「BrandIcon」 절에 함께 적는다.(`BrandIcon.tsx`)
`menu` · `close` 는 원본에 없어 같은 굵기와 끝 모양으로 더했다.(2026-11-12 사용자 결정, `docs/plan/home/README.md` 검토 필요 사항 18)
`clock` · `layers` 도 원본에 없다. 홈 소개의 숫자를 연차 · 디자인 시스템으로 바꾸면서 더했다.(2026-12-18 사용자 결정, `src/features/about/model/about.constants.ts`)
`pencil` 도 원본에 없다. 홈 기술 글 섹션의 제목 앞에 둔다. 대표 작업의 `star` 와 짝이다.(2026-12-18 사용자 결정, `src/features/featuredPosts/ui/FeaturedPosts.tsx`)

| prop          | 값                                   | 기본 |
| ------------- | ------------------------------------ | ---- |
| `name`        | `IconName`(`Icon.tsx` 의 `ICONS` 키) |      |
| `size`        | 한 변의 길이(px)                     | 24   |
| `strokeWidth` | 선 굵기                              | 1.8  |

색은 `currentColor` 다. 감싸는 요소의 글자색을 따른다.

## 자주 하는 실수

- 아이콘만 있는 링크에 이름을 빠뜨리지 않는다. 아이콘은 `aria-hidden` 이라, 감싸는 `<a>` 에 `aria-label` 을 단다.

## 이 컴포넌트를 고칠 때

새 아이콘은 `ICONS` 에 한 항목을 더한다. 파일을 따로 만들지 않는다.
서비스의 로고는 아래 `BrandIcon` 에 더한다.(`BrandIcon.tsx`)

## BrandIcon

서비스의 단색 로고다. `BrandIcon.tsx` 에 있다. 글의 공유 모달에서 수단의 아이콘으로 쓴다.(2026-12-23 사용자 결정, `docs/plan/blog/README.md` 요구사항 18)
`Icon` 은 선으로 그리고 로고는 도형을 채운다. 그리는 방식이 달라 컴포넌트를 나눴다. `IconName` 은 그대로다.(`Icon.tsx`)

| prop   | 값                                                   | 기본 |
| ------ | ---------------------------------------------------- | ---- |
| `name` | `BrandIconName`(`BrandIcon.tsx` 의 `BRAND_ICONS` 키) |      |
| `size` | 한 변의 길이(px)                                     | 24   |

지금 있는 로고는 `kakaotalk` · `x` · `facebook` 3개다.

```tsx
import BrandIcon from '@/shared/ui/icon/BrandIcon';

<BrandIcon name="kakaotalk" size={20} />;
```

- **도형의 출처는 Simple Icons 다.** 라이선스는 CC0 이다. `path` 의 `d` 값을 그대로 옮겼다.
- **색은 `currentColor` 다.** 감싸는 요소의 글자색을 따른다. 브랜드의 색은 토큰에 없어 넣지 않았다.(2026-12-23 사용자 결정, `docs/plan/blog/README.md` 정책 「공유」)
- 로고도 `aria-hidden` 이다. 이름은 감싸는 요소의 이름표나 `aria-label` 이 전한다.
- 링크드인은 출처에 없어 뺐다.(2026-12-23 사용자 결정, `docs/plan/blog/README.md` 요구사항 17)

### 로고를 더할 때

1. `curl -s https://cdn.simpleicons.org/<이름>` 으로 SVG 를 받는다.
2. `viewBox` 가 `0 0 24 24` 인지 확인하고, `path` 의 `d` 값을 `BRAND_ICONS` 에 한 항목으로 그대로 옮긴다.
3. SVG 의 `fill` 색은 빼고 옮긴다. 색은 위의 `currentColor` 다.

## lucide-react

관리 화면은 `lucide-react` 의 아이콘을 바로 가져와 쓴다.(2026-11-17 사용자 결정, `src/features/aboutEditor/ui/ListField.tsx`)
크기는 `className="size-4"` 처럼 유틸리티로 주고, 색은 감싸는 요소의 글자색을 따른다.
