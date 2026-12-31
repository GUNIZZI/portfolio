# 구조와 의존 방향

단일 Next.js 앱이다. 앱 안은 CleanFSD 로 나눈다.
슬라이스 분할은 FSD(Feature-Sliced Design)를 따르고, entity 안의 데이터 접근은 계층으로 나눈다.
Kozipsa(`admin-next/docs/architecture.md`)의 구조를 가져오고, 백엔드가 없어 필요 없는 부분은 뺐다.(2026-11-11 사용자 결정)

**파일을 새로 만들거나 옮기기 전에 이 문서를 읽는다.**
이름을 짓는 규칙은 [conventions.md](./conventions.md) 에 있다.

## 원칙

1. **의존은 위에서 아래로만 흐른다.** 역방향 import 를 하지 않는다.
    - `entities` 가 `features` 를 참조하면 도메인 로직이 특정 화면에 묶여 재사용할 수 없다.(Kozipsa 원칙 2)
2. **애매하면 좁은 범위에 둔다.** 2번째 사용처가 생겼을 때 위로 올린다.(Kozipsa 원칙 3)
3. **최상위 디렉터리를 새로 만들지 않는다.** `src` 아래 10개가 전부다.(Kozipsa 원칙 4)

## 1. Kozipsa 와 다른 점

| 항목          | Kozipsa                                   | 이 저장소                                                   | 이유                                                                   |
| ------------- | ----------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------- |
| 저장소        | pnpm + Turborepo 모노레포                 | 단일 앱                                                     | 앱이 하나라 공용 패키지로 나눌 대상이 없다                             |
| 데이터        | 백엔드 API                                | Firestore, 이미지는 Vercel Blob, 로그인은 Firebase Auth     | 소개 문구 · 경력(2026-11-18)과 작업(2026-11-19)을 Firestore 로 옮겼다  |
| entity        | model · actions · services · repositories | model · services · repositories, 변경 요청이 있으면 actions | 서버 액션이 필요한 entity 만 `actions` 를 둔다(2026-11-12 사용자 결정) |
| 디자인 시스템 | `packages/ui` + Storybook                 | `src/shared/ui` + `src/style/tokens`                        | UI 를 함께 쓸 다른 앱이 없다                                           |
| 상태          | Zustand · TanStack Query                  | 쓰지 않는다                                                 | 전역 상태와 서버 상태가 없다                                           |

따로 적지 않은 것은 2026-11-11 플랜 승인 때 정했다.

## 2. 디렉터리

```
portfolio/
├── content/          저장소로 옮기기 전의 작업 원문 (projects.ts). 옮긴 뒤 지운다
├── docs/             규칙 문서
├── e2e/              Playwright
└── src/
    ├── _app/         Provider·전역 리스너·서체
    ├── app/          App Router 라우트
    ├── widgets/      여러 기능을 조합하거나 모든 페이지에 붙는 UI (header, footer, backdrop, contact, pageTransition, adminHeader, adminReturn)
    ├── features/     기능 단위 (hero, featuredProjects, …)
    ├── entities/     도메인 데이터 (project, experience, session, about, colophon, uses, analytics, guestbook, post, comment, notification, visit)
    ├── shared/       앱 공용 (ui/, util/)
    ├── config/       사이트 정보, 내비게이션, 언어 목록(locale.ts), 기획 문서의 목록(planDocs.ts 는 `pnpm plan-index` 가 만든다)
    ├── style/        global.css, tokens/
    ├── asset/        코드가 import 하는 정적 자원 (SVG 등)
    ├── types/        .d.ts 앰비언트 선언
    ├── proxy.ts      요청을 페이지보다 먼저 받는 Next 의 파일. 관리 화면의 1차 검사 (4.2절)와 공개 화면의 언어 분기 (3.3절)
    └── instrumentation-client.ts   페이지를 옮기기 시작할 때 Next 가 부르는 파일. 붓질과 관리 화면의 진행 선에 그 순간을 알린다 (`src/shared/util/routeStart.ts`)
```

### 2.1 그림 파일을 두는 곳

**코드에 포함하는 자원은 `src/asset/`, 주소로 불러 쓰는 이미지는 `public/images/` 에 둔다.**(2026-11-16 사용자 결정)

| 쓰는 방식                                    | 위치             | 지금 있는 것                                  |
| -------------------------------------------- | ---------------- | --------------------------------------------- |
| `import` 로 가져와 번들에 포함한다           | `src/asset/`     | 아직 없다                                     |
| `/images/...` 주소로 불러 쓴다(`next/image`) | `public/images/` | `characters` · `logo` · `projects` · `skills` |

`public/plan/` 은 기획 뷰어의 복사본이다. `scripts/publish-plan-viewer.mjs` 가 만들고 저장소에 올리지 않는다.(`docs/plan/README.md` 1번)

## 3. 계층

```
app/          라우트. page/layout/error/global-error/not-found, opengraph-image, sitemap, robots, route 만. 로직 금지
_app/         Provider · 서체 · 공유 미리보기 이미지 · JSON-LD. app/ 만 import 한다
widgets/      여러 feature 를 조합하거나 모든 페이지에 붙는 UI. 컴포넌트 + index.ts, 필요하면 model/
features/     기능 단위. ui/ + model/ + index.ts
entities/     도메인 데이터. model/ · services/ · repositories/, 필요하면 actions/
shared/       도메인 무관 공용. ui/ · util/
config · style · asset · types   어느 계층에서나 import 할 수 있다
```

의존은 `app → widgets → features → entities → shared` 한 방향이다.

```mermaid
flowchart TD
    A["app/"] --> AP["_app/"]
    A --> W["widgets/"]
    A --> F["features/"]
    W --> F
    F --> E["entities/"]
    W --> S["shared/ · config/ · style/"]
    F --> S
    E --> S
```

**`entities` 끼리도 서로 import 하지 않는다.** 조합이 필요하면 상위인 `features` 에서 합친다.(Kozipsa 3절)
**예외는 `session` 하나다.** 변경 요청을 받는 서버 액션은 세션을 다시 검사해야 하므로, entity 는 `session` 을 import 할 수 있다.(`eslint.config.mjs` 의 `boundaries/dependencies`, `src/entities/about/actions/about.actions.ts` · `src/entities/experience/actions/experience.actions.ts` · `src/entities/colophon/actions/colophon.actions.ts` · `src/entities/guestbook/actions/guestbook.actions.ts`)

**`features` 끼리, `widgets` 끼리도 서로 import 하지 않는다.** 슬라이스 사이의 조합은 한 단계 위에서 한다.

**슬라이스는 `index.ts` 로만 공개한다.** 바깥에서 `@/features/hero/ui/Hero` 처럼 안쪽 파일을 부르지 않는다.(Kozipsa conventions 4.1)

이 절의 규칙은 ESLint 가 검사한다.(`eslint.config.mjs` 의 `boundaries/dependencies` 와 `no-restricted-imports`)

**라우트 핸들러(`route.ts`)는 서버 액션으로 받을 수 없는 요청에만 둔다.** 지금은 3곳이다.

- 썸네일을 올릴 권한을 내준다. `@vercel/blob` 의 `upload` 가 주소로 토큰을 요청한다.(`src/app/admin/api/project-images/route.ts`)
- 블로그의 글을 받고, 내주고, 고친다. 다른 저장소의 작성 스킬이 부른다.(`src/app/api/posts/route.ts` · `src/app/api/posts/[id]/route.ts`, 4.6절)
- 공개 화면의 방문 기록을 받는다. 화면을 떠날 때의 전송(`navigator.sendBeacon`)은 주소로만 보낼 수 있다.(`src/app/api/visits/route.ts`, 4.9절)

요청을 보낸 쪽을 검사하고 entity 의 `services` 를 부르는 일만 한다. 첫째는 세션을, 둘째는 등록 토큰을 검사한다. 셋째는 누구나 부르고, 세션 쿠키가 있는 요청을 버린다.

**사이트의 절대 주소는 `SITE_URL` 하나에서 읽는다.** Vercel 이 빌드할 때 넣는 `VERCEL_PROJECT_PRODUCTION_URL` 로 만들고, 없으면 개발 서버의 주소다. 메타데이터 · sitemap · robots · JSON-LD 가 쓴다.(`src/config/site.ts`, 2026-12-16 사용자 결정)

### 3.1 계층 판단 기준

| 계층        | 판단 기준                                          |
| ----------- | -------------------------------------------------- |
| `app/`      | "URL 에 대응하는가?"                               |
| `widgets/`  | "여러 feature 를 조합하거나 모든 페이지에 붙는가?" |
| `features/` | "하나의 섹션·기능 단위인가?"                       |
| `entities/` | "프로젝트·경력 같은 데이터인가?"                   |
| `shared/`   | "도메인 무관인가?"                                 |

**위젯도 `model/` 을 가질 수 있다.**(2026-11-16 사용자 결정)
모션 정의와 상수처럼 마크업과 변경 이유가 다른 것을 `model/` 에 둔다. 파일 이름은 `features` 의 `model/` 과 같은 규칙을 따른다.([conventions.md](./conventions.md) 2절)
지금은 `widgets/header/model/header.motions.ts` 와 `widgets/backdrop/model/backdrop.constants.ts`, `widgets/pageTransition/model/` 의 `pageTransition.constants.ts` · `pageTransition.utils.ts` 가 있다.
컴포넌트는 `ui/` 로 나누지 않고 위젯 폴더 바로 아래에 둔다.(`src/widgets/header/`)

**헤더는 레이아웃이 그린다.**(2026-11-18 사용자 결정)
헤더가 있는 공개 페이지(홈 · 작업 · 소개 · 제작 과정 · 방명록)를 `(site)` 로 묶고, 그 레이아웃이 헤더와 페이지 맨 위(`#top`)의 틀을 갖는다.(`src/app/[lang]/(site)/layout.tsx`)
페이지는 배경과 본문 · 푸터를 채운다. 페이지를 옮겨도 헤더는 다시 그려지지 않아, 지금 메뉴는 헤더가 주소에서 읽는다.(`src/widgets/header/HeaderBar.tsx`)
관리 화면도 같은 방식이다.(4.2절)

**배경은 공통과 페이지 전용으로 나눈다.**(2026-11-16 사용자 결정)
점 무늬와 가장자리 붓 자국은 모든 페이지가 같아 `widgets/backdrop` 에 둔다.
낙서는 페이지의 섹션 배치에 맞춰 자리를 잡으므로 페이지마다 따로 둔다. 홈은 `features/homeDoodles`, 소개는 `features/aboutDoodles`, 작업은 `features/workDoodles`, 제작 과정은 `features/colophonDoodles`, 방명록은 `features/guestbookDoodles`, 블로그는 `features/blogDoodles`, 사용 도구는 `features/usesDoodles` 다.
`app` 의 페이지가 `<Backdrop>` 안에 그 페이지의 낙서를 넣어 조합한다. 배경은 `(site)` 레이아웃의 틀에 기대어 헤더 뒤까지 깔린다. 낙서 하나를 그리는 것은 `shared/ui/doodle` 이다.

### 3.2 공통 컴포넌트를 두는 곳

위에서부터 검토해 **가장 먼저 해당하는 곳**에 둔다.(Kozipsa 3.2 에서 후보만 줄였다)

```
shared/ui       ← 도메인 무관 기본 컴포넌트 (Button, Icon, Panel)
widgets/        ← 여러 기능을 조합하거나 모든 페이지에 붙는 UI
features/*/ui   ← 특정 기능에서만 쓰는 UI
```

`shared/ui` 의 Button · Input · Textarea · Separator · Label · Field · AlertDialog 는 shadcn 을 바탕으로 한다.(`components.json`, 2026-11-17 사용자 결정) 파일 이름과 export 는 [conventions.md](./conventions.md) 2.5절을 따른다.

`shared/ui` 의 Table · Pagination · DataTable · Select · Switch 와 확인 창(ConfirmDialog) · Toast 는 Kozipsa `packages/ui` 에서 가져왔다.(2026-11-18 사용자 결정) 원본과 다른 점은 컴포넌트마다의 문서에 있다.(`src/shared/ui/dataTable/dataTable.md`)

`shared/ui` 의 Dialog 는 `radix-ui` 의 Dialog 를 바로 감싸 새로 만들었다. 블로그 글 상세의 공유 모달이 쓴다. 딤 · 면 · 연출은 확인 창과 같다. 파일 이름과 export 는 [conventions.md](./conventions.md) 2.5절을 따른다.(2026-12-23 사용자 결정, `src/shared/ui/dialog/dialog.md`, `src/features/postDetail/ui/PostShare.tsx`)

`shared/ui/icon` 의 BrandIcon 은 서비스의 단색 로고다. 선으로 그리는 Icon 과 따로 둔다. 도형은 Simple Icons 에서 가져왔고 색은 글자색을 따른다.(2026-12-23 사용자 결정, `src/shared/ui/icon/Icon.md`)

`shared/ui/tiptapEditor` 는 Tiptap 을 감싼 본문 에디터다. 읽는 화면인 `tiptapViewer` 와 같은 서식 CSS 를 쓴다.(2026-11-19 사용자 결정, `src/shared/ui/tiptapEditor/TiptapEditor.md`)

`shared/ui/size` 는 컴포넌트가 아니다. Button · Input · Textarea 가 함께 읽는 크기 눈금을 둔다.(`src/shared/ui/size/size.constants.ts`, 2026-11-17 사용자 결정)

### 3.3 언어 라우트

공개 화면은 한국어 · 영어 · 일본어 · 중국어(간체) 주소를 4개 언어로 제공한다.(2026-12-31 사용자 결정)
이 절은 주소와 라우트를 다룬다. 화면의 문구는 3.4절에 있다.

| 하는 일                                                                   | 위치                                                          |
| ------------------------------------------------------------------------- | ------------------------------------------------------------- |
| 언어 목록 · 기본 언어 · 주소에 언어를 추가하거나 주소에서 언어를 제거한다 | `src/config/locale.ts`                                        |
| 요청을 언어 라우트에 연결하는 방법을 정한다                               | `src/shared/util/locale.ts` 의 `resolveLocaleRoute`           |
| 요청을 정한 주소로 보내거나, 주소는 그대로 두고 한국어 라우트로 그린다    | `src/proxy.ts`                                                |
| 주소의 언어를 html 과 클라이언트에 알린다                                 | `src/app/[lang]/layout.tsx` · `src/shared/util/useLocale.tsx` |
| 방문자가 언어를 고른다                                                    | `src/widgets/header/LocaleSwitch.tsx`                         |
| 언어를 추가한 주소로 링크를 그린다                                        | `src/shared/ui/localeLink/LocaleLink.tsx`                     |
| 대표 주소와 언어별 주소(hreflang)를 만든다                                | `src/_app/localeMetadata.ts` · `src/app/sitemap.ts`           |

- **언어 목록은 `src/config/locale.ts` 하나에서 읽는다.**(2026-12-31 사용자 결정) 라우트 · proxy · sitemap · 메타데이터가 함께 읽는다.
- **한국어는 주소에 언어를 적지 않는다.** `/about` 이 한국어이고 `/en/about` · `/ja/about` · `/zh/about` 이 나머지다. 이미 색인된 한국어 주소를 그대로 둔다.(2026-12-31 사용자 결정)
- 공개 화면의 라우트는 모두 `src/app/[lang]` 아래에 있다. 한국어 주소로 들어온 요청은 proxy 가 `/ko/…` 라우트로 그리고, 방문자가 보는 주소는 바뀌지 않는다. `/ko/…` 로 들어온 요청은 언어 없는 주소로 보내고 `locale` 쿠키에 한국어를 적는다. 한국어를 적어 들어온 방문자를 브라우저의 언어로 다시 보내지 않는다.(`resolveLocaleRoute`)
- **관리 화면과 `/api` 는 언어 라우트 밖에 둔다.**(2026-12-31 사용자 결정) 관리 화면은 한국어 하나다. proxy 는 `/api` · `/_next` · `/plan` 과 점이 든 주소에서 돌지 않는다.(`src/proxy.ts` 의 `matcher`)
- **루트 레이아웃은 둘이다.** 언어 라우트의 `src/app/[lang]/layout.tsx` 와 관리 화면의 `src/app/admin/layout.tsx` 다. 그래서 공개 화면과 관리 화면 사이를 이동하면 브라우저가 문서를 새로 받는다.(`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route-groups.md` 「Caveats」)
- 없는 주소는 레이아웃 없이 `src/app/global-not-found.tsx` 가 그린다. 루트 레이아웃이 둘이라 그릴 레이아웃이 없다. `next.config.ts` 의 실험 기능 `globalNotFound` 를 켜 두었다. 이 화면은 주소의 언어를 알 수 없어 한국어로 그린다.(2026-12-31 `next build` 결과로 확인)
- 서버 컴포넌트는 언어를 `next/root-params` 의 `lang()` 으로 읽고, 클라이언트 컴포넌트는 `useLocale()` 로 읽는다. `useLocale()` 은 주소가 아니라 루트 레이아웃이 넘긴 값을 읽는다.(`src/shared/util/useLocale.tsx`)
- **처음 온 방문자는 브라우저의 언어(`Accept-Language`)에 맞는 주소로 한 번 보낸다.**(2026-12-31 사용자 결정) 접속한 지역은 보지 않는다. 검색 로봇은 이 헤더를 보내지 않아 한국어 화면을 그대로 읽는다. 보낼 때 `locale` 쿠키를 적고, 쿠키가 있으면 다시 보내지 않는다. 언어가 적힌 주소로 들어온 요청은 보내지 않는다.(`resolveLocaleRoute`, `src/config/locale.ts` 의 `LOCALE_COOKIE`)
- **방문자는 헤더의 언어 버튼으로 언어를 바꾼다.**(2027-01-01 사용자 결정) 고르면 현재 페이지에 해당하는 언어 주소로 가고, 고른 언어를 `locale` 쿠키에 기록한다. 한국어 항목은 `/ko/…` 주소로 연결해, 새 탭으로 열어도 proxy 가 쿠키에 한국어를 기록한다. 영어 브라우저에서 한국어를 골라도 영어 주소로 다시 보내지 않는다. 화면의 기획은 `docs/plan/home/README.md` 「테마」 에 있다.(`src/widgets/header/LocaleSwitch.tsx`)
- 방문자가 문서를 여는 요청만 브라우저의 언어에 맞는 주소로 보낸다. 프리페치와 서버 액션의 요청은 보내지 않는다. 프리페치가 쿠키를 먼저 적거나 서버 액션의 POST 가 다른 언어의 주소로 가는 일을 막는다.(`src/proxy.ts` 의 `isDocumentRequest`)
- **공개 화면에서 사이트 안으로 가는 링크는 `LocaleLink` 로 그린다.**(2026-12-31 사용자 결정) `next/link` 를 바로 쓰면 영어 화면에서 누른 링크가 한국어 화면으로 간다. 링크가 아닌 곳에서 주소가 필요하면 `toLocalePath` 를 쓴다. 메뉴와 entity 가 만드는 주소(`post.href`)는 언어 없이 두고, 그릴 때 언어를 추가한다.(`src/config/nav.ts`, `src/shared/ui/localeLink/LocaleLink.md`)
- 주소에서 언어를 제거한 뒤 메뉴 주소와 비교한다.(`src/config/nav.ts` 의 `findNavHref`, `src/widgets/header/HeaderBar.tsx`)
- **대표 주소(canonical)는 페이지가 `toLocaleMetadata` 로 적는다.** 루트 레이아웃에 `./` 로 적지 않는다. 한국어 화면은 `/ko/…` 로 그려져 `./` 가 방문자가 보는 주소와 달라진다.(`src/_app/localeMetadata.ts`)
- 글과 작업의 상세는 본문이 어느 언어의 주소에서나 한국어다. 대표 주소를 한국어 주소 하나로 적고, sitemap 에도 한국어 주소만 넣는다.(`src/app/[lang]/(site)/blog/[id]/page.tsx`, `src/app/sitemap.ts`)
- Next 는 한국어 화면의 공유 미리보기 이미지 주소를 `/ko/…/opengraph-image` 로 지정한다. 이 주소로 들어온 요청은 다른 주소로 보내지 않고 처리한다. 언어 없는 `/opengraph-image` 도 브라우저의 언어에 맞는 주소로 보내지 않는다.(`resolveLocaleRoute`)

### 3.4 문구 사전

공개 화면의 문구는 언어마다 나눠 사전에 둔다.(2026-12-31 사용자 결정)
사전마다 한국어 · 영어 · 일본어 · 중국어 묶음을 모두 갖춘다. 묶음이 하나라도 빠지면 타입 검사에서 걸린다.(`src/config/locale.ts` 의 `LocaleMessages` · `pickMessages`)

| 하는 일                             | 위치                                                            |
| ----------------------------------- | --------------------------------------------------------------- |
| 사전의 모양을 정하고 언어로 고른다  | `src/config/locale.ts` 의 `LocaleMessages` · `pickMessages`     |
| 서버 컴포넌트가 문구를 읽는다       | `src/shared/util/getMessages.ts` 의 `getMessages` · `getLocale` |
| 클라이언트 컴포넌트가 문구를 읽는다 | `src/shared/util/useLocale.tsx` 의 `useMessages`                |
| 사전 파일의 이름과 위치를 정한다    | `docs/conventions.md` 4.6절                                     |

- **공개 화면의 한글 문구는 사전에만 적는다.**(2026-12-31 사용자 결정) 컴포넌트와 상수 파일에 바로 적지 않는다. 대체 텍스트, `aria-label`, 메타데이터의 제목과 설명도 문구다.
- **저장소에서 읽는 내용은 사전에 넣지 않는다.**(2026-12-31 사용자 결정) 프로젝트 · 글 · 경력의 본문과 방명록 · 댓글은 어느 언어의 주소에서나 적은 그대로 나온다.
- **소개와 제작 과정의 글은 저장할 때 AI 로 번역해 저장소에 함께 둔다.**(2026-12-31 사용자 결정) 번역은 섹션 문서의 `translations` 에 언어마다 두고, 검사를 통과한 것만 저장한다. 공개 화면은 현재 원문으로 만든 번역이 있을 때만 번역문을 표시하고, 없으면 원문을 표시한다. 검사와 고르는 규칙은 `src/shared/util/translation.ts` 에, AI 를 부르는 코드는 `src/shared/util/aiTranslate.ts` 에, 관리 화면의 정책은 [소개 관리 기획](./plan/admin/about/README.md) 「번역」 에 있다.
- 저장소에서 읽은 글을 그리는 요소에는 `lang` 에 한국어를 적는다. 소개와 제작 과정은 번역을 그릴 때 그 언어를, 원문을 그릴 때 한국어를 적는다. `services` 가 내용과 함께 낸 언어를 쓴다.(`src/shared/util/translation.ts` 의 `pickLocalized`, `src/features/aboutIntro/ui/AboutIntro.tsx`) 스크린 리더는 글을 한국어로 읽고, 브라우저는 한국어 문서로 인식한다. 제목 · 요약 · 본문처럼 문장으로 된 글에만 적는다. 방문자가 쓴 댓글과 낙서에는 언어를 비워 둔다. 어느 언어로 썼는지 알 수 없다.(`src/config/locale.ts` 의 `CONTENT_LANG`, `src/features/postDetail/ui/PostDetail.tsx`, `src/features/commentThread/ui/CommentItem.tsx`)
- 공유 미리보기에 적는 언어 값(`og:locale`)은 화면의 언어를 따른다. 글 · 작업 상세 페이지는 본문이 한국어이므로 한국어 값을 적는다.(`src/config/locale.ts` 의 `OG_LOCALES`, `src/app/[lang]/layout.tsx`, `src/app/[lang]/(site)/blog/[id]/page.tsx`)
- **관리 화면의 문구는 사전에 넣지 않는다.** 관리 화면은 한국어 하나다.(3.3절) 공개 화면과 같은 문구를 쓰면 사전의 한국어 묶음을 읽는다.(`src/entities/project/model/project.constants.ts` 의 `PROJECT_SCOPE_AREA_LABEL`)
- **제목 아래의 영어 한 줄은 사전에 넣는다.**(2027-01-01 사용자 결정) 한국어 · 영어 묶음에는 영어 그대로 적고, 일본어 · 중국어 묶음에만 그 언어로 옮겨 적는다. 홈의 프로젝트 · 글 · 기술 섹션이 그렇다.(`src/features/featuredProjects/model/featuredProjects.messages.ts` 의 `subtitle`, `src/features/skills/model/skills.messages.ts`)
- 영어로 적은 제목과 버튼 문구는 사전에 넣지 않았다. 어느 언어에서나 같은 글자로 그린다.(`src/features/featuredProjects/ui/FeaturedProjects.tsx` 의 `FEATURED PROJECTS`)
- 서버와 클라이언트 양쪽에서 그리는 컴포넌트는 클라이언트 컴포넌트로 두고 `useMessages` 로 읽는다.(`src/shared/ui/logo/Logo.tsx`, `src/features/colophon/ui/RoleBadge.tsx`)
- 사전에는 함수가 들어 있어 서버 컴포넌트가 사전을 클라이언트 컴포넌트에 prop 으로 넘기지 못한다. 클라이언트 컴포넌트가 직접 읽는다.(`src/features/experienceTimeline/ui/ExperienceToggleAll.tsx`)
- entity 의 서비스는 화면의 언어를 인자로 받는다. 페이지가 `getLocale()` 로 읽어 넘긴다.(`src/entities/project/services/project.services.ts` 의 `getProjectList`, `src/app/[lang]/(site)/project/page.tsx`)
- 방문자가 쓰는 폼의 오류 문구도 사전에 있다. 스키마는 문구를 받아 만든다.(4.3절)
- 공유 미리보기 이미지의 본문 서체도 화면의 언어를 따른다. 일본어는 Noto Sans JP, 중국어는 Noto Sans SC 를 앞에 두고 Noto Sans KR 을 뒤에 둔다. 글의 제목이 한국어이기 때문이다.(`src/_app/ogImage.tsx` 의 `BODY_FONTS`)
- 공유 미리보기 이미지는 Route Handler 가 그리므로 `next/root-params` 를 사용할 수 없다. 언어를 `params` 에서 읽어 `pickMessages` 로 고른다.(`src/app/[lang]/opengraph-image.tsx`, 2027-01-01 `next start` 의 오류 로그로 확인)
- 주소의 언어를 알 수 없는 화면은 한국어 묶음을 읽는다. 없는 주소의 화면과 루트의 오류 화면이다.(`src/app/global-not-found.tsx`, `src/app/global-error.tsx`)
- 테스트에서는 `next/root-params` 를 가짜로 바꿔 한국어로 그린다. 문구를 읽는 서버 컴포넌트는 직접 불러 그 결과를 그린다.(`vitest.setup.ts`, `src/features/postExplorer/ui/__test__/PostRow.test.tsx`)

## 4. Entity 계층

목적은 **원문을 읽는 위치를 `repositories` 한 곳으로 고정**하는 것이다. 원문은 외부 저장소에 있다.
원문 형식이 바뀌어도 `repositories` 만 고치면 된다.

**예외는 `uses` 하나다.** 원문이 외부 저장소가 아니라 코드의 상수라 `repositories` 를 두지 않고, `services` 가 상수를 바로 읽는다.(2026-12-22 사용자 결정, `src/entities/uses/services/uses.services.ts`)

```
page(서버 컴포넌트) → <e>.services.ts → <e>.repositories.ts → 저장소
```

| 계층           | 책임                                             | 금지             |
| -------------- | ------------------------------------------------ | ---------------- |
| `services`     | 가공(정렬, 날짜 포맷, 화면용 `~Data` 로 변환)    | 직접 파일 읽기   |
| `repositories` | `interface` 선언과 구현. 원문 읽기와 스키마 검증 | 가공             |
| `model`        | zod 스키마, 타입                                 | 파일 읽기, 가공  |
| `actions`      | 서버 액션. 입력 검증, 쿠키 쓰기, 화면 이동       | 저장소 직접 호출 |

**entity 는 서버에서만 실행한다.** `services` 와 `repositories` 첫 줄에 `import 'server-only';` 를 둔다.
클라이언트 컴포넌트에는 `page` 가 가공된 `~Data` 를 prop 으로 넘긴다.

**변경 요청은 `actions` 의 서버 액션으로 받는다.**(2026-11-12 사용자 결정, `docs/plan/admin/README.md` 요구사항 7)
파일 첫 줄에 `'use server';` 를 둔다. 클라이언트 컴포넌트가 entity 에서 직접 가져올 수 있는 것은 서버 액션과 `model` 뿐이다.
지금은 `session` · `about` · `experience` · `project` · `colophon` · `guestbook` · `post` · `comment` · `notification` 에 있다.(`src/entities/notification/actions/`, `src/entities/comment/actions/`, `src/entities/post/actions/`, `src/entities/guestbook/actions/`, `src/entities/session/actions/` · `src/entities/about/actions/` · `src/entities/experience/actions/` · `src/entities/project/actions/` · `src/entities/colophon/actions/`)

```
폼(클라이언트) → <e>.actions.ts → <e>.services.ts → <e>.repositories.ts → 저장소
```

### 4.1 저장소

Firestore 를 부르는 곳은 `repositories` 다. 서버만 읽고 쓴다.(`src/shared/util/firebaseAdmin.ts`)
예외는 휴대폰 알림의 카카오 토큰 하나다. `shared/util` 이 직접 읽고 쓴다.(4.8절)

- 읽은 결과는 `services` 가 `'use cache'` 로 캐시하고 태그를 붙인다. 공개 화면이 요청마다 저장소를 부르지 않는다.(`src/entities/about/services/about.services.ts`)
- 저장한 서버 액션이 그 태그의 캐시를 지운다. 공개 화면은 저장한 직후의 내용을 그린다.(`src/entities/about/actions/about.actions.ts`)
- 저장한 시각은 서버가 기록한다. 캐시에 담을 수 있게 문자열로 바꿔 읽는다.(`src/entities/about/repositories/about.repositories.ts`)
- 문서가 없을 수 있는 섹션은 `repositories` 가 null 로 내고, `services` 가 코드의 처음 값으로 채운다. 저장소에 옮기는 단계 없이 화면이 열린다.(`src/entities/colophon/repositories/colophon.repositories.ts` · `src/entities/colophon/services/colophon.services.ts`)
- 여러 건을 두는 컬렉션은 문서 1개가 1건이고, 문서의 id 는 저장소가 발급한다. 순서는 `services` 가 정한다.(`src/entities/experience/repositories/experience.repositories.ts` · `src/entities/experience/services/experience.services.ts`)
- 빌드할 때도 저장소를 읽는다. 빌드하는 곳에 환경 변수 5개가 있어야 한다.(`src/shared/util/serverEnv.ts`)
- 걸러서 정렬하는 조회에는 복합 색인이 있어야 한다. 지금은 컬렉션 2곳이다. 공개된 낙서를 최근 것부터 읽는 조회는 컬렉션 `guestbook` 의 `status` 오름차순 · `createdAt` 내림차순을 쓴다.(`src/entities/guestbook/repositories/guestbook.repositories.ts` 의 `getPublicList`) 사용자 1명의 방문 기록을 읽고 세는 조회는 컬렉션 `visitLogs` 의 색인 2개를 쓴다.(4.9절)
- 순서를 정해 두는 컬렉션은 문서에 `order` 를 두고, `services` 가 그 값으로 놓는다.(`src/entities/project/services/project.services.ts` 의 `sortProjectList`)
- 폼이 다루지 않는 항목(순서 · 등록 시각)이 있는 문서는 통째로 바꾸지 않고 폼의 항목만 바꾼다. 비운 선택 항목은 항목째로 지운다.(`src/entities/project/repositories/project.repositories.ts` 의 `updateProject`)
- 에디터로 받은 HTML 은 `services` 가 저장하기 전에 정제한다. 읽는 화면은 정제하지 않는다.(`src/entities/project/services/project.services.ts` 의 `sanitizeProjectBody`, `src/shared/ui/tiptapViewer/TiptapViewer.md`)

이미지는 Vercel Blob 에 둔다. 부르는 곳은 같은 `repositories` 다.(`src/entities/project/repositories/project.repositories.ts` · `src/entities/post/repositories/post.repositories.ts`)

- 파일은 브라우저가 긴 변 1000px 이하로 줄여 저장소에 바로 올린다. 서버는 형식과 크기의 제한을 넣은 토큰만 내준다. 서버를 거치면 요청 크기 제한(4.5MB)에 걸려 5MB 를 받지 못한다.(`src/shared/util/useImageUpload.ts`, `src/app/admin/api/project-images/route.ts` · `src/app/admin/api/post-images/route.ts`)
- **에디터를 쓰는 곳은 어디서나 이미지를 올린다.**(2026-12-09 사용자 결정) 형식 · 크기의 제한과 올리는 훅은 `shared/util` 에 하나만 둔다. 폼은 올릴 곳(권한을 받는 주소와 폴더)만 넘긴다.(`src/shared/util/image.ts` 의 `IMAGE_RULE`, `src/features/projectEditor/model/projectEditor.constants.ts` · `src/features/postManager/model/postManager.constants.ts` 의 `IMAGE_UPLOAD_TARGET`)
- 권한을 내주는 라우트와 파일을 지우는 일은 entity 마다 둔다. entity 끼리 import 하지 않는다.
- 문서가 가리키지 않게 된 파일은 `services` 가 지운다. 썸네일을 바꾸거나 프로젝트 · 글을 지울 때, 본문에서 이미지를 뺐을 때다. 올려 두고 저장하지 않은 썸네일과 본문 이미지는 화면을 나갈 때 지운다. 화면은 올린 주소를 모두 보내고, `services` 가 저장된 문서가 쓰지 않는 파일만 지운다.(2026-12-09 사용자 결정, `discardProjectImage` · `discardPostImage`)(`src/entities/project/services/project.services.ts` · `src/entities/post/services/post.services.ts`)
- 서버가 저장소를 부를 때 환경 변수 `BLOB_READ_WRITE_TOKEN` 을 쓴다. `@vercel/blob` 이 읽는다. 빌드할 때는 쓰지 않는다.
- 이미지의 주소는 `next.config.ts` 의 `images.remotePatterns` 에 허용해 둔다.

### 4.2 세션

관리 화면의 로그인 상태는 entity `session` 이 다룬다. 저장소는 Firebase Auth 다.(2026-11-17 사용자 결정)

| 하는 일                                  | 위치                                                |
| ---------------------------------------- | --------------------------------------------------- |
| 비밀번호 확인, 세션 쿠키 값 발급 · 검증  | `src/entities/session/repositories/`                |
| 관리자 판별(`ADMIN_UID` 와 같은 UID 만)  | `src/entities/session/services/session.services.ts` |
| 쿠키 쓰기 · 지우기                       | `src/entities/session/actions/session.actions.ts`   |
| 쿠키가 없으면 로그인으로 보내는 1차 검사 | `src/proxy.ts`                                      |
| Firebase Admin 초기화, 환경 변수 검증    | `src/shared/util/firebaseAdmin.ts` · `serverEnv.ts` |

- 비밀번호는 서버에서 Firebase Auth REST 로 확인한다. 브라우저에는 Firebase SDK 를 싣지 않는다.
- `src/proxy.ts` 는 쿠키가 있는지만 본다. 값의 검증은 페이지의 `AdminGuard`(`src/features/adminAuth`)와 서버 액션이 `requireSession` 으로 한다.
- `/admin` 은 화면을 그리지 않는다. 세션이 있으면 대시보드로, 없으면 로그인으로 보낸다.(`src/features/adminAuth/ui/AdminEntry.tsx`)
- **로그인한 뒤에는 들어오려던 관리 화면으로 간다.**(2026-12-29 사용자 결정) `src/proxy.ts` 가 로그인 화면의 주소에 그 화면의 주소를 `next` 로 붙이고, 로그인 폼이 함께 보낸다.(`src/entities/session/model/session.constants.ts` 의 `LOGIN_NEXT_PARAM`, `src/features/adminAuth/ui/LoginNext.tsx`)
- `/admin` 과 `/admin/api/` 아래의 주소는 붙이지 않는다.(`src/proxy.ts`)
- `next` 는 방문자가 바꿀 수 있어 서버가 다시 본다. 브라우저와 같은 방식으로 풀어 본 경로가 `/admin/` 으로 시작하는 관리 화면일 때만 받고, 그 밖의 값이면 대시보드로 보낸다.(`src/entities/session/services/session.services.ts` 의 `toLoginDestination`, `src/entities/session/actions/session.actions.ts` 의 `login`)
- 쿠키는 있는데 값이 틀려 `requireSession` 이 보낸 경우와 로그아웃한 경우에는 `next` 가 없다. 로그인하면 대시보드로 간다.(`src/entities/session/services/session.services.ts`)
- 관리 화면의 헤더는 `widgets/adminHeader` 에서 관리한다. 메뉴 항목은 `src/config/nav.ts` 의 `ADMIN_NAV_ITEMS` 에 있다.
- 레이아웃에서 헤더를 렌더링한다. 로그인을 뺀 관리 화면을 `(panel)` 로 묶어, 페이지를 이동해도 헤더는 계속 표시되고 본문만 바뀐다.(`src/app/admin/(panel)/layout.tsx`)
- 토스트도 그 레이아웃에 하나만 둔다. 저장하고 다른 화면으로 옮긴 뒤에도 문구가 남는다.(`src/app/admin/(panel)/layout.tsx`, `src/shared/ui/toast/ToastProvider.tsx`)
- 확인 창을 그리는 곳도 그 레이아웃에 하나만 둔다. 화면은 `addConfirmDialog` 를 불러 띄운다.(`src/app/admin/(panel)/layout.tsx`, `src/shared/ui/alertDialog/ConfirmDialogProvider.tsx`)
- 레이아웃은 화면을 옮길 때 다시 실행되지 않는다. 그래서 레이아웃과 페이지가 각각 `AdminGuard` 를 두고, 강조할 메뉴는 `AdminNav` 가 주소에서 읽는다.(`src/widgets/adminHeader/AdminNav.tsx`)
- **뒤로 가기로 돌아온 목록 화면은 그사이 관리 화면이 바꾼 것이 있을 때만 다시 읽는다.** Next 는 떠난 화면을 없애지 않고 숨겨 두었다가 그대로 다시 보여 준다. 그래서 다른 화면에서 바꾼 것이 돌아온 목록에 보이지 않았다.(2026-12-29 사용자 결정, `src/widgets/adminReturn/RefreshOnReturn.tsx`, `node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md`)
    - 데이터를 바꾸는 서버 액션을 부른 화면은 끝난 뒤에 `markAdminChanged` 를 부른다. 액션을 새로 만들면 함께 넣는다.(`src/shared/util/adminFreshness.ts`)
    - 목록 페이지는 `RefreshOnReturn` 으로 감싼다. 방명록 · 알림 · 블로그 · 프로젝트 · 경력의 목록이다. 다시 읽는 동안에는 예전 내용 대신 로더를 그린다.(`src/app/admin/(panel)/`)
    - 로그의 목록은 감싸지 않는다. 관리 화면이 바꾸는 것이 없는 읽기 전용 화면이다.(2026-12-29 사용자 결정, `src/app/admin/(panel)/logs/page.tsx`)
    - 입력 폼이 있는 수정 화면은 감싸지 않는다. 다시 읽은 값이 작성 중인 내용을 덮어쓰지 않게 한다.
    - 방문자가 그사이 새로 남긴 글은 뒤로 가기에서는 보이지 않는다. 메뉴로 들어가거나 새로 고치면 보인다.
- 쿠키는 `services` 의 `getSession` 이 읽고, `actions` 가 쓰고 지운다.(`src/entities/session/`)
- 쿠키를 읽는 컴포넌트는 `<Suspense>` 안에 둔다. `cacheComponents` 가 켜져 있어 밖에서 읽으면 빌드가 실패한다.(`next.config.ts`)

**`repositories` 는 `interface` 를 먼저 선언하고, JSDoc 은 interface 멤버에만 단다.**(Kozipsa 4절)

### 4.3 폼의 검증

**검증은 zod 스키마가 하고, 오류 문구도 스키마가 낸다.** 폼은 스키마 검증 결과에 따라 해당 입력란 아래에 오류 메시지를 표시한다.(2026-11-18 사용자 결정, Kozipsa `docs/form.md`)

- 폼은 `react-hook-form` 의 `useForm` 에 `zodResolver` 를 걸어 만든다.(`src/features/experienceEditor/ui/ExperienceForm.tsx` · `src/features/aboutEditor/model/useSectionForm.ts`)
- 규칙과 문구는 entity 의 스키마에 둔다. 서버 액션도 같은 스키마로 다시 검증한다.(`src/entities/experience/model/experience.schemas.ts` 와 `EXPERIENCE_FIELD_ERROR`, `src/entities/about/model/about.schemas.ts` 와 `ABOUT_FIELD_ERROR`)
- 방문자가 쓰는 폼은 오류 문구가 언어마다 다르다. entity 가 문구를 받아 스키마를 만드는 함수를 두고, 폼은 화면의 언어에 맞는 문구를 넘겨 스키마를 만든다. 서버는 한국어 문구로 만든 스키마로 검증한다. 규칙은 같다.(`src/entities/guestbook/model/guestbook.schemas.ts` 의 `createGuestbookInputSchema`, `src/features/guestbookWall/ui/GuestbookForm.tsx`)
- 폼의 값이 저장할 내용과 모양이 다르면 `features` 에 폼 스키마를 둔다. 모양만 바꿔 entity 의 스키마에 넘기고, 규칙은 다시 적지 않는다.(`src/features/experienceEditor/model/experienceEditor.schemas.ts`)

### 4.4 방문 통계

대시보드가 읽는 방문 통계는 entity `analytics` 가 다룬다. 저장소는 Google Analytics(GA)다.(2026-11-17 사용자 결정, `docs/plan/admin/dashboard/README.md`)

| 하는 일                              | 위치                                                                         |
| ------------------------------------ | ---------------------------------------------------------------------------- |
| 공개 화면에 추적 코드를 넣는다       | `src/_app/SiteAnalytics.tsx`                                                 |
| GA Data API 를 부른다                | `src/entities/analytics/repositories/`                                       |
| 기간을 정하고 블록의 모양으로 바꾼다 | `src/entities/analytics/services/analytics.services.ts`                      |
| 새로 고침으로 캐시를 지운다          | `src/entities/analytics/actions/analytics.actions.ts`                        |
| 프로젝트 제목과 조회수를 잇는다      | `src/features/dashboard/model/dashboard.utils.ts`                            |
| 기획 뷰어에 추적 코드를 넣는다       | `scripts/publish-plan-viewer.mjs`                                            |
| 기획 문서의 이름과 조회수를 잇는다   | `src/features/dashboard/model/dashboard.utils.ts` · `src/config/planDocs.ts` |

- 추적 코드는 `(site)` 레이아웃에만 둔다. 관리 화면에는 두지 않는다.(`src/app/[lang]/(site)/layout.tsx`)
- 기획 뷰어는 Next 밖의 정적 파일이라 레이아웃의 추적 코드가 닿지 않는다. 배포할 파일을 만들 때 뷰어의 복사본에 따로 넣고, 보는 문서마다 `/plan/<기획 폴더>` 로 조회를 보낸다. 이 주소의 앞부분은 스크립트와 entity 2곳에 적혀 있어 함께 고친다.(`scripts/publish-plan-viewer.mjs` 의 `PLAN_PATH_PREFIX`, `src/entities/analytics/model/analytics.constants.ts` 의 `ANALYTICS_PLAN_PATH_PREFIX`)
- GA 는 Firebase 서비스 계정으로 부른다. 환경 변수는 서버의 `GA_PROPERTY_ID` 와 공개 화면의 `NEXT_PUBLIC_GA_MEASUREMENT_ID` 2개다. 둘 다 없어도 빌드와 다른 화면은 동작한다.(`src/shared/util/serverEnv.ts` · `src/_app/SiteAnalytics.tsx`)
- 받은 값은 기간마다 `cacheLife('hours')` 로 간직한다. 받지 못해 던진 것은 간직하지 않는다.(`src/entities/analytics/services/analytics.services.ts`)
- 블록은 서버 컴포넌트가 저마다 `services` 를 불러 `<Suspense>` 안에서 그린다.(`src/features/dashboard/ui/DashboardBlock.tsx`)

### 4.5 방명록

방문자가 남기는 낙서는 entity `guestbook` 이 다룬다.(2026-11-30 사용자 결정, `docs/plan/guestbook/README.md` · `docs/plan/admin/guestbook/README.md`)

| 하는 일                                            | 위치                                                            |
| -------------------------------------------------- | --------------------------------------------------------------- |
| 낙서를 읽고 쓴다. 도배 기록을 읽고 쓴다            | `src/entities/guestbook/repositories/` 의 `guestbookRepository` |
| AI 에 판정을 받는다                                | 같은 파일의 `guestbookModerationRepository`                     |
| 검증하고 남긴다. 한도를 판정하고 화면용으로 바꾼다 | `src/entities/guestbook/services/guestbook.services.ts`         |
| 방문자의 IP 를 읽는다. 캐시를 지운다               | `src/entities/guestbook/actions/guestbook.actions.ts`           |
| 낙서의 위치 · 기울기 · 색을 id 에서 고른다         | `src/features/guestbookWall/model/guestbookWall.utils.ts`       |

- **낙서를 남기는 액션과 신고하는 액션은 세션을 검사하지 않는다.** 로그인 없이 누구나 부른다. 그 대신 `services` 가 형식 · 자동 입력 · 도배 한도 · 금지한 내용 · AI 검수를 차례로 본다.(`src/entities/guestbook/services/guestbook.services.ts` 의 `submitGuestbook`) 상태를 바꾸고 지우는 액션은 다른 entity 처럼 `requireSession` 을 거친다.
- 도배 기록은 낙서와 다른 컬렉션(`guestbookUsage`)에 둔다. 거부한 낙서는 저장하지 않아, 낙서만 세면 AI 검수를 부른 횟수를 알 수 없다. 한도의 판정은 `services` 의 순수 함수가 하고, `repositories` 는 트랜잭션으로 읽고 쓰기만 한다.(`updateUsage`)
- IP 는 저장하지 않는다. 환경 변수 `GUESTBOOK_IP_SALT` 를 섞은 해시만 저장하고 화면으로 내보내지 않는다. 이 값이 없으면 낙서를 남기지 못한다.(`toIpHash`, `src/shared/util/serverEnv.ts`)
- 환경 변수 `GUESTBOOK_SKIP_RATE_LIMIT` 가 `true` 면 도배 한도를 보지 않는다. 시험할 때만 켜고 배포한 곳에는 넣지 않는다.(2026-12-02 사용자 결정, `submitGuestbook`)
- AI 검수는 환경 변수 `ANTHROPIC_API_KEY` 로 부른다. 이 값이 없거나 응답이 늦으면 낙서를 보류로 저장한다. 검수 없이 공개하지 않는다. 두 환경 변수가 없어도 빌드와 다른 화면은 동작한다.
- **보류한 이유를 낙서와 댓글의 문서에 `holdReason` 으로 적는다.** AI 가 판정과 함께 한 문장으로 답한 이유다. 이유가 없거나 검수를 하지 못했으면 정해 둔 문구를 적는다. 관리 화면의 목록 · 알림 · 관리자에게 보내는 메시지에만 보여 주고 방문자에게는 보여 주지 않는다.(2026-12-29 사용자 결정, `src/shared/util/aiModeration.ts` 의 `toModerationOutcome` · `HOLD_REASON`)
- 토스트와 확인 창은 공개 화면 가운데 방명록과 댓글 영역만 쓴다. `(site)` 레이아웃이 아니라 그 페이지와 그 영역에 둔다.(원칙 2, `src/app/[lang]/(site)/guestbook/page.tsx`, `src/features/commentThread/ui/CommentThread.tsx`) 글 상세의 공유 · 좋아요 줄은 토스트만 쓰고 줄 안에 둔다.(`src/features/postDetail/ui/PostActionBar.tsx`)
- 낙서를 읽지 못한 화면은 미리 그려 두지 않고 요청마다 다시 읽는다. 미리 그려 두면 저장소가 돌아온 뒤에도 오류 화면이 남는다.(`src/app/[lang]/(site)/guestbook/page.tsx` 의 `connection()`)

### 4.6 블로그

업무 중 겪은 문제와 해결 과정을 정리한 글은 entity `post` 가 다룬다.(2026-12-08 사용자 결정, `docs/plan/blog/README.md` · `docs/plan/admin/posts/README.md`)

| 하는 일                                     | 위치                                                                                                               |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| 글을 읽고 쓴다                              | `src/entities/post/repositories/post.repositories.ts`                                                              |
| 검증하고 정제해 등록한다. 화면용으로 바꾼다 | `src/entities/post/services/post.services.ts`                                                                      |
| 등록 토큰을 견준다                          | 같은 파일의 `isPostApiToken`                                                                                       |
| 고치고 공개 여부 · 홈 노출을 바꾸고 지운다  | `src/entities/post/actions/post.actions.ts`                                                                        |
| 좋아요의 수를 읽고 올리고 내린다            | 위 3개 파일의 `getPostLikeCount` · `getPostLikeCounts` · `setPostLikeAction` · `updateLikeCount` · `getLikeCounts` |
| 글 1건을 받는다                             | `src/app/api/posts/route.ts`                                                                                       |
| 본문에 넣을 이미지 1장을 받는다             | `src/app/api/posts/images/route.ts`                                                                                |
| 글 1건을 내주고 고친다                      | `src/app/api/posts/[id]/route.ts`                                                                                  |
| 출처와 태그로 거른다                        | `src/features/postExplorer/model/postExplorer.utils.ts`                                                            |

- **글은 2가지 길로 등록한다.** 작성 스킬(`/blog-write`)이 등록 API 로 보내거나, 관리 화면의 글 등록 폼에서 직접 쓴다.(2026-12-09 사용자 결정, `createPostFromForm`) 스킬은 이 저장소가 아니라 사용자의 Claude 설정(`~/.claude/skills/blog-write/`)에 있다. 다른 프로젝트에서도 부른다.
- **등록 API 는 세션이 아니라 등록 토큰을 검사한다.** 요청의 `Authorization: Bearer` 값을 환경 변수 `POST_API_TOKEN` 과 견준다. 이 값이 없으면 모든 요청을 거절하고, 빌드와 다른 화면은 동작한다.(`isPostApiToken`, `src/shared/util/serverEnv.ts`)
- **등록 API 로 받은 글은 언제나 숨김이다.** `services` 가 공개 여부를 거짓으로 넘긴다. 요청은 공개 여부를 정할 수 없다.(`createPost`) 관리 화면의 등록 폼은 고른 공개 여부로 저장한다.
- **홈 노출(`featured`)은 공개한 글만 켠다.** 숨기면 함께 끈다. 등록 · 수정 API 는 받지 않고 바꾸지 않는다. 값이 없는 글은 꺼진 것으로 읽는다.(2026-12-18 사용자 결정, `setPostPublished` · `setPostFeatured`, `docs/plan/admin/posts/README.md` 「홈 노출」)
- 홈의 기술 글 섹션은 `features/featuredPosts` 가 `getFeaturedPostList` 를 직접 불러 읽는다. 읽지 못하면 그 섹션만 `ErrorBoundary` 의 오류 칸이 된다.(`src/app/[lang]/(site)/page.tsx`)
- 본문은 저장하기 전에 정제한다. 프로젝트 본문과 같은 태그를 남긴다. 이미지는 이미지 저장소의 주소만 남긴다. 등록 API 로 받은 글도 같다.(`sanitizePostBody`)
- 작성 스킬은 이미지를 등록 API 로 올린다. 같은 등록 토큰을 검사한다. 파일이 서버를 거쳐 4MB 까지 받는다.(2026-12-09 사용자 결정, `uploadPostImage`, `docs/plan/admin/posts/README.md` 「이미지 올리기」)
- **작성 스킬은 등록한 글을 조회 · 수정 API 로 다시 읽고 고친다.** 같은 등록 토큰을 검사한다. 조회는 숨긴 글도 저장소에서 바로 읽어 내주고, 수정은 5개 항목을 통째로 바꾼다. 공개한 글도 고치며 공개 여부와 등록 시각은 바꾸지 않는다.(2026-12-16 사용자 결정, `getPostDraft` · `updatePostDraft`, `docs/plan/admin/posts/README.md` 「조회 · 수정 API」)
- 등록 API 와 수정 API 는 `revalidateTag` 로 캐시를 지운다. 라우트에서는 `updateTag` 를 부를 수 없다. 서버 액션은 다른 entity 처럼 `updateTag` 를 쓴다.(`src/app/api/posts/route.ts` · `src/app/api/posts/[id]/route.ts` · `src/entities/post/actions/post.actions.ts`)
- 순서는 등록한 시각이 늦은 것부터다. `services` 가 놓는다.(`sortPostList`)
- 관리 화면의 목록은 캐시한 글 전체에서 탭과 페이지에 맞는 것을 고른다. 저장소에 따로 묻지 않아 복합 색인이 필요 없다.(`getPostAdminPage`)
- **좋아요의 수는 글과 다른 컬렉션(`postLikes`)에 둔다.** 문서의 id 는 글의 id 다. 글의 문서를 바꾸면 좋아요 1번에 블로그 전체의 캐시를 지우게 된다. 수는 글마다의 태그 `postLikes:<id>` 로 캐시한다. 목록에 적을 수는 전체 글의 것을 한 번에 읽어 태그 `postLikes` 로 따로 캐시한다. 좋아요 액션은 이 두 태그만 지우고 블로그의 캐시는 지우지 않는다.(2026-12-23 사용자 결정, `model/post.constants.ts` 의 `toPostLikeCacheTag` · `POST_LIKE_COUNT_CACHE_TAG`, `docs/plan/blog/README.md` 「데이터」)
- **좋아요 액션은 세션을 검사하지 않는다.** 방문자의 IP 도 읽지 않아 되풀이해 올리는 요청을 가리지 않는다. 누른 표시는 브라우저의 `localStorage` 에만 있다.(2026-12-23 사용자 결정, `setPostLikeAction`, `src/features/postDetail/model/postDetail.utils.ts`)
- 수는 트랜잭션 안에서 글의 공개 여부를 읽은 뒤에 바꾼다. 글을 지우는 트랜잭션이 수의 문서도 함께 지운다.(`updateLikeCount`, `deletePost`)
- 카카오톡 공유는 환경 변수 `NEXT_PUBLIC_KAKAO_JS_KEY` 가 있을 때만 버튼을 그리고 SDK 를 부른다. 이 값이 없어도 빌드와 다른 버튼은 동작한다.(`src/features/postDetail/ui/PostActionBar.tsx`)

### 4.7 댓글

글 상세와 작업 상세의 댓글은 entity `comment` 가 다룬다.(2026-12-16 사용자 결정, `docs/plan/comment/README.md`)

| 하는 일                                                | 위치                                                                        |
| ------------------------------------------------------ | --------------------------------------------------------------------------- |
| 댓글을 읽고 쓴다. 도배 기록을 읽고 쓴다                | `src/entities/comment/repositories/` 의 `commentRepository`                 |
| AI 에 판정을 받는다                                    | 같은 파일의 `commentModerationRepository`                                   |
| 검증하고 남긴다. 비밀번호를 견준다. 답글 구조를 만든다 | `src/entities/comment/services/comment.services.ts`                         |
| 방문자의 IP 를 읽는다. 대상의 캐시를 지운다            | `src/entities/comment/actions/comment.actions.ts`                           |
| 금칙어 · 연락처 검사 · IP 해시                         | `src/shared/util/moderation.ts`                                             |
| 도배 한도의 판정                                       | `src/shared/util/usageLimit.ts`                                             |
| AI 판정의 호출                                         | `src/shared/util/aiModeration.ts`                                           |
| 소개 · 제작 과정의 AI 번역과 검사                      | `src/shared/util/aiTranslate.ts` · `translation.ts` · `translationStore.ts` |

- **방명록과 댓글이 함께 쓰는 검증은 `shared/util` 에 둔다.** entity 끼리는 import 할 수 없다.(3절) entity 는 자기의 한도 · 프롬프트 · 이유의 이름만 정한다.(`src/entities/guestbook/services/guestbook.services.ts`, `src/entities/comment/services/comment.services.ts`)
- 글의 댓글과 작업의 댓글을 한 컬렉션(`comments`)에 두고 `targetType` · `targetId` 로 가른다. entity `comment` 는 `post` 와 `project` 를 import 하지 않는다. 대상이 있는지는 페이지가 보고, 서버 액션은 대상의 id 가 문서 id 의 모양인지만 본다.(`src/app/[lang]/(site)/blog/[id]/page.tsx`, `model/comment.schemas.ts` 의 `CommentTargetSchema`)
- 대상을 지우면 관리 화면의 삭제 버튼이 댓글을 지우는 액션을 이어 부른다. entity 끼리 부르지 못해 feature 가 잇는다.(`src/features/postManager/ui/PostDeleteButton.tsx`, `src/features/projectEditor/ui/ProjectDeleteButton.tsx`)
- 남기기 · 삭제 · 신고 액션은 세션을 검사하지 않는다. 삭제는 남길 때 적은 비밀번호를 받는다. 비밀번호는 저장하지 않고 댓글마다 다른 값을 섞은 해시만 저장한다.(`toPasswordHash` · `isPasswordMatch`) 관리자의 액션은 `requireSession` 을 거친다.
- 읽은 결과는 대상마다 따로 캐시한다. 태그는 `comments:<종류>:<id>` 다. 목록 화면의 댓글 수는 종류마다 `comments:<종류>` 로 캐시한다. 변경한 서버 액션이 그 대상의 태그와 종류의 태그만 지우고, 화면은 새 목록을 받아 다시 그린다.(`model/comment.constants.ts` 의 `toCommentCacheTag` · `toCommentCountCacheTag`, `actions/comment.actions.ts` 의 `runChange`)
- 복합 색인을 쓰지 않는다. 대상 하나의 댓글을 등호 조건으로만 읽고 순서는 `services` 가 정한다.(`toCommentThread`)
- 도배 기록은 컬렉션 `commentUsage` 에 둔다. 방명록의 기록과 따로 센다. 환경 변수는 방명록의 것을 그대로 쓴다.(`GUESTBOOK_IP_SALT` · `GUESTBOOK_SKIP_RATE_LIMIT` · `ANTHROPIC_API_KEY`, `docs/plan/comment/README.md` 요구사항 12)
- 댓글 영역은 본문과 다른 `Suspense` 에 둔다. 본문은 미리 그린 그대로 두고 댓글만 따로 읽는다. 읽지 못한 화면은 요청마다 다시 읽는다.(`src/features/commentThread/ui/CommentThread.tsx` 의 `connection()`)

### 4.8 알림

관리 화면의 알림은 feature `notificationCenter` 가 만든다. 낙서와 댓글에 새로 생긴 일을 관리자에게 보여 준다.(2026-12-17 사용자 결정)

| 하는 일                                           | 위치                                                                |
| ------------------------------------------------- | ------------------------------------------------------------------- |
| 알림이 읽을 낙서를 낸다                           | `src/entities/guestbook/services/` 의 `getGuestbookRecentList`      |
| 알림이 읽을 댓글을 낸다                           | `src/entities/comment/services/` 의 `getCommentRecentList`          |
| 마지막으로 확인한 시각을 읽고 쓴다                | `src/entities/notification/`                                        |
| 낙서와 댓글을 알림으로 바꾸고 새 알림을 가린다    | `src/features/notificationCenter/model/notificationCenter.utils.ts` |
| 머리의 종에 새 알림의 수를 적는다                 | `src/features/notificationCenter/ui/NotificationBell.tsx`           |
| 알림을 최근 것부터 보여 주고 확인한 것으로 적는다 | `src/features/notificationCenter/ui/NotificationCenter.tsx`         |
| 응답을 보낸 뒤 두 채널로 메시지를 보낸다          | `src/shared/util/notifyAdmin.ts`                                    |
| 관리자의 카카오톡으로 메시지를 보낸다             | `src/shared/util/kakaoMemo.ts`                                      |
| 관리자의 텔레그램으로 메시지를 보낸다             | `src/shared/util/telegramMemo.ts`                                   |
| 카카오 토큰을 받아 저장소에 넣는다                | `scripts/connect-kakao.mjs`                                         |
| 텔레그램의 대화 id 를 찾고 확인 메시지를 보낸다   | `scripts/connect-telegram.mjs`                                      |

- **알림 1건을 따로 저장하지 않는다.** 낙서와 댓글에서 바로 읽고, 저장하는 것은 마지막으로 확인한 시각 하나다. 낙서와 댓글을 남기는 서버 액션이 알림을 쓰려면 entity 끼리 import 해야 한다.(3절, `src/entities/notification/README.md`)
- 알림은 3가지다. 새로 남긴 것, 보류된 것, 신고가 쌓여 숨겨진 것이다. 관리자가 단 답글과 지운 댓글은 알림이 아니다.(`model/notificationCenter.types.ts` 의 `NOTIFICATION_KIND`, `getCommentRecentList`)
- 신고로 숨겨진 시각은 낙서와 댓글의 문서에 `reportHiddenAt` 으로 적는다. 관리자가 숨긴 것에는 적지 않고, 다시 공개하면 지운다.(`src/entities/guestbook/repositories/guestbook.repositories.ts` · `src/entities/comment/repositories/comment.repositories.ts` 의 `addReport` · `updateStatus`)
- **알림 화면을 열면 모두 확인한 것이 된다.** 화면이 알림을 읽은 시각을 서버 액션으로 보내 적는다. 그 뒤에 생긴 알림은 새 알림으로 남는다.(`src/features/notificationCenter/ui/NotificationList.tsx`, `src/entities/notification/services/notification.services.ts` 의 `toNextCheckedAt`)
- 종은 머리에 있어 레이아웃이 한 번 그린다.(4.2절) 새 알림의 수는 화면을 새로 읽거나, 관리 화면이 무언가를 바꾸고 다시 그릴 때 바뀐다. 관리 화면을 열어 둔 동안 생긴 알림은 그때까지 수에 들지 않는다.(`src/widgets/adminHeader/AdminHeader.tsx`)
- 낙서와 댓글에서 갈래마다 최근 30건을 읽고 목록에 30건을 싣는다. 캐시하지 않는다.(`model/notificationCenter.constants.ts` 의 `NOTIFICATION_LIST_SIZE`)
- 복합 색인을 쓰지 않는다. 항목 하나(`createdAt` · `reportHiddenAt`)로만 정렬해 읽는다.(`getRecentList` · `getReportHiddenList`)
- 알림이 가리키는 관리 화면의 주소는 feature 끼리 import 하지 않아 `notificationCenter` 에 다시 적었다. 함께 고친다.(`model/notificationCenter.constants.ts` 의 `NOTIFICATION_TARGET_ROUTE`)

**휴대폰 알림은 카카오톡 나에게 보내기와 텔레그램 봇으로 보낸다.**(2026-12-29 사용자 결정, `docs/plan/admin/notifications/README.md` 「휴대폰 알림」)

- 알림 1건을 두 채널에 모두 보낸다. 한 곳에 보내지 못해도 다른 곳에는 보낸다.(`src/shared/util/notifyAdmin.ts` 의 `sendAdminMemo`)
- 카카오톡의 메시지는 「나와의 채팅」 에 오고 휴대폰 푸시는 울리지 않는다. 직접 보내 확인했다.(2026-12-29)
- 보내는 때는 관리 화면의 알림 3가지와 같다. 낙서와 댓글의 `services` 가 저장하거나 신고로 숨긴 뒤에 `notifyAdmin` 을 부른다.(`src/entities/guestbook/services/guestbook.services.ts` 의 `submitGuestbook` · `reportGuestbook`, `src/entities/comment/services/comment.services.ts` 의 `submitComment` · `reportComment`)
- 방문자에게 응답한 뒤 메시지를 보낸다. 방문자는 카카오와 텔레그램의 응답을 기다리지 않는다. 전송에 실패하면 오류만 기록하고 낙서와 댓글 저장은 마친다.(`notifyAdmin` 의 `after`)
- 메시지에는 제목 · 남긴 사람의 이름 · 글을 싣는다. 카카오톡은 200자, 텔레그램은 3500자를 넘으면 뒤를 자른다.(2026-12-29 사용자 결정, `src/shared/util/adminMemo.ts` 의 `toAdminMemoText`)
- 카카오톡은 버튼이 알림 화면을 연다. 텔레그램은 글 아래에 알림 화면의 주소를 적는다. 텔레그램이 버튼의 주소로 `localhost` 를 받지 않아 개발 서버에서 보내지 못하기 때문이다. 글에 적은 `localhost` 도 링크가 되지 않아 `127.0.0.1` 로 바꿔 적는다.(2026-12-29 직접 보내 확인, `sendKakaoMemo` · `src/shared/util/telegramMemo.ts` 의 `toTelegramLink`)
- 제목은 관리 화면의 알림과 같은 이름을 쓴다. entity 가 feature 를 import 하지 못하므로 이름을 각각 정한다. 이름을 바꾸면 두 곳을 함께 고친다.(`src/entities/guestbook/model/guestbook.constants.ts` 의 `GUESTBOOK_MEMO_TITLE`, `src/entities/comment/model/comment.constants.ts` 의 `COMMENT_MEMO_SOURCE` · `COMMENT_MEMO_KIND`)
- 환경 변수 `KAKAO_REST_API_KEY` 가 없으면 보내지 않는다. 빌드와 다른 화면은 동작한다. 카카오 콘솔에서 클라이언트 시크릿을 켜 두었으면 `KAKAO_CLIENT_SECRET` 도 넣는다.(`src/shared/util/serverEnv.ts`)
- **카카오 토큰은 `shared/util` 이 Firestore 에서 직접 읽고 쓴다.** 컬렉션 `kakaoToken` 의 문서 `admin` 1개다. 낙서와 댓글의 entity 가 함께 부르는 코드라 entity 의 `repositories` 에 둘 수 없다.(3절, `src/shared/util/kakaoMemo.ts` 의 `getAccessToken`)
- 접근 토큰이 끝나기 1분 전부터는 갱신 토큰으로 새로 받아 저장한다. 갱신 토큰은 카카오가 새로 줄 때만 바꾼다.(`isKakaoTokenFresh` · `toNextKakaoToken`)
- 토큰은 `pnpm kakao-connect` 로 1번 받는다. 관리 화면에 연결하는 화면은 없다. 토큰의 문서가 없으면 보내지 않는다.(2026-12-29 사용자 결정, `scripts/connect-kakao.mjs`)
- 알림이 약 2개월 동안 1건도 없으면 갱신 토큰이 끝난다. 그때는 `pnpm kakao-connect` 를 다시 실행한다.(`scripts/connect-kakao.mjs`)
- 텔레그램은 환경 변수 `TELEGRAM_BOT_TOKEN` 과 `TELEGRAM_CHAT_ID` 가 모두 있어야 보낸다. 없어도 빌드와 다른 화면은 동작한다. 대화 id 가 숫자가 아니면 텔레그램 발송만 실패한다. 저장소에 두는 값은 없다.(`src/shared/util/serverEnv.ts`, `src/shared/util/telegramMemo.ts`)
- 대화 id 는 봇에게 말을 1번 건 뒤 `pnpm telegram-connect` 로 찾는다. 값을 넣고 다시 실행하면 확인 메시지를 보낸다.(`scripts/connect-telegram.mjs`)

### 4.9 방문 로그

방문자가 어느 화면을 봤고 얼마나 머물렀는지는 entity `visit` 가 다룬다. GA 와 따로 Firestore 에 쌓는다.(2026-12-29 사용자 결정, `docs/plan/admin/logs/README.md`)

| 하는 일                                      | 위치                                                                            |
| -------------------------------------------- | ------------------------------------------------------------------------------- |
| 익명 ID 를 저장하고 보인 시간을 세어 보낸다  | `src/features/visitTracker/ui/VisitCollector.tsx`                               |
| 관리자의 브라우저에 표시를 남긴다            | `src/features/visitTracker/ui/AdminMark.tsx`                                    |
| 방문 기록을 받는다                           | `src/app/api/visits/route.ts`                                                   |
| 요청 헤더에서 위치를 읽는다                  | `src/entities/visit/services/visit.services.ts` 의 `readVisitLocation`          |
| 모바일인지 데스크톱인지 판정한다             | `src/features/visitTracker/model/visitTracker.utils.ts` 의 `toVisitDevice`      |
| 사람의 입력을 받았는지 가린다                | `src/features/visitTracker/ui/VisitCollector.tsx`                               |
| 자동화 브라우저인지 가린다                   | `src/features/visitTracker/model/visitTracker.utils.ts` 의 `isAutomatedBrowser` |
| 받은 값을 검증하고 무엇을 쓸지 판정한다      | `src/entities/visit/services/visit.services.ts`                                 |
| 방문 기록 1건을 트랜잭션으로 쓴다. 읽고 센다 | `src/entities/visit/repositories/`                                              |
| 사용자 목록과 사용자가 본 화면을 그린다      | `src/features/visitLog/`                                                        |
| 경로에 화면의 이름을 붙인다                  | `src/features/visitLog/model/visitLog.utils.ts`                                 |

- 수집기는 `(site)` 레이아웃에만 둔다. GA 의 추적 코드와 같은 곳이다.(`src/app/[lang]/(site)/layout.tsx`)
- **운영 배포에서만 쌓는다.** Vercel 이 넣는 `VERCEL_ENV` 가 `production` 인지로 가린다. 개발 서버와 미리보기 배포에서는 수집기를 그리지 않고 라우트도 버린다.(`src/entities/visit/services/visit.services.ts` 의 `isVisitCollected`)
- **쌓는 라우트는 세션을 검사하지 않는다.** 로그인 없이 누구나 부른다. 그 대신 `services` 가 형식 · 경로 · 본문의 크기를 보고, 하루 3,000건을 채우면 새 방문 기록을 만들지 않는다.(`src/entities/visit/services/visit.services.ts` 의 `saveVisit` · `toVisitChange`)
- 관리자의 방문은 2곳에서 뺀다. 서버는 세션 쿠키가 있는 요청을 버리고, 수집기는 관리자 표시가 있는 브라우저에서 보내지 않는다. 표시는 `(panel)` 레이아웃의 `AdminGuard` 안에서 남긴다.(`src/app/api/visits/route.ts`, `src/app/admin/(panel)/layout.tsx`)
- 방문 ID 1개에 방문 기록을 1번만 만들고 머문 시간은 큰 값만 남긴다. 요청의 순서가 바뀌거나 겹쳐도 결과가 같다. 판정은 `services` 의 순수 함수가 하고 `repositories` 는 트랜잭션으로 읽고 쓰기만 한다.(`toVisitChange`, `src/entities/visit/repositories/visit.repositories.ts` 의 `updateVisit`)
- **IP 와 사용자 에이전트 문자열은 쌓지 않는다.** 위치는 Vercel 이 요청에 붙이는 헤더 3개(국가 · 시도 · 도시)에서 읽고, 기기는 수집기가 브라우저에서 판정한 `mobile` · `desktop` 한 단어만 받는다.(2026-12-29 사용자 결정, `src/entities/visit/model/visit.constants.ts` 의 `VISIT_LOCATION_HEADER` · `VISIT_DEVICE`)
- 위치와 기기는 사용자의 문서(`visitors`)에만 둔다. 사용자를 만들 때와 최근 방문이 더 늦어질 때만 적어, 최근 방문 1건의 값이 남는다.(`src/entities/visit/repositories/visit.repositories.ts` 의 `updateVisit`)
- **로봇은 2가지 조건으로 걸러낸다.** 수집기는 `navigator.webdriver` 가 참인 브라우저에서 전송하지 않는다. 사람의 입력을 한 번이라도 받기 전에도 전송하지 않는다. 사용자 에이전트는 기준으로 삼지 않는다.(2026-12-31 사용자 결정, `docs/plan/admin/logs/README.md` 「입력 표시」)
- 수집기는 모든 전송에 입력 표시를 싣고, 서버는 입력 표시가 없는 요청을 버린다. 입력 표시는 저장소에 적지 않는다.(`src/entities/visit/model/visit.schemas.ts` 의 `VisitPayloadSchema`)
- 방문 기록과 사용자의 문서는 60일 뒤의 만료 시각(`expireAt`)을 갖는다. 지우는 것은 Firebase 콘솔에서 건 TTL 정책이 하고, 읽을 때도 60일 하한을 건다.(`src/entities/visit/README.md`)
- 컬렉션 `visitLogs` 에 복합 색인 2개가 있어야 한다. `visitorId` · `enteredAt` 오름차순과 `visitorId` · `enteredAt` · `visibleMs` 오름차순이다.(`src/entities/visit/repositories/visit.repositories.ts` 의 `getLogList` · `getSummary`)
- 수집기는 스키마를 값으로 가져오지 않는다. zod 가 공개 화면의 번들에 들지 않게 익명 ID 의 모양과 경로 판정을 feature 에 다시 적었다. 함께 고친다.(`src/features/visitTracker/model/visitTracker.utils.ts`, `src/entities/visit/model/visit.schemas.ts`)
- 관리 화면은 캐시하지 않고 열 때마다 읽는다.(`src/entities/visit/services/visit.services.ts` 의 `getVisitorPage` · `getVisitLogPage`)

## 금지사항

| 금지                                       | 대신                                 | 근거                                                             |
| ------------------------------------------ | ------------------------------------ | ---------------------------------------------------------------- |
| `entities` 에서 `features` 를 import       | `features` 에서 조합                 | 도메인 로직이 특정 화면에 묶인다(Kozipsa)                        |
| 슬라이스끼리 서로 import                   | 한 단계 위에서 조합                  | 두 슬라이스를 따로 고칠 수 없게 된다(Kozipsa)                    |
| 슬라이스 내부 파일을 직접 import           | `index.ts` 로 가져온다               | 폴더 안을 옮길 때마다 부르는 쪽을 고쳐야 한다(Kozipsa)           |
| 최상위에 새 디렉터리 생성                  | 10개 안에서 위치를 찾는다            | Kozipsa 원칙 4                                                   |
| 클라이언트 컴포넌트에서 `fs` · entity 호출 | 서버 `page` 가 읽어 prop 으로 넘긴다 | 서버 전용 코드가 번들에 들어간다                                 |
| `repositories` 에서 가공                   | `services` 에서 한다                 | 가공이 흩어지면 원문 형식이 바뀔 때 고칠 곳을 못 찾는다(Kozipsa) |
| 공개 화면에서 `next/link` 를 바로 사용     | `LocaleLink` 를 쓴다                 | 영어 화면에서 누른 링크가 한국어 화면으로 간다(3.3절)            |
| 언어 목록을 코드에 다시 적기               | `src/config/locale.ts` 에서 읽는다   | 언어를 더할 때 고칠 곳이 흩어진다(3.3절)                         |
| 공개 화면의 한글 문구를 컴포넌트에 적기    | 사전에 적는다                        | 다른 언어의 화면에 한국어가 남는다(3.4절)                        |

## 미정리 항목

- feature 는 홈의 `hero` · `featuredProjects` · `featuredPosts` · `skills` · `about` · `homeDoodles`, 소개의 `aboutIntro` · `experienceTimeline` · `workPrinciples` · `skillGroups` · `aboutDoodles`, 작업의 `projectExplorer` · `projectDetail` · `workDoodles`, 제작 과정의 `colophon` · `colophonDoodles`, 사용 도구의 `uses` · `usesDoodles`, 방명록의 `guestbookWall` · `guestbookDoodles`, 블로그의 `postExplorer` · `postDetail` · `blogDoodles`, 글 상세와 작업 상세가 함께 쓰는 `commentThread`, 관리의 `adminAuth` · `aboutEditor` · `experienceEditor` · `projectEditor` · `colophonEditor` · `dashboard` · `guestbookManager` · `postManager` · `commentManager` · `notificationCenter` · `visitLog`, 공개 화면 전체의 `visitTracker`, 404 와 에러 화면의 `statusScreen` 이다.
- 홈의 `featuredProjects` 는 작업 카드(`ProjectCard`)도 공개한다. 작업 목록 페이지가 같은 카드를 쓴다.
- `colophon` 은 페이지의 본문(`Colophon`)과 홈의 제작 과정 섹션(`ColophonTeaser`)을 함께 공개한다. 두 화면이 같은 4단계를 읽는다.(`src/features/colophon/index.ts`)
- `colophonEditor` 의 `SectionShell` · `useSectionForm` · `ColophonEditorError` 는 `aboutEditor` 의 같은 파일과 하는 일이 같다. 2번째 사용처가 생겼지만 아직 위로 올리지 않았다. 3개다.(원칙 2, `src/features/colophonEditor/` · `src/features/aboutEditor/`)
- widget 은 `header` · `footer` · `backdrop` · `contact` · `pageTransition` · `adminHeader` · `adminReturn`, entity 는 `project` · `experience` · `session` · `about` · `colophon` · `uses` · `analytics` · `guestbook` · `post` · `comment` · `notification` · `visit` 이다.
- `post` 의 본문 정제(`sanitizePostBody`)는 `project` 의 `sanitizeProjectBody` 와 남기는 태그가 같다. entity 끼리 import 하지 않아 목록을 2곳에 적었다. 함께 고친다.(`src/entities/post/services/post.services.ts` · `src/entities/project/services/project.services.ts`)
- 관리 기능은 로그인 · 소개 · 경력(2026-11-18)과 프로젝트(2026-11-19), 대시보드 1차(2026-11-20), 제작 과정(2026-11-27), 방명록(2026-12-02), 블로그(2026-12-08), 댓글(2026-12-16), 알림(2026-12-17), 로그(2026-12-29)까지 구현했다. 로그는 운영 배포에서 방문 기록이 쌓이는지 확인하지 못했다. 알림을 휴대폰으로 받는 것은 카카오톡 나에게 보내기와 텔레그램 봇으로 구현했다.(2026-12-29) 배포한 곳에서 실제 낙서와 댓글로 메시지가 오는지는 확인하지 못했다. 텔레그램은 개발 서버에서 메시지가 오고 휴대폰 푸시가 울리는 것을 확인했다.(2026-12-29 사용자 확인) 대시보드는 방문자 추이의 꺾은선 그래프(2026-11-25)와 지금 접속자(2026-11-24)까지 만들었다. 페이지별 조회수의 가로 막대와 2차 블록 3개가 남았다.(`docs/plan/admin/dashboard/README.md` 검토 필요 사항 10번 · 요구사항 3)
- `content/projects.ts` 와 `public/images/projects/` 는 저장소로 옮기는 스크립트(`scripts/migrate-projects.mjs`)만 읽는다. 옮긴 뒤 스크립트와 함께 지운다.(`docs/plan/admin/README.md` 「기존 프로젝트 이전」)

## 확인방법

```bash
# 계층 의존 방향과 슬라이스 공개 범위. 기대: 출력 없음
pnpm lint

# 최상위 디렉터리. 기대: _app app asset config entities features shared style types widgets
ls -d src/*/ | sed 's|src/||;s|/||' | tr '\n' ' '

# entity 3계층. uses 는 repositories 가 없어 뺀다. 기대: 출력 없음
for d in src/entities/*/; do [ "$d" = src/entities/uses/ ] && continue; n=$(ls "$d" | grep -cE "^(model|services|repositories)$"); [ "$n" -lt 3 ] && echo "$d ($n/3)"; done
```
