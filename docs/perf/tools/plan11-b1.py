# Plan 11: old cars (one `transition` per lap, 60 fps while a car runs) vs b1 (cars and snow on the
# shared `loop` clock, PERF.moveLoop). Seoul and Paris by day, summer, 0 and 4 residents.
#
# Run from the scratch folder that holds measure.py and home/ (the separate test instance):
#   cp ~/herdr-mod-danji-perf/docs/perf/tools/plan11-b1.py .
#   TEST_PID=<test Herdr pid> WINDOW=30 [FRONT=1] [BACK_PID=<pid to refocus after>] \
#     python3 measure.py plan11-b1.py
# The test window must be visible and focused the whole time (check "visible"/"active" = 1.0 in
# each result line). FRONT=1 brings it forward before each measurement with osascript; BACK_PID
# brings that process forward at the end.
#
# Each pair is measured twice in the order old, b1, old, b1, because whether a car happens to be on
# the road during a 30 s window moves the old figure by about 10 points.
import re, shutil, subprocess
W = os.path.expanduser("~/herdr-mod-danji-perf/mods/danji")
DST = os.path.join(P, "home", "mods", "danji")
STORE = os.path.join(P, "home", "data", "danji", "store.json")
TP = int(os.environ["TEST_PID"])

def variant(move_loop):
    # A clean copy of the worktree's mod, everything on, cars and snow either way.
    shutil.copytree(W, DST, dirs_exist_ok=True, ignore=shutil.ignore_patterns("gpui-kit.d.ts", "jsconfig.json"))
    f = os.path.join(DST, "perf.js"); s = open(f).read()
    s, n = re.subn(r"export const PERF = \{[^}]*\};",
                   "export const PERF = { loops: true, transitions: true, oneLoop: false, oneProp: 'opacity', flat: false, moveLoop: %s };" % str(move_loop).lower(), s)
    assert n == 1, "PERF not found in perf.js"
    open(f, "w").write(s)

def front(pid):
    subprocess.run(["osascript", "-e", 'tell application "System Events" to set frontmost of (first process whose unix id is %d) to true' % pid])

def renders():
    try: return int(json.load(open(STORE)).get("perf.renders", "0"))
    except Exception: return None

def run(name):
    if os.environ.get("FRONT") == "1": front(TP)
    time.sleep(6)  # reload, and b1's clock reading (a few frames)
    r0 = renders(); measure(name, settle=4); r1 = renders()
    print("   renders/s", None if r0 is None or r1 is None else round((r1 - r0) / WINDOW, 2), flush=True)

do("layout.switch", {"name": "perf-danji"})
for n in [0, 4]:
    agents(n)
    for town in ["seoul", "paris"]:
        do("danji.set-town-" + town); do("danji.set-sky-day"); do("danji.set-season-summer")
        for rep in [1, 2]:
            for move_loop in [False, True]:
                variant(move_loop)
                run("%s day a%d %s #%d" % (town, n, "b1-loop-cars" if move_loop else "old-transition-cars", rep))
variant(True)
if os.environ.get("BACK_PID"): front(int(os.environ["BACK_PID"]))
