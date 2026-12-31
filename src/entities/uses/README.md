# uses

「사용 도구」 페이지에 보이는 한 줄 소개와 도구 목록이다. 원문은 코드의 상수다.(`docs/plan/uses/README.md` 「데이터」)

| 파일                        | 내용                                                          |
| --------------------------- | ------------------------------------------------------------- |
| `model/uses.constants.ts`   | 묶음 4개의 이름(`USE_GROUP_KEY`)                              |
| `model/uses.messages.ts`    | 한 줄 소개, 묶음마다의 항목. 언어마다 나눈 사전이다           |
| `model/uses.types.ts`       | 화면용 `~Data`. 항목 · 묶음 · 페이지 전체                     |
| `services/uses.services.ts` | 사전을 읽어 페이지가 그릴 모양으로 낸다. 언어를 인자로 받는다 |

서버에서만 실행한다.(`docs/architecture.md` 4절)

- `repositories` 를 두지 않는다. 원문이 외부 저장소가 아니라 코드의 상수다.(`docs/plan/uses/README.md` 요구사항 8)
- 값은 모두 임시다. `model/uses.messages.ts` 에서 바꾼다.(`docs/plan/uses/README.md` 「임시 값」)
- 묶음의 이름은 페이지의 섹션 id 와 같다. `features/uses` 가 이 이름으로 id 를 만든다.(`src/features/uses/model/uses.constants.ts` 의 `USE_SECTION_ID`)
- 묶음을 그리는 순서는 페이지가 정한다.(`src/app/[lang]/(site)/uses/page.tsx`)
