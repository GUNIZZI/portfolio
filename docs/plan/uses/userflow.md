# 사용 도구 — 유저 플로우

[README.md](./README.md) 의 정책을 기준으로 방문자가 사용 도구 페이지를 탐색하는 순서를 정리했다.
화면 ID(`S-01` 등)는 [wireframe.html](./wireframe.html) 의 ID 와 같다.

## 1. 전체 흐름

```mermaid
flowchart TD
    AB["소개의 기술 섹션 · See What I Use"]:::step --> U["S-01 사용 도구"]:::screen
    URL["주소를 직접 입력 · 검색 결과"]:::step --> U
    U -->|"Get in Touch"| MAIL[/"메일 앱"/]:::api
    U -->|"헤더 · 푸터 메뉴"| P(["다른 페이지"]):::done
    U -.->|"로고"| HOME(["홈"]):::done
```

- 들어오는 곳은 소개 페이지의 기술 섹션 한 곳이다. 헤더 · 푸터 메뉴에는 이 페이지가 없다.([README.md](./README.md) 「페이지의 틀」 · 「들어오는 곳」)
- 연락의 흐름은 홈과 같다.([home/userflow.md](../home/userflow.md) 4절)
- 항목은 누를 수 없다. 이 페이지에서 나가는 길은 헤더 · 푸터 · 연락 섹션이다.

## 2. 도구 보기

```mermaid
flowchart TD
    U["S-01 사용 도구"]:::screen --> I["머리 · 제목과 한 줄 소개"]:::step
    I --> G["장비"]:::step
    G --> A["개발 앱"]:::step
    A --> AI["AI 도구"]:::step
    AI --> N["인프라"]:::step
    N --> C["연락 섹션"]:::step
```

- 네 묶음을 위에서 아래로 읽는 흐름 하나다. 방문자가 고르는 갈래가 없다.
- 묶음의 순서는 장비 · 개발 앱 · AI 도구 · 인프라다.([README.md](./README.md) 「구성」)
- 좁은 화면의 배치는 [wireframe.html](./wireframe.html) 의 S-02 에, 동작 줄이기에서 보일 상태는 [README.md](./README.md) 「모션」 표에 있다.
