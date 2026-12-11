# Troubleshooting

Start with `sh scripts/danji.sh check` and `sh scripts/danji.sh verify`. When Herdr's window is
open, also run `herdr-app status`.

## The install stops

| Exit | What happened | What to do |
|---|---|---|
| 3 | Herdr's home folder, `curl` or `tar` is missing | Ask the person to install Herdr from https://herdr.dev and open it once, or to install the tool. If Herdr uses another home folder, set `HERDR_APP_HOME`. |
| 4 | `mods/danji`, `mods/assistant` or `mods/face-editor` belongs to another mod | Tell the person. Don't rename, move or delete their mod. Danji's code uses these folder names, so it can't be installed under other names. |
| 5 | The download or the archive failed | Check that https://github.com is reachable. Behind a proxy, set `HTTPS_PROXY` for curl. Check that `--ref` names a real tag, branch or commit. `commit=unknown` alone is harmless: it only means GitHub's API didn't answer. |
| 7 | `herdr-app check` failed for a mod | See below. |
| 9 | `layout` found no spaces list in that layout | Add Danji by hand, as part B of `layouts.md` shows. |
| 3 from `layout` | `python3` isn't available | Edit by hand, as `layouts.md` shows ("Without python3"). |

## A mod check fails

`herdr-app check <home>/mods/<mod>` prints the exact error.

- **"not a function", an unknown import, or an unknown element method:** the person's Herdr is
  probably older than the one this Danji release was built for (Herdr 0.1.21).
  - Ask them to update Herdr, then run `sh scripts/danji.sh verify` again.
  - Or install an older Danji release with `--ref <tag>`; the releases are listed at
    https://github.com/danmin20/herdr-mod-danji/releases.
- **Anything else:** the previous version is in the reported backup folder. To roll back, move
  `backups/danji-apartment-<time>/mods/<mod>` back to `mods/<mod>`, after moving the new folder
  aside.

## Danji doesn't appear

- **Another layout is showing.** `verify` prints `layouts_with_danji` and `shown_layout`. Switch
  with `herdr-app do layout.switch --name <layout>`, or from Settings > Layout.
- **`layout.error` exists in the Herdr home.** The layout file is invalid: often a trailing comma,
  a comment, or a duplicate `id`. Fix the file, or restore the backup with the `restore_with`
  command that `layout` or `layout-backup` printed.
- **The sidebar is folded to a narrow rail or hidden.** Click the sidebar button at the top of the
  sidebar, or press `ctrl-shift-b`.

## The building shows, but something looks wrong

- **No residents.**
  - A floor appears for each Herdr space with agents in it. Start an agent, such as Claude Code
    or Codex, in a Herdr terminal.
  - Spaces with no agents are folded into "Empty floors · N" near the bottom; click the band to
    unfold them.
- **The office says "Off" and clicking does nothing.** The secretary's engine isn't in the layout.
  That's expected unless the person turned it on (`secretary.md`).
- **The office is a plain wall and floor.** The engine hasn't started, so the room's art wasn't
  loaded yet.
- **Open folder or Copy path does nothing.** These use the macOS commands `open` and `pbcopy`.
- **Open on GitHub fails.** It needs the GitHub CLI (`gh`), signed in, and a folder with a GitHub
  remote.

## The secretary won't start

- Run `zsh -lic 'command -v claude'`. It must print a path, and Claude Code must be signed in (run
  `claude` once in a terminal).
- Run `hc ls`. A stuck terminal named `assistant` blocks a new one; ask before running
  `hc kill assistant`.
- Make sure the engine block is in the layout that's showing (`layouts_with_secretary` in
  `verify`).

## The secretary's face reset after an update

The install keeps `sprites/face.json` and `sprites/look.json`. It redraws the face only when
`python3` works.

- To redraw it by hand: `cd <home>/mods/assistant/sprites && python3 secretary.py`.
- On macOS without the command line tools, `python3` only offers to install them.
