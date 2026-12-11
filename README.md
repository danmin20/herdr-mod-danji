# Danji apartment

[Herdr](https://herdr.dev) 사이드바에 넣는 픽셀 아파트 모드입니다. 스페이스마다 한 층씩 생기고 코딩 에이전트들이
입주민으로 삽니다. 맨 위층에는 Claude Code 비서가 살아요.

A Herdr mod: a pixel apartment building for your sidebar, a floor per space, your coding agents as
residents and a Claude Code secretary on the top floor.

![Danji apartment](docs/cover.png)

창 배치까지 통째로 쓰고 싶다면 레이아웃 [herdr-layout-danji](https://github.com/danmin20/herdr-layout-danji)를 받으세요.
이 저장소는 내 레이아웃에 아파트만 넣고 싶을 때 쓰는 모드입니다.

## 넣는 법

Herdr 에이전트에게 "github.com/danmin20/herdr-mod-danji 모드 추가해줘"라고 하면 됩니다.

직접 넣으려면 `mods/`의 세 폴더를 `~/.config/herdr-app/mods/`에 복사하고, 레이아웃 파일에 두 블록을 더합니다.

```jsonc
// 사이드바 column 안에
{ "id": "spaces", "type": "block", "content": { "mod": "danji" }, "size": { "weight": 2 }, "min": 120 }

// 비서 엔진: 아무 row/column 노드의 "floating" 목록에 (화면에는 안 보임)
{ "id": "assistant", "content": { "mod": "assistant" }, "edge": "right", "align": "end", "peek": 58 }
```

비서는 `claude` CLI가 있어야 하고, 처음 켜질 때 `~/.config/herdr-app/assistant/`에 자기 집을 만듭니다.

### 에이전트 스킬로 넣기

[`skill/danji-apartment`](skill/danji-apartment)은 [Agent Skills](https://agentskills.io/specification) 형식의
스킬입니다. 스킬을 쓰는 에이전트에 넣고 "Danji apartment 설치해줘"라고 하면, 환경을 확인하고 최신 릴리스를 받아
백업과 함께 설치하고 레이아웃을 새로 만들어 줍니다. 업데이트와 삭제도 같은 스킬로 합니다.

An [Agent Skill](https://agentskills.io/specification) in [`skill/danji-apartment`](skill/danji-apartment) lets
an agent check your setup, install the latest release with backups, add a layout for it, and later update or
remove it. `sh skill/package.sh` builds `dist/danji-apartment.zip` for skill directories.

![The skill installing Danji](docs/skill.png)

## 들어 있는 것

- **danji**: 아파트. 서울, 한국 시골, 제주, 도쿄, 삿포로, 일본 시골, 홍콩, 라스베이거스, 뉴욕, 런던, 파리, 프라하, 산토리니,
  레이캬비크 중에 고르면 건물과 풍경이 바뀌고, 하늘과 계절은 실제 시간과 날짜를 따라갑니다.
- **assistant**: 비서. 대화, 아침 브리핑, 다른 세션이 끝나거나 나를 기다리면 알림. 밥 주고 재울 수 있어요.
- **face-editor**: 비서 얼굴 그림판.

![Status at a glance](docs/status.png)

![Fourteen towns](docs/towns.png)

![Town menu and the secretary](docs/yours.png)

자세한 건 [RECIPE.md](RECIPE.md)에 있습니다.

## 후원

마음에 드셨다면 [GitHub Sponsors](https://github.com/sponsors/danmin20)로 응원해 주세요.
후원은 선택이고, 모든 기능은 앞으로도 무료입니다.

If Danji makes your day, you can support it on [GitHub Sponsors](https://github.com/sponsors/danmin20).
It's optional, and everything stays free.

## 라이선스

Apache-2.0
