# TASK-HERDR-PERF-001: Danji Herdr mod performance analysis

- Branch: `perf-exp` (a separate worktree; main is unchanged; not pushed)
- Date: 2026-12-12. Herdr.app 0.1.21, herdr-core 1.3.2-dev, macOS 15 (Darwin 24.6), Retina 2560×1640
- Status: analysis only. Nothing will be implemented until it is approved.

## 0. How it was measured

- **Separate instance.** The user's live Herdr (pid 71979) was left alone. A second Herdr was started with `HERDR_APP_HOME=<scratch copy>` and `HC_SESSION=danjiperf`, giving it its own window and its own herdr-core.
- **Test layouts.** `perf-base` is the danji layout with the danji block replaced by the default spaces list. `perf-danji` keeps danji. Both drop the `side` (github-prs, jira) and `status-row` (quickbar, usage, workspace-status) blocks and the assistant float.
- **Mods removed from the copy.** Every mod that calls an outside service (usage, jira, github-prs, assistant, quickbar, workspace-status) was taken out of the copy.
- **Stand-in agents.** These are `docs/perf/tools/fake-agent.sh`: they report only an OSC 7501 status (`app=claude-code:state=…`) and do nothing else. There is no AI and no network. The four states (working, blocked, done, idle) are assigned in turn.
- **CPU.** `ps` cputime difference over 30 s ÷ 30 s, for the Herdr app process. herdr-core was ~0% in every run, so it is left out below.
- **Visibility.** A test-only probe mod (`perfprobe`) records `window().visible` and `active` every second. Only runs with **visible = 1.0 and active = 1.0** are used. Before each run the test window was brought to the front.
- **Frames.** The `gpui-fps` `fps_monitor()` element was placed in the test layout and screenshotted with `herdr-app shot`.
- **Experiment switches.** These live in `mods/danji/perf.js` and are experiment-only:
  - turn off `loop` and `transition` on the shared prototype
  - add a single 1px loop
  - replace the whole block with a single image of itself (`flat`)

### Measurements discarded and why

| Measurement | Why it was discarded |
|---|---|
| Round 1 (plan1) | The window became hidden partway through, giving values as low as 0.13%. |
| Paris run of plan3 | The `loop` override on the prototype stayed in place after the variant was switched back (it was not restored on reload). Fixed in `perf.js`, after which the instance was restarted and everything re-measured. |
| `aN` labels in plan2, plan5, plan7 | After the restart there was no space, so `tab.new` failed silently. These runs actually had **0 residents**. That makes the plan2 town, sky and season comparison a 0-resident comparison. Resident count was measured again in plan9 after the fix: the script now asserts the number of agents created. |

## 1. Current measurements

### 1.1 Turning danji on (window visible and focused; 30 s each)

| Condition | Herdr CPU | RSS |
|---|---|---|
| Base (no danji), no terminals | 0.8%, 0.8% | 127 MB |
| Base, 4 terminals | 4.7% | — |
| Base + one 1px loop (probe mod) | **8.8%, 8.8%** | — |
| danji Seoul day, residents 0, all animations on | 42.6 / 23.3 / 34.7 / 35.5 / 44.7 / 37.5% (6 runs, avg 36.4%) | 136–207 MB |
| danji Paris day, 0 | 44.2, 44.3% | 179 MB |
| danji Jeju day, 0 | 46.6% | 194 MB |
| danji Seoul sunset, 0 | 26.4% | — |
| danji Seoul night, 0 | 33.5, 44.7% | — |
| danji Sapporo winter (snow), 0 | 42.2% | 224 MB |
| danji, window hidden or minimized | 0.2–0.6% | — |

- The variation (23–45%) between runs is mostly **whether cars are on the road** during the 30 s (see 2.2).
- Separately, the user's live Herdr (danji layout, real sessions) measured **41.5–44.9% sustained** with `top`. That is the same range.

### 1.2 By resident count (Seoul day, plan9; this run had real residents)

| Residents | Loops on, cars off | All animations off |
|---|---|---|
| 0 | 23.3% | 1.1% |
| 4 | 27.0% | 6.3% |
| 11 | 31.0% | 7.0% |
| 32 | 37.2% | 8.2% |

- Each resident adds about +0.4%p (loops on).
- With animations off, the cost is the terminals' own redraws (cursor, output) multiplied by danji's tree size. Base with 4 terminals is 4.7%; with danji it is 6.3%.

### 1.3 Memory

- Base: 108–127 MB. With danji: 136–147 MB.
- After visiting several towns (images loaded), it grew in steps to **187–280 MB**. Because of the 13-minute and similar measurement windows, it isn't yet known whether this is a cache or a leak (see 5).

## 2. Bottlenecks (with evidence)

### 2.1 While any one animation runs, Herdr redraws the whole window every frame

| Variant (Seoul, 0 residents) | CPU |
|---|---|
| All animations off | **1.1%** (Paris 1.4%) |
| A single 1px opacity loop only | **23.1–24.0%** (Paris 36.6%) |
| A single 1px **top** loop only | 22.9% (no difference between opacity and top) |
| All loops (residents, clouds, secretary, …), no cars | 23.4% |
| Night, every star loop on | 44.7%, the same as day (number of stars doesn't matter) |

- **CPU does not depend on the number of loops.** One loop costs the same as dozens. AGENTS.md says "Every redraw of a mod redraws the whole window", and the measurements match it.
- The property animated (opacity vs top) makes no difference either. **This differs from danji-app (WKWebView), where left/top was the bottleneck**, so that fix (transform) does not carry over to GPUI.

### 2.2 Car `transition`s redraw the whole window at 60fps

fps HUD (`fps_monitor`, Seoul, 0 residents):

| State | Frame interval | Frame time (avg / p95) | HUD CPU |
|---|---|---|---|
| Animations off | none (only on events) | 6.6 / 8.3 ms | 2.5% |
| Loops only | **63.3 ms (~16fps)** | 12.0 / 13.7 ms | 25% |
| Cars (transitions) only | **16.7 ms (60fps)** | 6.7 / 8.0 ms | 47% |

- The docs describe loops as "about 30 fps", but the measured interval was 63 ms. Transitions have no rate limit and run at the display refresh rate.
- Cars run for most of each 5–13 s lap, so whether they are on screen during a run is what makes runs differ by ±10%p.
- CPU with cars only, measured by `ps`: 39.9% (Seoul) and 37.8% (Paris).

### 2.3 Per-frame cost grows with danji's tree size

| Variant (one loop, Seoul, 0 residents) | CPU |
|---|---|
| Real tree (687+ elements) | 23.1%, 23.3% |
| **The same block replaced by one image of itself** | **8.6%** |
| Image only, no loop | 0.7% |
| Herdr base + one loop (for comparison) | 8.8% |

- Swapping in one image brings the cost down to Herdr's own floor (8.8%). So **almost all of danji's ~14.5%p per-frame cost is painting its tree**, which is overwhelmingly static pixel art made of one-cell `div`s.
- Paris (36.6%) is higher than Seoul (23.1%) because its tree is several times larger (code analysis: Paris and Jeju roofs alone are 1,234 and 1,618 elements).

### 2.4 Not bottlenecks (evidence)

- **JS re-renders.** The mod re-renders the sidebar only **0.13–0.3 times/s** (counted). With animations off the mod costs 1.1% in total, so the QuickJS rebuild isn't the main cost.
- **herdr-core.** 0–0.05% in every run.
- **Hidden or minimized.** 0.2–0.6%, so the mod already stops properly.

### 2.5 Estimated breakdown (Seoul day, 4 residents, all on, about 41%)

| Part | Estimate |
|---|---|
| Herdr's own redraw at ~16fps (whole window, terminals) | ~8% |
| Danji tree painting at ~16fps | ~15% (Paris ~28%) |
| Extra 60fps redraws while cars drive | ~+15–20% |
| Residents (their own elements and loops) | ~+0.4%p each |

## 3. Improvement candidates (effect and difficulty)

| # | Candidate | Expected effect (measured basis) | Difficulty | Graphics and feature impact |
|---|---|---|---|---|
| A | **Turn static art into pre-rendered images in layers**: sky backdrop, town skyline, roof and facade, floor shells, lobby, pattern rows. Residents, cars, snow, stars and labels stay separate elements. `tools/building.py` already does this for some roofs. | Upper bound: one-loop 23% → 8.6% (Seoul); Paris should drop more. Also cuts terminal-only redraws (6.3% → ~4.7%). | Medium-high | Must be pixel-identical: check seams at half-cell units (`unitFor`), zoom, and night/season palettes. More image files. |
| B | **Stop the 60fps car transitions**: (b1) drive cars with `loop("left")` on the loops' clock and remove each car at the end of its lap; (b2) ask Herdr for a rate cap on transitions (see 6). | Removes ~15–20%p (cars only 39.9% → same as loops 23%) | b1 low; b2 needs Herdr | b1 **lowers car motion from 60 to ~16–30fps**: a smoothness trade-off. Pixel art moves in cell steps anyway, so the difference may be small, but it needs a visual check. |
| C | **Calm mode when the window isn't focused (option)**: when `window().active` is false, stop decorative loops; keep resident status changes. | **Not measured** (a visible but unfocused window couldn't be set up reliably; see 5) | Low-medium | Behaviour change, so it must be a user choice (off by default, or offered). |
| D | **Remove the asleep secretary's invisible loop**; with C, make a real zero-loop state possible | Alone ≈ 0 (one loop costs as much as many). Only meaningful together with C. | Low | None |
| E | Avoid wasted re-renders: merge the two minute timers, cache palettes and sun calculations, cheaper car/snow handshake | Small (JS isn't the bottleneck) | Low | None |
| F | Cull floors scrolled off screen | Unclear (whole-window redraw is still triggered by the loops) | High | Medium |

Not recommended: lowering the frame rate of the whole mod, or cutting animation counts. The evidence says the count doesn't matter, and the goal is to keep the graphics.

## 4. Experiments (before/after)

All of these ran on the `perf-exp` branch and the test instance only.

| Experiment | Before | After | Conclusion |
|---|---|---|---|
| All loops and transitions off | 44.7% | 1.1% | Animation drives continuous redraws |
| One loop only | 1.1% | 23.1–24.0% | One is enough to cost the full amount |
| Loops only (cars off) | 44.7% | 23.4% | Cars ≈ +20%p |
| Cars only (loops off) | — | 39.9% (60fps HUD) | Transitions run at 60fps |
| Static tree → one image (one loop) | 23.2% | 8.6% | Caching's upper bound = Herdr's floor |
| Opacity vs top loop | 23.1% | 22.9% | Property doesn't matter |

Not done (needs implementation approval): the real implementations of A and B and their pixel diffs.

## 5. Regressions, and what wasn't measured

- **The experiments contain no features or graphics to ship.** `perf.js` and its `main.js` hooks are measuring switches, and `flat.png` is a screenshot used only for the experiment. None of it should be merged into main.
- **Not measured (not counted as passing):**
  - CPU when the window is visible but not focused (needed for C).
  - Whether memory growth (127 → 280 MB) is a cache or a leak: no long run was done.
  - Every town and season combination: only Seoul, Paris, Jeju, Sapporo winter, sunset and night.
  - Lower-resolution screens (non-Retina) and 120Hz ProMotion displays. If a display runs at 120Hz, transitions may cost even more.
  - Residents in the town and sky comparison (those runs had 0 residents; see 0).
- **Risks:**
  - A risks pixel shifts and half-pixel blur at mixed zoom and unit values, and needs palette-specific images per season and sky.
  - B changes car motion smoothness.

## 6. Herdr API improvements needed

1. **Partial or layer redraw.** When only a loop changes, redraw only that region, or let a static subtree be kept as a raster layer (for example a `cache()` or `rasterize()` hint). This would make A unnecessary and help every mod.
2. **Rate limit for transitions:** `fps` / `steps` options, or the loops' clock (~30fps). This replaces B without trading smoothness for battery.
3. **A shared animation clock.** Make loops and transitions share one frame source, with a published target rate. The loop rate isn't consistent with the docs either: "about 30fps" was measured at a 63 ms interval.
4. **Block visibility.** Tell the mod when a block is hidden or scrolled out (now only window-level `visible`/`active` exist).
5. **The root `show_fps_monitor()`** fails in a window whose first view isn't a ShellRoot (this window). It would be good to also expose `frames/s` to mods, for measuring.

## 7. Improvements shareable with danji-app

- **A (image caching)**: shareable. danji-app (WKWebView) also gains from fewer DOM nodes, though it is already at 1.6–3.6% after its transform fix. The image() path mapping is already supported by the shim (snowfall uses images).
- **B (b1, car loop)**:
  - The danji-app shim maps `loop` to CSS animations, so the shim needs to support this pattern and its timing.
  - The 60fps transition cost exists only in GPUI; danji-app cars run on the compositor (transform).
  - So this change has **no performance benefit for danji-app; it only has to keep working**.
- **C and D**: easy to share.
- **Procedure:** `web/mods/danji` is a pinned copy (`renderer.lock`). After a shared renderer change, run danji-app's `sync-danji.sh`, then parity (phase 0: 0 px) and smoke (168 combos) again.

## 8. Recommended order

1. **B (b1) prototype + visual check** (low difficulty, ~−15–20%p). If the smoothness trade-off isn't acceptable, keep 60fps cars and request Herdr API 2 instead.
2. **A in stages.** Largest static parts first: roof and facade (Paris, Jeju) → floor shells and pattern rows → lobby and skyline. Measure CPU and pixel diff after each stage. Target: Seoul with one loop from 23% to ~10%.
3. **C (calm mode when unfocused) as a user option**, after measuring the visible-but-unfocused state first.
4. D and E, small cleanups.
5. Send Herdr API requests 1–3 (feedback draft only, after user review; nothing is sent).

Expected combined effect (estimate): Seoul day with 4 residents, all on, ~41% → **~10–15%**.

## Files (perf-exp)

| File | What it is |
|---|---|
| `mods/danji/perf.js` | Experiment switches (EXPERIMENT ONLY) |
| `mods/danji/main.js` | Render counter and switch hooks (4 lines, EXPERIMENT ONLY) |
| `mods/danji/flat.png` | The image of the block used for the caching upper-bound experiment |
| `docs/perf/results-herdr-perf-001.jsonl` | All validated measurements |
| `docs/perf/tools/` | Measuring script, stand-in agent, measurement plans |
| `docs/perf/code-analysis.md` | Static code analysis: element counts, loop sites, API limits |
