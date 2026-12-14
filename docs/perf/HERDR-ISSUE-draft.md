# Draft: Herdr GitHub issue (not filed)

> 초안이다. **등록하지 않았다.** 등록 여부와 시점은 사용자가 정한다. 맨 아래 "Notes for the reviewer"는 Issue 본문이 아니다.

---

**Title:** A single running `loop` redraws the whole window every frame, and the cost grows with every element of every mod

## Summary

While any `loop` is on screen, Herdr redraws the whole window at the loop rate. While a `transition` runs, it redraws at the display's refresh rate. In both cases, each redraw repaints every element of the window, including static ones that did not change.

For a sidebar mod drawn as pixel art from many small `div`s, this turns a 0.8% idle window into 23–45% CPU on an Apple Silicon Mac. The animation itself is a 1 px opacity pulse.

We'd like to ask whether a retained cache for static subtrees, partial redraws, or a rate limit for transitions is possible. Proposals are at the end.

## Environment

- Herdr.app 0.1.21, herdr-core 1.3.2-dev
- macOS 15 (Darwin 24.6), Apple Silicon, built-in Retina display 2560×1640 at 60 Hz
- A separate Herdr instance (its own `HERDR_APP_HOME`) with only the test mod and the default spaces list. No mods that call external services. Agents are fake terminals that only report a state (OSC 7501).

## How we measured

- **CPU:** the Herdr app process's `ps` CPU time over 30 s, divided by 30 s. herdr-core stayed at 0–0.05% in every run, so it is left out.
- **Only runs with the window visible and focused count.** A small probe mod recorded `window().visible` and `window().active` every second. We kept only runs where both were 1.0 for the whole 30 s. A covered window is not drawn, and its CPU drops to almost 0.
- **Frame timing:** the `fps_monitor()` element inside the test layout, read from `herdr-app shot` screenshots.

## Measurements

Everything in this table was measured as described above. Repeated runs are listed separately.

| Window content | Herdr CPU |
|---|---|
| Default layout, no mod animation, no terminals | 0.8%, 0.8% |
| Default + one mod with a single 1×1 px `loop("opacity")` | **8.8%, 8.8%** |
| Our pixel-art mod (≈700 one-cell `div`s, Seoul scene), all animation off | 1.1% |
| Same, with a single 1 px `loop` (opacity or top: no difference) | **23.1–24.0%** |
| Same tree, but the whole block replaced by **one image** of itself, plus the same loop | **8.6%** |
| One image, no loop | 0.7% |
| A larger tree (Paris scene: its roofs alone are 1,234 elements) with a single loop | 36.6% |
| Our mod with all its loops but no moving cars | 23.4% |
| Only car `transition("left")`, no loops | 39.9% (Seoul), 37.8% (Paris) |
| Our mod, window hidden or minimized | 0.2–0.6% |

| Animation running | Frame interval | Frame time (mean / p95) |
|---|---|---|
| None | event-driven only | 6.6 / 8.3 ms |
| `loop` only | **63.3 ms (≈16 fps)** | 12.0 / 13.7 ms |
| `transition` only | **16.7 ms (60 fps)** | 6.7 / 8.0 ms |

## What this shows

**Measured**
1. **The number of loops doesn't matter. Whether any loop runs does.** One loop or dozens cost the same, and opacity and `top` cost the same. This matches AGENTS.md ("Every redraw of a mod redraws the whole window").
2. **The per-frame cost is proportional to the whole tree, not to what moves.** Replacing the static tree with one image brings the window back to the cost of "default + one loop" (8.6% vs 8.8%). So about 14.5 percentage points per frame are spent repainting elements that did not change.
3. **`transition` has no rate limit.** It ran at the display refresh rate (16.7 ms intervals), about four times as often as `loop`. A car that crosses the sidebar for most of a 5–13 s cycle costs more than all our loops together.
4. **The loop rate differs from the docs.** The typings say loops run "at about 30 fps". We measured 63 ms between frames (≈16 fps).
5. **Hidden and minimized windows already stop drawing.** 0.2–0.6%. Thank you, this part works well.
6. **A mod can't safely cache static art by itself.** We tried drawing static parts as images to get the gain in item 2.
   - At window zoom 1.1 with a 280 px sidebar, 647–4,805 pixels per scene differed from the `div` version. Herdr snaps each `div` edge to device pixels, while an image is scaled as a whole, so inner edges blur.
   - Only zoom 1.0 at 2 px per cell gave 0 differing pixels.
   - So a mod-side image cache changes how things look. A cache inside Herdr, snapped the same way, would not.

**Inferred (not verified)**
- Loops seem to share one global clock across views (a loop's phase depends on the time since that clock started, not on when the element appeared). We relied on this in an experiment, but it isn't documented.
- On a 120 Hz ProMotion display, a `transition` would likely redraw at 120 Hz and cost more. We could not test this.

## Minimal repro

A one-file mod. Set `MODE`, reload the mod, and compare the Herdr process CPU with the window in front. We measured the numbers above with an equivalent probe mod and our own mod. **This exact file was written for this issue and has not been run yet.**

`mods/redraw-repro/mod.json`
```json
{ "place": "right", "size": 320, "title": "Redraw repro" }
```

`mods/redraw-repro/main.js`
```js
import { View, div } from "gpui-kit";

// "none" | "loop" | "tree" | "tree+loop" | "transition"
const MODE = "tree+loop";
const CELLS = 700; // a pixel-art scene drawn with one-cell divs

export default class RedrawRepro extends View {
  init(_props, cx) {
    // Only for MODE "transition": flips the target every 4 s, so something is always sliding.
    this.go = false;
    if (MODE === "transition") cx.timer.every(4000, () => { this.go = !this.go; cx.notify(); });
  }

  render(_cx) {
    const root = div().size_full().relative();
    if (MODE === "tree" || MODE === "tree+loop") {
      for (let i = 0; i < CELLS; i++) {
        root.child(div().absolute().left((i % 35) * 8).top(Math.floor(i / 35) * 8).w(8).h(8)
          .bg(i % 2 ? "#c8d6e5" : "#8395a7"));
      }
    }
    if (MODE === "loop" || MODE === "tree+loop") {
      // One pixel, barely visible: the whole window still redraws at the loop rate.
      root.child(div().absolute().left(0).top(0).w(1).h(1).bg("#808080")
        .loop("opacity", { from: 0.4, to: 1, period: 1200 }));
    }
    if (MODE === "transition") {
      root.child(div().id("mover").absolute().top(200).w(20).h(10).bg("#c8262e")
        .left(this.go ? 280 : 0).transition("left", { duration: 4000, easing: "linear" }));
    }
    return root;
  }
}
```

Expected, from our measurements: `none` ≈ idle. `loop` ≈ +8 pp. `tree+loop` noticeably more than `loop`, growing with `CELLS`. `tree` ≈ idle. `transition` the most, while it slides.

## Proposals

Any one of these would help, and all mods would benefit, not only ours.

1. **Retained raster cache for static subtrees.** For example, an opt-in `.cache()` / `.rasterize()` on an element. Herdr rasterizes the subtree once, snapped to device pixels exactly as it draws `div`s, and reuses it until the subtree changes. This makes item 2 free without the pixel changes of item 6.
2. **Partial redraw.** When only loop or transition values change, repaint only the damaged region instead of the whole window.
3. **Rate control for `transition`.** For example, an `fps` or `steps` option, or letting a transition run on the loop clock. Mods could then trade smoothness for CPU explicitly.
4. **Document the animation clock.** State the real loop rate (the docs say about 30 fps, we see about 16), say whether loops share one clock, and maybe expose its phase. Mods could then plan motion on it without relying on undocumented behavior.
5. **Per-block visibility.** Tell a mod when its block is scrolled away or hidden, not only when the whole window is. A mod could then stop its loops itself.
6. (Minor) A root `show_fps_monitor()` did not appear in a window whose first view is not `ShellRoot`. We used the `fps_monitor()` element instead.

## Not measured

- A window that is visible but not focused.
- 120 Hz ProMotion and non-Retina displays.
- Memory: with our mod on, RSS grew from 136–147 MB to 187–280 MB after switching through many scenes (images loading), over about 13 minutes. We don't know yet whether this is a cache that levels off or a leak.

---

## Notes for the reviewer (not part of the issue)

- **출처**: 표의 숫자는 모두 `perf-exp`의 `docs/perf/HERDR-PERF-001-report.md`와 `results-herdr-perf-001.jsonl`(2026-12-12 측정)에서 가져왔다. 6번(이미지 픽셀 차이)은 `perf-002`의 `evidence/images-vs-divs/`다.
- **확인한 것과 추정한 것**: 본문에서 "Measured"와 "Inferred"로 나눴다. 공유 시계는 자동차 loop 프로토타입(`perf-exp` 0b1e63a)에서 그 동작에 기대어 성공했을 뿐, 문서로 확인한 것은 아니다.
- **재현 코드는 돌려 보지 않았다.** 측정 세션을 하지 않기로 해서다. Node의 가짜 `gpui-kit`에서 문법과 호출만 확인했다. 등록 전에 시험 인스턴스에서 MODE마다 한 번씩 재 보는 것을 권한다(측정 세션에 붙이면 5분 정도).
- **등록 전에 확인할 것**
  - Herdr 최신 버전에서도 같은지. 측정은 0.1.21이었다.
  - Herdr 저장소의 Issue 템플릿과 언어.
  - 사용자 이름, 회사, 경로 같은 개인정보가 없는지. 지금 본문에는 없다.
- **PERF-002 측정 뒤 바뀔 수 있는 것**: 측정에서 "보이지만 포커스 없음"과 메모리 20분을 재면 "Not measured"의 두 줄을 결과로 바꾼다.
