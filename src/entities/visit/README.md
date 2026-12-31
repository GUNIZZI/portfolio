# visit

공개 화면의 방문 기록이다. 방문자가 어느 화면을 봤고 얼마나 머물렀는지를 익명 ID 단위로 쌓는다.
저장소는 Firestore 의 컬렉션 3개다. `visitLogs` 는 방문 기록, `visitors` 는 사용자, `visitUsage` 는 하루에 쌓은 건수다.(2026-12-29 사용자 결정, `docs/plan/admin/logs/README.md` 「데이터」)

| 파일                                 | 내용                                                                                                             |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `model/visit.constants.ts`           | 컬렉션 이름, 쌓는 라우트의 주소, 한도, 쌓지 않는 경로, 기기의 값, 위치 헤더, 시 · 도의 이름 표, 사용자 목록의 탭 |
| `model/visit.schemas.ts`             | 수집기가 보내는 값의 스키마(`VisitPayloadSchema`). 서버가 검증에 쓰고 수집기는 타입만 가져온다                   |
| `model/visit.types.ts`               | `~Response`(원문) · 화면용 `~Data` · 판정에 쓰는 `VisitState` 와 `VisitChange`                                   |
| `repositories/visit.repositories.ts` | 사용자와 방문 기록을 읽고 센다. 방문 기록 1건을 트랜잭션으로 쓴다                                                |
| `services/visit.services.ts`         | 받은 값을 검증해 쌓는다. 무엇을 쓸지 판정한다. 관리 화면의 목록과 상세의 페이지를 만든다                         |

서버에서만 실행한다. 클라이언트 컴포넌트는 `model` 만 가져온다.(`docs/architecture.md` 4절)
`actions` 는 없다. 쌓는 요청은 서버 액션이 아니라 라우트 핸들러가 받는다.(`src/app/api/visits/route.ts`)

- 운영 배포에서만 쌓는다. Vercel 이 넣는 `VERCEL_ENV` 가 `production` 인지로 가린다.(`services/visit.services.ts` 의 `isVisitCollected`)
- 요청에 세션 쿠키가 있으면 쌓지 않는다. 쿠키의 값은 검증하지 않는다.(`saveVisit`, `src/app/api/visits/route.ts`)
- 쌓지 않은 요청에도 쌓은 요청과 같은 응답(204)을 준다.(`src/app/api/visits/route.ts`)
- 방문 ID 1개에 방문 기록을 1번만 만들고 머문 시간은 큰 값만 남긴다. 판정은 `services` 의 순수 함수가 하고, `repositories` 는 트랜잭션으로 읽고 쓰기만 한다.(`toVisitChange`, `updateVisit`)
- 머문 시간을 바꾸는 요청은 방문 기록 1개만 읽고 쓴다. 방문 기록이 없을 때만 그날의 건수와 사용자를 함께 읽는다. 요청에 입력 표시가 실렸으면 사용자도 읽는다.(`repositories/visit.repositories.ts` 의 `updateVisit`)
- 하루 3,000건을 채우면 방문 기록을 새로 만들지 않는다. 처음 막을 때 그날의 문서에 `exceeded` 를 적는다. 하루는 한국 시각으로 나눈다.(`toVisitChange`, `src/shared/util/dateText.ts` 의 `toDayKey`)
- 사용자의 문서에 기기(`device`)와 위치(`country` · `region` · `city`)를 적는다. 방문 기록의 문서에는 적지 않는다.(2026-12-29 사용자 결정)
- 기기는 수집기가 보낸 `mobile` · `desktop` 한 단어다. 사용자 에이전트는 받지도 쌓지도 않는다. 값이 없거나 틀려도 요청을 버리지 않고 기기 없이 쌓는다.(`model/visit.schemas.ts` 의 `VisitPayloadSchema`)
- 위치는 Vercel 이 요청에 붙이는 헤더 3개에서 읽는다. IP 는 읽지도 쌓지도 않는다. 도시는 URL 인코딩을 풀어 쌓는다. 헤더가 없거나, 풀지 못하거나, 상한보다 긴 항목은 그 항목만 비운다.(`model/visit.constants.ts` 의 `VISIT_LOCATION_HEADER` · `VISIT_LIMIT`, `services/visit.services.ts` 의 `readVisitLocation`)
- 기기와 위치는 사용자를 처음 만들 때와 최근 방문(`lastSeenAt`)을 더 늦은 값으로 바꿀 때만 적는다. 위치는 한 묶음으로 바꾼다. 헤더를 하나라도 받았으면 3개를 함께 바꾸고 빈 항목은 지운다. 하나도 받지 못했으면 저장된 위치를 남긴다. 기기도 받지 못했으면 저장된 값을 남긴다. 머문 시간만 바꾸는 요청에서는 적지 않는다.(`toVisitChange` 의 `profile`, `repositories/visit.repositories.ts` 의 `updateVisit`)
- 사용자의 문서에 입력 표시(`hasInput`)를 적는다. 사람의 입력을 받은 뒤에는 전송에 입력 표시를 함께 보낸다. 문서에 표시가 없을 때만 적고 `false` 로는 적지 않는다. 방문의 순서와 상관없이 적고, 표시가 없는 요청은 저장된 표시를 바꾸지 않는다. 사용자의 문서가 없으면 표시만으로 만들지 않는다.(2026-12-31 사용자 결정, `toVisitChange` 의 `hasInput` · `INPUT`, `updateVisit`)
- 값이 `true` 가 아닌 입력 표시를 받아도 요청을 버리지 않고 표시 없이 쌓는다.(`model/visit.schemas.ts` 의 `VisitPayloadSchema`)
- 사용자 목록은 탭 2개로 읽는다. 「입력 있음」 은 입력 표시가 있는 사용자만, 「전체」 는 모든 사용자를 읽는다. 탭마다 사용자의 수를 따로 센다. 고르지 않은 탭의 수를 읽지 못하면 그 수만 `null` 로 내고 목록은 낸다.(`getVisitorPage` · `parseVisitorFilter`, `model/visit.constants.ts` 의 `VISITOR_FILTER`)
- 신규 방문자는 처음 방문이 24시간 안이고 입력 표시가 있는 사용자다.(`toVisitorData`)
- 화면에는 기기를 「모바일」 · 「데스크톱」 으로, 위치를 `KR · 서울 · Gangnam-gu` 로 적는다. 한국의 시 · 도는 ISO 3166-2 코드를 이름으로 바꾸고, 다른 나라는 받은 코드를 그대로 적는다.(`toVisitLocationText`, `model/visit.constants.ts` 의 `VISIT_REGION_NAME`)
- 방문 기록과 사용자의 문서에 만료 시각(`expireAt`)을 적는다. 60일 뒤다. 지우는 것은 Firebase 콘솔에서 건 TTL 정책이 한다.
- 읽을 때도 60일 하한을 건다. TTL 이 아직 지우지 않은 문서를 화면에 내지 않는다.(`getVisitorPage` · `getVisitLogPage`)
- 본 화면 수와 머문 시간 합계는 저장해 두지 않고 집계 조회로 센다. 건수와 합은 조회를 따로 보낸다. 합을 세는 조회의 색인에는 머문 시간을 받지 못한 기록이 없어, 묶으면 건수가 줄어든다.(`repositories/visit.repositories.ts` 의 `getSummary`)
- `visitors` 에 복합 색인 1개가 있어야 한다. `hasInput` 오름차순 · `lastSeenAt` 내림차순이다. 「입력 있음」 탭의 목록과 건수가 함께 쓴다. 건수를 세는 조회에도 같은 정렬을 두어 색인이 1개로 끝난다.(2026-12-31 저장소에 조회를 보내 필요한 색인을 확인, `getVisitorQuery`)
- `visitLogs` 에 복합 색인 2개가 있어야 한다. `visitorId` · `enteredAt` 오름차순과 `visitorId` · `enteredAt` · `visibleMs` 오름차순이다. 앞의 것은 상세의 목록과 건수가, 뒤의 것은 머문 시간의 합이 쓴다.
- 캐시하지 않는다. 관리 화면을 열 때마다 저장소에서 읽는다.
- 입력을 받았는지와 자동화 브라우저인지는 `features/visitTracker` 가 브라우저에서 가린다. 자동화 브라우저의 방문은 서버에 닿지 않는다.(`src/features/visitTracker/ui/VisitCollector.tsx`, `visitTracker.utils.ts` 의 `isAutomatedBrowser`)
- 기기의 판정은 `features/visitTracker` 가 브라우저에서 한다. 사용자 에이전트에 `Mobi` 가 들어 있는지만 본다.(`src/features/visitTracker/model/visitTracker.utils.ts` 의 `toVisitDevice`)
- 익명 ID 의 모양과 쌓지 않는 경로의 판정은 `features/visitTracker` 에도 적혀 있다. 수집기가 zod 를 공개 화면의 번들에 넣지 않으려고 스키마를 값으로 가져오지 않는다. 함께 고친다.(`src/features/visitTracker/model/visitTracker.utils.ts`)
- 머문 시간의 표기는 entity `analytics` 의 `toDurationText` 와 같다. entity 끼리 import 하지 않아 다시 적었다. 함께 고친다.(`toVisitDurationText`)
- 화면의 이름은 내지 않는다. `features/visitLog` 가 경로에서 찾아 붙인다.
