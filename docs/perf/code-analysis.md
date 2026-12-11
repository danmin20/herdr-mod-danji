# Danji mod on Herdr (GPUI): code analysis for performance

Scope: read-only analysis of `~/herdr-mod-danji/mods/danji/*.js` (byte-identical to the installed
`~/.config/herdr-app/mods/danji`, to `~/herdr-danji/mods/danji` and to `~/danji-app/web/mods/danji`;
checked with `cmp`), the mod API typings `~/.config/herdr-app/mods/danji/gpui-kit.d.ts` (the `herdr`
module is declared at its end; the same text is in `~/.config/herdr-app/herdr.d.ts`), and
`~/.config/herdr-app/AGENTS.md`. Nothing was changed and the live app was not measured.

Labels used below:
- **[code]**: read in the source, with file:line.
- **[doc]**: stated in Herdr's d.ts or AGENTS.md.
- **[count]**: counted by running the mod's own render code under Node with stub `gpui-kit`/`herdr`
  modules that only count calls. This runs no Herdr code. The harness is in
  `<scratch>/harness/` (`run.mjs`, `parts.mjs`,
  `big.mjs`). The sidebar was 290 px wide (u = 2 px per cell, 145 cells), with 200 px of spare sky
  unless noted. The counts are exact for the JS description. Timings from Node are only relative.
- **[inferred]**: my reasoning, not verified.

Herdr runs mod JS in **QuickJS** **[code: strings in /Applications/Herdr.app/Contents/MacOS/Herdr show
`herdr_shell::engine::quickjs`]**. QuickJS is an interpreter with no JIT, so JS work per render will be
much slower than the Node numbers suggest **[inferred]**.

---

## 0. Main findings

1. **Animation runs natively, but it keeps the whole window redrawing at about 30 fps whenever any
   loop is on screen.** `loop` "runs natively at about 30 fps, only while drawn" (d.ts:1257-1261), and
   "Every redraw of a mod redraws the whole window" (AGENTS.md:1298-1299). Danji always has at least
   one loop on screen: the secretary's bob, office.js:107, which has no condition. In practice it has
   18 to 190 loops. So while Danji is visible, the window is redrawn about 30 times a second, even
   when nothing changes.
2. **Each of those frames has to lay out and paint the whole Danji tree. The tree is large and almost
   all of it is static.** One render describes about 700 to 7,200 elements, depending on town and
   floor count **[count]**. Nearly all of them are one-cell pixel-art `div` rectangles (roof, lobby,
   walls, wall texture, parquet, stones, street) that never move. GPUI normally lays out and paints the
   whole tree every frame unless a view is cached **[inferred: GPUI design; whether gpui-shell caches
   script views is unknown]**. So the per-frame native cost probably grows with this element count,
   not with which property is animated.
3. **The JS render rebuilds the entire sidebar on every invalidation, with no nested views.** This
   happens about every 2.5 to 10 s from traffic and snow alone, every minute for the clock, and on
   every Herdr live-data change. That includes any `setShared` by any mod: "every mod re-renders"
   (herdr.d.ts:532). Each rebuild makes about 4,200 to 44,000 builder calls (`div().absolute().left()...`)
   across QuickJS and the host **[count]**.
4. **The danji-app cause (left/top forcing document layout in WebKit) does not carry over as such.**
   GPUI has no separate "layout vs compositor" path a mod can choose. `MotionProperty` is only
   `opacity | width | height | left | top` (d.ts:22165), with no transform. The analogous GPUI cost is
   the full-window frame at 30 fps times the tree size **[inferred]**.
5. **The hidden-window case is already handled well.** Hidden-*panel* and inactive-*window* cases are
   not handled (section 4).

---

## 1. How the mod animates

### 1.1 Mechanisms used [code]

| Mechanism | Where | Notes |
|---|---|---|
| `.loop(prop, …)` (native, about 30 fps) | rooms.js:301, 322, 323, 357, 358, 365, 375; office.js:92, 93, 107, 110, 131, 135; scene.js:593, 691, 738, 740, 744, 868; ryokan.js:49 | 18 call sites |
| `.transition(prop, …)` (native) | office.js:83, 85, 105 (×2), 106; scene.js:840 (cars), 870 (snow curtains) | Cars and snow use the two-render "draw at start, then set end" pattern |
| `cx.timer.after` | main.js:85 (clock tick, once a minute) | the only timer |
| `cx.sleep` | scene.js:446 (`nap`), 487 (50 ms polling, up to 20×), 491 (60 ms) | inside the `drive` task |
| `cx.spawn` loops | main.js:71 (`nextCommand` loop, no timer); scene.js:505 (`drive`); scene.js:521 (`relayout`, waits with no timer) | |
| `cx.notify()` | main.js:75 (after each command), 87 (minute), 223 (empty floors toggle), 237 (size change); scene.js:486 (cars/snow start), 492 (cars/snow go), 497 (sky/season change), 518 (spare sky height changed) | each one rebuilds the whole sidebar |
| `setTimeout` / `setInterval` / rAF / `frames` / `spin` / `spring` | none | |

### 1.2 Per scene element [code + count]

"pos" means a `left`/`top` animation. "op" means opacity.

| Element | Loops | Transitions | Present when | Source |
|---|---|---|---|---|
| Resident, working | 1 pos (sprite bob 380 ms) + 2 op (screen glow, screen) | | per agent | rooms.js:290-301, 320-323 |
| Resident, blocked | 0 pos + 2 op (screen) + 1 op (red "!" bubble) | | per agent | rooms.js:291, 320-323, 363-369 |
| Resident, done | 1 pos (bob 900 ms) + 5 op (confetti) | | per agent | rooms.js:293, 372-376 |
| Resident, idle | 1 pos (breathing 3200 ms) + 1 pos + 1 op ("z" snore) | | per agent | rooms.js:294, 356-360 |
| Office secretary | 1 pos (bob), **always present**, even while asleep at opacity 0 | left, top, opacity (walk, 900 ms; only when its spot changes) | always | office.js:104-107 |
| Office extras | +1 op screen (working/blocked); +1 op hungry bubble; +1 pos +1 op "z" (tired); +2 pos +2 op hearts (eating/patted); asleep: +1 pos sleeper, +2 pos +2 op "z"/"Z" | 5 op transitions (food, sleeper, night, 2 dims) | by state | office.js:80-93, 108-136 |
| Clouds | 2 pos (`left`, 40 s / 52 s) | | day, not snowing | scene.js:584-595 |
| Gulls | 3 birds × (1 left + 1 top + 2 op wing swaps) = 3+3 pos, 6 op | | sunset, not snowing | scene.js:734-747 |
| Stars | 1 op per twinkling star (4 of 5 stars twinkle): **57 at 200 px spare sky, 152 at 600 px**, at 290 px wide | | night, not snowing | scene.js:680-707 |
| Cars | 0 | 1 `left` transition per car (≤1 per lane: 2 road lanes or 1 farm lane), a **new element per lap** | always (any sky) | scene.js:821-841 |
| Snow curtains | 1 pos (`left` sway) per curtain | 1 `top` transition per curtain; up to 2 curtains per layer × 2 layers | Sapporo in winter only (the only town with `snow: true`, towns.js:62) | scene.js:853-871 |
| Ryokan steam | 15 op | | Sapporo building (ryokan) | ryokan.js:42-50 |
| Sun / moon | none (static) | | | scene.js:677-684 |
| Aurora, rain | **do not exist** in this mod (no code) | | | |

**Totals per render [count]:** Seoul, 4 agents (one of each status): day 18 loops, sunset 28, night 73.
Seoul, 32 agents on 8 floors: about 123 by day and about 178 at night. Sapporo at night in winter with
32 agents: 136 loops (no stars, but steam).
- **Position (`left`/`top`):** clouds, gulls, every resident bob and snore "z", the secretary and its
  floating extras, cars (transition), and snow (transition plus sway loop).
- **Opacity:** stars, monitor glows, the "!" bubble, confetti, gull wings, steam, and the office's
  screen, bubbles and dims.

---

## 2. When the view re-renders, and how much is rebuilt

### 2.1 Triggers

- **Host live data [doc]:** `render` "runs again after `cx.notify()` and whenever Herdr's live data
  changes (spaces, agents, terminals, focus, theme, shared state)" (AGENTS.md:1270-1272). `setShared`
  makes "every mod re-render" (herdr.d.ts:532).
  - Danji reads `spaces()`, `agents()` (main.js:190, 196), `terminals()` (assistant-floor.js:18),
    `shared(...)` for 6 keys (assistant-floor.js:37-46, main.js:188), `settings()`, `window()` and
    `theme()`.
  - So these all re-render it: any agent status change; possibly any `AgentInfo` field change, such as
    `title`, `focused` or `seq` (herdr.d.ts:177-207); focus changes; and any shared write by any mod.
    The assistant mod writes `assistant.pet` / `.unread` / `.meeting` on events (mods/assistant/pet.js:45,
    71, 81; main.js:213, 300-341).
  - **[inferred / to measure]** Whether a terminal-title change alone, such as a working Claude Code
    session updating its title, re-renders mods is not documented. If it does, every working session
    could cause frequent full rebuilds.
- **Danji's own writes:**
  - `setShared("danji.building")` from render, only when the value changes (main.js:188).
  - `setShared("assistant.floor")` from the office floor's mouse-move and mouse-down handlers, only
    when the rectangle moves by 1 px or more (assistant-floor.js:22-29, 52-55). Each such write
    re-renders **every** mod, Danji included.
- **Clock:** 1 render per minute (main.js:82-90).
- **Traffic, 2 renders per car lap** (scene.js:484-493): one draws the car at its start, the next sets
  its end so the transition runs.
  - Lap length = dur + gap. dur = (cells + car width + 6)/speed s, about 8.7 s for a sedan at 145
    cells. The gap is 3-17 s on a road and 12-36 s on a farm lane (scene.js:425-427, 480-482).
  - Two road lanes therefore start a lap about every 5-13 s, which is about **0.15-0.4 full rebuilds
    per second** from cars **[inferred from the code's constants]**.
- **Snow, 2 renders per new curtain** (Sapporo in winter).
  - A new curtain starts every rows×40 cells / speed: about 18 s for the near layer and 32 s for the far
    layer, at 200 px of spare sky (scene.js:431-442, 845-848).
  - This adds about 0.1 renders per second.
- **Sky check:** a render once a minute, only when town, sky or season changed (scene.js:494-498).
- **Spare sky height change:** `setAbove` from `on_size_change` pokes `relayout`, which calls `notify`
  (scene.js:513-529, main.js:242).
- **Size change** (main.js:231-238) and commands (main.js:71-76).

### 2.2 What is rebuilt: everything, every time [code]

- `render` → `renderDanji` (main.js:138-143, 184-247) rebuilds, unconditionally:
  - the header;
  - the whole town band: `scene.render` (sky parts, town SVGs, street strip, trees);
  - the sky layer (bands, stars, sun or moon), traffic and snowfall;
  - the roof (`crown`), the office floor, every busy floor (shell + room + residents), the empty-floor
    band, any empty floors, and the lobby.
- **No nested retained views** (`cx.new`) are used anywhere (grep shows none). The comment at
  scene.js:11-13 says the far sky is "a nested view … Only that layer is redrawn while the sidebar
  scrolls", but `skyLayer` (scene.js:534-550) is a plain function placed in the content tree. The
  comment is stale.

**Element counts per render [count]** (`els` = elements described, `calls` = builder calls):

| Case | els | calls | loops |
|---|---|---|---|
| Seoul day, 0 agents | 687 | 4,216 | 3 |
| Seoul day, 4 agents | 820 | 4,997 | 18 |
| Seoul night, 4 agents | 989 | 6,014 | 73 |
| Seoul day, 32 agents / 8 floors | 1,947 | 11,948 | 123 |
| Jeju night, 4 agents | 3,768 | 22,963 | 71 |
| Paris night, 4 agents | 3,704 | 22,681 | 73 |
| Paris night, 32 agents / 8 floors | **7,199** | **44,251** | 178 |
| Jeju / Prague / Hong Kong, 32 agents / 8 floors | about 4,500-4,900 | about 28-30k | 123-179 |

Breakdown for one floor with 4 agents, Seoul vs Paris (`parts.mjs`):

| Part | Seoul | Paris / Jeju / Prague | Notes |
|---|---|---|---|
| Roof (crown) | 32 | 1,234 / 1,618 / 1,241 | |
| Lobby | 319 | 902 / 536 / 911 | |
| One busy floor | 161 | 686 | |
| One empty floor | 83 | 608 | |
| Town band (`scene.render`) | 214 | Jeju 665 | olle walls built one stone at a time |
| Sky layer, day | 28 | | |
| Sky layer, night | 192 | | 472 at 600 px of spare sky |
| Car | 27-46 | | per car |
| Snow curtain | 13 | | per curtain |

The big contributors are pattern loops at 0.5-2 cell pitch:
- haussmann herringbone parquet: rooms.js:170-176, 3 rectangles every 2 cells per room row;
- boiseries: rooms.js:80-89;
- tile and checker floors: rooms.js:164-181;
- tin-house and ryokan slat texture every 1.5 cells: shell.js:13-17;
- olle stones: scene.js:952-963;
- deep-snow ruts: scene.js:908-917;
- the per-style roof and facade builders (haussmann.js, burgher.js, hanok.js, tonglau.js).

### 2.3 Existing memoization [code]

- `rectsOf` caches row-art rectangles (scene.js:159-186).
- `treeSpots` caches by town and width (scene.js:758-781); `starSpots` likewise (scene.js:785-818).

Everything else is recomputed each render:
- `look()` mixes every style color (styles.js:465-475, via `context`, main.js:183).
- `treePalette` (scene.js:261-268) is recomputed for each of 4-5 trees.
- `furniture(time)` is recomputed per room at night (rooms.js:24-26).
- `want()` → `skyNow()` → `sunEvents()` trigonometry runs about 6-7 times per render (main.js:95-98;
  scene.js:391-396 from `skyLayer`, `render`, `traffic` and `snowfall`).

Element objects cannot be cached across renders: the API says to "Never store an element on the
instance" and a child is consumed when added (d.ts:553-556, 624-626).

---

## 3. Repeated computation and how it scales

- **Per render:** JS cost is roughly linear in the element and call counts above **[count]**. In Node
  it is 0.3-1.4 ms per render; QuickJS will be many times slower **[inferred]**. Every builder call
  crosses into the host.
  - **Town / building style:** the biggest factor, about 10×. Seoul and Countryside are lightest;
    Paris, Jeju, Prague and Hong Kong are heaviest.
  - **Floors:** linear. Each floor adds 83-686 elements depending on style, plus about 30 per resident.
  - **Residents:** about 30 elements and 3-6 loops each (rooms.js:288-376).
  - **Time of day:**
    - Night adds stars, about 160-450 elements and 57-152 loops, scaling with width × spare-sky height
      (scene.js:692-705).
    - Night also adds car headlight beams (scene.js:829-834).
    - Sunset adds 3 gulls (about 66 elements, 12 loops) and a wash.
    - Day adds 2 clouds.
  - **Season / weather:**
    - Winter adds snow caps and plowed piles.
    - Snowing (Sapporo in winter) replaces the road with `deepRoad` (about 150 extra elements), removes
      the stars, and adds curtains of 11+ SVG tiles each.
  - **Width:** pattern loops scale with cell width (`wc`, `IW`).
- **Per frame (native, no JS):** about 30 fps whenever any loop is drawn **[doc]**. The per-frame cost
  is presumably layout and paint of the whole window tree (Danji's 0.7-7.2k nodes plus Herdr's own)
  **[inferred]**. Loop count itself probably matters less than whether there is *any* loop
  **[inferred; to measure]**.
- **`paint()`** (scene.js:189-200) runs for each tree (4 in the street, 1 at the lobby) and each car,
  on every render.

---

## 4. Work while hidden, off-screen or inactive

| Situation | What keeps running | Source |
|---|---|---|
| **Window hidden, minimized, fully covered** (`window().visible === false`) | Native loops and transitions stop ("stop when not shown", AGENTS.md:1305-1306). The clock tick stops and sets `paused`, and restarts from `render` (main.js:86, 141). `drive` parks with no timer (scene.js:450-457) after at most one pending `nap` wakeup (≤60 s). `relayout` and `nextCommand` wait with no timers. **Good.** | [code + doc] |
| **Window visible but not focused** (`window().active === false`) | Everything runs at full rate: all loops at about 30 fps, cars and snow. The mod never reads `active`. | [code] |
| **Danji's block hidden while the window is visible** (sidebar toggled off, the other child of a stack, another tab) | The copy stays alive and its timers run (AGENTS.md:1151-1154). The minute tick still calls `notify` every minute. `drive` still starts cars and snow and calls `notify`.<br>If the host does **not** call `render` for an undrawn view, `traffic()` never marks the car `drawn`; `drive` polls 20 × 50 ms and then parks (scene.js:487-490). That is bounded and good.<br>If the host **does** call `render` on notify even when undrawn, cars keep cycling with 2 full rebuilds per lap and nothing on screen. **Unknown; to measure.** | [code; host behaviour inferred] |
| **Scrolled off-screen floors** (in the sidebar's `overflow_y_scroll`) | Their loops stay in the tree. "Only while drawn" probably means "in the drawn tree", not "inside the clip", so they probably keep animating and keep the window redrawing **[inferred; to measure]**. | |
| Other mods in the same process | The assistant mod runs `cx.timer.every(1e3)`, `every(5e3)` and `every(60e3)` (mods/assistant/main.js:197-200). They write shared state only on change. Not Danji itself, but each such write re-renders Danji fully. | [code] |

---

## 5. What the Herdr/GPUI mod API offers or lacks [doc]

| Need | Available? | Evidence |
|---|---|---|
| Native motion | Yes. `transition` "entirely in native GPUI code"; `spring`; `frames` ("render never runs for it"); `loop` and `spin` "natively at about 30 fps, only while drawn". No JS per frame. | gpui-kit.d.ts:1247-1266; AGENTS.md:1298-1310 |
| Transform / compositor-only motion | **No.** `MotionProperty = "opacity" \| "width" \| "height" \| "left" \| "top"`. No translate or transform, and no per-animation fps setting. | d.ts:22165-22181 |
| Cost model of a frame | "Every redraw of a mod redraws the whole window" | AGENTS.md:1298-1300 |
| Visibility | `window()` from herdr: `{active, visible, …}`, live; the docs say to check it in timers and restart from render. The window object has `is_window_active()`. **No per-block or per-element visibility or occlusion signal** (only `on_size_change`). | herdr.d.ts:331-346; d.ts:20564-20565; AGENTS.md:1307-1311 |
| Scoped invalidation | Yes, **nested retained views**: `cx.new(Class, props)` returns an `Entity`; `entity.set_props()` "rebuilds only that child"; `cx.notify(entity)` invalidates only that child. Danji uses none of them. | d.ts:290-302, 368-378, 598-600, 20589-20593 |
| Whole-window refresh | `window.refresh()`, documented as the most expensive call. Danji does not use it. | d.ts:20577-20600 |
| Canvas / bitmap layer / retained static layer | **No canvas or offscreen raster.** Closest options: `image(path)` / `svg(path)` from files only, with no data URIs (d.ts:20321-20338), and `window.paint_path(path, background)` for immutable vector geometry built with `PathBuilder` (d.ts:20423-20431, 20522-20530). | |
| Virtualization | `uniform_list`, `v_virtual_list`, `list` render only the visible range | d.ts:20340-20420 |
| Measurement aid | `fps_monitor()`, `show_fps_monitor()`, `frame_budget(ms)` | d.ts:1232-1233; export list |
| Writing assets at runtime | `writeTextFile` exists, but saving files under `mods/` reloads or updates mods (AGENTS.md:1143-1150, 1156-1160). Not a safe cache. | |

**Not stated in the docs:** whether gpui-shell caches a script view's laid-out or painted output
between frames when it was not invalidated (GPUI's `cached` view feature). Also not stated: whether a
`left`/`top` loop forces Taffy layout of the whole tree, or is applied as a paint offset.

---

## 6. Ranked optimization candidates for Herdr

Notes on scope:
- "Shared" means the change is in mod JS, so it also changes danji-app.
- The danji-app shim (web/host/runtime.js, gpui-kit.js) currently has **no** `cx.new` / `Entity`
  support, so nested views would need shim work there too.

### 1. Cut the static element count

Static art is drawn as thousands of 1-cell `div`s. Pre-render it as SVG art, or merge it into fewer,
larger elements.

- **Effect: high [inferred].** If frame cost scales with node count, this cuts per-frame work about
  5-20× for the heavy towns (Paris 7.2k → a few hundred). It also cuts every JS rebuild by the same
  factor. It is the only lever that cuts both costs.
- **Precedent:** `tools/building.py` already produces roof, lantern and palm SVGs (art/), and town
  parts are already SVGs (towns.js:203).
- **Cheapest first step:** the pattern loops listed in §2.2 (parquet, slats, stones, ruts, texture
  lines) as repeating SVG tiles, then the crown and lobby of haussmann, burgher, hanok (Jeju) and
  tonglau.
- **Difficulty:** medium to high. There are 14 styles, a variable width (IW), day/sunset/night and
  snow variants, and half-pixel `u`.
- **Risk to graphics:** seams or blur at fractional `u` (unitFor gives half-px steps, main.js:42), and
  palette drift between JS colors and SVG.
- **Scope:** shared. Positive for danji-app too, since there are fewer DOM nodes.

### 2. Split the sidebar into nested retained views

Use separate views for Traffic, Snowfall, Office/clock, the static Scene/Building, and Floors.
- `drive` notifies only Traffic or Snowfall.
- The minute tick notifies only the office.
- The static scene and building get `set_props` only when town, sky, season, size or agents change.

- **Effect: high for JS/QuickJS CPU, low for per-frame native cost.**
  - It removes about 0.2-0.5 full rebuilds per second from cars and snow (each 4k-44k host calls) and
    the minute rebuild.
  - Unrelated live-data or shared-state re-renders of the root become cheap, because retained
    children are not rebuilt.
- **Difficulty:** medium. Layer order (traffic between the town band and the roof, snowfall on top)
  has to be kept, and `drawn` bookkeeping moves into the child.
- **Risk:** low to medium (behaviour of transitions on a fresh element inside a child view needs
  checking).
- **Scope:** shared code. danji-app needs `cx.new` / `notify(entity)` support in its shim, or a
  fallback.

### 3. Stop animating when it cannot be seen, or is not needed

- Pause decorative loops when `window().active === false`, behind an option, and/or add a "calm" or
  reduced-motion choice in the town/sky menu.
- **Effect: high** in those states, *only if the loop count reaches zero*. A single remaining loop
  keeps the 30 fps whole-window redraw going **[doc + inferred]**. Removing some loops is low effect.
- **Difficulty:** low to medium.
  - Read `window()?.active` in render.
  - Every loop site needs a flag (about 18 sites).
  - Re-render on `active` change is presumably automatic, since `window()` is live **[inferred]**.
- **Risk:** behaviour change (a static picture while unfocused). It has to be a user choice.
- **Scope:** shared, or Herdr-only behind a host check.

### 4. Remove invisible or wasted loops

- The secretary's bob loop while it is asleep at opacity 0 (office.js:104-107). office.js is a copy
  of the assistant mod's office.js, so change both.
- Cap the number of stars in tall spare skies (152 loops at 600 px).
- **Effect:** low. They only matter if per-loop cost is significant **[inferred]**. The office bob is
  the one loop that is *always* present; removing it when asleep makes a truly zero-loop state
  possible, together with #3.
- **Difficulty:** low. **Risk:** low. **Scope:** shared.

### 5. Make the car and snow handshake cheaper

The current pattern is 2 renders per lap plus up to 20 × 50 ms polling (scene.js:484-493).

- **Effect:** medium alone, mostly subsumed by #2. With #2 it costs about 30-50 elements per lap
  instead of the whole sidebar.
- **Difficulty:** low with #2.
- **Risk:** low.
- **Scope:** shared.

### 6. Merge the two minute timers and cache per-render data

- The minute timers are main.js:82-90 and the sky check at scene.js:494-498.
- Cache `look()`, `treePalette`, `furniture` and `want()` once per render.
- **Effect:** low (microseconds to low milliseconds in QuickJS). **Difficulty:** low. **Risk:** none.
  **Scope:** shared.

### 7. Virtualize or cull off-screen floors

Use the virtual list APIs, or drop loops on floors outside the scroll viewport, which would need the
scroll offset.

- **Effect:** medium with many floors, if off-screen loops and nodes cost per frame **[to measure]**.
- **Difficulty:** high (the absolute sky layer and snowfall overlay span the content).
- **Risk:** medium (scroll feel, the size-change feedback loop with `setAbove`).
- **Scope:** shared.

### 8. Ask Herdr (gpui-shell) for host features

- Cache untouched script views between frames.
- Apply `left`/`top` loops as paint offsets without relayout.
- A per-loop or per-view frame-rate cap.
- A block-visibility signal.
- **Effect:** potentially high for every mod.
- **Difficulty / risk:** outside this repo.
- **Scope:** Herdr only.

### Not worth doing (in GPUI)

Porting danji-app's "left/top → transform" fix. GPUI's mod API has no transform property, and the cost
model differs. Measure first whether `left`/`top` loops cost more than `opacity` loops in Herdr
(compare scenes with the same tree but more stars, which are opacity, against more clouds or gulls,
which are position).

---

## 7. Suggestions for the measurement agent

1. Check whether frame rate and CPU scale with tree size, holding loops roughly equal: Seoul vs Paris,
   day, same agents (about 0.8k vs 3.3k elements, 18 loops each).
2. Check whether frame cost depends on loop count, holding the tree similar: Seoul day (18 loops) vs
   Seoul night (73 loops; about +170 elements).
3. Check whether Danji is ever loop-free. It is not, because of the office bob. Confirm CPU when Danji
   is visible and nothing changes.
4. Hide only the sidebar block (ctrl-shift-b) with the window visible. Does CPU drop to near zero? Do
   renders continue every lap?
5. Scroll so that all floors with loops are off-screen. Does the frame rate drop?
6. Window visible but unfocused vs focused (expected: no difference today).
7. Count renders per second while a Claude Code session is working, to test whether title or `seq`
   changes re-render mods.
8. Use `show_fps_monitor()` (d.ts export) if the measurement method allows a temporary probe.
