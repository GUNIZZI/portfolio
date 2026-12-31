# about

소개 페이지와 홈의 소개 섹션에 보이는 문구다. 저장소는 Firestore 의 `about` 컬렉션이다.(`docs/architecture.md` 4.1절)

| 파일                                 | 내용                                                                                                  |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `model/about.constants.ts`           | 섹션 4개의 문서 이름, 캐시 태그, 고정인 개수, 항목의 오류 문구, 번역하는 항목의 경로                  |
| `model/about.schemas.ts`             | 섹션마다의 스키마. 규칙과 오류 문구를 함께 둔다. 폼과 서버가 같이 쓴다                                |
| `model/about.types.ts`               | `AboutResponse`(원문) · 화면용 `~Data` · 저장 결과(`ABOUT_SAVE_STATUS`)                               |
| `repositories/about.repositories.ts` | 섹션 4개를 읽고 검증한다. 섹션 1건을 저장한다. AI 로 번역하고 번역을 저장한다                         |
| `services/about.services.ts`         | 읽은 결과를 캐시한다. 섹션별로 화면의 언어에 맞춰 꺼내고, 수정 일시 문구를 붙이고, 저장하고, 번역한다 |
| `actions/about.actions.ts`           | 섹션 1건을 저장하는 서버 액션과 다시 번역하는 서버 액션. 세션을 검사하고 캐시를 지운다                |

서버에서만 실행한다. 클라이언트 컴포넌트는 `actions` 의 서버 액션과 `model` 만 가져온다.(`docs/architecture.md` 4절)

섹션은 `intro` · `principles` · `skillGroups` · `home` 4개이고, 문서 1개가 섹션 1개다.
일하는 방식 4개 · 기술 묶음 8개 · 숫자 3개는 개수를 바꿀 수 없다.(`docs/plan/admin/about/README.md` 「소개 내용」)

- 저장하면 응답을 보낸 뒤에 영어 · 일본어 · 중국어로 번역해 섹션 문서의 `translations` 에 둔다. 검사를 통과한 번역만 저장한다.(`docs/plan/admin/about/README.md` 「번역」, `src/shared/util/translation.ts`)
- 공개 화면이 읽는 `services` 는 화면의 언어를 받아 내용과 그 내용의 언어를 함께 낸다. 그 언어의 번역이 없으면 원문과 한국어다.(`services/about.services.ts`)
- 번역하는 항목은 `ABOUT_TRANSLATION_PATHS` 에 적는다. 여기에 없는 값은 번역본에서도 원문 그대로다. 스키마에 글 항목을 더하면 이 경로에도 더한다.(`model/about.constants.ts`)
