# The secretary (optional)

Danji's top floor is the office of a pixel secretary. The `assistant` mod and the `face-editor`
mod run it, and `scripts/danji.sh install` installs both. Neither does anything until the
secretary's engine block is in a layout: `sh scripts/danji.sh layout <name> --secretary` (see
`layouts.md`, part C). Until then the office shows the
secretary as "Off", and clicking it does nothing.

Tell the person all of this before turning it on.

## What it does once on

- **An always-on Claude Code session.**
  - It keeps one session running in herdr-core under the name `assistant`, started with
    `claude --model sonnet --effort medium` through `zsh -lic`.
  - The session lives in `~/.config/herdr-app/assistant/`. It keeps running when Herdr's window
    is closed, and it continues the same conversation after a restart.
- **Automatic messages on weekdays,** sent only while the session is idle:
  - a morning briefing once a day, from 09:00;
  - a work check every 30 minutes, from 09:00 to 19:00;
  - a short note when another agent in Herdr finishes or starts waiting, at most once a minute.

  Each of these is a Claude Code turn on the person's own Claude plan.
- **What its instructions ask it to look at.** Its instructions are
  `~/.config/herdr-app/assistant/CLAUDE.md`, copied there on first start and never overwritten.
  They ask it to look at:
  - the person's calendar, Jira issues and Slack mentions, through whatever tools their Claude
    Code has;
  - GitHub pull requests, with `gh`;
  - the last screen of a finished or waiting agent, with `hc read`.

  It only reads. Its instructions forbid sending messages, commenting, merging or pushing without
  asking.
- **Pre-approved commands.** Its `.claude/settings.json` lets these run without asking:
  - its own `./say` notes;
  - `hc read`, `hc ls` and `hc get`;
  - `gh search prs`, `gh pr list`, `gh pr view` and `gh pr checks`;
  - edits to its own memory, briefs, state and meeting files.

  Anything else asks for permission in its chat.
- **It speaks Korean.** Its instructions are written in Korean. To change its language or
  duties, the person can edit `~/.config/herdr-app/assistant/CLAUDE.md` after the first start.
  Updates leave that file alone.
- **Where it keeps notes:** `~/.local/state/herdr-assistant/notes.jsonl`. Its memory and briefs
  are in its home folder.
- **Meeting recording.**
  - It runs only when the person starts it from the secretary's menu.
  - It works only on macOS. It needs `brew install ffmpeg whisper-cpp`, the model file
    `~/.local/share/whisper/ggml-large-v3-turbo-q5_0.bin`, the Xcode command line tools (for
    `swiftc`), and Screen Recording permission the first time.
  - Recordings stay in `~/.config/herdr-app/assistant/meetings/`.

## Requirements

- Claude Code installed and signed in. `zsh -lic 'command -v claude'` must print its path, because
  that is how the engine starts it.
- `zsh`, which is the default shell on macOS. The secretary is tested on macOS only.
- Optional: `gh`, signed in, for the PR checks.
- Optional: `python3`, so a face edited in the face editor survives updates.

## Using it

- **Click the secretary** (or the office wall) to open its chat. Right-click it for its menu:
  - Edit, which opens the face editor;
  - Notes and care.
- **In the office,** click the bed, desk or table to send it there.
- **Palette commands:** "Secretary: chat", "Secretary: morning briefing", "Secretary: check now",
  "Secretary: edit face", and the care commands (give rice, coffee or a snack, pat, sleep).
- **Turning it off:**
  - The card's "Turn off" button stops the session until the person clicks the secretary again.
  - To remove it for good, run `sh scripts/danji.sh layout <name> --no-secretary`. Then ask
    before running `hc kill assistant`.
