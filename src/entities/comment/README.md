# comment

글 상세와 작업 상세에 방문자가 남기는 댓글이다. 이름 · 비밀번호 · 글이 한 건이고, 댓글에 답글을 깊이 제한 없이 단다.
저장소는 Firestore 의 `comments` 컬렉션이고 댓글 1건이 문서 1개다. 도배 기록은 `commentUsage` 컬렉션에 따로 둔다.(`docs/architecture.md` 4.7절, `docs/plan/comment/README.md` 「데이터」)

| 파일                                   | 내용                                                                                                                                    |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `model/comment.constants.ts`           | 컬렉션 이름, 대상의 종류, 캐시 태그, 상태, 입력과 도배의 한도, 오류 문구, AI 검수의 모델, 휴대폰 알림의 제목                            |
| `model/comment.schemas.ts`             | 댓글 1건의 스키마와 글을 정리하는 함수. 폼과 서버가 같이 쓴다                                                                           |
| `model/comment.types.ts`               | `CommentResponse`(원문) · 화면용 `~Data` · 남긴 결과와 지운 결과                                                                        |
| `repositories/comment.repositories.ts` | 댓글과 도배 기록을 읽고 쓴다. AI 에 판정을 받는다                                                                                       |
| `services/comment.services.ts`         | 대상의 댓글을 답글 구조로 만들어 캐시한다. 검증해 남기고, 비밀번호를 견줘 지우고, 신고를 센다. 남기거나 신고로 숨기면 관리자에게 알린다 |
| `actions/comment.actions.ts`           | 남기기 · 삭제 · 신고와 관리자의 상태 바꾸기 · 삭제 · 답글 · 대상의 댓글 모두 지우기 서버 액션                                           |

서버에서만 실행한다. 클라이언트 컴포넌트는 `actions` 의 서버 액션과 `model` 만 가져온다.(`docs/architecture.md` 4절)

- 남기기 · 삭제 · 신고는 로그인 없이 부른다. 관리자의 액션만 세션을 검사한다.(`actions/comment.actions.ts`)
- 검증은 형식 → 자동 입력 → 금지한 내용 → 도배 한도 → AI 검수 순이다. 방명록과 같다.(`services/comment.services.ts` 의 `submitComment`)
- 보류로 저장할 때는 보류한 이유를 `holdReason` 에 함께 적는다. 관리 화면과 알림에는 지금 보류인 댓글의 이유만 싣는다.(2026-12-29 사용자 결정, `services/comment.services.ts` 의 `toHoldReason`)
- 금칙어 · 연락처 검사 · IP 해시 · 도배 판정 · AI 판정은 방명록과 함께 쓴다. `src/shared/util/` 의 `moderation.ts` · `usageLimit.ts` · `aiModeration.ts` 에 있다.
- 비밀번호는 저장하지 않는다. 댓글마다 다른 값을 섞은 scrypt 해시만 저장하고 화면으로 내보내지 않는다.(`toPasswordHash` · `isPasswordMatch`)
- 답글이 있는 댓글을 지우면 문서를 남기고 이름과 글을 비운다. 답글이 없으면 문서를 지운다.(`removeComment`, `docs/plan/comment/README.md` 요구사항 8)
- 맨 위의 댓글은 최근 것부터, 답글은 오래된 것부터 놓는다. 들여쓰기는 3단까지이고 그 아래의 답글에는 답글을 단 댓글의 이름을 붙인다.(`toCommentThread`)
- 대상(`post` · `project`)의 entity 를 import 하지 않는다. 대상이 있는지는 페이지가 본다.(`docs/architecture.md` 3절)
- 목록 화면의 댓글 수는 `getCommentCounts`(공개 화면, 캐시)와 `getCommentAdminCounts`(관리 화면)가 센다.
- 신고가 쌓여 숨긴 댓글에는 그 시각(`reportHiddenAt`)을 적는다. 관리 화면의 알림이 `getCommentRecentList` 로 최근에 남긴 댓글과 함께 읽는다.(`docs/architecture.md` 4.8절)
- 공개 화면은 `features/commentThread` 가, 관리 화면의 댓글 구역은 `features/commentManager` 가 읽는다.
