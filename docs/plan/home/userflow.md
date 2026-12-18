# 홈 — 유저 플로우

[README.md](./README.md) 의 정책을 기준으로 방문자 동작을 흐름으로 옮겼다.
화면 ID(`S-01` 등)는 [wireframe.html](./wireframe.html) 의 ID 와 같다.

## 1. 전체 흐름

```mermaid
flowchart TD
    IN["첫 진입 · 다른 페이지의 로고"]:::step --> H["S-01 홈"]:::screen
    H -->|"View My Projects · Contact"| SEC["같은 페이지의 섹션"]:::step
    SEC -.->|"Home · 로고"| H
    H -->|"메뉴 Projects"| WL
    H -->|"메뉴 About"| AB
    H -->|"스크롤"| ST["S-02 헤더 고정"]:::screen
    ST -.->|"맨 위로"| H
    H -->|"View All Projects"| WL(["작업 목록 /project"]):::done
    H -->|"카드 열기 아이콘"| WD(["작업 상세 /project/id"]):::done
    H -->|"More About Me · See My Career"| AB(["소개 /about"]):::done
    H -->|"See How It's Built"| CO(["제작 과정 /colophon"]):::done
    H -->|"기술 글 카드"| PD(["글 상세 /blog/id"]):::done
    H -->|"Read All Posts"| BL(["블로그 /blog"]):::done
    H -->|"GitHub"| EXT[/"외부 프로필 새 탭"/]:::api
    H -->|"연락"| C["연락하기"]:::step
```

- 작업 목록 · 상세 · 소개 · 제작 과정 · 블로그는 다른 기획 문서에 있다. [work/](../work/README.md) · [about/](../about/README.md) · [colophon/](../colophon/README.md) · [blog/](../blog/README.md)
- 같은 페이지 안의 이동은 `scroll-behavior: smooth` 로 부드럽게 이동한다. 동작 줄이기면 바로 이동한다.(`src/style/global.css`)

## 2. 처음 들어옴

```mermaid
flowchart TD
    L["S-01 홈 그리기 시작"]:::screen --> RM{"동작 줄이기인가"}:::decision
    RM -->|"예"| FIN["S-04 최종 상태로 바로 그림"]:::screen
    RM -->|"아니요"| A1["낙서가 선으로 그려짐"]:::step
    A1 --> A2["이름이 마커로 칠해지듯 드러남"]:::step
    A2 --> A3["말풍선이 튀어나옴"]:::step
    A3 --> DONE(["등장 연출 끝"]):::done
    FIN --> DONE
    DONE --> P{"포인터가 있는가"}:::decision
    P -->|"예"| PX["낙서가 포인터를 따라 살짝 밀림"]:::step
    P -->|"아니요(터치)"| NOP["시차 없음"]:::step
```

- 등장 연출은 한 번만 실행한다. 다른 페이지에 갔다가 돌아와도 다시 실행하지 않는다. 첫 방문을 위한 연출이라, 매번 나오면 방문자가 기다려야 하기 때문이다.
- 포인터 시차도 동작 줄이기에서는 하지 않는다.

## 3. 작업 보기

```mermaid
flowchart TD
    H["S-01 홈"]:::screen -->|"스크롤"| V["작업 카드가 화면에 들어옴"]:::step
    V --> RM{"동작 줄이기인가"}:::decision
    RM -->|"아니요"| UP["카드가 차례로 올라옴"]:::step
    RM -->|"예"| SHOW["카드가 바로 보임"]:::step
    UP --> PICK["카드에 hover · focus"]:::step
    SHOW --> PICK
    PICK -->|"열기 아이콘"| WD(["작업 상세로 이동"]):::done
```

- 카드의 주소는 `/project/<slug>` 다. 작업 원문에 `href` 가 있으면 그 주소로 간다.(`src/entities/project/services/project.services.ts`)

## 4. 연락하기

```mermaid
flowchart TD
    C["S-01 연락 섹션"]:::screen -->|"Get in Touch 버튼에 마우스를 올리거나 키보드로 초점을 이동"| ADDR["문구가 메일 주소로 바뀜"]:::step
    ADDR -->|"누름"| MAIL[/"메일 앱"/]:::api
    C -->|"터치 화면에서 누름"| MAIL
```

- 연락 버튼은 1개다. 메일 주소 복사는 두지 않는다.([README.md](./README.md) 「이메일」)

## 5. 모바일 메뉴

```mermaid
flowchart TD
    H["S-03 모바일 홈"]:::screen -->|"메뉴 버튼"| M("P-01 모바일 메뉴"):::dialog
    M -->|"메뉴 항목"| SEC(["그 페이지로 이동"]):::done
    M -->|"Contact"| C["연락 섹션"]:::step
    M -.->|"메뉴 버튼 · Esc"| H
    M --> W{"화면이 넓어졌는가"}:::decision
    W -.->|"예"| D["S-01 홈"]:::screen
    SEC -.-> H
    C -.-> H
```

- 메뉴 항목을 누르면 패널을 닫고 그 페이지로 간다. Contact 는 패널이 다 닫힌 뒤에 연락 섹션으로 이동한다.
- 화면이 넓어졌는지는 768px 을 기준으로 본다. 넓어지면 패널을 닫고 헤더에 메뉴를 다시 놓는다.
- `Esc` 로 닫으면 초점이 메뉴 버튼으로 돌아간다.
- 정책은 [README.md](./README.md) 「모바일 메뉴」 에 있다.
