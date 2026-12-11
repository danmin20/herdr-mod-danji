---
name: danji-apartment
description: Installs, sets up, updates and removes Danji apartment, a pixel-art apartment building for the sidebar of the Herdr desktop app (herdr.dev), where each Herdr space is a floor and the coding agents running in it live there as residents. Use when someone asks to install, add, set up, customize, update, check or uninstall Danji, Danji apartment, herdr-mod-danji, or a pixel apartment sidebar for Herdr. Herdr must already be installed.
license: Apache-2.0 (see LICENSE and NOTICE)
compatibility: Needs the Herdr desktop app (tested with Herdr 0.1.21 on macOS), a POSIX shell with curl and tar, and HTTPS access to github.com. The optional secretary also needs Claude Code (claude) and zsh.
metadata:
  author: danmin20
  version: "1.0.0"
  source: https://github.com/danmin20/herdr-mod-danji
---

# Danji apartment

Danji apartment ("danji" is Korean for an apartment complex) replaces the spaces list in Herdr's
sidebar with a pixel-art building that stands in a town. Every Herdr space with agents in it is a
floor, and each coding agent there is a resident:

- **Working:** at the desk.
- **Waiting for the person:** a red "!" over its head.
- **Done:** celebrating.
- **Idle:** asleep in bed.

Floors that need attention rise to the top. The sky follows the town's real sunrise and sunset, and
the season follows the date. The top floor is the office of an optional always-on Claude Code
"secretary".

The source of truth is the GitHub repository https://github.com/danmin20/herdr-mod-danji. This skill
holds no copy of Danji. `scripts/danji.sh` downloads the latest GitHub release and installs it the
way Herdr's own guide says to add someone else's mod.

## When to use this skill

- Someone asks to install, add or set up Danji, Danji apartment, herdr-mod-danji, or "the pixel
  apartment" in Herdr.
- Someone asks to update Danji, change its town, sky or season, put it in another layout, turn the
  secretary on or off, fix it, or remove it.

Danji is a Herdr mod. It does nothing without the **Herdr desktop app** (`herdr-app`). The older
`herdr` terminal app is a different program, and Danji does not run there.

The author's complete Herdr window (tabs, PR and Jira panels) is a separate layout,
https://github.com/danmin20/herdr-layout-danji, with its own `install.sh`. This skill doesn't
install that layout.

## Ground rules: protect the person's setup

Follow these every time:

1. **Never overwrite or delete.**
   - The script moves anything it replaces or removes into
     `<Herdr home>/backups/danji-apartment-<time>/`.
   - Don't use `rm` on Herdr's files yourself.
2. **Never edit Herdr's own layouts** (`main`, `terminals`, `win98`, or any whose name is in
   `installed.json`). Herdr restores them on its next start and moves edited copies aside. Put
   Danji in a personal layout instead.
3. **Never take over someone else's mod.** Danji needs three folders in `mods/`: `danji`,
   `assistant` and `face-editor`. If one of them is another mod, the script stops with exit code 4.
   Tell the person, and don't rename or move their mod. Danji's code uses these exact folder names,
   so renaming Danji isn't an option either.
4. **Ask before each of these steps,** saying exactly what will change:
   - installing or updating (name the release the script reports);
   - creating or editing a layout;
   - switching the window's layout;
   - turning the secretary on;
   - stopping the secretary's session;
   - uninstalling.
5. **Change layouts through `sh scripts/danji.sh layout`.** It backs up an existing layout before
   changing it, and `--dry-run` shows the change first. If you have to edit a layout by hand,
   back it up first with `sh scripts/danji.sh layout-backup <name>`, then change only the nodes
   this skill names.
6. Don't edit `AGENTS.md`, `*.d.ts` or anything under `frame/` or `layouts/.state/`. Herdr writes
   those files.
7. No admin rights, accounts or tokens are needed. Don't use `sudo`.

Herdr's home folder is `~/.config/herdr-app` unless `HERDR_APP_HOME` is set. The script follows
the same rule. Run every command from this skill's folder.

## 1. Check the environment

```sh
sh scripts/danji.sh check
```

It changes nothing and prints `key=value` lines. Read them like this:

- `herdr_home=missing`, or exit code 3: Herdr isn't set up. Ask the person to install the Herdr
  desktop app from https://herdr.dev and open it once, then run the check again. Don't install
  Herdr for them.
- `herdr_app=missing`: the files can still be installed, but nothing can be checked. Herdr's
  command-line tool is usually `~/.local/bin/herdr-app`, or `Herdr.app/Contents/MacOS/Herdr` on
  macOS.
- `tool_curl` or `tool_tar` missing: the download can't run. Ask the person to install the
  missing tool.
- `mod_<name>=danji`: Danji is already installed, so this run is an update.
- `mod_<name>=other`: the folder belongs to another mod. Stop and follow ground rule 3.
- `herdr_version=...`: Danji's current release was built with Herdr 0.1.21. With an older Herdr,
  suggest updating it first, because the mod check may fail.
- `layout_<name>=shipped|personal uses=...`: which layouts exist, and which already use Danji.
- `herdr_running=yes` and `shown_layout=...`: Herdr's window is open, so `herdr-app do` commands
  and screenshots work.

**Platforms.** Danji has been tested only on macOS.

- Herdr also runs on Linux and Windows, but Danji hasn't been tried there.
- "Open folder" and "Copy path" in the floor menu use the macOS commands `open` and `pbcopy`.
- The secretary starts Claude Code through `zsh`.
- The script needs a POSIX shell. On Windows, follow
  [references/manual-install.md](references/manual-install.md) instead.

## 2. Tell the person what Danji does, then confirm

Herdr's guide asks you to say what a mod runs before adding it:

- **danji** (the building):
  - No network access, and it reads no files.
  - It runs programs only when the person picks a floor-menu item:
    - `open` (Open folder);
    - `pbcopy` (Copy path);
    - `gh browse` (Open on GitHub, which needs the GitHub CLI).
- **assistant** and **face-editor** (the secretary and its face editor):
  - They are installed too, because the building's top floor draws its office from
    `mods/assistant/sprites`.
  - They stay inactive until the secretary's engine block is added to a layout (step 4).
  - Until then the office shows the secretary as "Off", and clicking it does nothing.

Then preview the install, which changes nothing:

```sh
sh scripts/danji.sh install --dry-run
```

It prints the release it would install (`ref=`, `commit=`), and `mod_<name>=install|update|up-to-date`
for each folder. Tell the person the release and what will change, and ask for a go-ahead.

## 3. Install

```sh
sh scripts/danji.sh install
```

What the script does:

- **Downloads** the latest release from GitHub; `--ref <tag|branch|commit>` picks another. It
  prints `ref=` and `commit=`.
- **Writes** `mods/danji`, `mods/assistant` and `mods/face-editor`.
- **Backs up** any existing Danji folders first (`backup=`).
- **Keeps** the person's secretary face edits: `sprites/face.json`, `sprites/look.json` and
  `.draft.json`.
- **Runs** `herdr-app check` on each mod (`check_<mod>=passed`).

Exit codes:

| Code | Meaning |
|---|---|
| 0 | Done |
| 3 | Herdr or a tool is missing |
| 4 | A folder belongs to another mod |
| 5 | Download or archive problem |
| 7 | A check failed (see [references/troubleshooting.md](references/troubleshooting.md)) |

Installing files doesn't change the window yet. Danji appears only once a layout uses it.

## 4. Put Danji in a layout

Read [references/layouts.md](references/layouts.md) and follow it. In short:

- **Default: a new personal layout, `danji-apartment`, copied from Herdr's `main` layout.**
  1. Preview it with `sh scripts/danji.sh layout danji-apartment --dry-run`. Its spaces-list
     block becomes Danji, and its sidebar becomes 280 px wide.
  2. Write it after the person agrees.
  3. If Herdr is open, ask, then switch to it: `herdr-app do layout.switch --name danji-apartment`.

  The person's own layouts stay untouched, and `ctrl-shift-l` switches back at any time.
- **Or, if the person asks: Danji in their own personal layout.**
  - Run `sh scripts/danji.sh layout <their layout> --dry-run`, show them the diff, and write it
    only after they agree.
  - The command backs the file up first.
- **The secretary, only if the person wants it.**
  - Read [references/secretary.md](references/secretary.md) first, and tell them what it does.
  - It runs Claude Code all day, uses their Claude plan and speaks Korean by default.
  - To add it: `sh scripts/danji.sh layout <name> --secretary`.

## 5. Verify

```sh
sh scripts/danji.sh verify
```

- **Success:** exit code 0, `check_*=passed`, and `layouts_with_danji=` naming the layout.
  - There is no `layout_error=` line.
  - When Herdr is open, it also prints `window_errors=none`.
- **Exit code 8:** Danji is installed, but no layout uses it yet.

When Herdr's window is open and shows the Danji layout, also:

```sh
herdr-app shot /tmp/danji.png
```

Look at the picture. You should see a header with a town name, a town scene with a road, the
secretary's office floor, a floor for each space with agents, and the lobby at the bottom. Don't
claim you saw it if you didn't look.

## Customizing

Tell the person about these; none of them needs file edits:

- **Town, sky and season:** click the town name at the top of the building, or use the command
  palette:
  - "Danji: Town, sky and season"
  - "Danji: Next town"
  - "Danji: Next sky"
  - "Danji: Next season"

  Choices are saved by the mod. The defaults are Seoul, Auto (the real sky) and Auto (the
  season by month).
- **Empty floors:**
  - Fold or unfold them with the "Empty floors" band, or with "Danji: Show or hide empty floors".
- **Clicks and the floor menu:**
  - Clicking a floor selects its space, and clicking a resident focuses its agent.
  - Right-clicking a floor opens a menu: Rename floor, Rename session (on a resident), Open
    folder, Copy path, Open on GitHub, and Show or hide empty floors.
- **Size:**
  - The building scales with the sidebar. At 280 px it draws 2 screen pixels per art pixel.
  - To change it, change the `sidebar` node's `size.px` in the personal layout.
- **The secretary:** see [references/secretary.md](references/secretary.md).

## Updating

Run `sh scripts/danji.sh install` again, after the person's OK:

- It reports `mod_<name>=up-to-date` when nothing changed.
- Otherwise it backs up the old folders and installs the latest release.
- Layouts are not touched.
- Herdr reloads mods by itself.

## Uninstalling

Ask first. Then:

1. Take Danji out of every layout that uses it (`layout_<name> ... uses=` in `check`):
   - **For the `danji-apartment` layout this skill made:**
     - If the window shows it, switch away:
       `herdr-app do layout.switch --name main`.
     - Then run `sh scripts/danji.sh layout-remove danji-apartment`, which moves the file into a
       backup.
   - **For a layout of the person's own:**
     - Restore the backup you took, or put back the block it had before.
     - Or run `sh scripts/danji.sh layout <name> --no-secretary` if you only added the secretary.
2. If the secretary ran, its Claude Code session may still be alive in herdr-core. Ask whether to
   stop it: `hc kill assistant`.
3. Run `sh scripts/danji.sh uninstall`, which moves the three mod folders into a backup.
   - Exit code 6 means a layout still uses Danji.
   - It keeps the secretary's own data: `~/.config/herdr-app/assistant/` and
     `~/.local/state/herdr-assistant/`. Delete those only if the person asks.

To undo an uninstall or an update, move the folders from the reported backup back into `mods/`.

## When something goes wrong

Read [references/troubleshooting.md](references/troubleshooting.md). It covers:

- failed checks on older Herdr versions;
- `layout.error`;
- download failures behind proxies;
- a blank or "Off" office;
- residents that don't appear;
- a secretary that won't start.
