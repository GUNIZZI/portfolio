# guestbook

방명록에 방문자가 남기는 낙서다. 이름과 글 1줄이 한 건이다.
저장소는 Firestore 의 `guestbook` 컬렉션이고 낙서 1건이 문서 1개다. 도배 기록은 `guestbookUsage` 컬렉션에 따로 둔다.(`docs/architecture.md` 4.5절, `docs/plan/guestbook/README.md` 「데이터」)

| 파일                                     | 내용                                                                                                                         |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `model/guestbook.constants.ts`           | 컬렉션 이름, 캐시 태그, 상태, 입력과 도배의 한도, 오류 문구, AI 검수의 모델, 휴대폰 알림의 제목                              |
| `model/guestbook.schemas.ts`             | 낙서 1건의 스키마와 글을 정리하는 함수. 폼과 서버가 같이 쓴다                                                                |
| `model/guestbook.types.ts`               | `GuestbookResponse`(원문) · 화면용 `~Data` · 남긴 결과(`GUESTBOOK_SUBMIT_STATUS`)                                            |
| `repositories/guestbook.repositories.ts` | 낙서와 도배 기록을 읽고 쓴다. AI 에 판정을 받는다                                                                            |
| `services/guestbook.services.ts`         | 낙서 벽의 묶음을 캐시한다. 검증해 남기고, 신고를 세고, 관리 화면의 페이지를 만든다. 남기거나 신고로 숨기면 관리자에게 알린다 |
| `actions/guestbook.actions.ts`           | 남기기 · 더 보기 · 신고 · 상태 바꾸기 · 삭제 서버 액션                                                                       |

서버에서만 실행한다. 클라이언트 컴포넌트는 `actions` 의 서버 액션과 `model` 만 가져온다.(`docs/architecture.md` 4절)

- 남기기 · 더 보기 · 신고는 로그인 없이 부른다. 상태 바꾸기와 삭제만 세션을 검사한다.(`actions/guestbook.actions.ts`)
- 검증은 형식 → 자동 입력 → 금지한 내용 → 도배 한도 → AI 검수 순이다. 비용이 드는 AI 검수가 마지막이다.(`services/guestbook.services.ts` 의 `submitGuestbook`)
- AI 검수가 통과시킨 낙서만 공개로 저장한다. 가리지 못했거나 응답이 없으면 보류로 저장하고, 거부한 낙서는 저장하지 않는다.(`docs/plan/guestbook/README.md` 「AI 검수」)
- 보류로 저장할 때는 보류한 이유를 `holdReason` 에 함께 적는다. 관리 화면과 알림에는 지금 보류인 낙서의 이유만 싣는다.(2026-12-29 사용자 결정, `services/guestbook.services.ts` 의 `toHoldReason`)
- IP 는 저장하지 않는다. 환경 변수 `GUESTBOOK_IP_SALT` 를 섞은 해시로 도배와 신고를 센다. 해시는 화면으로 내보내지 않는다.(`src/shared/util/moderation.ts` 의 `toIpHash`)
- 공개된 낙서를 최근 것부터 읽는 조회는 Firestore 의 복합 색인(`status` 오름차순 · `createdAt` 내림차순)을 쓴다.(`repositories/guestbook.repositories.ts` 의 `getPublicList`)
- 신고가 쌓여 숨긴 낙서에는 그 시각(`reportHiddenAt`)을 적는다. 관리 화면의 알림이 `getGuestbookRecentList` 로 최근에 남긴 낙서와 함께 읽는다.(`docs/architecture.md` 4.8절)
- `src/app/[lang]/(site)/guestbook/page.tsx` 가 읽어 `features/guestbookWall` 에 넘긴다. 관리 화면은 `features/guestbookManager` 가 읽는다.
- 금칙어 · 연락처 검사 · IP 해시 · 도배 판정 · AI 판정은 댓글(entity `comment`)과 함께 쓴다. `src/shared/util/` 의 `moderation.ts` · `usageLimit.ts` · `aiModeration.ts` 에 있고, 이 entity 는 방명록의 값(한도 · 프롬프트 · 이유의 이름)만 정한다.(`docs/architecture.md` 4.7절)
