#!/bin/sh
# Builds dist/danji-apartment.zip from skill/danji-apartment, for skill directories that take a ZIP
# with SKILL.md at its root. The skill folder in this repository stays the only source: change it
# here, then build again. The ZIP also carries the repository's LICENSE and NOTICE.
#
#   sh skill/package.sh            check SKILL.md's frontmatter and build dist/danji-apartment.zip
#   sh skill/package.sh --check    only check the frontmatter
#
# Checks follow https://agentskills.io/specification: name (1-64 characters of a-z, 0-9 and single
# hyphens, matching the folder), description (1-1024 characters), compatibility (at most 500) and
# metadata (string values). `skills-ref validate skill/danji-apartment` is the reference validator.
set -eu

here="$(cd "$(dirname "$0")" && pwd)"
root="$(dirname "$here")"
name="danji-apartment"
skill="$here/$name"
out="$root/dist/$name.zip"
MAX_BYTES=$((50 * 1024 * 1024))

fail() { printf 'error: %s\n' "$*" >&2; exit 1; }

# --- frontmatter --------------------------------------------------------------------------------

[ -f "$skill/SKILL.md" ] || fail "no $skill/SKILL.md"
[ "$(head -n 1 "$skill/SKILL.md")" = "---" ] || fail "SKILL.md must start with a --- line (YAML frontmatter)."
front="$(awk 'NR == 1 { next } /^---$/ { exit } { print }' "$skill/SKILL.md")"
[ "$(awk 'NR > 1 && /^---$/ { n++ } END { print n + 0 }' "$skill/SKILL.md")" -ge 1 ] || fail "SKILL.md's frontmatter has no closing --- line."

field() { printf '%s\n' "$front" | sed -n "s/^$1: *//p" | head -n 1; }

n="$(field name)"
[ -n "$n" ] || fail "frontmatter: name is required."
printf '%s' "$n" | grep -Eq '^[a-z0-9]+(-[a-z0-9]+)*$' || fail "frontmatter: name '$n' may use only a-z, 0-9 and single hyphens, not at either end."
[ ${#n} -le 64 ] || fail "frontmatter: name is longer than 64 characters."
[ "$n" = "$(basename "$skill")" ] || fail "frontmatter: name '$n' must match the folder name '$(basename "$skill")'."

d="$(field description)"
[ -n "$d" ] || fail "frontmatter: description is required (on one line)."
dl="$(printf '%s' "$d" | wc -m | tr -d ' ')"
[ "$dl" -le 1024 ] || fail "frontmatter: description has $dl characters (at most 1024)."

c="$(field compatibility)"
if [ -n "$c" ]; then
  cl="$(printf '%s' "$c" | wc -m | tr -d ' ')"
  [ "$cl" -le 500 ] || fail "frontmatter: compatibility has $cl characters (at most 500)."
fi

# Only the fields the specification defines, and metadata values quoted or plain strings.
printf '%s\n' "$front" | grep -E '^[A-Za-z]' | sed 's/:.*//' | while read -r k; do
  case "$k" in name|description|license|compatibility|metadata|allowed-tools) ;; *) fail "frontmatter: unknown field '$k'." ;; esac
done
printf '%s\n' "$front" | awk '/^metadata:/ { m = 1; next } /^[^ ]/ { m = 0 } m && NF' | while read -r line; do
  printf '%s' "$line" | grep -Eq '^[A-Za-z0-9_.-]+: *("[^"]*"|[^"].*)$' || fail "frontmatter: metadata line '$line' isn't 'key: value'."
done
lines="$(wc -l < "$skill/SKILL.md" | tr -d ' ')"
[ "$lines" -le 500 ] || printf 'warning: SKILL.md has %s lines; the specification suggests under 500.\n' "$lines" >&2
echo "frontmatter ok: name=$n, description $dl characters, SKILL.md $lines lines"

[ "${1:-}" = "--check" ] && exit 0

# --- package ------------------------------------------------------------------------------------

command -v zip >/dev/null || fail "zip is needed."
stage="$(mktemp -d "${TMPDIR:-/tmp}/$name-package.XXXXXX")"
trap 'rm -rf "$stage"' EXIT INT TERM
mkdir "$stage/$name"
cp -R "$skill/." "$stage/$name/"
cp "$root/LICENSE" "$root/NOTICE" "$stage/$name/"
find "$stage/$name" \( -name .DS_Store -o -name '__pycache__' -o -name '*.pyc' -o -name '.*.swp' \) -prune -exec rm -rf {} +
find "$stage/$name" -type d -exec chmod 755 {} +
find "$stage/$name" -type f -exec chmod 644 {} +
find "$stage/$name/scripts" -type f -name '*.sh' -exec chmod 755 {} +

mkdir -p "$(dirname "$out")"
rm -f "$out"
# Entries are listed from inside the skill folder, so SKILL.md sits at the ZIP's root.
(cd "$stage/$name" && find . -type f | sed 's|^\./||' | LC_ALL=C sort | zip -X -q "$out" -@)

bytes="$(wc -c < "$out" | tr -d ' ')"
[ "$bytes" -le "$MAX_BYTES" ] || fail "$out is $bytes bytes (more than 50 MB)."
unzip -Z1 "$out" | grep -qx SKILL.md || fail "SKILL.md isn't at the ZIP's root."
echo "built $out ($bytes bytes)"
unzip -Z1 "$out" | sed 's/^/  /'
if command -v shasum >/dev/null; then echo "sha256 $(shasum -a 256 "$out" | cut -d' ' -f1)"; fi
