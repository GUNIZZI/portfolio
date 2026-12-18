# Icon

선으로 그린 24px 아이콘이다. 모양은 디자인 원본(`sample/`)의 SVG 그대로다.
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

## lucide-react

관리 화면은 `lucide-react` 의 아이콘을 바로 가져와 쓴다.(2026-11-17 사용자 결정, `src/features/aboutEditor/ui/ListField.tsx`)
크기는 `className="size-4"` 처럼 유틸리티로 주고, 색은 감싸는 요소의 글자색을 따른다.
