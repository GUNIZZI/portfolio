# TranslationStatus

저장한 글의 번역 상태 한 줄이다. 언어마다 완료 · 번역 중 · 실패 · 번역 없음을 적고, 오른쪽에 「다시 번역」 버튼을 둔다.
관리 화면의 소개와 제작 과정이 섹션마다 사용한다.(2026-12-31 사용자 결정)

| prop              | 값                                             | 기본 |
| ----------------- | ---------------------------------------------- | ---- |
| `items`           | 언어마다의 번역 상태(`TranslationStateData[]`) | 필수 |
| `isRetranslating` | 「다시 번역」 을 눌러 번역하는 중인가          | 필수 |
| `onRetranslate`   | 「다시 번역」 을 눌렀을 때 부른다              | 필수 |
| `className`       | 바깥 `<div>` 에 더할 클래스                    | 없음 |

```tsx
import TranslationStatus from '@/shared/ui/translationStatus/TranslationStatus';

<TranslationStatus
    items={data.translations}
    isRetranslating={isRetranslating}
    onRetranslate={hndlRetranslate}
/>;
```

- 상태의 글자색은 완료가 `foreground`, 번역 중과 번역 없음이 `muted-foreground`, 실패가 `destructive` 다.(`TranslationStatus.tsx`)
- 실패한 언어는 어느 검사에서 걸렸는지 아래에 한 줄씩 적는다. 이유는 `services` 가 넘긴 문구를 그대로 그린다.(`src/shared/util/translation.ts` 의 `TRANSLATION_FAIL_REASON`)
- 번역을 마친 언어가 있으면 「번역 보기」 를 펼쳐 번역한 글을 언어별로 읽는다. 글은 원문의 항목 순서대로 한 줄씩 놓는다. 읽기만 한다.(2027-01-01 사용자 결정, `src/shared/util/translation.ts` 의 `toTranslationStateList`)
- **번역을 고치는 입력은 두지 않는다.** 원문을 고쳐 다시 저장하거나 「다시 번역」 을 누른다.(2026-12-31 사용자 결정)
- 번역 중인 언어가 있으면 5초마다 화면을 다시 읽고, 5분이 지나면 멈춘다. 저장 버튼은 번역을 기다리지 않아서, 번역이 끝났는지는 다시 읽어야 알 수 있다.(`TranslationStatus.tsx`, `src/entities/about/actions/about.actions.ts`)
- 「다시 번역」 을 누른 뒤에는 모든 언어를 번역 중으로 적고 앞선 실패 이유를 숨긴다.(`TranslationStatus.tsx`)
