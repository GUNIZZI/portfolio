# 디자인 방향

화면 디자인의 기준을 정하는 문서다. 토큰 값의 근거를 이 문서에 적는다.

**디자인 원본은 `sample/HYOSUNG 포트폴리오.html` 이다.** 외부에서 만들어 가져온 반응형 페이지 1개이고,
2026-11-12 에 사용자가 이 디자인으로 정했다. 형광 마커와 손글씨, 낙서, 캐릭터 일러스트로 이루어진다.
화면이 원본과 다르면 원본을 따른다. 의도해서 바꾼 것은 4절에 적는다.

## 원칙

근거는 모두 원본 파일과 2026-11-12 사용자 결정이다.

1. **원본의 값을 토큰으로 옮긴다.** 색·글자 크기·모서리를 원본에서 그대로 가져와 `src/style/tokens/` 에 이름을 붙인다.
2. **낙서의 위치는 원본의 백분율을 그대로 쓴다.** 캐릭터 주변의 왕관·번개·말풍선은 그림 크기에 맞춰 함께 움직인다.
3. **모션은 정적 화면을 맞춘 다음에 붙인다.** 홈은 붙였다. 목록은 `docs/plan/home/README.md` 「모션」 표다.

## 1. 색

토큰 파일: `src/style/tokens/color.css`. 아래 표는 다크 값이고 원본에서 옮겼다. 라이트 값은 1.1절에 있다.

| 토큰                             | 값                     | 쓰는 곳                                                                                                                                                                                                        |
| -------------------------------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `background`                     | `#0a0a12`              | 페이지 바탕                                                                                                                                                                                                    |
| `panel`                          | `#10101a`              | 작업·소개를 묶는 큰 면                                                                                                                                                                                         |
| `card`                           | `#161624`              | 작업 카드, 기술 타일, 입력의 바탕, 로그인 안내 상자, 토스트                                                                                                                                                    |
| `chip`                           | `#27273c`              | 히어로 기술 태그, 소개의 프로젝트 태그와 기술 이름, 경력 회사 줄의 hover                                                                                                                                       |
| `panel-glass`                    | 알파 0.5               | 작업·소개를 묶는 반투명 패널                                                                                                                                                                                   |
| `glass`                          | 알파 0.8               | 화면 위에 붙은 헤더의 바탕                                                                                                                                                                                     |
| `glow`                           | 알파 0.65              | 작업 카드의 테두리 선에서 번지는 빛                                                                                                                                                                            |
| `glow-sky`                       | 알파 0.65              | 작업 카드의 테두리 선이 하늘색일 때 번지는 빛. 2026-11-20 사용자 결정                                                                                                                                          |
| `state-hover` · `state-selected` | 흰색에 알파 0.06 · 0.1 | 표의 행 hover 와 선택된 행(`src/shared/ui/table/table.tsx`). Kozipsa 의 같은 이름 토큰에서 값을 가져왔다. 2026-11-18 사용자 결정                                                                               |
| `strong`                         | `#f4f4f5`              | 제목, 링크                                                                                                                                                                                                     |
| `foreground`                     | `#d4d4d8`              | 본문                                                                                                                                                                                                           |
| `muted-foreground`               | `#a1a1aa`              | 보조 설명                                                                                                                                                                                                      |
| `primary`                        | `#a3e635`              | 주 버튼, 현재 메뉴, 밑줄                                                                                                                                                                                       |
| `brand`                          | `#9333ea`              | 헤더 Contact 버튼, 소개 밑줄                                                                                                                                                                                   |
| `destructive`                    | `#f87171`              | 지우기 버튼, 입력의 오류 표시(`src/shared/ui/button/button.tsx`, `src/shared/ui/input/input.tsx`). 2026-11-17 사용자 결정                                                                                      |
| `success` · `warning`            | `#4ade80` · `#fbbf24`  | 토스트의 아이콘 · 제목 · 테두리, 확인 창의 아이콘(`src/shared/ui/toast/Toast.tsx`, `src/shared/ui/alertDialog/ConfirmDialog.tsx`). `info` · `destructive` 와 같은 밝기 단계에서 골랐다. 2026-11-18 사용자 결정 |
| `doodle-*`                       | 4색                    | 왕관·번개·별·말풍선·배경 낙서. `doodle-indigo` 는 임시 썸네일의 그라데이션                                                                                                                                     |
| `graffiti-*`                     | 4색                    | 방명록의 낙서 벽에 적는 글. `doodle-*` 와 같은 값이고 `graffiti-indigo` 만 밝은 값(`#818cf8`)이다. `doodle-indigo` 는 바탕 대비가 4.4 다. 2026-12-02 사용자 결정                                               |
| `brush-sky` · `brush-violet`     | 알파 0.85              | 가장자리 붓 자국                                                                                                                                                                                               |

바탕 대비는 `strong` 17.9 · `foreground` 13.3 · `muted-foreground` 7.7 · `primary` 13.1 이다. 모두 WCAG AA(4.5)를 넘는다.
`decorative`(`#71717a`)는 4.1 이라 정보 전달에 쓰지 않는다.
버튼 글자 대비는 `primary` 위 13.1, `brand` 위 흰 글자 5.4 다.
`destructive` 의 바탕 대비는 7.1 이다.
`graffiti-*` 의 바탕 대비는 하늘 9.2 · 보라 5.0 · 노랑 12.9 · 남색 6.6 이다.

### 1.1 라이트

**라이트 값은 원본에 없다.** 원본은 다크 화면뿐이라 2026-11-18 에 새로 정했다.(`src/style/tokens/color.css` 의 `[data-theme='light']`)
아래에 없는 토큰은 다크와 값이 같다.

| 토큰                                                                       | 값                                            | 다크와 달라진 점                                                                                                                         |
| -------------------------------------------------------------------------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `background` · `panel` · `card`                                            | `#f5f5fa` · `#fafafd` · `#ffffff`             | 뒤로 갈수록 밝다                                                                                                                         |
| `chip`                                                                     | `#e8e8f1`                                     | 바탕보다 어둡다. 흰 카드 위에서 구분된다                                                                                                 |
| `strong` · `foreground`                                                    | `#14141f` · `#3a3a48`                         | 짙은 글자                                                                                                                                |
| `muted-foreground` · `decorative`                                          | `#5c5c6e` · `#7a7a8c`                         |                                                                                                                                          |
| `primary` · `primary-foreground`                                           | `#80bf1c` · `#ffffff`                         | 형광 연두는 밝은 바탕에서 읽히지 않아 짙은 연두로 바꿨다                                                                                 |
| `brand-soft` · `info` · `destructive`                                      | `#7e22ce` · `#2563eb` · `#b91c1c`             | 글자로 쓰여 짙게 바꿨다                                                                                                                  |
| `success` · `warning`                                                      | `#15803d` · `#b45309`                         | 글자로 쓰여 짙게 바꿨다. 카드 위 대비는 둘 다 5.0 이다                                                                                   |
| `badge`                                                                    | `#ede9fe`                                     | 짙은 보라 면이 옅은 보라 면이 됐다. 그 위 글자는 `strong` 이다                                                                           |
| `doodle-sky` · `doodle-yellow`                                             | `#0ea5e9` · `#eab308`                         | 한 단계 짙다                                                                                                                             |
| `graffiti-sky` · `graffiti-violet` · `graffiti-yellow` · `graffiti-indigo` | `#0369a1` · `#7e22ce` · `#a16207` · `#4f46e5` | 글자로 쓰여 같은 색조의 짙은 값으로 정했다. `doodle-*` 는 라이트에서 2.6 · 3.6 · 1.8 · 4.1 이라 글에 쓰지 못한다. 2026-12-02 사용자 결정 |
| `glow` · `glow-sky` · `brush-*`                                            | 알파 0.35 · 0.6                               | 밝은 바탕에서 번짐이 탁해 보여 알파를 낮췄다                                                                                             |
| `state-hover` · `state-selected`                                           | 남색(`#001734`)에 알파 0.04 · 0.08            | 밝은 바탕에서는 어두운 색을 얹어야 보인다. Kozipsa 의 라이트 값이다                                                                      |

바탕 대비는 `strong` 16.8 · `foreground` 10.3 · `muted-foreground` 6.0 · `destructive` 6.0 이다. 모두 WCAG AA(4.5)를 넘는다.
`primary` 는 2.1 로 AA 에 못 미친다.(2026-11-18 사용자 결정)
`graffiti-*` 의 바탕 대비는 하늘 5.5 · 보라 6.4 · 노랑 4.5 · 남색 5.8 이다.
`decorative` 는 3.9 라 정보 전달에 쓰지 않는다.
버튼 글자 대비는 `primary` 위 흰 글자 2.2, `brand` 위 흰 글자 5.4 다. `primary` 위는 AA 에 못 미친다.

그림도 2장을 새로 만들었다. 원본 그림에서 흰 글자와 흰 선만 짙게 바꿨다.

| 그림                                       | 원본                             |
| ------------------------------------------ | -------------------------------- |
| `public/images/logo/logo-light.svg`        | `logo.svg`. 이름과 직함의 글자색 |
| `public/images/characters/peace-light.png` | `peace.png`. 손을 그린 흰 선     |

## 2. 글자

토큰 파일: `src/style/tokens/typography.css`

| 폰트             | 토큰            | 쓰는 곳                                                                   | 라이선스                  |
| ---------------- | --------------- | ------------------------------------------------------------------------- | ------------------------- |
| Permanent Marker | `font-marker`   | 이름, 직함, 섹션 제목                                                     | Apache License 2.0        |
| Caveat           | `font-hand`     | Hey, 말풍선, 손글씨 메모                                                  | SIL Open Font License 1.1 |
| Noto Sans KR     | `font-sans`     | 그 밖 전부                                                                | SIL Open Font License 1.1 |
| East Sea Dokdo   | `font-graffiti` | 방명록의 낙서 벽에 적는 글. 한글을 그리고, 영문과 숫자는 Caveat 가 그린다 | SIL Open Font License 1.1 |
| Noto Sans JP     | `font-sans`     | 일본어 화면의 본문                                                        | SIL Open Font License 1.1 |
| Noto Sans SC     | `font-sans`     | 중국어 화면의 본문                                                        | SIL Open Font License 1.1 |

라이선스는 `google/fonts` 저장소의 폰트마다의 `METADATA.pb` 와 라이선스 파일에서 확인했다.(2026-11-26, `apache/permanentmarker` · `ofl/caveat` · `ofl/notosanskr`)
East Sea Dokdo 는 2026-12-02 에 같은 방법으로 확인했다.(`ofl/eastseadokdo`)
Noto Sans JP 와 Noto Sans SC 는 2027-01-01 에 같은 방법으로 확인했다.(`ofl/notosansjp` · `ofl/notosanssc`)
East Sea Dokdo 는 원본에 없다. 방명록의 그라피티 시안 4종을 비교해 붓글씨로 골랐다.(2026-12-01 사용자 결정, `docs/plan/guestbook/README.md` 요구사항 12)
획이 가늘어 크게 적는다. 크기는 `text-graffiti-sm` · `text-graffiti-md` · `text-graffiti-lg` 3단계다. 값은 28~38px · 36~54px · 46~76px 이다. 시안의 값(34~100px)은 벽에서 너무 커 4분의 3쯤으로 줄였다.(2026-12-04 사용자 결정)
한글 글꼴이라 미리 받지 않는다. 낙서를 그리는 페이지에서 필요한 글자 묶음만 받는다.(`src/_app/fonts.ts` 의 `preload: false`)

**본문 서체의 순서는 화면의 언어마다 다르다.**(2027-01-01 사용자 결정) 한자는 세 서체에 모두 있고 모양이 언어마다 달라, 그 언어의 서체를 맨 앞에 둔다. 한국어 화면은 Noto Sans KR, 일본어 화면은 Noto Sans JP, 중국어 화면은 Noto Sans SC 가 먼저다. 앞의 서체에 없는 글자는 뒤의 서체가 그린다.(`src/style/tokens/typography.css` 의 `--font-sans-stack`)
Noto Sans JP 와 Noto Sans SC 는 미리 받지 않는다. 글자 묶음이 잘게 나뉘어 있어, 그 글자가 화면에 있을 때만 서체 파일을 받는다. 서체를 정의하는 CSS 는 모든 언어의 화면이 함께 받는다.(`src/_app/fonts.ts` 의 `preload: false`)
손글씨 서체(`font-marker` · `font-hand` · `font-graffiti`)에는 일본어 · 중국어 글자가 없다. 그 글자는 기기의 기본 서체로 그려진다.

원본 파일에는 Noto Sans KR 이 들어 있지 않아 macOS 에서는 시스템 폰트로 보인다.
구현은 원본이 지정한 Noto Sans KR 을 실제로 불러온다. 한글 굵기가 원본 화면과 조금 다른 이유다.

`clamp()` 로 커지는 크기는 `text-hero` · `text-section` 처럼 이름을 붙였다. 값은 원본 그대로다.
`text-error-code` 는 원본에 없다. 404 화면의 숫자에 쓰고, 값은 404 시안에서 가져왔다.(2026-11-20 사용자가 준 시안, `src/features/statusScreen/ui/StatusScreen.tsx`)

## 3. 배치

```
헤더      로고 · 메뉴 5개 · Contact 버튼 · 테마 버튼 · 관리 버튼
히어로    Hey, I'm / GUNI / Senior Frontend Developer / 태그 / 버튼 2개   ←→ 캐릭터와 낙서
패널      FEATURED PROJECTS(카드 격자)
패널      ENGINEERING STORIES(글 카드 2열)
소개      캐릭터 · ABOUT ME · 숫자 3개
패널      MY SKILLS(타일 격자)
제작 과정 See How It's Built
연락      Get in Touch! · 버튼 1개 · 손글씨와 브이 캐릭터
푸터      로고 · 외부 링크 · 메뉴 · 저작권
```

- 페이지 폭은 `max-w-page`(1240px), 좌우 여백은 `px-gutter`(16–40px)다.
- **화면 전체의 폭은 320px 아래로 줄이지 않는다.** `body` 에 `min-w-page-min` 을 준다. 공개 화면과 관리 화면 모두에 적용된다.(2026-11-18 사용자 결정, `src/app/[lang]/layout.tsx` · `src/app/admin/layout.tsx`)
- 좁은 화면에서는 `flex-wrap` 으로 히어로·소개·연락이 세로로 쌓인다. 원본과 같다.

## 4. 원본에서 바꾼 것

| 원본                                       | 구현                                                                                                                                    | 근거                                                                                                                                        |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| HYOSUNG · HYOSUNG.Lee · 이효성             | GUNI                                                                                                                                    | 2026-11-12 사용자 결정                                                                                                                      |
| `hello@aadil.dev`                          | `h2dlhs@naver.com`                                                                                                                      | 2026-11-12 사용자 결정                                                                                                                      |
| 메뉴의 Blog, 푸터의 YouTube                | 뺐다                                                                                                                                    | 2026-11-12 사용자 결정                                                                                                                      |
| 푸터의 LinkedIn                            | 뺐다                                                                                                                                    | 2026-11-12 사용자 결정. 계정이 없다                                                                                                         |
| 히어로의 Download Resume 버튼              | 뺐다                                                                                                                                    | 2026-11-12 사용자 결정. 이력서에 연락처가 들어가 공개할 수 없다                                                                             |
| 헤더 메뉴의 Contact                        | 뺐다                                                                                                                                    | 2026-11-12 사용자 결정. 헤더의 버튼이 연락 섹션으로 간다                                                                                    |
| 헤더의 Let's Talk 버튼                     | Contact                                                                                                                                 | 2026-11-12 사용자 결정                                                                                                                      |
| 연락의 메일 주소 버튼                      | 뺐다. Get in Touch 에 마우스를 올리면 주소로 바뀐다                                                                                     | 2026-11-12 사용자 결정                                                                                                                      |
| © 2025                                     | © 2026                                                                                                                                  | 올해 연도                                                                                                                                   |
| 배경 장식은 가장자리 붓 자국 4개           | 거리 낙서 28개를 더했다. 굵은 붓 획 · 흘러내린 물감 · 스프레이 자국. 히어로 · 연락의 빈 곳, 본문 옆 여백, 패널 가장자리, 반투명 패널 뒤 | 2026-11-12 사용자 결정. 자리는 `src/features/homeDoodles/model/homeDoodles.constants.ts`, 모양은 `src/shared/ui/doodle/doodle.constants.ts` |
| 붓 자국 3줄 심볼과 글자로 적은 이름 · 직함 | 가로형 로고 그림 한 장(G 심볼 · GUNI · Web Frontend Developer)                                                                          | 2026-11-16 사용자 결정. 그림은 `public/images/logo/logo.svg`                                                                                |

## 금지사항

| 금지                                   | 대신                                                       | 근거                                           |
| -------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------- |
| 원본에 없는 장식을 더하기              | 원본을 먼저 고친다. 4절에 사용자 결정으로 적은 것은 예외다 | 디자인의 기준은 원본 파일이다                  |
| 캐릭터 둘레의 낙서 위치를 px 로 바꾸기 | 원본의 백분율                                              | 그림 크기가 바뀌면 낙서 위치가 그림과 어긋난다 |
| 인라인 style 로 원본 값 옮기기         | 토큰 이름을 붙여 클래스로                                  | theme.md 원칙 3                                |

## 미정리 항목

- 소개 섹션의 숫자 3개(40+ · 20+ · 7+)는 원본 값이다. 사용자가 나중에 실제 값으로 바꾼다.
  관리 화면의 소개(`/admin/about`)에서 고친다.
- 썸네일이 없는 작업 카드는 임시 이미지를 표시한다. 지금은 4번째 작업이다(`src/features/featuredProjects/ui/ProjectCard.tsx`).
