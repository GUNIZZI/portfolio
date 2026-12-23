# 색과 층

화면에서 색과 z-index 를 쓰는 규칙이다.
디자인 시스템 5원칙은 Kozipsa 루트 `CLAUDE.md` 의 `디자인 시스템` 절에서 가져왔다.(2026-11-11 사용자 결정)

## 원칙

1. **색은 semantic 유틸리티로만 쓴다.** `bg-background` `text-foreground` `border-border`.
    - `bg-white` 나 `text-gray-900` 은 토큰을 고쳐도 함께 바뀌지 않는다. hex 를 직접 적지 않는다.
2. **글자색은 `strong` › `foreground` › `muted-foreground` › `decorative` 4계층 안에서 고른다.**
    - 앞의 3개만 본문 대비 기준(WCAG AA)을 넘도록 값을 정한다. `decorative` 는 읽지 못해도 되는 글자에만 쓴다.
    - 계층이 더 필요하면 색을 늘리지 않고 크기·굵기로 구분한다.
    - 예외가 1곳 있다. 방명록이다. 낙서 벽에 적는 글과 낙서 상세의 이름 · 테두리에 쓴다.(1.3절)
3. **토큰에 없는 값을 적지 않는다.** `z-50` `duration-300` `opacity-50` `rounded-[4px]` 는 값을 정한 근거가 남지 않는다.
4. **`dark:` 로 색을 나누지 않는다.** 색 값은 토큰에서만 정한다.
    - 다크와 라이트의 차이도 토큰 값으로만 만든다. 화면 코드는 테마를 알지 못한다.(1.2절)
5. **토큰은 `src/style/tokens/` 에만 정의한다.** 앱 CSS 나 컴포넌트에 색 변수를 새로 정의하지 않는다.

## 1. 색 토큰

토큰 파일: `src/style/tokens/color.css`
표의 알파 값은 다크 값이다. 라이트 값은 [design.md](./design.md) 1.1절에 있다.

| 유틸리티                                                                   | 용도                                                                       |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `background`                                                               | 페이지 바탕                                                                |
| `panel` · `card` · `chip`                                                  | 면. 뒤로 갈수록 한 단계씩 밝다. 라이트에서는 `chip` 만 바탕보다 어둡다     |
| `panel-glass`                                                              | 뒤의 배경이 비치는 패널(`panel` 에 알파 0.5)                               |
| `glass`                                                                    | 고정 헤더의 반투명 바탕(알파 0.8)                                          |
| `glow`                                                                     | 작업 카드의 테두리 선에서 번지는 빛(`brand` 에 알파 0.65)                  |
| `glow-sky`                                                                 | 테두리 선이 하늘색일 때 번지는 빛(`doodle-sky` 에 알파 0.65)               |
| `state-hover` · `state-selected`                                           | 표의 행에 얹는 면. hover 와 선택된 행이다. 반투명이라 뒤의 패널이 비친다   |
| `border` · `border-card`                                                   | 패널과 카드의 테두리                                                       |
| `line` · `divider`                                                         | 구분선. `divider` 는 바랜 배경 낙서에도 쓴다                               |
| `strong`                                                                   | 제목, 링크                                                                 |
| `foreground`                                                               | 본문                                                                       |
| `muted-foreground`                                                         | 보조 설명                                                                  |
| `decorative`                                                               | 읽지 못해도 되는 글자                                                      |
| `primary` · `primary-foreground`                                           | 주 강조(연두)와 그 위 글자                                                 |
| `brand` · `brand-soft` · `brand-foreground`                                | 보조 강조, 연한 보조 강조, 그 위 글자                                      |
| `badge`                                                                    | 작업 분류 표시                                                             |
| `info`                                                                     | 히어로 태그의 파란 기호                                                    |
| `destructive`                                                              | 지우기처럼 되돌릴 수 없는 동작                                             |
| `success` · `warning`                                                      | 결과와 확인을 알리는 색. 토스트의 아이콘 · 제목 · 테두리, 확인 창의 아이콘 |
| `doodle-sky` · `doodle-violet` · `doodle-yellow` · `doodle-indigo`         | 낙서. `doodle-indigo` 는 임시 썸네일의 그라데이션                          |
| `graffiti-sky` · `graffiti-violet` · `graffiti-yellow` · `graffiti-indigo` | 방명록의 낙서 벽에 적는 글. 글자색 4계층의 예외다(1.3절)                   |
| `brush-sky` · `brush-violet`                                               | 가장자리 붓 자국(알파 0.85)                                                |
| `dot`                                                                      | 배경 점 무늬                                                               |
| `ring`                                                                     | 포커스 표시                                                                |

### 1.1 shadcn 이름

색 이름은 shadcn 의 것을 따른다.(2026-11-17 사용자 결정) `npx shadcn add` 로 받은 컴포넌트의 색 클래스가 그대로 맞는다.
아래 이름은 shadcn 컴포넌트가 쓰며, 값은 위 표의 토큰을 가리킨다.(`src/style/tokens/color.css`)

| 유틸리티                             | 가리키는 값           | shadcn 에서의 뜻                |
| ------------------------------------ | --------------------- | ------------------------------- |
| `secondary` · `secondary-foreground` | `chip` · `strong`     | 눈에 덜 띄는 버튼의 면과 글자   |
| `muted`                              | `chip`                | 가라앉은 면                     |
| `accent` · `accent-foreground`       | `chip` · `strong`     | hover 때 깔리는 면과 그 위 글자 |
| `popover` · `popover-foreground`     | `card` · `foreground` | 떠 있는 면과 그 위 글자         |
| `card-foreground`                    | `foreground`          | 카드 위 글자                    |
| `input`                              | `border-card`         | 입력의 테두리                   |

- `accent` 는 강조색이 아니다. 연두 강조색은 `primary` 다.(`src/style/tokens/color.css`)
- `muted` 는 면이고, 글자색은 `muted-foreground` 다.(`src/style/tokens/color.css`)

값과 대비 수치의 근거는 [design.md](./design.md) 1절에 있다.
이름을 늘리거나 바꿀 때는 이 표를 함께 고친다.

### 1.2 다크와 라이트

테마는 다크와 라이트 2개다.(2026-11-18 사용자 결정. 2026-11-12 의 "다크 전용" 을 바꿨다)

- **`:root` 가 다크 값이고, `[data-theme='light']` 가 같은 이름의 값을 덮어쓴다.**(`src/style/tokens/color.css`)
  라이트에서 값이 같은 토큰(`brand` · `doodle-violet` 등)은 다시 적지 않는다.
- **토큰을 더하면 라이트 값도 함께 정한다.** 라이트 값과 대비 수치는 [design.md](./design.md) 1.1절에 있다.
- 처음 방문은 다크다. OS 설정을 따르지 않는다. 방문자가 헤더의 버튼으로 바꾼 것만 `localStorage` 에 저장한다.(`src/_app/Providers.tsx`)
- 전환은 `next-themes` 가 맡아 `html` 에 `data-theme` 을 적는다. shadcn 의 기본값(`class="dark"`)을 쓰지 않는 것은 원칙 4 때문이다.(`src/_app/Providers.tsx`)
- 버튼은 `src/shared/ui/themeToggle` 이다. 공개 헤더와 관리 헤더에 있다.
- 브라우저 주소창 색은 `src/_app/ThemeColorSync.tsx` 가 테마의 `background` 로 맞춘다.

**색이 박혀 있는 그림은 테마마다 한 장씩 두고 `theme-light:` 변형으로 바꿔 끼운다.**(`src/style/tokens/color.css`)
둘 다 그려 두고 하나를 숨긴다. 지금은 로고(`src/shared/ui/logo/Logo.tsx`)와 연락의 브이 그림(`src/widgets/contact/Contact.tsx`)이 그렇다.
`theme-light:` 로 색을 나누면 원칙 4 를 어긴다.

### 1.3 낙서 벽의 글

**방명록의 낙서 벽에 적는 글은 글자색 4계층 밖의 색을 쓴다.**(2026-12-01 사용자 결정, `docs/plan/guestbook/README.md` 요구사항 12)
그라피티 느낌을 내려고 낙서마다 색을 달리한다. `graffiti-*` 4색과 `strong` 가운데 하나를 낙서의 id 로 고른다.(`src/features/guestbookWall/model/guestbookWall.utils.ts`)

- 예외는 낙서 벽의 글과 낙서 상세의 이름 · 테두리에만 둔다. 낙서 상세는 그 낙서의 색으로 테두리를 두르고 이름을 적어, 어느 낙서의 것인지 보인다.(2026-12-04 사용자 결정) 낙서 상세의 글 · 날짜와 입력 폼의 글자색은 4계층 안에서 고른다.(`src/features/guestbookWall/ui/GuestbookNote.tsx`)
- `doodle-*` 를 글자색으로 쓰지 않는다. 라이트에서 바탕 대비가 4.5 에 못 미친다. 글에는 값을 따로 정한 `graffiti-*` 를 쓴다.(2026-12-02 사용자 결정, [design.md](./design.md) 1.1절)

## 2. 모서리와 배치

토큰 파일: `src/style/tokens/layout.css`

| 유틸리티                    | 값                                                                                                                       |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `max-w-page`                | 1240px                                                                                                                   |
| `min-w-page-min`            | 320px. `body` 에 준다. 더 좁으면 가로 스크롤                                                                             |
| `px-gutter`                 | 16–40px, 화면 폭에 따라                                                                                                  |
| `scroll-mt-header`          | 붙은 헤더의 높이 + 24px. 메뉴로 갈 섹션에 준다                                                                           |
| `h-below-header`            | 화면 높이 − 붙은 헤더의 높이. 모바일 메뉴 패널에 준다                                                                    |
| `min-h-below-header`        | 같은 값을 최소 높이로. 404 화면의 첫 화면에 준다                                                                         |
| `shadow-glow`               | 선 바깥으로 번지는 빛. 16px, 색은 `glow`                                                                                 |
| `drop-shadow-graffiti-glow` | 낙서 벽의 글에서 번지는 빛. 12px, 색은 글의 색. 마우스를 올리거나 누르거나 초점을 준 낙서에 준다(2026-12-04 사용자 결정) |
| `rounded-card`              | 14px                                                                                                                     |
| `rounded-blob`              | 손으로 그린 말풍선의 고르지 않은 모서리                                                                                  |

토큰으로 더한 글자 크기와 모서리 이름은 `src/shared/util/cn.ts` 에도 등록한다.
등록하지 않으면 `tailwind-merge` 가 `text-body` 를 색으로 읽어 다른 글자색과 함께 쓸 때 지운다.
빠뜨리면 `src/shared/util/__test__/cn.test.ts` 가 실패한다.

## 3. 층

토큰 파일: `src/style/tokens/layer.css`. 숫자 z-index 대신 역할로 고른다.
낙서 벽의 낙서는 최근 것이 앞에 오게 순서로 층을 준다. 열린 낙서의 상세가 다른 낙서의 앞에 오게 하려는 것이다. 건수만큼 값이 있어 토큰으로 적지 못하고 인라인 `z-index` 로 적는다. 벽을 `isolate` 로 묶어 값이 벽 밖의 층과 섞이지 않는다.(`src/features/guestbookWall/ui/GuestbookNote.tsx` · `GuestbookWall.tsx`)
벽 안의 가로 · 세로 자리와 벽의 높이도 낙서의 크기를 재서 계산한 값이다. 값만 인라인 CSS 변수로 넘기고, 그 값을 쓰는 곳은 클래스에 둔다.(2026-12-03 사용자 결정, `src/features/guestbookWall/model/guestbookWall.utils.ts` 의 `toWallLayout`)

| 유틸리티    | 용도                       |
| ----------- | -------------------------- |
| `z-base`    | 기본                       |
| `z-raised`  | 같은 섹션 안에서 위로 올림 |
| `z-float`   | 그림 위에 얹는 낙서·말풍선 |
| `z-header`  | 고정 헤더                  |
| `z-overlay` | 메뉴 오버레이              |
| `z-modal`   | 모달                       |
| `z-cursor`  | 커스텀 커서                |

## 4. 불투명도

토큰 파일: `src/style/tokens/opacity.css`. 숫자 불투명도 대신 역할로 고른다.

| 유틸리티           | 값  | 용도                |
| ------------------ | --- | ------------------- |
| `opacity-disabled` | 0.4 | 비활성              |
| `opacity-doodle`   | 0.4 | 글자 뒤에 놓는 낙서 |

- **비활성은 `opacity-disabled` 하나로 표현한다.** 글자색이나 면의 색을 따로 바꾸지 않는다.(2026-11-20 사용자 결정)
  글자색만 낮추면 `secondary` 버튼과 구분되지 않았고, 컴포넌트마다 낮추는 단계가 달랐다.
- 글자 · 면 · 테두리 · 아이콘이 함께 흐려져, variant 의 색이 남는다.(`src/shared/ui/button/button.tsx`)
- **글자 뒤에 놓는 낙서는 `opacity-doodle` 로 흐리게 한다.** 낙서가 글자와 겹쳐도 글자가 읽혀야 한다. 값은 비활성과 같지만 역할이 달라 토큰을 따로 둔다.(2026-12-23 사용자 결정, `src/features/postExplorer/ui/PostRow.tsx`)
- 요소 하나에만 준다. 부모와 자식에 함께 주면 두 번 곱해져 더 흐려진다.(`src/shared/ui/input/input.tsx` 의 상자)

## 금지사항

| 금지                         | 대신                                 | 근거                               |
| ---------------------------- | ------------------------------------ | ---------------------------------- |
| `text-gray-500` · `bg-white` | semantic 유틸리티                    | 토큰을 고쳐도 함께 바뀌지 않는다   |
| `dark:bg-…`                  | 토큰 값을 고친다                     | 색 값은 토큰에서만 정한다(Kozipsa) |
| `theme-light:bg-…`           | 토큰의 라이트 값을 고친다            | 위와 같다(1.2절)                   |
| `z-50` · `z-[999]`           | 층 토큰                              | 층의 근거가 남지 않는다(Kozipsa)   |
| 컴포넌트에 `--my-color` 정의 | `src/style/tokens/color.css` 에 추가 | 같은 내용이 2곳에 생긴다(Kozipsa)  |

## 미정리 항목

- 글자색 앞의 3계층은 두 테마 모두 AA 를 넘는다(design.md 1절 · 1.1절).
- 라이트의 `primary`(`#80bf1c`)는 바탕 대비 2.1, 그 위 흰 글자 2.2 로 AA(4.5)에 못 미친다. 1곳이다.(2026-11-18 사용자 결정, design.md 1.1절)
- 로그인한 뒤의 관리 화면은 라이트에서 아직 눈으로 확인하지 못했다.(2026-11-18)

## 확인방법

`.claude/hooks/guard_tokens.py` 가 코드를 쓸 때마다 같은 패턴을 검사한다.

```bash
# 팔레트 색·고정색·dark:·숫자 z-index. 기대: 출력 없음
grep -rnE "\b(bg|text|border)-(gray|slate|zinc|neutral|white|black)\b|(^|[^-\w])dark:|\bz-[0-9]" src --include="*.tsx" --include="*.ts" | grep -v "src/style/tokens/"
```
