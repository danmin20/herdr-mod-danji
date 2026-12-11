#!/bin/sh
# Makes the measuring home for the plans: a copy of a test home (FROM) at PERF_HOME, with two danji
# mods side by side so before and after are a layout switch apart (no reload in between):
#   mods/danji      the mod at BEFORE (default main)      layout perf-danji
#   mods/danjinext  the mod at AFTER  (default perf-002)  layout perf-next (same layout, other mod)
#   layout perf-base: the same layout with the default spaces list instead of danji (no danji at all).
# Both layouts carry the perfprobe mod (a 1 px block that records whether the window is presented).
# Usage: FROM=<test home with perf-danji, perf-base, perfprobe> PERF_HOME=<new home> sh setup.sh
# The repo is the one this script is in. Run it with the test Herdr for PERF_HOME not running.
set -e
REPO=$(cd "$(dirname "$0")/../../.." && pwd)
: "${FROM:?FROM: the test home to copy}"; : "${PERF_HOME:?PERF_HOME: where to make the measuring home}"
BEFORE=${BEFORE:-main}; AFTER=${AFTER:-perf-002}
[ -e "$PERF_HOME" ] && { echo "$PERF_HOME exists; remove it or pick another" >&2; exit 1; }
rsync -a --exclude herdr-app.sock "$FROM"/ "$PERF_HOME"/
put() { # put <ref> <mod name>
  rm -rf "$PERF_HOME/mods/$2"; mkdir -p "$PERF_HOME/mods/$2"
  git -C "$REPO" archive "$1" mods/danji | tar -x -C "$PERF_HOME/mods/$2" --strip-components 2
  printf '// The mod'"'"'s folder name. Every path to its own files is built from it.\nexport const MOD = "%s";\n' "$2" > "$PERF_HOME/mods/$2/mod-name.js"
  sed -i '' "s/\"danji\./\"$2./g" "$PERF_HOME/mods/$2/mod.json"
  echo "$2 <- $1 ($(git -C "$REPO" rev-parse --short "$1"))"
}
put "$BEFORE" danji
put "$AFTER" danjinext
python3 - "$PERF_HOME" <<'EOF'
import json, sys
H = sys.argv[1]
L = json.load(open(H + "/layouts/perf-danji.json"))
s = json.dumps(L).replace('"mod": "danji"', '"mod": "danjinext"')
N = json.loads(s); N["id"] = N["title"] = "perf-next"
json.dump(N, open(H + "/layouts/perf-next.json", "w"), indent=1)
for name in ["perf-danji", "perf-next", "perf-base"]:
    assert "perfprobe" in open("%s/layouts/%s.json" % (H, name)).read(), name
print("layouts: perf-danji (danji), perf-next (danjinext), perf-base")
EOF
echo "Start it:  HERDR_APP_HOME=$PERF_HOME HC_SESSION=danjiperf3 /Applications/Herdr.app/Contents/MacOS/Herdr &"
