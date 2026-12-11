# Putting Danji in a layout

A Herdr layout is a JSON file, `<Herdr home>/layouts/<name>.json`, that describes the whole window
as a tree of nodes. Danji is a `block` node whose content is `{ "mod": "danji" }`, placed where the
spaces list was in the sidebar.

- Herdr reloads a layout within a second of the file changing, even while the window is open.
- If the file is invalid, Herdr keeps the last good version and writes the reason to `layout.error`
  in the Herdr home.

Ask the person before creating, editing or switching a layout.

## A. Default: a new `danji-apartment` layout

This leaves all of the person's layouts as they are.

1. **Preview the change:**

   ```sh
   sh scripts/danji.sh layout danji-apartment --dry-run
   ```

   - The new layout is a copy of Herdr's `main` layout (`--from <layout>` picks another one). The
     copy gets three changes, which the script prints as `change=` lines and a diff:
     - the block that lists spaces shows Danji;
     - the sidebar is 280 px wide, where Danji draws two screen pixels per art pixel;
     - the title is "Danji apartment", the name Settings > Layout shows.
   - If `check` already lists a layout called `danji-apartment`, pick another name, such as
     `danji-apartment-2`. An existing layout is edited, not replaced.
2. **Write it** after the person agrees: run the same command without `--dry-run`. It prints
   `written=`.
3. **Show it.**
   - If Herdr's window is open (`herdr_running=yes`), ask, then run:

     ```sh
     herdr-app do layout.switch --name danji-apartment
     ```

   - Otherwise, tell the person how to switch once Herdr is open: Settings > Layout >
     "Danji apartment", or press `ctrl-shift-l` to cycle layouts.
   - The new layout starts with Herdr's default Look choices, such as pane gaps. The person can
     set them again under Settings > Look.
4. **Verify** with `sh scripts/danji.sh verify` (SKILL.md, step 5).

**To undo:**

1. Switch to another layout (`herdr-app do layout.switch --name main`).
2. Run `sh scripts/danji.sh layout-remove danji-apartment`, which moves the file into a backup.

## B. Danji in the person's own layout

Do this only when the person asks for it, and only for a **personal** layout (`check` prints
`layout_<name>=personal`).

1. **Preview:** `sh scripts/danji.sh layout <name> --dry-run`.
   - For an existing layout, the command changes only the spaces-list block. It doesn't change the
     sidebar's width or the title.
   - It rewrites the file with two-space indentation; the content stays the same apart from the
     change.
2. **Write** it after the person agrees, by running the command again without `--dry-run`.
   - It backs up the layout first and prints `backup=` and `restore_with=`. Keep both.
3. **Verify.** If `layout.error` appears, or the person doesn't like the result, run the
   `restore_with` command.

**Exit code 9** means the layout has no spaces list to replace. Add Danji by hand:

1. Run `sh scripts/danji.sh layout-backup <name>` first.
2. Add this block to the sidebar column. Its `id` must be unique in the file:

   ```json
   { "id": "danji", "type": "block", "size": { "weight": 2 }, "min": 120, "content": { "mod": "danji" } }
   ```

3. Show the person the change and save only after they agree.

## C. The secretary's engine (optional)

Read `secretary.md` first and tell the person what the secretary does. Adding the engine
**starts a Claude Code session right away**.

```sh
sh scripts/danji.sh layout <name> --secretary --dry-run   # then without --dry-run
```

- **What it adds:** this entry, to the root node's `floating` list:

  ```json
  { "id": "assistant", "content": { "mod": "assistant" }, "edge": "right", "align": "end", "peek": 58 }
  ```

  The engine draws nothing itself: the secretary appears in Danji's top-floor office.
- **To turn it off:**
  - Run `sh scripts/danji.sh layout <name> --no-secretary`.
  - Then ask before stopping its session with `hc kill assistant`.
  - While the engine is in the layout, the card's "Turn off" button stops the session too.

## Without python3: editing by hand

The `layout` command needs `python3`. It exits with code 3 without it. On macOS, `python3` comes
with the Xcode command line tools.

To make the edit by hand instead:

1. Copy the starting layout, and never write over an existing file:

   ```sh
   H="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
   cp -n "$H/layouts/main.json" "$H/layouts/danji-apartment.json"
   ```

2. Edit `danji-apartment.json`:
   - **The block that lists spaces:** its `content` is `{ "mod": "sheet-side", "props": { "part":
     "spaces" } }` in Herdr 0.1.21, or `{ "mod": "spaces" }`. Keep its `id`, and set:
     - `"content": { "mod": "danji" }`
     - `"size": { "weight": 2 }`
     - `"min": 120`
   - **The node with `"id": "sidebar"`:** set `"size": { "px": 280 }`.
   - **The root object:** add `"title": "Danji apartment"`.

   The file is pretty-printed over many lines. Match on the keys, not on exact spacing.
3. Keep the file strict JSON: no comments and no trailing commas.

## Checking a layout

- `sh scripts/danji.sh check` lists every layout, and which Danji mods each one uses.
- `herdr-app status`, when the window is open, prints the shown `layout` and an `errors` list. The
  list should be empty.
- `herdr-app shot /tmp/danji.png` saves the window as a picture. Look at it before saying Danji
  shows.
