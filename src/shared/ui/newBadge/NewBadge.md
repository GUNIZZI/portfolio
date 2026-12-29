# NewBadge

신규 표시다. 동그란 면에 N 을 적는다. 관리 화면의 로그와 댓글에서 사용한다.(2026-12-29 사용자 결정)

| prop        | 값                                          | 기본   |
| ----------- | ------------------------------------------- | ------ |
| `label`     | 보조 기술이 읽는 말. 포인터를 올려도 보인다 | `신규` |
| `className` | 바깥 `<span>` 에 더할 클래스                | 없음   |

```tsx
import NewBadge from '@/shared/ui/newBadge/NewBadge';

{
    visitor.isNew ? <NewBadge label="신규 방문자" /> : null;
}
```

- 면은 `badge` 이고 글자는 `strong` 이다. 댓글의 관리자 표시와 같은 색이다.(`NewBadge.tsx`, `src/features/commentManager/ui/CommentAdminItem.tsx`)
- 화면에는 N 만 보인다. 보조 기술은 N 대신 `label` 을 읽는다.(`NewBadge.tsx`)
- **신규 여부는 이 컴포넌트에서 판단하지 않는다.** 신규로 보는 기간은 24시간이고 `services` 가 판단해 `isNew` 로 넘긴다.(`src/shared/util/newPeriod.ts`)
