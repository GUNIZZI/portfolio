# post

블로그의 글이다. 일하면서 만난 이슈 하나를 정리한 문서 1건이다.
저장소는 Firestore 의 `posts` 컬렉션이고 글 1건이 문서 1개다.(`docs/architecture.md` 4.6절, `docs/plan/admin/posts/README.md` 「데이터」)

| 파일                                | 내용                                                                                                                        |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `model/post.constants.ts`           | 컬렉션 이름, 캐시 태그, 관리 목록의 한 페이지 건수, 오류 문구                                                               |
| `model/post.schemas.ts`             | 등록 API 가 받는 내용(`PostDraftSchema`), 폼이 저장하는 내용(`PostContentSchema`), 문서 1건                                 |
| `model/post.types.ts`               | `PostResponse`(원문) · 화면용 `~Data` · 조회 API 가 내주는 `PostDraftData` · 관리 화면의 탭 · 저장 결과(`POST_SAVE_STATUS`) |
| `repositories/post.repositories.ts` | 문서를 읽고 검증한다. 등록 · 수정 · 공개 여부와 홈 노출 · 삭제                                                              |
| `services/post.services.ts`         | 최근 것부터 놓고 캐시한다. 공개로 거르고, 화면용으로 바꾸고, 정제해 저장한다. 등록 토큰을 견준다                            |
| `actions/post.actions.ts`           | 등록 · 수정 · 공개 여부 · 홈 노출 · 삭제 서버 액션. 세션을 검사하고 캐시를 지운다. 좋아요 액션은 세션을 검사하지 않는다     |

서버에서만 실행한다. 클라이언트 컴포넌트는 `actions` 의 서버 액션과 `model` 만 가져온다.(`docs/architecture.md` 4절)

- 글은 2가지 길로 등록한다. 작성 스킬(`/blog-write`)이 등록 API(`src/app/api/posts/route.ts`)로 보내거나, 관리 화면의 등록 폼에서 직접 쓴다.(`docs/plan/admin/posts/README.md` 요구사항 3 · 8, `services/post.services.ts` 의 `createPost` · `createPostFromForm`)
- 등록 API 로 받은 글은 언제나 숨김이다. 요청이 공개 여부를 정할 수 없다. 공개는 관리 화면에서 바꾼다. 관리 화면의 등록 폼은 고른 공개 여부로 저장하고, 처음 값은 숨김이다.(`services/post.services.ts` 의 `createPost` · `createPostFromForm`, 요구사항 4 · 8)
- 등록 API 는 세션이 아니라 등록 토큰을 검사한다. 환경 변수 `POST_API_TOKEN` 이 없으면 모든 요청을 거절한다.(`services/post.services.ts` 의 `isPostApiToken`)
- 작성 스킬은 등록한 글을 조회 · 수정 API(`src/app/api/posts/[id]/route.ts`)로 다시 읽고 고친다. 같은 등록 토큰을 검사한다. 조회는 숨긴 글도 캐시가 아니라 저장소에서 읽어 낸다. 수정은 5개 항목을 통째로 바꾸고, 공개한 글도 고치며, 공개 여부는 바꾸지 않는다.(`services/post.services.ts` 의 `getPostDraft` · `updatePostDraft`, `docs/plan/admin/posts/README.md` 요구사항 12)
- 홈 노출(`featured`)은 공개한 글만 켠다. 숨기면 함께 끈다. 등록 API 와 수정 API 는 받지 않고 바꾸지 않는다. 값이 없는 글은 꺼진 것으로 읽는다. 홈은 공개하고 홈 노출을 켠 글을 최근 것부터 그린다.(`services/post.services.ts` 의 `setPostPublished` · `setPostFeatured` · `getFeaturedPostList`, `docs/plan/admin/posts/README.md` 「홈 노출」)
- 글은 저장소가 발급한 `id` 로 구분한다. 상세 주소도 `id` 를 쓴다(`/blog/<id>`).(`docs/plan/blog/README.md` 「상세」)
- 공개 화면은 공개한 글만 그린다. 숨긴 글의 `id` 로 들어오면 없는 글과 같이 다룬다.(`services/post.services.ts` 의 `getPost`)
- 순서는 등록한 시각이 늦은 것부터다. 저장소가 주는 순서는 정해져 있지 않아 `services` 가 놓는다.(`sortPostList`)
- 본문은 저장하기 전에 정제한다. 에디터가 내는 서식의 태그만 남긴다. 글자도 이미지도 남지 않으면 저장하지 않는다.(`sanitizePostBody`)
- 본문의 이미지는 이미지 저장소의 주소만 남긴다. 본문에서 뺀 이미지와 지운 글의 이미지는 파일도 지운다.(`services/post.services.ts` 의 `sanitizePostBody` · `toBodyImageList` · `updatePost` · `updatePostDraft` · `deletePost`, `docs/plan/admin/posts/README.md` 요구사항 9)
- 올려 두고 쓰지 않은 본문 이미지는 화면을 나갈 때 지운다. 저장된 글이 쓰는 파일은 지우지 않는다.(`discardPostImage`, 요구사항 10)
- 작성 스킬이 보낸 이미지는 서버가 받아 올린다. 등록 토큰을 검사하고, 형식은 첫 바이트로 읽고, 4MB 까지 받는다.(`uploadPostImage`, `src/app/api/posts/images/route.ts`, 요구사항 11)
- 이미지를 올릴 권한은 로그인한 관리자에게만 내준다.(`createPostImageUploadToken`, `src/app/admin/api/post-images/route.ts`)
- 태그는 앞뒤 공백을 떼고, 같은 태그는 1번만 둔다. 스키마가 한다.(`model/post.schemas.ts`)
- 오류 문구는 스키마가 낸다. 폼은 그 문구를 그리고, 등록 API 는 첫 항목의 문구를 응답에 담는다.(`docs/architecture.md` 4.3절, `createPost`)
- 수정은 등록 시각을 남기고 저장 시각만 바꾼다. 읽고 쓰는 사이에 지워진 글은 다시 만들지 않는다.(`repositories/post.repositories.ts` 의 `updateIfExists`)
- 좋아요의 수는 컬렉션 `postLikes` 에 둔다. 문서 1개가 글 1건의 수(`count`)이고 문서의 `id` 는 글의 `id` 다. 글의 문서에 두면 좋아요 1번에 블로그 전체의 캐시를 지우게 된다.(`model/post.constants.ts` 의 `POST_LIKE_COLLECTION`, `docs/plan/blog/README.md` 「데이터」)
- 좋아요의 수는 글마다의 태그 `postLikes:<id>` 로 캐시한다. 좋아요 액션과 글을 지우는 액션이 그 글의 태그를 지운다.(`toPostLikeCacheTag`, `services/post.services.ts` 의 `getPostLikeCount`, `actions/post.actions.ts` 의 `setPostLikeAction` · `deletePostAction`)
- 목록 화면에 적을 수는 `getPostLikeCounts` 가 `postLikes` 의 문서 전체를 한 번에 읽는다. 키는 글의 `id` 다. 수의 문서가 없는 글은 싣지 않는다. 0 으로 채우는 것은 쓰는 쪽이 한다.(`services/post.services.ts` 의 `getPostLikeCounts`, `repositories/post.repositories.ts` 의 `getLikeCounts`, `docs/plan/blog/README.md` 요구사항 20)
- 글 전체의 수는 글마다의 태그와 다른 태그 `postLikes` 하나로 캐시한다. 좋아요 액션이 그 글의 태그와 함께 지운다. 글의 캐시(`posts`)는 지우지 않는다. 글을 지우는 액션은 이 태그를 지우지 않는다. 지운 글은 목록에 나오지 않는다.(`model/post.constants.ts` 의 `POST_LIKE_COUNT_CACHE_TAG`, `actions/post.actions.ts` 의 `setPostLikeAction` · `deletePostAction`)
- 좋아요 액션은 세션을 검사하지 않는다. 로그인 없이 누구나 부른다. 방문자의 IP 를 읽지 않고 누가 눌렀는지 남기지 않는다. 그래서 되풀이해 올리는 요청을 가리지 못한다.(`setPostLikeAction`, `docs/plan/blog/README.md` 요구사항 11 · 「좋아요」)
- 좋아요의 수는 트랜잭션 안에서 글의 공개 여부를 읽고 바꾼다. 없는 글과 숨긴 글의 요청은 반영하지 않는다. 수는 0 아래로 내려가지 않는다. 바뀐 뒤의 수는 `services` 의 순수 함수가 정하고, `repositories` 는 읽고 쓰기만 한다.(`repositories/post.repositories.ts` 의 `updateLikeCount`, `toNextPostLikeCount`)
- 글을 지우면 같은 트랜잭션에서 좋아요의 수도 지운다. 따로 지우면 지우는 사이에 온 요청이 수의 문서를 다시 만든다.(`repositories/post.repositories.ts` 의 `deletePost`)
- `src/app/[lang]/(site)/blog/` 의 페이지가 읽어 `features/postExplorer` · `postDetail` 에, 홈의 `features/featuredPosts` 가 직접 읽어 기술 글 섹션에, 관리 화면의 페이지가 읽어 `features/postManager` 에 넘긴다.

## 테스트

`services/__test__/post.services.test.ts` 가 순서 · 공개로 거르기 · 앞뒤 글 · 탭과 페이지 · 정제 · 토큰 견주기 · 등록과 수정의 검증 · 홈 노출 · 조회 · 수정 API · 좋아요를 본다.
