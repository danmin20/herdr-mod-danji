# Danji apartment

A pixel-art apartment building for the sidebar of your own Herdr layout. It stands in a town and
takes the place of the spaces list. Each space with agents is a floor, and its coding agents live
there as small residents who work at desks, raise a red "!" when they need you, celebrate when done
and sleep in bed when idle. The top floor is the office of an always-on Claude Code secretary that
you can talk to, feed, dress and put to bed, and whose face you can repaint. The town (Seoul, the
Korean and Japanese countryside, Tokyo, Las Vegas, New York, London) picks the building and the
office's furniture. The sky follows the town's real sunrise and sunset, and the season follows the
date. The UI text is English. The secretary itself writes Korean, as its CLAUDE.md says.

![Danji apartment](preview.png)

The repo holds three mods: `mods/danji` (the building block), `mods/assistant` (the secretary and its
engine) and `mods/face-editor` (the secretary's face editor). For the whole window around it (tabs,
panels, status row), see the Danji layout instead.

## What you see

### Danji, the building (a sidebar block)

Everything is drawn in art cells. A cell is `u` px, where `u = clamp(floor(width / 140 * 2) / 2, 1, 4)`:
2px at 280px wide, in half-px steps. The building always spans the block's full width. Its side walls
keep their size and the rooms stretch.

1. **Header**, 22px, on the `chrome` color with a bottom border:
   - On the left, a town chip: 18px tall, radius 9, 11.5px text. It shows the town's title and a
     small ▼, with the tooltip "Town, sky and season".
   - On the right, agent counts, only for statuses that have agents. Each count is a 7px dot and a
     number: Needs you `#e5484d`, Done `#30a46c`, Working `#3e8ed0`, Idle `#8b8d98`.
2. **Scrolling body** (scrolls when taller than the block). When the block is taller than the
   building, the building stands at the bottom and the spare height above it is open sky.
3. **The sky** is one layer behind the whole body: the spare height in the sky's top color, then
   bands 2 cells tall blending from the top color to the bottom color over the town band. In the spare
   height:
   - At night, more stars are scattered at the same density as the band's (one per 18x14 cells),
     kept clear of the moon.
   - The sun or the moon stays at its share of the whole height: the sun at cell (5, 2) by day,
     (5, 4) at sunset, and the moon at (6, 3), each scaled by `(band + spare) / band` and wrapped in
     a soft halo.
   - Sky colors per town (top, bottom) are listed in Built from.
4. **The town band**, 44 cells of skyline over a 14-cell street strip:
   - A far row of buildings repeats across the width, with a few landmarks in front:

     | Town | Landmarks |
     |---|---|
     | Seoul | Namsan with its tower, a palace gate, Lotte Tower |
     | Countryside (KR) | A pair of jangseung and a sotdae by a stone wall; a blue-roofed house with a persimmon tree; concrete poles with village loudspeakers, a zelkova and a pavilion; vinyl greenhouses in the far row |
     | Tokyo | Tokyo Tower, office blocks, the Skytree, a convenience store |
     | Countryside (JP) | A shrine, a farmhouse, utility poles |
     | Las Vegas | A tower, a hotel, the sign, a pyramid |
     | New York | The Empire State, the Chrysler, a bridge, Liberty |
     | London | Big Ben, the Shard, Tower Bridge, the Eye |

   - Day and night versions of each part. At night, windows light up here and there.
   - Two clouds (26x7 cells) drift to and fro by day.
   - Road towns:
     - A sidewalk with joints, a curb, asphalt with dashes (yellow `#f0c446`, or white `#f2f2ec`
       where traffic keeps left), and a near curb.
     - Traffic in two lanes: sedans, hatchbacks and vans; London red buses and black cabs; New York
       yellow taxis.
     - Tokyo and London keep left. Cars show headlight beams at night.
   - Countryside towns: rice paddies and a dirt lane, with a farm truck, or in Korea sometimes a red
     tractor.
   - Four street trees, placed to hide the landmarks least: pink blossom in spring, green in summer,
     orange and red in autumn, bare with snow in winter.
   - Winter turns the ground white (`#f4f8fc`) and piles plowed snow along the curbs.
   - Sunset lays a warm `#ff8a3c1c` wash over the band.
5. **The roof** stands partly in front of the town band. The cars are drawn over the roof, so a roof
   never hides one, and the tiled roofs (minka, hanok) stand only 4 cells into the fields strip, their
   ridge under the farm lane:
   - Korean apartment (kapt): roof gear (antenna, machine room, water tank) and a big "101" in a 3x5
     pixel font, lit `#ffe7a8` after dark.
   - Tokyo apartment: a stair house with a blue water tank and a fence.
   - Minka: a hipped tile roof.
   - Hanok: a giwa tile roof with eaves sweeping up at both ends.
   - Brownstone: a deep bracketed cornice, chimneys and a wooden water tower.
   - Terrace: a slate roof between chimney stacks with clay pots, and a dormer.
   - Hotel: a stepped gold crown, a red CASINO marquee ringed with bulbs, and a red HOTEL blade sign
     with a star down the right.
   - Snow caps the roof in winter.
6. **The secretary's office**, the top floor (see "The office" below), with its plate, for example
   `Secretary · Working · 1 new`.
7. **One floor per space with agents**, the most urgent first (blocked, done, working, idle), then by
   the most recent change. Each floor has:
   - A lintel (at least 9 cells, never under 17px) carrying the space's **name plate**: 15px tall,
     10.5px semibold, radius 2, with `@machine` after the name for a remote space. The shown
     space's plate is filled in the building's color: kapt `#e2775c`, hanok `#2f5b4e`, Tokyo
     apartment `#2e6670`, minka `#2f4b7c`, brownstone `#2f6b54`, terrace `#1f3a68`, hotel `#b3203a`.
   - The cut-away room.
   - A 3-cell ledge, white along its top in winter.
   - Side walls in the building's style. Some styles keep a wide street-front section beside the
     rooms:
     - Brownstone: a tall window and a black fire escape zigzagging floor to floor.
     - Terrace: a white bay window.
     - Hanok: a hanji lattice window per floor.
     - Hotel: gold mirror glass with lit windows after dark.
8. **The room**:
   - The back wall's style: kapt pale paper; Tokyo a cream band; minka a dark beam; hanok a wooden
     beam; terrace striped paper under a white rail; hotel a gold rail; brownstone wood paneling.
   - A 17x12-cell window showing the town's sky (moon-lit stars at night). The hanok has a closed
     hanji lattice instead, and some styles add curtains or a blind.
   - A ceiling lamp, and a floor strip: boards, tatami, oiled ondol paper, or casino carpet.
   - One furniture slot per agent: 26 cells wide, 2 apart, in rows of 30 cells, with as many per row
     as fit.
     - An agent at work (working, blocked or done) sits at a desk with a chair, a monitor and a mug.
     - An idle agent lies in a bed in one of four quilt colors: `#8fb7e0`, `#f2a7b3`, `#9fd1a4`,
       `#f3cf7a`.
   - In front of the room:
     - kapt: a glass balcony rail.
     - Tokyo: balcony bars with an AC unit, plus laundry by day on two floors out of three.
     - Minka: half-open shoji at both ends.
     - Hanok: a low wooden railing.
9. **Residents**, 16x15 cells each, drawn after their agent's mascot or icon: Claude (Claw'd),
   Codex, Gemini, Cursor, Kiro, OpenCode, Copilot, Amp and Pi, plus a plain character for agents Herdr
   doesn't know.
   - Four variants, picked from the agent's address: plain, a pink bow, a yellow scarf, or round
     glasses.
   - Rows from the shoulders down hide behind the desk or under the quilt.
   - Tooltip: `<pane name or title> · <Working | Needs you | Done | Idle>`.
10. **"Empty floors · N"**: a short band of shut windows with the plate centered. The empty floors
    themselves (a made bed, nobody home) show only when unfolded.
11. **The lobby** (34 cells) over a 6-cell ground strip, with the season's tree by the door:
    - kapt:
      - Glass doors under a canopy on a granite base, with wall lamps.
      - A raised concrete landing. On its left, a long ramp with a steel handrail climbs to the
        landing in one switchback. Narrow blocks get one straight run, and the narrowest none.
      - Three steps down on the right.
      - In Seoul, a plain recycling corner right of the steps: a low green screen, three bins (blue
        with a bottle sign, gray with a can, brown with paper) and a tied stack of cardboard.
    - Tokyo apartment: a foyer with mailboxes and an auto door. In Tokyo, three vending machines to
      the left and two town bikes at a rail past the tree.
    - Minka: a sliding door with a navy noren, koshi lattice windows and a stone lantern.
    - Hanok:
      - A wooden gate with studs and a taegeuk under its own little tiled roof.
      - A stone step with white rubber shoes, which are bare under snow in winter.
      - Lattice windows over a dressed stone base.
      - The jangdokdae's onggi pots, and a dog house with a white jindo.
    - Brownstone: a stoop with iron railings up to a wooden double door, and the fire escape's drop
      ladder.
    - Terrace: a navy door with a fanlight under a white portico, a bay window, and railings with a
      gate.
    - Hotel:
      - Glass doors under a porte-cochere with chaser bulbs.
      - A red carpet between brass stanchions.
      - A palm in a gravel bed on each side, and an agave and a barrel cactus. There is no season
        tree.

Time of day:

- **Night** mixes the outside colors 60% toward `#1f2740`, or uses the style's own night colors
  (the Tokyo tiles stay deep terracotta, and the hotel goes dusky mauve). Lamps, plates and some
  windows light up.
- **Sunset** warms the colors 14% toward `#ffae72`.
- **Rooms at night** warm 16% toward `#ffc777`. A room where everyone is idle at night goes dark
  (`#0a0f22` at 58%) with a small night-light.

### The office (top floor of Danji)

The office picture is 116x40 cells at the building's `u`. It sits in a 1.5-cell frame in the
building's frame color. The wall and floor colors run on to both sides, so it fills any width. It is
furnished to suit the building:

| Building | Room | Wall | Floor | Bed | Desk | Table | Clock |
|---|---|---|---|---|---|---|---|
| kapt | Korean home | korean | ondol | wood | office | dining | round, rim `#7fb8a8` |
| hanok | Korean hanok | hanok | ondol | futon | wooden | soban | octagon, rim `#a8382f` |
| apartment | Japanese home | japanese | oak | wood | wooden | cafe | round, rim `#c9a06a` |
| minka | Japanese old house | shoji | tatami | futon | wooden | kotatsu | square, rim `#4a3426` |
| brownstone | American home | american | walnut | iron | wooden | rustic | round, rim `#4f86c6` |
| terrace | European home | european | parquet | iron | writing | marble | sunburst, rim `#b8892e` |
| hotel | Hotel | hotel | carpet | hotel | hotel | roomservice | sunburst, rim `#2b2d36` |

The pieces are laid out as follows:

- The bed is on the left (cells x 0–35), the desk in the middle (34–79) and the table on the right
  (78–115).
- Every wall has its clock at the middle cell (67, 9). The hands show the real time: the minute hand
  is 4 cells in `#3a3f47` and the hour hand 2 cells in `#2b2d36`.
- The monitor's screen is cells (61, 18) to (72, 24).

**The secretary** is a 24x18-cell chibi: a big head with dot eyes, pink cheeks and a small mouth over a
little body holding a clipboard.

- **Base faces**:
  - Man (the default): short brown hair `#4A3426`, peach skin `#F7C6A3`.
  - Woman: hair pulled up into a bun on top, with a parted fringe.
  - Cat: orange fur `#F2B06A`, pointed ears with pink insides, a pink nose.
  - Dog: fur `#EBCB98`, floppy brown ears `#8A5A3A`, a black nose.
- **Outfits** (blazer, collar and tie, trousers):

  | Outfit | Blazer | Collar | Tie | Trousers |
  |---|---|---|---|---|
  | Suit | `#2E3A5C` | `#F7F7F2` | `#C8453B` | `#2E3A5C` |
  | Hoodie | `#8A93A3` | `#767F90` | `#F7F7F2` | `#3B4252` |
  | Cardigan | `#D9B98A` | `#FFFFFF` | `#5B7FC7` | `#5A5148` |
  | Tee | `#5FB7A0` | `#4FA08B` | `#5FB7A0` | `#3E5C8A` |
  | Pajamas | `#9EC5E8` | `#B9D8F2` | `#F7F7F2` | `#9EC5E8` |

- **Poses**:
  - idle.
  - working: dark square sunglasses with a white glint in each lens, a flat mouth, a pen writing.
  - blocked: the left hand up, an "o" mouth, a red "!" over the clipboard.
  - eat: the right hand to an open mouth, no clipboard.
  - sleep: seen from the front, eyes closed, a nightcap in the outfit color with yellow stars, drawn
    down to the chest.
- **Spots**:
  - It stands at the desk at (36, 19).
  - It eats sitting behind the table at the table's seat, around (84, 17), with the table's front
    drawn over it and the food on the table.
  - It sleeps in the bed at the bed's sleeper spot, under the bed's quilt.
- **Over its head**:
  - A white bubble with rice when hungry.
  - A rising `z` (`#cfe0ff`) when tired.
  - Rising hearts while eating or just patted.
  - A 4-cell dot at its top right for unread notes: `#3e6fd8`, or `#e5484d` for a warning or while
    blocked.
- **The monitor** glows `#7fc4e8` while working and `#e5484d` while blocked.
- **Asleep**, the office dims (`#0b1020` at 45%) and `z` and `Z` float up from the bed.
- **Off** (no session), the secretary is drawn at 45% opacity, with the tooltip "The secretary is off
  · click to start". Running, the tooltip is "Chat with the secretary · Right-click: menu".
- **The plate** reads `Secretary · Off`, `· Asleep`, `· Eating`, `· Working`, `· Idle` or
  `· Needs you`, plus `· N new` for unread notes.

### Without Danji: the floating character

In a layout with the assistant engine but no office (no Danji block and no `{room: true}` assistant
block), the secretary shows instead as a frameless 52x42 window, the character, which you drag
anywhere in the window and which stays where dropped. The first time it goes to the window's bottom
right. It opens the same chat and menu.

### Popups and windows

- **Choices menu** (the town chip, or the palette's "Danji: Town, sky and season"): a 300px popup in
  two columns, with radio items 24px tall.
  - Left column, Town: Seoul, Countryside (KR), Tokyo, Countryside (JP), Las Vegas, New York,
    London.
  - Right column: Sky (Auto, Day, Sunset, Night) and Season (Auto, Spring, Summer, Autumn, Winter).
- **Floor menu** (right-click a floor): a 196px popup with rows 26px tall:
  - Rename session (only when a resident was right-clicked)
  - Rename floor
  - Open folder (only for spaces on this computer)
  - Copy path
  - Open on GitHub
  - A rule, then Show empty floors or Hide empty floors.
- **Secretary menu** (right-click the secretary or anywhere on the office floor): a 196px popup with
  two items. "Edit" has the tooltip "Edit the secretary's face". "Notes and care" opens the card.
- **Chat**: a 640x540 frameless window beside the office.
  - A 30px bar holds the secretary sprite (24x18px), "Secretary", its status (Working, Idle, Needs
    you, or Off), and the buttons Briefing, Check now and ×.
  - The session's terminal fills the rest.
- **Card**: a 320px popup beside the office. Its height is worked out from the notes. It holds:
  - "Secretary" and the status.
  - The last 5 notes in full, newest first, each with its HH:MM. Unread notes show in the
    foreground color.
  - Care:
    - Meters for Fullness, Energy and Mood.
    - Food chips with icons: Rice, Coffee, Snack.
    - Outfit: five swatches plus the current outfit's name.
    - Pat, and Sleep or Wake up.
  - Buttons: Turn off, Briefing, Check now, Chat. When the secretary is off, only Turn on.
- **Secretary face** (face-editor): a 640x510 dialog.
  - Top: the title "Secretary face", a segmented **Base face** row (Man, Woman, Cat, Dog) and
    "Outfit: <name> · Esc".
  - Layer tabs: All poses, Idle, Working, Needs you, Eating, Asleep. Each tab shows its count of
    edited cells.
  - The board: the current outfit's sprite at 15px a cell over a faint wall-colored check. Rows 0–9
    (the head) can be painted; the body is dimmed to 40%.
  - Beside the board, the color panel: the current color, then six face colors (Skin, or Fur on a
    cat or dog; Hair; Eye; Shine; Blush; Mouth), then ten more (Black, Dark brown, Brown, Blond,
    Gray, White, Red, Pink, Blue, Green), Eraser, Undo and Reset layer.
  - Below the board: a strip of all five poses at 3px a cell, as they will look.
  - Bottom: a status line, then Revert (only when there are edits), Close and Save.

## How it behaves

### Agent statuses in Danji

| Status | Furniture | Resident | Effect |
|---|---|---|---|
| working | desk | bobs fast (0.6 cell, 380ms) | monitor `#7cc7f0`, pulsing |
| blocked | desk | still | monitor `#ff6b6b` pulsing; a white bubble with a red "!" pulsing over it (900ms) |
| done | desk | arms up, bobbing (1.2 cells, 900ms) | monitor `#8be0a4`; five twinkling confetti cells |
| idle | bed | asleep, breathing (3200ms) | a `z` drifting up |

The floor order follows the statuses, so a floor that needs you rises to the top. A floor's room is
lit at night while anyone in it is not idle.

### Danji clicks and keys

- **Clicks**:
  - Click a floor: `space.select`.
  - Click a resident: `pane.focus` on its pane.
  - Right-click a floor: the floor menu. On a resident, the menu adds Rename session.
- **Floor menu items**:
  - Rename session: `pane.rename`. Herdr asks for the name, and an empty name restores the default.
  - Rename floor: `space.rename` with the space's id. Herdr asks for the name.
  - Open folder: `open <folder>`.
  - Copy path: `pbcopy`, with a "Path copied" toast.
  - Open on GitHub: `gh browse` in the folder (20 s limit). On a remote machine it runs
    `gh browse -n` there and opens the URL here with `open`. The menu shows "Opening..." until gh
    answers, and a failure gives a "Couldn't open on GitHub" toast with gh's first error line.
  - Show or hide empty floors.
- **Menus**: Up and Down move, Left and Right switch columns (choices menu), Enter (or Space in the
  choices menu) picks, Esc closes. The choices menu stays open after a pick so you can try another.
- **The "Empty floors · N" band**: a click folds or unfolds the empty floors.
- **The office floor**:
  - A click on the secretary or the wall opens or closes the chat (`assistant.chat`). When the
    secretary is off it starts it instead (`assistant.start`).
  - Bed: `assistant.bed` (sleep or wake up). Desk: `assistant.desk`. Table: `assistant.table`.
  - Right-click: `assistant.menu`.
  - The furniture takes clicks only while the session runs.
- **Palette** ("Danji" group):
  - Danji: Next town
  - Danji: Next sky
  - Danji: Next season
  - Danji: Show or hide empty floors
  - Danji: Town, sky and season
- **Saved choices**: town, sky, season and showEmpty are kept in the mod's localStorage. The defaults
  are Seoul, Auto, Auto and folded.

### What moves

- **Sky "Auto"**: sunset within 40 minutes either side of the town's real sunrise or sunset (NOAA
  formula on the town's coordinates). Otherwise day or night, and polar day or night where the sun
  never sets or rises.
- **Season "Auto"**: by month. March–May is spring, June–August summer, September–November autumn,
  and the rest winter.
- **Cars**:
  - Each car crosses once as a native linear `transition` on a fresh element, at a speed set per
    vehicle.
  - Road lanes start a new car every 3–17 s after the last one ends. The farm lane waits 12–36 s.
  - A sky check runs once a minute. Everything parks with no timers while the window is hidden.
- **Clouds** are native `loop`s (40 s and 52 s).
- **The office clock** is redrawn just after each minute turns.
- **The secretary** slides between the bed, the desk and the table over 900ms. It bobs fast while
  working (380ms), faster while eating (260ms), and breathes slowly otherwise (2800ms).

### The secretary

- **The session**:
  - A herdr-core terminal named `assistant`, started with `hc run --bg --keep --name assistant --cwd
    ~/.config/herdr-app/assistant -- /bin/zsh -lic "exec claude --model sonnet --effort medium"`
    (the folder is `<Herdr home>/assistant`).
  - `--continue` is added once a conversation exists in `~/.claude/projects/<that folder>` (the
    folder path with every non-alphanumeric character turned into `-`).
  - It lives outside any tab, so it keeps running with Herdr closed.
  - Its first start copies `CLAUDE.md`, `say` and `.claude/settings.json` from `mods/assistant/home/`,
    but only where they are missing. A start that fails toasts "Couldn't start the secretary".
- **Messages it is sent**, only while it is idle (`hc send --if idle`):
  - `[자동] 아침 브리핑` (morning briefing): weekdays, once a day, between 09:00 and 18:00.
  - `[자동] 업무 확인` (work check): weekdays from 09:00 to 19:00, every 30 minutes.
  - `[자동] 세션 알림: <address> "<name>" (<space>) 기다림|끝남 · …` (session alert): when another
    agent turns blocked or done. Alerts are batched, at most once a minute. Helper terminals are
    left out.
- **What its CLAUDE.md asks of it**: short Korean answers; keep `memory.md`; for the briefing, check
  today's calendar, the person's Jira issues, PRs (review requests and own PRs' reviews and CI),
  Slack mentions and `memory.md`, write `briefs/YYYY-MM-DD.md` and leave one note; for the work check,
  note only new items, tracked in `state/seen.json`; for a session alert, read the session with
  `hc read <address> --lines 60` and sum it up, never typing into it or approving anything. It never
  sends messages, comments, merges or pushes without asking.
- **Notes**: the session answers with `./say [--warn | --done] [--link URL] text`, which appends to
  `~/.local/state/herdr-assistant/notes.jsonl` (the last 200 kept, text cut to 200 characters). Each
  new note becomes a toast (warn = warning, done = success) whose action opens the chat. Opening the
  chat marks every note read. A note with a link opens it from the card.
- **Chat**:
  - It opens beside the office: to the right, or to the left if there is no room. It is top-aligned
    in the upper half of the window and bottom-aligned in the lower half.
  - A press outside the window closes it, except a press on the office (which toggles it).
  - Opening it wakes a sleeping secretary.
  - Bar buttons: Briefing and Check now send the two messages, and × closes the window (the session
    keeps running).
  - Clicking in the window gives the terminal the keyboard.
- **Care** (shared `assistant.pet`):
  - Fullness, energy and mood run 0–100 and start at 80, 80 and 75.
  - Awake, fullness falls 10/h and energy 7/h. Asleep, fullness falls 4/h and energy rises 25/h.
  - Mood falls 1/h, or 6/h for each of these that holds: fullness under 30, energy under 25.
  - Hungry means fullness under 30, and tired means energy under 25.
  - Food changes fullness, energy and mood as follows. When fullness is already over 90, mood drops
    5 instead of rising.

    | Food | Fullness | Energy | Mood |
    |---|---|---|---|
    | Rice | +45 | +5 | +8 |
    | Coffee | +5 | +25 | +5 |
    | Snack | +20 | +5 | +15 |

  - Eating lasts 6 s, with hearts.
  - The table serves rice under 60 fullness, else coffee under 60 energy, else a snack.
  - The desk is 6 s of work (pose working, monitor lit).
  - Pat: +10 mood and hearts for 3 s. A new outfit: +3 mood.
  - Bed: it walks to the bed, fades in under the quilt and the office dims. Clicking the bed again
    wakes it, and so does its session turning blocked (checked every 5 s).
  - In the card, food, pat and sleep close the card. Outfit swatches keep it open.
- **The note dot and bubbles** update from shared `assistant.unread` (`{count, warn}`).
- **Palette** (assistant):
  - Secretary: chat
  - Secretary: notes and care
  - Secretary: morning briefing
  - Secretary: check now
  - Secretary: give rice
  - Secretary: give coffee
  - Secretary: give a snack
  - Secretary: pat
  - Secretary: sleep / wake up
  - Secretary: go to bed / get up
  - Secretary: work at the desk
  - Secretary: eat at the table

  Their search words include Korean (비서, 밥 …).
- **Turn off** kills the session (`hc kill assistant`) and remembers it (`assistant.stopped`). Turn on
  or a click on the office starts it again.

### Face editor (palette "Secretary: edit face", or the secretary menu's Edit)

- **Painting**:
  - Left-click paints, and left-drag paints a line with no gaps. Right-click picks a cell's color.
  - Cmd-Z (or Ctrl-Z) undoes a stroke, Cmd-S saves, Esc closes.
  - "All poses" paints the four awake poses (not Asleep). A pose's own tab paints that pose only, on
    top of All poses.
  - Painting a cell back to its drawn color (in every outfit) stores nothing.
- **Base face**: picking a face writes `mods/assistant/sprites/look.json` (`{"face": "cat"}`) and runs
  `python3 secretary.py`. The status line says, for example, "Base face: Cat. The secretary is
  redrawn." Painted edits stay on top of the new face.
- **Save** writes `mods/assistant/sprites/face.json` (`{"all": {"x,y": "#RRGGBB" | ""}, "idle": {…},
  "working", "blocked", "eat", "sleep"}`, where "" erases) and runs `python3 secretary.py`. Herdr
  picks up the redrawn SVGs by itself, everywhere the secretary is drawn.
- **Unsaved edits** are kept in `mods/face-editor/.draft.json` and restored on the next open
  ("Unsaved edits restored.").

## Built from

### Placing it in your layout

Copy `mods/danji`, `mods/assistant` and `mods/face-editor` into `~/.config/herdr-app/mods/` (the
Herdr home's `mods/`), then add two nodes to your layout file. Block ids are free; nothing in the
mods looks them up.

1. **The building**, a block in a sidebar column. In the Danji layout it replaces the spaces list
   inside a 280px sidebar column (min 44, max 480), at weight 2 over the shipped `sheet-side` agents
   list at weight 1:

   ```json
   { "id": "spaces", "type": "block", "content": { "mod": "danji" }, "size": { "weight": 2 }, "min": 120 }
   ```

   Any width works (`u` follows it), but 280px gives 2px cells.
2. **The assistant engine**, a floating node in the `"floating"` list of any row or column node. It
   draws nothing visible; it runs the session, the timers, the notes, the pet and the commands. In
   the Danji layout it sits on the work area's row:

   ```json
   { "id": "assistant", "content": { "mod": "assistant" }, "edge": "right", "align": "end", "peek": 58 }
   ```

- **Danji without the engine**: the office floor still shows, but as a bare room (plain wall
  `#e6e0d4`, plain floor `#c49a6c`, no furniture or clock), the secretary at 45% opacity and the
  plate `Secretary · Off` (unless an `assistant` session started earlier is still running). The
  office's clicks send `assistant.*` commands that only the engine takes, so the secretary can't be
  started from there; care and notes don't change.
- **The engine without Danji**: the secretary shows as the floating character (see above).
- **face-editor** needs no node. It is a dialog opened with `mod.open {name: "face-editor"}`.

### Mods (each `place: "none"`)

#### danji

The building block, plus its own popups (opened with `openOverlay` and told apart by `props().menu`:
`"choices"` or `"floor"`).

- **Files** (in `mods/danji/`):

  | File | What it holds |
  |---|---|
  | `main.js` | the block, `BUILDING_OF`, commands |
  | `towns.js` | written by `tools/towns.py` |
  | `scene.js` | town band, sky layer, cars, trees, sun math |
  | `styles.js` | the seven styles' wall bands and day, night and lit colors |
  | `shell.js` | walls, lintel, ledge, plate, ground, tree |
  | `building.js` | crown, storey, empty band, lobby |
  | `asia.js` | kapt, apartment, minka |
  | `hanok.js` | hanok |
  | `west.js` | brownstone, terrace |
  | `vegas.js` | hotel |
  | `props.js` | vending machines, bikes, recycling corner, `frontDoor` |
  | `rooms.js` | rooms, desks, beds |
  | `residents.js` | written by `tools/residents.py` |
  | `menus.js` | the two popups |
  | `assistant-floor.js` | the office floor |
  | `office.js` | a verbatim copy of `mods/assistant/office.js` |
  | `pixel.js` | rect/box helpers, `mix`, `hash`, the 3x5 digit font |
  | `mod-name.js` | `MOD = "danji"` |

- **`BUILDING_OF`**: seoul → kapt, koreancountry → hanok, tokyo → apartment, countryside → minka,
  lasvegas → hotel, newyork → brownstone, london → terrace.
- **Town data** (`towns.js`): key, title, `place` [lat, lon], street (`road` or `fields`),
  `keepLeft`, car colors, sky, ground and parts. Sky colors, as [top, bottom] for day, sunset and
  night:

  | Town (key) | place | Day | Sunset | Night |
  |---|---|---|---|---|
  | Seoul (`seoul`) | 37.57, 126.98 | `#87c0ec`, `#d8edfa` | `#5c6db0`, `#f7b489` | `#111a37`, `#2d3867` |
  | Countryside (KR) (`koreancountry`) | 35.82, 127.15 | `#78bdf0`, `#ddf0fb` | `#626aae`, `#ffb886` | `#0d1432`, `#2a3666` |
  | Tokyo (`tokyo`) | 35.68, 139.77 | `#92c5ec`, `#dcebf6` | `#6962a8`, `#ffab8a` | `#141936`, `#38355f` |
  | Countryside (JP) (`countryside`) | 36.3, 137.9 | `#7cc0f0`, `#e0f2fb` | `#6a6cae`, `#ffbf80` | `#0c1330`, `#283463` |
  | Las Vegas (`lasvegas`) | 36.17, -115.14 | `#6fb3ec`, `#f3e3c6` | `#5a4f9f`, `#ff9b6b` | `#140f2e`, `#3e2b5d` |
  | New York (`newyork`) | 40.71, -74.01 | `#8abbe0`, `#dde8f0` | `#5c6aa6`, `#f7b27e` | `#111a33`, `#33395e` |
  | London (`london`) | 51.51, -0.13 | `#8fb2d4`, `#d6e2ec` | `#6a6c9e`, `#f0b090` | `#141a30`, `#323a58` |

- **Sky layer**: `createScene` returns `{render, height, setAbove, skyLayer}`.
  - The body's content column has `min_h` equal to the block's height, so the building sits at the
    bottom.
  - Its first child is `skyLayer(u, W)`: absolute at the top, covering `above + 44u`.
  - Then comes a `flex_1` spacer whose `on_size_change` calls `setAbove(height)`, then the parts.
- **Shared keys**:
  - Writes `danji.building` (the building key, for the office's theme).
  - Adds `"danji"` to `assistant.hosts`, so the floating character stays hidden.
  - Reads `assistant.pet`, `assistant.unread` and `assistant.roomArt`.
  - Writes `assistant.floor` (the office rect in logical px), so the chat opens beside it.
- **Commands** (`danji.<name>` through `nextCommand()`): `menu`, `floor-menu` (the active space),
  `next-town`, `next-sky`, `next-season`, `toggle-empty`, and `set-town-<key>`, `set-sky-<key>` and
  `set-season-<key>`, which the choices popup sends.
- **herdr calls**:
  - Data: `spaces()`, `agents()`, `terminals()` (the live terminal named `assistant`), `theme()`,
    `settings().zoom`, `window().visible`, `home()`, `notify`.
  - Overlays and commands: `openOverlay`, `closeOverlay`, `run`.
  - Commands it runs: `space.select`, `pane.focus`, `pane.rename`, `space.rename`, `assistant.chat`,
    `assistant.start`, `assistant.bed`, `assistant.desk`, `assistant.table`, `assistant.menu`.
  - Programs: `exec open`, `exec sh -c 'printf "%s" "$1" | pbcopy'`, and `exec gh browse` (with
    `on: machine` and `-n` for remote spaces).
- **Art** (SVG; run the tools from anywhere):
  - `mods/danji/tools/towns.py` writes `icons/town-<town>-<part>-<day|night>.svg`, `icons/cloud.svg`
    (26x7), `sun.svg` (10x10), `moon.svg` (9x9) and `towns.js`. `--preview DIR` also draws whole
    bands.
  - `mods/danji/tools/building.py` writes the following into `art/`:
    - `kapt-roof-*` (46x22)
    - `apartment-roof-*` (36x18), each in `day`, `night` and `snow`
    - `lantern-*` (10x16, also with `snow`)
    - `palm-*` and `desert-bed-*` (`day` and `night`)
  - `mods/danji/tools/residents.py` writes `sprites/<kind>-<a|b|c|d>-<working|blocked|done|idle>.svg`
    (10 kinds × 4 × 4 = 160) and `residents.js`. That file holds `RESIDENT_W 16`, `RESIDENT_H 15`,
    `SHOULDER 10` and `KIND_OF`, which maps Herdr agent keys or apps to a kind (claude-code → claude,
    codex-cli → codex, omp → pi …) and is a null-prototype object.
  - Everything else (walls, rooms, lobbies, props, vehicles, trees) is divs drawn in code from cell
    rectangles or character grids.
- **Measures**:
  - `TOWN_H 44`, `STREET_H 14`.
  - `ROW_H 30`, `SLOT_W 26`, `SLOT_GAP 2`.
  - `SLAB 3`, `LOBBY_H 34`, `GROUND_H 6`.
  - The lintel is `max(9, ceil(17 / u))`.
  - The office frame is 1.5 cells.

#### assistant

One mod, six roles told apart by `props()`:

- **engine** (no props): the floating node. It renders an empty `div()` and runs:
  - the session, its timers and the notes;
  - the commands `chat`, `card`, `menu`, `brief`, `check`, `start`, `stop`, `feed-rice`,
    `feed-coffee`, `feed-snack`, `pat`, `sleep`, `bed`, `desk`, `table`;
  - the pet (`settlePet` every 1 s, `refreshPet` every 60 s);
  - the agent watch every 5 s, which also opens or closes the character when the layout gains or
    loses an office.
- `{room: true}`: an office block of its own, about 112px tall, with a white plate and a 2px
  `#b8c2cf` frame. Not needed with Danji, which draws the office itself.
- `{character: true}`: the frameless 52x42 window `assistant-character` (kept). It appears only in a
  layout with no office: none of `{room: true}` or a mod listed in `assistant.hosts`.
- `{menu: true}`: the right-click popup.
- `{card: true, notes}`: the card popup.
- `{bar: true}`: the chat's 30px bar. The chat itself is a window overlay with an inline layout: the
  bar block over `{terminal: <address>}`.

It also has these parts:

- **`office.js`**: `officeView({u, live, status, pet, unread, now, building, art, on: {bed, desk,
  table, person, menu}})` and `officeLabel(...)`. It imports nothing from `herdr`, so Danji keeps a
  verbatim copy.
- **`pet.js`**: `pet()`, `care.feed|meal|work|bed|pat|dress|sleep|wake`, `OUTFITS`, `FOODS`.
- **`home/`**: `CLAUDE.md` (who the secretary is, in Korean; it uses `memory.md`, `briefs/` and
  `state/seen.json`), `say` (a `/bin/sh` script that runs `/usr/bin/python3` to append the note), and
  `.claude/settings.json`. The settings allow `./say`, `hc read/ls/get`, `gh search prs`,
  `gh pr list/view/checks`, and edits to `memory.md`, `briefs/**` and `state/**`.
- **Shared keys**: `assistant.chat`, `assistant.seen`, `assistant.stopped`, `assistant.unread`,
  `assistant.floor`, `assistant.pet`, `assistant.roomArt` (`sprites/room.json`, read by the engine),
  `assistant.hosts`, and it reads `danji.building`.
- **herdr calls**: `hc(["run" | "send" | "kill"])`, `terminals()`, `agents()`, `layout()`,
  `appHome()`, `home()`, `watchFolder` (the notes folder, and the Herdr home for the character's
  position), `readTextFile` (`windows.json`, `window.json`, notes, `room.json`), `exec`
  (`/bin/mkdir`, `/bin/sh`, `open`), `notify`, `run("mod.open", {name: "face-editor"})`,
  `openOverlay` and `closeOverlay`.
- **Art** (`mods/assistant/sprites/`):
  - `secretary.py` draws `secretary-<outfit>-<idle|working|blocked|eat|sleep>.svg` (5 × 5, 24x18) from
    text grids, using the base face from `look.json` (default man) with the edits from `face.json` on
    top. It also writes `secretary.json` (the palette, outfits, faces, and each pose's grid before
    edits) for the face editor. Neither `look.json` nor `face.json` ships.
  - `room.py` imports `room/` (`base.py`, `walls.py`, `floors.py`, `beds.py`, `desks.py`,
    `tables.py`). Each piece is a draw function on a 116x40 canvas, and the wall clocks are drawn by
    `room.py` itself. It writes:
    - `room-wall-<key>.svg` (cells 0–115 × 0–32)
    - `room-floor-<key>.svg` (× 33–39)
    - `room-bed-<key>.svg` (0–35 × 16–39) plus `room-quilt-<key>.svg`
    - `room-desk-<key>.svg` (34–79 × 16–39)
    - `room-table-<key>.svg` (78–115 × 0–39) plus `room-tablefront-<key>.svg`
    - `room.json`: `walls`, `floors`, `beds` (sleeper, quilt, hit), `desks`, `tables` (seat, food,
      front, hit), and `themes`, keyed by building.

    It removes any `room-*.svg` it didn't write.
  - `care.py` draws `food-rice`, `food-coffee` and `food-snack` (8x8) and `heart.svg` (7x6).
  - Every SVG's width and height are 8× its viewBox, with `shape-rendering="crispEdges"`, and the file
    ends with `</svg>\n`.

#### face-editor

A dialog overlay (`mod.json` `overlay: {kind: "dialog", width: 640, height: 510}`), opened by
`mod.open {name: "face-editor"}` from the palette's "Secretary: edit face" or the secretary menu's
Edit. It calls `readTextFile` and `writeTextFile` (with the expected old text) on
`mods/assistant/sprites/{face.json, look.json, secretary.json, secretary-*.svg}` and
`mods/face-editor/.draft.json`, and `exec python3 secretary.py` (cwd: that sprites folder, 60 s
timeout). It reads shared `assistant.pet` for the outfit.

## Watch out

### What reaches out

Tell the person before they install it:

- **Network**:
  - The secretary is a live Claude Code session (`claude`, model sonnet, effort medium), so what you
    and the automatic messages send it goes to Anthropic under your Claude login, and it runs on
    weekdays by itself (a briefing a day and a check every 30 minutes, from 09:00 to 19:00).
  - Its CLAUDE.md asks it to check calendar, Jira, PRs and Slack. Only tools allowed in its
    `.claude/settings.json` run without asking: `gh search prs` and `gh pr list/view/checks` reach
    GitHub; the rest needs MCP tools the person adds and allows.
  - Danji's "Open on GitHub" runs `gh browse`, which reaches GitHub, then opens the browser.
  - Nothing else in the three mods touches the network.
- **Programs run**:

  | Mod | Programs |
  |---|---|
  | danji | `open`, `sh` with `pbcopy`, `gh browse` (on a remote machine through Herdr) |
  | assistant | `hc run/send/kill` (herdr-core), `/bin/zsh -lic "exec claude …"`, `/bin/sh` (`ls`, `cp`), `/bin/mkdir`, `open` (a note's link) |
  | assistant (session) | the `say` script with `/usr/bin/python3`, and `hc read/ls/get` and `gh` as its settings allow |
  | face-editor | `python3 secretary.py` |

- **Files outside a mod's own folder**:
  - assistant creates and writes `~/.config/herdr-app/assistant/` (the session's home: `CLAUDE.md`,
    `say`, `.claude/settings.json`, then the session's own `memory.md`, `briefs/` and `state/`).
  - assistant reads and watches `~/.local/state/herdr-assistant/` (creates it); `say` writes
    `notes.jsonl` there.
  - assistant checks `~/.claude/projects/<home folder>/` for an earlier conversation, and reads the
    Herdr home's `windows.json` and `window.json` (where to put the character).
  - face-editor writes into the assistant mod's folder: `mods/assistant/sprites/` (`face.json`,
    `look.json`, the redrawn SVGs and `secretary.json`).
- **The session outlives Herdr**: it was started with `hc run --keep`, so quitting Herdr or removing
  the mods doesn't end it. Turn off in the card (or `herdr-app do assistant.stop`, or
  `hc kill assistant`) does.
- **macOS**: `pbcopy` and `open`, and `/bin/zsh` for the session.

### What a fresh build gets wrong

- **The office in two places**: `mods/danji/office.js` must stay a byte-for-byte copy of
  `mods/assistant/office.js` (a mod can't import another's files), so copy it again after any change.
  The office needs:
  - the engine running (the floating `assistant` node) to share `assistant.roomArt`. Without it,
    the office shows only a plain wall `#e6e0d4` and a plain floor `#c49a6c`;
  - Danji to share `danji.building`, or the room falls back to the kapt theme;
  - Danji to add itself to `assistant.hosts`, or the floating character shows as well.
- **Folder names are fixed**: the sprites are loaded from `mods/assistant/sprites/` and the editor's
  draft from `mods/face-editor/`, so the mods must keep the names `danji`, `assistant` and
  `face-editor`.
- **room.json and its themes**: `room.py` fails if a theme names a piece that doesn't exist. Every
  wall needs its clock face at least 4 cells out from (67, 9), so the hands fit.
- **Sky layer timing**: the spare sky height is only known during layout, where nothing can be
  redrawn. `setAbove` wakes a task that calls `cx.notify()`. Don't redraw from `on_size_change`
  directly.
- **The street under the roof**: `shell.js`'s `underStreet` repeats `scene.js`'s ground and paddy
  colors, so the corners under a hipped or swept roof show the street, not the sky. Keep them in step.
- **Popups and localStorage**: a popup has its own localStorage. That is why the choices menu sends
  `danji.set-*` commands instead of storing the choice, and the assistant shares `seen` and `stopped`.
- **`init` and props**: `init`'s first argument doesn't carry a window's props, so read `props()`.
- **`nextCommand()`** gives only the command's name. That is why each food is its own command and
  Danji's set commands carry their value in the name.
- **`pane.focus`** can't reach a terminal inside a window overlay ("no such pane"), so the chat
  doesn't focus its terminal.
- **SVGs**:
  - Herdr renders an SVG crisp only when its width and height are 8× the viewBox.
  - Anything after `</svg>` (even a literal `\n` text) makes it silently fail to draw.
  - Every write in a mod folder reloads the mod, which is why `towns.py` writes only files that
    changed and the face editor's draft file starts with a dot.
- **Updating the mods**: copying a new version over `mods/assistant/sprites/` must keep the person's
  `face.json` and `look.json`, then rerun `python3 secretary.py` there. Don't copy `.draft.json`,
  `__pycache__` or `.DS_Store`.
- **The chat's position** comes from `assistant.floor`, which is saved when the pointer moves over the
  office. Before that, the chat opens at about (0, 250).
- **Wide sidebars**: `u` tops out at 4px a cell.
- **Narrow sidebars**:
  - kapt: the ramp gets a switchback only with 16+ cells left of the landing, one straight run with
    8–15, and none below that.
  - Front-door things that would leave the block are dropped, though the bikes first close up.
- **Leftover comment**: `scene.js`'s header comment still describes a far-sky layer that drifts at a
  share of the scroll. The code has no such parallax: the sky layer scrolls with the content.
- **Setup it assumes**:
  - `claude` installed and logged in, on the PATH of a login `zsh`.
  - `gh auth login` for "Open on GitHub" and the secretary's PR checks.
  - `python3` for the face editor and the art tools; `/usr/bin/python3` for `say`.
  - For calendar, Jira or Slack in the briefing, MCP tools added and allowed in
    `~/.config/herdr-app/assistant/.claude/settings.json`. The mods ship none.
  - The person's own CLAUDE.md, memory and settings in the session's home are never overwritten.

## Done when

- `herdr-app check` passes for `danji`, `assistant` and `face-editor`, and the layout with the two
  nodes added loads.
- **The building**:
  - The sidebar shows the town band, the roof, the office floor with `Secretary · Idle` (or another
    status), a floor per space with agents, "Empty floors · N" and the lobby.
  - At 280px the art is 2px a cell.
  - A working agent sits at a desk with a lit monitor. An idle one sleeps in a bed with a drifting
    `z`.
  - A blocked one shows the red "!" bubble, and its floor moves to the top.
  - Clicking a resident focuses its pane. Clicking a floor selects its space.
- **Choices and menus**:
  - `herdr-app do danji.set-town-koreancountry` turns the building into a hanok, with the gate,
    onggi pots and jindo, and the office into the hanok room with a soban, futon and octagon clock.
  - `danji.set-town-lasvegas` gives the hotel with CASINO and HOTEL signs and the hotel room.
  - `danji.set-sky-night` lights the windows, shows the moon and stars, and fills the spare sky above
    the building with more stars.
  - `danji.set-season-winter` lays snow on the roof, ledges and ground.
  - Right-clicking a resident shows Rename session, Rename floor, Open folder, Copy path, Open on
    GitHub and Show empty floors. Rename floor lets you rename the space. Open on GitHub in a repo
    folder opens the repo in the browser.
- **The secretary**:
  - `hc ls` lists a terminal named `assistant`, and `~/.config/herdr-app/assistant/` holds
    `CLAUDE.md`, `say` and `.claude/settings.json`.
  - A click on the secretary in the office opens the 640x540 chat beside the building. A press
    outside closes it.
  - Running `./say --warn "test"` in the session's folder shows a warning toast and a red dot on the
    secretary.
  - `herdr-app do assistant.table`: it walks to the table, eats with hearts for 6 s, and the plate
    shows `· Eating`.
  - `assistant.desk`: `Secretary · Working` and the blue monitor for 6 s.
  - `assistant.bed`: it goes to bed and the office dims. Running it again wakes it.
  - While its session works, it wears the dark sunglasses.
  - Turn off in the card shows `Secretary · Off` and the faded secretary; a click on the office starts
    it again.
  - Right-clicking the secretary shows Edit and Notes and care. Edit opens the face editor.
  - Picking Cat under Base face redraws the secretary as a cat within a few seconds, everywhere it's
    drawn.
  - Painting hair and saving shows it on the secretary. Deleting `face.json` and `look.json` and
    running `python3 secretary.py` brings back the plain man.
  - With the Danji block taken out of the layout (engine kept), the floating character appears
    instead and opens the same chat. Putting the block back hides it.
