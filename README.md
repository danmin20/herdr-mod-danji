# Danji apartment

[Herdr](https://herdr.dev) 사이드바에 넣는 픽셀 아파트 모드입니다. 스페이스마다 한 층씩 생기고 코딩 에이전트들이
입주민으로 삽니다. 맨 위층에는 Claude Code 비서가 살아요.

A Herdr mod: a pixel apartment building for your sidebar, a floor per space, your coding agents as
residents and a Claude Code secretary on the top floor.

![Danji apartment](preview.png)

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

## 들어 있는 것

- **danji**: 아파트. 서울, 한국 시골, 도쿄, 일본 시골, 라스베이거스, 뉴욕, 런던 중에 고르면 건물과 풍경이 바뀌고,
  하늘과 계절은 실제 시간과 날짜를 따라갑니다.
- **assistant**: 비서. 대화, 아침 브리핑, 다른 세션이 끝나거나 나를 기다리면 알림. 밥 주고 재울 수 있어요.
- **face-editor**: 비서 얼굴 그림판.

자세한 건 [RECIPE.md](RECIPE.md)에 있습니다.

## 라이선스

Apache-2.0
