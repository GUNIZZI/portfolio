# notification

관리 화면의 알림을 관리자가 마지막으로 확인한 시각이다. 알림 1건을 따로 저장하지 않는다.
알림은 낙서(entity `guestbook`)와 댓글(entity `comment`)에서 바로 읽고, 이 시각보다 늦은 것이 새 알림이다.(2026-12-17 사용자 결정, `docs/architecture.md` 4.8절)
저장소는 Firestore 의 `notificationState` 컬렉션이고 문서는 `admin` 1개다.

| 파일                                        | 내용                                                   |
| ------------------------------------------- | ------------------------------------------------------ |
| `model/notification.constants.ts`           | 컬렉션과 문서의 이름                                   |
| `model/notification.types.ts`               | `NotificationStateResponse`(원문)                      |
| `repositories/notification.repositories.ts` | 확인한 시각을 읽고 쓴다                                |
| `services/notification.services.ts`         | 확인한 시각을 읽는다. 화면이 보낸 시각을 검증해 적는다 |
| `actions/notification.actions.ts`           | 알림을 확인한 것으로 적는 서버 액션. 세션을 검사한다   |

서버에서만 실행한다. 클라이언트 컴포넌트는 `actions` 의 서버 액션과 `model` 만 가져온다.(`docs/architecture.md` 4절)

- 확인한 시각은 서버의 지금이 아니라 화면이 알림을 읽은 시각이다. 화면을 그린 뒤에 생긴 알림은 새 알림으로 남는다.(`services/notification.services.ts` 의 `toNextCheckedAt`)
- 지금보다 늦은 시각은 지금으로 당기고, 이미 적어 둔 시각보다 이르면 적지 않는다.(`services/__test__/notification.services.test.ts`)
- 알림의 목록과 새 알림의 수는 `features/notificationCenter` 가 낙서 · 댓글과 이 시각을 합쳐 만든다. entity 끼리는 import 하지 않는다.(`docs/architecture.md` 3절)
