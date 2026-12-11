#!/bin/sh
# danji.sh: install, update, check and remove Danji apartment (github.com/danmin20/herdr-mod-danji)
# in the Herdr desktop app. Non-interactive: every choice is a flag. Nothing is ever deleted; whatever
# is replaced or removed is moved to <Herdr home>/backups/danji-apartment-<time>/ first.
#
# Usage: sh scripts/danji.sh <command> [options]
#
# Commands
#   check                   Report Herdr, the tools needed, the three Danji mod folders and the layouts
#                           (changes nothing). Exit 3 if Herdr's home folder is missing.
#   install [--ref REF] [--dry-run]
#                           Download Danji (the latest GitHub release, or REF: a tag, branch or commit)
#                           and put mods/danji, mods/assistant and mods/face-editor in the Herdr home.
#                           Folders that are already there and are Danji's are updated (the old ones are
#                           backed up); the secretary's edited face is kept. Folders of the same name
#                           that aren't Danji's stop the install (exit 4). Runs `herdr-app check`.
#   update [--ref REF] [--dry-run]
#                           The same as install.
#   verify                  Run `herdr-app check` on each Danji mod, list the layouts that use Danji, and
#                           report layout errors. Exit 7 if a check fails, 8 if no layout uses Danji.
#   layout NAME [--from main] [--secretary | --no-secretary] [--dry-run]
#                           Make the personal layout layouts/NAME.json show Danji. A new NAME is copied
#                           from Herdr's layout --from (default main), titled "Danji apartment" and given
#                           a 280 px sidebar. An existing NAME is backed up first. In both, the block that
#                           lists spaces becomes Danji. --secretary adds the secretary's engine (starts a
#                           Claude Code session); --no-secretary takes it out. --dry-run prints the change
#                           as a diff and writes nothing. Needs python3. Refuses Herdr's own layouts.
#                           Exit 9 if the layout has no spaces list to replace.
#   layout-backup NAME      Copy layouts/NAME.json into a new backup folder (before editing it).
#   layout-remove NAME      Move the personal layout layouts/NAME.json into a new backup folder.
#                           Refuses Herdr's own layouts and the layout the window shows now.
#   uninstall [--dry-run]   Move Danji's three mod folders into a new backup folder. Refuses (exit 6)
#                           while a layout still uses them. Keeps the secretary's data folders.
#
# Environment
#   HERDR_APP_HOME          Herdr's home folder (default ~/.config/herdr-app), as Herdr itself reads it.
#
# Exit codes: 0 done, 1 failed, 2 bad usage, 3 Herdr or a needed tool missing, 4 a folder name is
# taken by another mod, 5 download or archive problem, 6 still in use by a layout, 7 a mod check
# failed, 8 installed but in no layout, 9 no spaces list in the layout.
set -eu

REPO="danmin20/herdr-mod-danji"
MODS="danji assistant face-editor"
HOME_DIR="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
export HERDR_APP_HOME="$HOME_DIR"
STAMP="$(date +%Y%m%d-%H%M%S)"

log() { printf '%s\n' "$*" >&2; }
die() { code="$1"; shift; printf 'error: %s\n' "$*" >&2; exit "$code"; }
usage() { sed -n '2,40p' "$0" | sed 's/^# \{0,1\}//'; }

# --- Facts --------------------------------------------------------------------------------------

herdr_bin() {
  for c in "$(command -v herdr-app 2>/dev/null || true)" "$HOME/.local/bin/herdr-app" \
    "/Applications/Herdr.app/Contents/MacOS/Herdr" "$HOME/Applications/Herdr.app/Contents/MacOS/Herdr"; do
    if [ -n "$c" ] && [ -x "$c" ]; then printf '%s\n' "$c"; return 0; fi
  done
  return 1
}

# The running window for this home answers `herdr-app status` (JSON); print it, or fail.
herdr_status() {
  h="$(herdr_bin)" || return 1
  [ -S "$HOME_DIR/herdr-app.sock" ] || return 1
  "$h" status 2>/dev/null
}

shown_layout() {
  herdr_status | sed -n 's/^ *"layout": *"\([^"]*\)".*/\1/p' | head -n 1
}

# What a mod folder is: absent, danji (one of Danji's own) or other (someone else's mod by that name).
mod_kind() {
  d="$HOME_DIR/mods/$1"
  [ -e "$d" ] || { echo absent; return; }
  case "$1" in
    danji) title="Danji"; file="building.js" ;;
    assistant) title="Secretary"; file="office.js" ;;
    face-editor) title="Secretary face"; file="main.js" ;;
  esac
  if [ -f "$d/$file" ] && grep -q "\"title\": *\"$title\"" "$d/mod.json" 2>/dev/null; then echo danji; else echo other; fi
}

is_shipped_layout() {
  grep -q "\"layout:$1\"" "$HOME_DIR/installed.json" 2>/dev/null
}

# The layouts (names) whose blocks use the mod $1.
layouts_using() {
  for f in "$HOME_DIR"/layouts/*.json; do
    [ -f "$f" ] || continue
    if grep -q "\"mod\" *: *\"$1\"" "$f"; then basename "$f" .json; fi
  done
}

python_ok() {
  p="$(command -v python3 2>/dev/null)" || return 1
  # On macOS, /usr/bin/python3 without the command line tools only opens an installer dialog.
  if [ "$(uname -s)" = Darwin ] && [ "$p" = /usr/bin/python3 ] && ! xcode-select -p >/dev/null 2>&1; then return 1; fi
  return 0
}

need() { command -v "$1" >/dev/null 2>&1 || die 3 "$1 is needed and wasn't found on PATH."; }

need_home() {
  [ -d "$HOME_DIR" ] || die 3 "Herdr's home folder $HOME_DIR doesn't exist. Install Herdr (https://herdr.dev) and open it once, then try again (or set HERDR_APP_HOME)."
}

# A new, empty backup folder for this run (never one that already exists).
backup_dir() {
  b="$HOME_DIR/backups/danji-apartment-$STAMP"
  n=1
  while [ -e "$b" ]; do n=$((n + 1)); b="$HOME_DIR/backups/danji-apartment-$STAMP-$n"; done
  mkdir -p "$b"
  printf '%s\n' "$b"
}

# --- check --------------------------------------------------------------------------------------

cmd_check() {
  echo "os=$(uname -s) $(uname -m)"
  if [ -d "$HOME_DIR" ]; then echo "herdr_home=$HOME_DIR"; else echo "herdr_home=missing ($HOME_DIR)"; fi
  if h="$(herdr_bin)"; then
    echo "herdr_app=$h"
    echo "herdr_version=$("$h" --version 2>/dev/null | sed 's/^herdr-app //' || echo unknown)"
  else
    echo "herdr_app=missing"
  fi
  if st="$(herdr_status)"; then
    echo "herdr_running=yes"
    echo "shown_layout=$(printf '%s\n' "$st" | sed -n 's/^ *"layout": *"\([^"]*\)".*/\1/p' | head -n 1)"
  else
    echo "herdr_running=no"
  fi
  for t in curl tar; do
    if command -v "$t" >/dev/null 2>&1; then echo "tool_$t=yes"; else echo "tool_$t=missing"; fi
  done
  if python_ok; then echo "tool_python3=yes"; else echo "tool_python3=missing (only needed to keep an edited secretary face)"; fi
  if command -v claude >/dev/null 2>&1; then echo "tool_claude=yes"; else echo "tool_claude=missing (only needed for the secretary)"; fi
  [ -d "$HOME_DIR" ] || { log "Herdr isn't set up here: install it from https://herdr.dev and open it once."; exit 3; }
  for m in $MODS; do echo "mod_$m=$(mod_kind "$m")"; done
  for f in "$HOME_DIR"/layouts/*.json; do
    [ -f "$f" ] || continue
    n="$(basename "$f" .json)"
    if is_shipped_layout "$n"; then kind=shipped; else kind=personal; fi
    uses=""
    for m in $MODS; do
      if grep -q "\"mod\" *: *\"$m\"" "$f"; then uses="$uses${uses:+,}$m"; fi
    done
    echo "layout_$n=$kind uses=${uses:--}"
  done
  if [ -f "$HOME_DIR/layout.error" ]; then echo "layout_error=$(head -c 300 "$HOME_DIR/layout.error" | tr '\n' ' ')"; fi
}

# --- install / update ---------------------------------------------------------------------------

latest_release() {
  url="$(curl -fsSLI -o /dev/null -w '%{url_effective}' "https://github.com/$REPO/releases/latest" 2>/dev/null || true)"
  case "$url" in
    */releases/tag/*) printf '%s\n' "${url##*/releases/tag/}" ;;
    *) return 1 ;;
  esac
}

# Same content as the release, leaving out what install keeps from the old folder and what Herdr
# writes into mod folders (type files). With an edited secretary face, its redrawn pictures differ too.
same_tree() {
  if [ -f "$2/sprites/face.json" ] || [ -f "$2/sprites/look.json" ]; then
    set -- "$1" "$2" -x 'secretary-*.svg' -x secretary.json
  fi
  diff -rq -x face.json -x look.json -x .draft.json -x .DS_Store -x __pycache__ -x '*.d.ts' -x jsconfig.json "$@" >/dev/null 2>&1
}

cmd_install() {
  ref=""; dry=0
  while [ $# -gt 0 ]; do
    case "$1" in
      --ref) [ $# -ge 2 ] || die 2 "--ref needs a tag, branch or commit."; ref="$2"; shift 2 ;;
      --ref=*) ref="${1#--ref=}"; shift ;;
      --dry-run|-n) dry=1; shift ;;
      *) die 2 "unknown option for install: $1 (see --help)" ;;
    esac
  done
  case "$ref" in *[!A-Za-z0-9._/-]*) die 2 "--ref may only hold letters, digits, '.', '_', '-' and '/'." ;; esac
  need_home
  need curl
  need tar

  # Never write over someone else's mod.
  for m in $MODS; do
    if [ "$(mod_kind "$m")" = other ]; then
      die 4 "$HOME_DIR/mods/$m is another mod, not Danji's. Danji needs this folder name; ask the person what to do with it (nothing was changed)."
    fi
  done

  if [ -z "$ref" ]; then
    if ref="$(latest_release)"; then :; else
      ref=main
      log "warning: no GitHub release found; using the main branch."
    fi
  fi
  commit="$(curl -fsSL -H 'Accept: application/vnd.github.sha' "https://api.github.com/repos/$REPO/commits/$ref" 2>/dev/null || true)"
  case "$commit" in *[!0-9a-f]*|"") commit=unknown ;; esac
  echo "source=https://github.com/$REPO"
  echo "ref=$ref"
  echo "commit=$commit"

  tmp="$(mktemp -d "${TMPDIR:-/tmp}/danji-apartment.XXXXXX")"
  trap 'rm -rf "$tmp"' EXIT INT TERM
  log "Downloading $REPO at $ref..."
  curl -fsSL --retry 2 --connect-timeout 20 -o "$tmp/src.tar.gz" "https://codeload.github.com/$REPO/tar.gz/$ref" \
    || die 5 "couldn't download https://codeload.github.com/$REPO/tar.gz/$ref (check the ref and the network)."
  mkdir "$tmp/x"
  tar -xzf "$tmp/src.tar.gz" -C "$tmp/x" || die 5 "the downloaded archive didn't unpack."
  src="$(find "$tmp/x" -mindepth 1 -maxdepth 1 -type d | head -n 1)"
  [ -n "$src" ] && [ -f "$src/LICENSE" ] || die 5 "the archive doesn't look like herdr-mod-danji (no LICENSE)."
  for m in $MODS; do
    [ -f "$src/mods/$m/mod.json" ] && [ -f "$src/mods/$m/main.js" ] || die 5 "the archive has no mods/$m; is $ref a Danji release?"
  done

  plan=""; replacing=0
  for m in $MODS; do
    dst="$HOME_DIR/mods/$m"
    if [ ! -e "$dst" ]; then echo "mod_$m=install"; plan="$plan $m"
    elif same_tree "$src/mods/$m" "$dst"; then echo "mod_$m=up-to-date"
    else echo "mod_$m=update"; plan="$plan $m"; replacing=1
    fi
  done
  if [ $dry = 1 ]; then
    echo "dry_run=yes"
    if [ $replacing = 1 ]; then echo "backup=$HOME_DIR/backups/danji-apartment-$STAMP (the folders it replaces go here)"; fi
    return 0
  fi

  mkdir -p "$HOME_DIR/mods" "$HOME_DIR/backups"
  # Staged beside the Herdr home's folders, so each swap is a rename on the same disk.
  stage="$(mktemp -d "$HOME_DIR/backups/.danji-apartment-stage.XXXXXX")"
  trap 'rm -rf "$tmp" "$stage"' EXIT INT TERM
  backup=""
  for m in $plan; do
    dst="$HOME_DIR/mods/$m"
    cp -R "$src/mods/$m" "$stage/$m"
    find "$stage/$m" \( -name .DS_Store -o -name __pycache__ -o -name '*.d.ts' -o -name jsconfig.json \) -prune -exec rm -rf {} +
    if [ -e "$dst" ]; then
      # Keep what the person made: the secretary's face edits and chosen base face, the editor's draft.
      for keep in sprites/face.json sprites/look.json .draft.json; do
        if [ -f "$dst/$keep" ]; then mkdir -p "$(dirname "$stage/$m/$keep")"; cp -p "$dst/$keep" "$stage/$m/$keep"; fi
      done
      [ -n "$backup" ] || backup="$(backup_dir)"
      mkdir -p "$backup/mods"
      mv "$dst" "$backup/mods/$m"
    fi
    mv "$stage/$m" "$dst"
  done
  rm -rf "$stage"

  sprites="$HOME_DIR/mods/assistant/sprites"
  if [ -f "$sprites/secretary.py" ] && { [ -f "$sprites/face.json" ] || [ -f "$sprites/look.json" ]; }; then
    if ! python_ok; then
      log "warning: python3 isn't available, so the secretary keeps the default face until you run: cd \"$sprites\" && python3 secretary.py"
    elif (cd "$sprites" && python3 secretary.py >/dev/null 2>&1); then
      echo "secretary_face=kept"
    else
      log "warning: redrawing the secretary's face failed; run: cd \"$sprites\" && python3 secretary.py"
    fi
  fi
  [ -n "$backup" ] && echo "backup=$backup"
  echo "installed=$HOME_DIR/mods (danji, assistant, face-editor)"
  run_checks || exit 7
}

# --- verify -------------------------------------------------------------------------------------

run_checks() {
  h="$(herdr_bin)" || { log "warning: herdr-app wasn't found, so the mods weren't checked."; return 0; }
  ok=0
  for m in $MODS; do
    [ "$(mod_kind "$m")" = danji ] || { echo "check_$m=missing"; ok=1; continue; }
    if out="$("$h" check "$HOME_DIR/mods/$m" 2>&1)"; then echo "check_$m=passed"
    else echo "check_$m=failed"; printf '%s\n' "$out" | tail -n 5 >&2; ok=1
    fi
  done
  return $ok
}

cmd_verify() {
  need_home
  failed=0
  run_checks || failed=1
  used="$(layouts_using danji | tr '\n' ' ' | sed 's/ $//')"
  echo "layouts_with_danji=${used:--}"
  sec="$(layouts_using assistant | tr '\n' ' ' | sed 's/ $//')"
  echo "layouts_with_secretary=${sec:--}"
  if [ -f "$HOME_DIR/layout.error" ]; then echo "layout_error=$(head -c 500 "$HOME_DIR/layout.error" | tr '\n' ' ')"; failed=1; fi
  if st="$(herdr_status)"; then
    echo "herdr_running=yes"
    echo "shown_layout=$(printf '%s\n' "$st" | sed -n 's/^ *"layout": *"\([^"]*\)".*/\1/p' | head -n 1)"
    if printf '%s\n' "$st" | grep -q '"errors": *\[\]'; then echo "window_errors=none"
    else echo "window_errors=see: herdr-app status"; failed=1
    fi
  else
    echo "herdr_running=no"
  fi
  [ $failed = 0 ] || exit 7
  [ -n "$used" ] || exit 8
}

# --- layouts ------------------------------------------------------------------------------------

layout_file() {
  case "$1" in ""|*/*|.*) die 2 "give a layout name, like danji-apartment (not a path)." ;; esac
  f="$HOME_DIR/layouts/$1.json"
  [ -f "$f" ] || die 1 "there's no layout $f."
  printf '%s\n' "$f"
}

cmd_layout() {
  name=""; from=main; sec=keep; dry=0
  while [ $# -gt 0 ]; do
    case "$1" in
      --from) [ $# -ge 2 ] || die 2 "--from needs a layout name."; from="$2"; shift 2 ;;
      --secretary) sec=on; shift ;;
      --no-secretary) sec=off; shift ;;
      --dry-run|-n) dry=1; shift ;;
      -*) die 2 "unknown option for layout: $1" ;;
      *) [ -z "$name" ] || die 2 "layout takes one layout name."; name="$1"; shift ;;
    esac
  done
  case "$name" in ""|*/*|.*) die 2 "give a layout name, like danji-apartment (not a path)." ;; esac
  case "$from" in ""|*/*|.*) die 2 "--from takes a layout name, like main." ;; esac
  need_home
  python_ok || die 3 "python3 is needed to edit the layout safely; edit it by hand as references/layouts.md shows."
  is_shipped_layout "$name" && die 1 "$name is one of Herdr's own layouts; Herdr would undo the change. Use a personal layout name."
  f="$HOME_DIR/layouts/$name.json"
  if [ -f "$f" ]; then
    base="$f"; new=0
  else
    base="$HOME_DIR/layouts/$from.json"
    [ -f "$base" ] || die 1 "there's no $base to start from (open Herdr once, or pass --from <layout>)."
    new=1
  fi
  out="$(mktemp "${TMPDIR:-/tmp}/danji-layout.XXXXXX")"
  set +e
  python3 -I - "$base" "$out" "$new" "$sec" <<'PY'
import difflib, json, sys
base, out, new, sec = sys.argv[1], sys.argv[2], sys.argv[3] == "1", sys.argv[4]
try:
    with open(base) as fh:
        root = json.load(fh)
except ValueError as e:
    print(f"error: {base} isn't valid JSON: {e}", file=sys.stderr)
    sys.exit(1)
before = json.dumps(root, indent=2, ensure_ascii=False)

def nodes(n):
    if isinstance(n, dict):
        yield n
        for key in ("children", "floating"):
            for c in n.get(key) or []:
                yield from nodes(c)

def mod_of(n):
    c = n.get("content")
    return c.get("mod") if isinstance(c, dict) else None

changes = []
if not any(mod_of(n) == "danji" for n in nodes(root)):
    spaces = None
    for n in nodes(root):
        c = n.get("content")
        if isinstance(c, dict) and (c.get("mod") == "spaces" or (c.get("mod") == "sheet-side" and (c.get("props") or {}).get("part") == "spaces")):
            spaces = n
            break
    if spaces is None:
        print("error: no block lists spaces in this layout (content mod 'spaces', or 'sheet-side' with part 'spaces'); add Danji by hand as references/layouts.md part B shows.", file=sys.stderr)
        sys.exit(9)
    spaces["content"] = {"mod": "danji"}
    spaces["size"] = {"weight": 2}
    spaces["min"] = 120
    changes.append(f"block {spaces.get('id', '?')} shows Danji")
if new:
    for n in nodes(root):
        if n.get("id") == "sidebar":
            n["size"] = {"px": 280}
            changes.append("sidebar is 280 px")
            break
    if "title" not in root:
        root = {"title": "Danji apartment", **root}
        changes.append("title Danji apartment")
    root.pop("cloned_from", None)

engine = lambda n: mod_of(n) == "assistant" and not (n.get("content") or {}).get("props")
has_engine = any(engine(f) for n in nodes(root) for f in n.get("floating") or [])
if sec == "on" and not has_engine:
    root.setdefault("floating", []).append({"id": "assistant", "content": {"mod": "assistant"}, "edge": "right", "align": "end", "peek": 58})
    changes.append("secretary engine added")
elif sec == "off" and has_engine:
    for n in nodes(root):
        if n.get("floating"):
            n["floating"] = [f for f in n["floating"] if not engine(f)]
            if not n["floating"]:
                del n["floating"]
    changes.append("secretary engine removed")

after = json.dumps(root, indent=2, ensure_ascii=False)
with open(out, "w") as fh:
    fh.write(after + "\n")
for c in changes:
    print(f"change={c}")
if not changes:
    print("change=none (it already shows Danji)")
    sys.exit(10)
sys.stdout.writelines(difflib.unified_diff(before.splitlines(True), after.splitlines(True), "before", "after", n=2))
print()
PY
  rc=$?
  set -e
  if [ $rc = 10 ]; then rm -f "$out"; echo "layout=$name"; return 0; fi
  [ $rc = 0 ] || { rm -f "$out"; exit $rc; }
  echo "layout=$name"
  if [ $new = 1 ]; then echo "created_from=$from"; fi
  if [ $dry = 1 ]; then rm -f "$out"; echo "dry_run=yes"; return 0; fi
  if [ $new = 0 ]; then
    b="$(backup_dir)"
    mkdir -p "$b/layouts"
    cp -p "$f" "$b/layouts/"
    echo "backup=$b/layouts/$name.json"
    echo "restore_with=cp \"$b/layouts/$name.json\" \"$f\""
  fi
  mkdir -p "$HOME_DIR/layouts"
  cat "$out" > "$f.tmp-danji" && mv "$f.tmp-danji" "$f"
  rm -f "$out"
  echo "written=$f"
}

cmd_layout_backup() {
  [ $# -eq 1 ] || die 2 "layout-backup takes one layout name."
  need_home
  f="$(layout_file "$1")"
  b="$(backup_dir)"
  mkdir -p "$b/layouts"
  cp -p "$f" "$b/layouts/"
  echo "backup=$b/layouts/$1.json"
  echo "restore_with=cp \"$b/layouts/$1.json\" \"$f\""
}

cmd_layout_remove() {
  [ $# -eq 1 ] || die 2 "layout-remove takes one layout name."
  need_home
  f="$(layout_file "$1")"
  is_shipped_layout "$1" && die 1 "$1 is one of Herdr's own layouts; leave it alone."
  [ "$(shown_layout || true)" = "$1" ] && die 1 "the window shows $1 right now; switch to another layout first (herdr-app do layout.switch --name main)."
  b="$(backup_dir)"
  mkdir -p "$b/layouts"
  mv "$f" "$b/layouts/"
  echo "moved=$b/layouts/$1.json"
}

# --- uninstall ----------------------------------------------------------------------------------

cmd_uninstall() {
  dry=0
  while [ $# -gt 0 ]; do
    case "$1" in
      --dry-run|-n) dry=1; shift ;;
      *) die 2 "unknown option for uninstall: $1" ;;
    esac
  done
  need_home
  busy="$(for m in $MODS; do layouts_using "$m"; done | sort -u | tr '\n' ' ' | sed 's/ $//')"
  if [ -n "$busy" ]; then
    echo "layouts_using_danji=$busy"
    die 6 "these layouts still use Danji: $busy. Take Danji out of them (or remove them) first, with the person's OK."
  fi
  todo=""
  for m in $MODS; do
    case "$(mod_kind "$m")" in
      danji) todo="$todo $m"; echo "mod_$m=remove" ;;
      other) echo "mod_$m=not-danji (left alone)" ;;
      absent) echo "mod_$m=absent" ;;
    esac
  done
  [ -n "$todo" ] || { echo "nothing_to_remove=yes"; return 0; }
  if [ $dry = 1 ]; then echo "dry_run=yes"; return 0; fi
  b="$(backup_dir)"
  mkdir -p "$b/mods"
  for m in $todo; do mv "$HOME_DIR/mods/$m" "$b/mods/$m"; done
  echo "moved_to=$b/mods"
  [ -d "$HOME_DIR/assistant" ] && echo "kept=$HOME_DIR/assistant (the secretary's home: memory, briefs, meetings)"
  [ -d "$HOME/.local/state/herdr-assistant" ] && echo "kept=$HOME/.local/state/herdr-assistant (the secretary's notes)"
  return 0
}

# --- main ---------------------------------------------------------------------------------------

[ $# -ge 1 ] || { usage; exit 2; }
cmd="$1"; shift
case "$cmd" in
  check) cmd_check ;;
  install|update) cmd_install "$@" ;;
  verify) cmd_verify ;;
  layout) cmd_layout "$@" ;;
  layout-backup) cmd_layout_backup "$@" ;;
  layout-remove) cmd_layout_remove "$@" ;;
  uninstall) cmd_uninstall "$@" ;;
  -h|--help|help) usage ;;
  *) usage; exit 2 ;;
esac
