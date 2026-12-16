# TiptapEditor

Tiptap 으로 본문을 쓰는 에디터다. 내는 값은 HTML 이다.(`TiptapEditor.tsx`, 2026-11-19 사용자 결정, `docs/plan/admin/README.md` 요구사항 12 · 32)
관리 화면의 프로젝트 폼과 글 폼이 본문에 쓴다.(`src/features/projectEditor/ui/ProjectForm.tsx` · `src/features/postManager/ui/PostForm.tsx`)
쓴 본문을 읽는 화면은 `TiptapViewer` 다.(`src/shared/ui/tiptapViewer/TiptapViewer.md`)

| prop            | 값                                                                   | 기본 |
| --------------- | -------------------------------------------------------------------- | ---- |
| `value`         | 본문의 HTML                                                          |      |
| `onChange`      | 내용을 고칠 때마다 새 HTML 로 부른다                                 |      |
| `onBlur`        | 편집 영역에서 포커스가 나갈 때 부른다                                |      |
| `label`         | 편집 영역의 이름. 스크린 리더가 읽는다                               |      |
| `onImageUpload` | 고른 파일을 올리고 주소 · 가로 · 세로를 낸다. 올리지 못했으면 `null` | 없음 |
| `imageAccept`   | 파일을 고르는 창이 받는 형식                                         | 없음 |
| `className`     | 바깥 요소에 붙는다                                                   | 없음 |

```tsx
import TiptapEditor from '@/shared/ui/tiptapEditor/TiptapEditor';

<TiptapEditor label="본문" value={body} onChange={setBody} />;
```

react-hook-form 에서는 `Controller` 로 잇는다.(`src/features/projectEditor/ui/ProjectForm.tsx`)

## 서식

| 서식      | 내는 태그                                                            |
| --------- | -------------------------------------------------------------------- |
| 제목      | `h2` · `h3`                                                          |
| 굵게      | `strong`                                                             |
| 취소선    | `s`                                                                  |
| 코드      | `code`                                                               |
| 링크      | `a`                                                                  |
| 목록      | `ul` · `ol` · `li`                                                   |
| 인용      | `blockquote`                                                         |
| 코드 블록 | `pre` > `code`                                                       |
| 구분선    | `hr`                                                                 |
| 이미지    | `img`                                                                |
| 표        | `table` > `colgroup` > `col`, `table` > `tbody` > `tr` > `th` · `td` |

- **이미지와 표를 받는다.**(`docs/plan/admin/README.md` 요구사항 35)
- **이미지를 올리는 일은 이 컴포넌트가 하지 않는다.** `onImageUpload` 가 올리고, 이 컴포넌트는 낸 주소를 본문에 넣는다. 올리지 못한 이유는 부르는 쪽이 알린다.(`src/features/projectEditor/ui/ProjectForm.tsx`)
- **쓰는 곳은 어디서나 `onImageUpload` 를 넘긴다.** 이미지를 받는 곳과 받지 않는 곳을 나누지 않는다.(2026-12-09 사용자 결정) 올리는 함수는 `useImageUpload` 가 낸다.(`src/shared/util/useImageUpload.ts`) 넘기지 않으면 이미지 버튼을 그리지 않는다.
- 이미지를 고르면 도구 줄 아래에 대체 텍스트 입력이 펼쳐진다.
- 제목은 `h2` · `h3` 만 받는다. 본문의 절이 `h2` 다.(`docs/plan/work/README.md` 「상세」)
- 기울임과 밑줄은 버튼이 없지만 단축키와 붙여넣기로 들어올 수 있다. 저장하는 쪽이 `em` · `u` 도 남긴다.(`src/entities/project/services/project.services.ts` 의 `BODY_ALLOWED_TAGS`)
- 링크 버튼을 누르면 도구 줄 아래에 주소 입력이 펼쳐진다. 주소를 비우고 적용하면 링크를 푼다. Esc 로 닫는다.
- 쓰는 동안에는 링크를 눌러도 열리지 않는다.

## 표

표를 고치는 화면은 Kozipsa 의 것을 가져왔다.(2026-12-16 사용자 결정, Kozipsa `packages/ui` 의 `custom/tiptapEditor`)

| 하는 일                  | 방법                                                          | 파일                     |
| ------------------------ | ------------------------------------------------------------- | ------------------------ |
| 표 넣기                  | 도구 줄의 표 버튼을 눌러 격자에서 크기를 고른다. 10 × 10 까지 | `TiptapTableTool.tsx`    |
| 행 · 열 더하기           | 표의 위 · 왼쪽 경계에 있는 `+` 를 누른다                      | `TiptapTableHandles.tsx` |
| 행 · 열 · 표 전체 고르기 | 표의 위 · 왼쪽에 있는 선택 띠를 누른다. 모서리는 표 전체다    | `TiptapTableHandles.tsx` |
| 행 · 열 · 표 지우기      | 통째로 고르면 뜨는 메뉴에서 고른다                            | `TiptapTableMenu.tsx`    |
| 머리글 행 · 열 전환      | 첫 행 · 첫 열을 고르면 뜨는 메뉴에서 고른다                   | `TiptapTableMenu.tsx`    |
| 셀 병합 · 병합 해제      | 셀을 끌어서 여러 개 고르거나, 병합된 셀에 커서를 둔다         | `TiptapTableMenu.tsx`    |
| 열의 폭 바꾸기           | 열 사이의 경계를 끈다                                         | `tiptapTableWidth.ts`    |

- 넣은 표의 첫 줄은 머리글 행이다.(`TiptapTableTool.tsx`)
- 표 안에 커서가 있으면 표 버튼이 꺼진다. 표 안에 표를 넣지 않는다.(`TiptapTableTool.tsx`)
- 선택 띠와 `+` 는 커서가 표 안에 있을 때만 보인다.(`TiptapTableHandles.tsx`)
- 메뉴에 무엇이 뜰지는 `getSelectionScope` 가 정한다.(`tiptapTable.utils.ts`)
- 머리글 셀과 본문 셀은 섞어서 합치지 않는다. 합쳤다 풀면 본문 셀이 머리글 셀로 바뀐다.(`tiptapTable.utils.ts`, Kozipsa 에서 가져옴)
- 고른 칸은 `primary` 를 옅게 얹어 알린다. 편집 화면에만 있는 규칙이라 서식의 정본에 두지 않았다.(`tiptapEditor.css`)
- 편집 영역의 여백은 24px 이다. 선택 띠 14px 와 간격 3px 가 그 안에 놓인다.(`TiptapEditor.tsx`, `TiptapTableHandles.tsx` 의 `STRIP` · `GAP`)

### 열의 폭

열 사이의 경계를 끌어 폭을 바꾼다.(2026-12-16 사용자 결정, `tiptapTableWidth.ts`)

- **표는 늘 본문 폭을 채운다. 열의 폭은 열 사이의 비율이다.**(`src/shared/ui/tiptapViewer/tiptapContent.css` 의 `table`) 경계를 끌면 양옆 두 열이 폭을 주고받고, 나머지 열과 표의 폭은 그대로다. 표의 오른쪽 끝은 끌리지 않는다.
- 누르면 경계에 가이드 선이 나타나고, 끄는 동안에는 가이드만 움직인다. 놓으면 그 자리로 한 번에 바뀐다. 되돌리기 한 번에 돌아간다.(Kozipsa `tiptapColumnResize.ts` 와 같은 방식)
- 열은 40px 아래로 줄지 않는다.(`tiptapTableWidth.ts` 의 `COL_MIN_WIDTH`)
- 내는 HTML 은 `<col style="width: 33.33%">` 다. 폭을 정하지 않은 표는 `colgroup` 을 내지 않고 열을 고르게 나눈다.(`tiptapTableWidth.ts`)
- 에디터 안에서는 셀의 `colwidth` 에 비율을 정수로 든다. 합이 10000 이다.(`tiptapTable.utils.ts` 의 `COL_WEIGHT_TOTAL`) 저장하는 쪽이 `colwidth` 는 걷어 내고 `col` 의 `%` 만 남긴다.(`src/entities/project/services/project.services.ts` 의 `sanitizeProjectBody`) 다시 열 때 `toEditorTableHtml` 이 `col` 의 `%` 를 `colwidth` 로 옮긴다.(`tiptapTable.utils.ts`)
- 열을 더하면 새 열은 다른 열의 평균 폭을 받고, 전체가 다시 100% 로 나뉜다.(`tiptapTable.utils.ts` 의 `toColPercents`)
- Tiptap 의 열 끌기(`resizable`)는 쓰지 않는다. 폭을 px 로 적어 표가 본문 폭을 벗어난다.(`tiptapTableWidth.ts`)

## 모양

- **편집 영역은 읽는 화면과 같은 서식 클래스(`tiptap-content`)를 단다.** 쓰면서 보던 모습 그대로 읽힌다. 서식의 정본은 `src/shared/ui/tiptapViewer/tiptapContent.css` 하나다.
- **`className` 으로 높이를 정하면 편집 영역만 스크롤한다.** 도구 줄은 위에 그대로 남는다. 높이를 정하지 않으면 내용만큼 늘어난다.(`TiptapEditor.tsx`, `src/features/projectEditor/ui/ProjectForm.tsx`)
- 테두리와 바탕은 Input 과 같다. 편집 영역에 포커스가 있으면 테두리가 `primary` 로 바뀐다.
- 도구 줄의 버튼은 `ghost` 버튼이다. 켜진 서식은 `aria-pressed` 로 알리고 글자색(`primary`)으로 구분한다.
- 나타나고 사라지는 연출은 없다. 관리 화면에는 연출을 두지 않는다.(`docs/plan/admin/README.md` 「모션」)

## 자주 하는 실수

- **에디터가 낸 HTML 을 그대로 믿지 않는다.** 저장하는 쪽에서 정제한다. 읽는 화면은 정제하지 않고 그대로 그린다.(`src/entities/project/services/project.services.ts` 의 `sanitizeProjectBody`)
- 빈 에디터는 빈 문자열이 아니라 `<p></p>` 를 낸다. 비었는지는 저장하는 쪽이 글자가 있는지로 본다.
- 서버에서는 그려지지 않는다. 브라우저에서 에디터가 만들어진 뒤에 도구 줄과 편집 영역이 나타난다.(`TiptapEditor.tsx` 의 `immediatelyRender`)
- jsdom 에서는 그려지지 않는다. 에디터를 쓰는 화면의 단위 테스트는 이 컴포넌트를 글상자로 바꿔 값이 이어지는지만 본다.(`src/features/projectEditor/ui/__test__/ProjectForm.test.tsx`)

## Kozipsa 와 다른 점

- Kozipsa 의 에디터는 글자 정렬 · 글자색 · 이미지 정렬을 함께 쓴다. 여기서는 가져오지 않았다. 케이스 스터디에 쓰는 서식만 뒀다.(Kozipsa `packages/ui` 의 `custom/tiptapEditor`)
- Kozipsa 는 열의 폭을 px 로 들고 저장할 때 `%` 로 바꾸며, 표를 본문보다 넓게 끌 수 있다. 여기서는 처음부터 비율로 들고, 표가 본문 폭을 넘지 않는다.(`tiptapTableWidth.ts`)
- 표를 넣을 때 Kozipsa 는 머리글 행 없이 넣는다. 여기서는 첫 줄을 머리글 행으로 넣는다.(`TiptapTableTool.tsx`)
- 크기를 고르는 창은 `radix-ui` 의 Popover 를 바로 쓴다. `shared/ui` 에 Popover 가 없다.(`TiptapTableTool.tsx`)
- 패키지는 `@tiptap/react` · `@tiptap/pm` · `@tiptap/starter-kit` · `@tiptap/extension-image` · `@tiptap/extension-table` 5개다. 링크와 목록은 `starter-kit` 에 들어 있다.(`package.json`)
