# Listing copy for skill directories

Copy for listing the `danji-apartment` skill in a skill marketplace or directory. Keep it in step
with SKILL.md and with what the latest GitHub release really does.

---

## Product name

Danji Apartment for Herdr

## Short description

Turn Herdr's sidebar into a pixel-art apartment building where your coding agents live, work and
sleep. Your AI agent checks your setup, installs it with backups and adds a layout for it.

## Price

Free

## Description

Danji apartment is a mod for the Herdr desktop app, a home for terminals and coding agents. It
replaces the plain list of spaces in Herdr's sidebar with a little pixel-art building in a town.

- **Floors:** each Herdr space with agents in it becomes a floor.
- **Residents:** each coding agent on that floor lives there as a resident.
  - Working: it sits at its desk.
  - Waiting for you: a red "!" pops up over its head.
  - Done: it celebrates.
  - Idle: it goes to bed.
- **Order:** floors that need you rise to the top, so you can see at a glance where to look.

This skill lets your AI agent set Danji up for you. Ask it to install Danji apartment, and it:

- checks that Herdr is set up;
- tells you what the mod does;
- downloads the latest release from the project's GitHub repository;
- installs it next to your other Herdr mods;
- makes a new layout with the building in the sidebar.

Your own layouts and mods are left alone. Anything replaced is backed up first, and the agent asks
before each change. The same skill updates Danji later and removes it cleanly.

The skill contains no copy of Danji itself. The GitHub repository stays the only source, so you
always get the current release.

## Features

- **A pixel apartment in Herdr's sidebar:** a floor per space and a resident per coding agent.
  - Agents with their own residents: Claude Code, Codex, Gemini CLI, Cursor, Kiro, OpenCode, Copilot,
    Amp and Pi.
  - Any other agent gets a generic resident.
- **Status at a glance:** working, waiting for you, done and idle each look different. The floors
  that need you rise to the top.
- **Towns:** a choice of towns (Seoul, Tokyo, New York, London and more). Each has its own building
  and street.
  - The sky follows the town's real sunrise and sunset, and the season follows the date. You can
    also pick either one by hand.
- **Shortcuts on the building:**
  - Click a floor to open its space, and click a resident to jump to its agent.
  - Right-click a floor to rename it, open its folder, copy its path or open it on GitHub.
- **Safe install and removal:**
  - The agent checks your environment before it changes anything.
  - Anything replaced is backed up, and your own layouts and mods are never overwritten.
  - It asks before every change.
  - Updates and uninstalls run through the same skill.
- **Optional pixel secretary on the top floor:** an always-on Claude Code session you can chat
  with, feed and put to bed.
  - It is off unless you turn it on, and the agent explains what it runs first.

## Example requests

- "Install Danji apartment in my Herdr."
- "Put Danji in my own layout instead of making a new one."
- "Update Danji apartment."
- "Danji doesn't show up. Can you check what's wrong?"
- "Turn on the Danji secretary." (the agent explains what it does first)
- "Remove Danji apartment."

## Requirements

- The **Herdr desktop app** (https://herdr.dev), installed and opened at least once.
- A **POSIX shell** with `curl` and `tar`, and HTTPS access to github.com.
- An **AI agent that supports Agent Skills** and can run shell commands.
- **Optional:**
  - the GitHub CLI (`gh`), for "Open on GitHub";
  - Claude Code and `zsh`, for the secretary.

No admin rights, accounts or API keys are needed for the building.

## Compatibility and limitations

- **macOS:** tested with Herdr 0.1.21.
- **Linux and Windows:** Herdr runs there too, but Danji hasn't been tested there.
  - "Open folder" and "Copy path" use macOS commands.
  - On Windows, the skill gives manual steps instead of running its script.
- **It is a Herdr mod.** It doesn't work in other terminals, or in the older `herdr` terminal app.
- **Old Herdr versions** may lack features the mod uses. If Herdr's mod check fails, update Herdr.
- **The secretary is optional.**
  - It runs a Claude Code session all day and sends itself scheduled check-ins on weekdays, which
    use your Claude plan.
  - It speaks Korean by default.
  - Its meeting recorder works on macOS only.

## Support

Danji is free and stays free. If you enjoy it, you can support the author on GitHub Sponsors:
https://github.com/sponsors/danmin20

## Source code

https://github.com/danmin20/herdr-mod-danji

The repository holds Danji, a written recipe for rebuilding it, and this skill (`skill/`).
Issues and pull requests are welcome there.

## License and author

- **License:** Apache License 2.0. LICENSE and NOTICE are included in the skill.
- **Author:** danmin20 (https://github.com/danmin20)
- Agent names, mascots and logos belong to their owners. Danji isn't affiliated with or endorsed
  by Herdr, Anthropic or any agent maker.
