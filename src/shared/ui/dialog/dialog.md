# Dialog

화면 가운데에 뜨는 모달이다. `radix-ui` 의 Dialog 를 감쌌다.(`dialog.tsx`, 2026-12-23 사용자 결정, `docs/plan/blog/README.md` 검토 필요 사항 43번)
블로그 글 상세의 공유 모달에 쓰려고 만들었다.(`docs/plan/blog/README.md` 「공유」)

| prop           | 값                                           | 기본 |
| -------------- | -------------------------------------------- | ---- |
| `trigger`      | 누르면 모달을 여는 버튼. 요소 1개            |      |
| `title`        | 모달의 제목. 모달의 이름이 된다              |      |
| `children`     | 제목 아래의 본문                             |      |
| `open`         | 열림 상태. 쓰는 쪽이 관리한다                |      |
| `onOpenChange` | 열림 상태를 바꿔야 할 때 새 값을 넘겨 부른다 |      |

기본값이 있는 prop 은 없다. 5개 모두 꼭 준다.(`dialog.tsx` 의 `OwnProps`)

```tsx
import { Dialog } from '@/shared/ui/dialog/dialog';

const [isOpen, setIsOpen] = useState(false);

<Dialog
    title="공유하기"
    open={isOpen}
    onOpenChange={setIsOpen}
    trigger={
        <Button variant="outlineSlim" size="md" aria-label="공유">
            <Share2 aria-hidden="true" />
        </Button>
    }
>
    <Button
        onClick={() => {
            setIsOpen(false);
            sendKakao();
        }}
    >
        카카오톡
    </Button>
</Dialog>;
```

## 구성

위에 제목과 닫기 버튼을 한 줄로 두고, 그 아래에 본문을 둔다. 사이는 24px 이다.(`dialog.tsx`)

- 제목은 `h2` 다. 글자는 확인 창의 제목과 같다. `text-lead` · `font-bold` · `text-strong` 이다.(`dialog.tsx`, `src/shared/ui/alertDialog/alertDialog.tsx` 의 `AlertDialogTitle`)
- 닫기 버튼은 오른쪽 위에 둔다. `Button` 의 `ghost` 이고 면은 44px 정사각형이다. 아이콘은 `lucide-react` 의 `X` 다.(`dialog.tsx`, `docs/plan/blog/README.md` 「접근성 · 성능 고려」)
- 설명 문장은 두지 않는다. 넣을 prop 도 없다.(`docs/plan/blog/README.md` 요구사항 19)
- 카드의 면 · 테두리 · 모서리와 딤은 확인 창과 같다. `bg-card` · `border-border-card` · `rounded-card` 이고, 딤은 `bg-background` 를 옅게 깔고 뒤를 흐린 것이다.(2026-12-23 사용자 결정, `src/shared/ui/alertDialog/alertDialog.md`)
- 층은 `z-modal` 이다.(`docs/theme.md` 3절)
- 카드의 폭은 448px 까지다. 좁은 화면에서는 양옆을 16px 씩 남기고 폭을 채운다.(`dialog.tsx`, `docs/plan/blog/README.md` 「반응형」)
- 모달은 `body` 의 끝에 그린다. 부모의 층과 `overflow` 에 갇히지 않는다.(`dialog.tsx` 의 `DialogPrimitive.Portal`)

## 여닫기

- 트리거를 누르면 열린다. 닫기 버튼을 누르거나, 바깥의 배경을 누르거나, Esc 를 누르면 닫힌다.(`__test__/dialog.test.tsx`)
- 안의 버튼을 눌렀을 때 닫으려면 쓰는 쪽이 `open` 을 `false` 로 바꾼다. 모달은 안을 눌렀다고 스스로 닫지 않는다.(`__test__/dialog.test.tsx`)
- 열리면 포커스가 모달 안의 첫 버튼인 닫기 버튼으로 간다. Radix 가 한다.(`__test__/dialog.test.tsx`)
- 열려 있는 동안 포커스는 모달 안에서만 돈다. 뒤의 화면은 누를 수 없고 스크롤되지 않는다. Radix 가 한다.(`__test__/dialog.test.tsx`)
- 화면이 낮으면 위아래를 16px 씩 남기고 모달 안에서 스크롤한다.(`dialog.tsx` 의 `max-h`, 2026-12-23 접근 방식 검증)
- 닫히면 포커스가 트리거로 돌아간다. 사라지는 연출이 끝난 뒤에 돌아간다.(`__test__/dialog.test.tsx`)

## 연출

| 대상 | 나타날 때                          | 사라질 때                |
| ---- | ---------------------------------- | ------------------------ |
| 딤   | 옅은 데서 짙어진다                 | 옅어진다                 |
| 카드 | 옅은 데서 짙어지며 95% 에서 커진다 | 옅어지며 95% 로 작아진다 |

- 확인 창과 같다.(2026-12-23 사용자 결정, `docs/plan/blog/README.md` 「모션」, `src/shared/ui/alertDialog/alertDialog.md` 「연출」)
- 지속시간은 `DURATION.fast`, 가속도는 나타날 때 `EASE.enter`, 사라질 때 `EASE.exit` 다.(`dialog.tsx`)
- framer-motion 으로 그린다. 닫힌 뒤에도 사라지는 연출이 끝날 때까지 모달을 남겨 둔다.(`dialog.tsx`, `docs/motion.md` 원칙 1)
- 동작 줄이기에서는 움직이지 않고 바로 나타나고 사라진다.(`src/_app/Providers.tsx`)

## 접근성

- 모달의 역할은 `dialog` 이고 이름은 `title` 이다.(`__test__/dialog.test.tsx`)
- 닫기 버튼의 이름은 화면의 언어에 맞는 「닫기」 다. `aria-label` 과 `title` 로 적고 아이콘은 `aria-hidden` 으로 가린다.(`dialog.messages.ts` 의 `close`)
- 트리거의 `aria-expanded` · `aria-haspopup="dialog"` · `aria-controls` 는 Radix 가 붙인다. 쓰는 쪽이 적지 않는다.(`__test__/dialog.test.tsx`)
- 열려 있는 동안 Radix 가 모달 밖의 요소에 `aria-hidden` 을 붙인다. `aria-live` 속성을 적은 요소는 빼고 붙인다.(`__test__/dialog.test.tsx`, `node_modules/.pnpm/aria-hidden@1.2.6/node_modules/aria-hidden/dist/es2015/index.js` 의 `hideOthers`)
- 설명 문장이 없어도 Radix 는 경고하지 않는다. `aria-describedby` 도 붙지 않는다.(`__test__/dialog.test.tsx`)

## 확인 창과 다른 점

- 바깥의 배경을 눌러도 닫힌다. 확인 창은 닫히지 않는다.(`src/shared/ui/alertDialog/alertDialog.md` 「구성」)
- 닫기 버튼이 있고 취소 · 실행 버튼이 없다. 본문은 쓰는 쪽이 넣는다.(`dialog.tsx`)
- 컴포넌트를 그려서 쓴다. 확인 창은 `addConfirmDialog` 를 부른다.(`src/shared/ui/alertDialog/alertDialog.md`)
- 조각으로 나누지 않고 컴포넌트 1개로 공개한다. 쓰는 곳이 1곳이다.(`docs/architecture.md` 원칙 2)

## 자주 하는 실수

- `trigger` 에 요소를 2개 이상 넣거나 글자만 넣지 않는다. Radix 가 요소 1개에 속성을 합친다.(`dialog.tsx` 의 `asChild`)
- `trigger` 에 직접 만든 컴포넌트를 넣으면 그 컴포넌트가 받은 속성과 `ref` 를 DOM 의 버튼에 넘겨야 한다. `shared/ui/button` 의 `Button` 은 넘긴다.(`src/shared/ui/button/button.tsx`)

## 이 컴포넌트를 고칠 때

딤 · 면 · 연출을 바꾸면 확인 창도 함께 본다. 두 곳이 같은 클래스와 같은 연출 값을 따로 적고 있다.(`src/shared/ui/alertDialog/alertDialog.tsx`)
