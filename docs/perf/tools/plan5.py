exec(open(os.path.join(P, "plan3.py")).read().split("do(\"layout.switch\"")[0])
TP = int(os.environ["TEST_PID"])
def front(pid):
    subprocess.run(["osascript", "-e", 'tell application "System Events" to set frontmost of (first process whose unix id is %d) to true' % pid])
def runf(name):
    front(TP); time.sleep(6); r0 = renders(); r = measure(name, settle=2); r1 = renders()
    print("   renders/s", None if r0 is None or r1 is None else round((r1 - r0) / WINDOW, 2), flush=True)
do("layout.switch", {"name": "perf-base"}); agents(4); runf("base a4")
do("layout.switch", {"name": "perf-danji"})
for town, sky in [("seoul", "day"), ("paris", "day"), ("seoul", "night")]:
    do("danji.set-town-" + town); do("danji.set-sky-" + sky); do("danji.set-season-summer")
    vs = [(True, True, False), (False, True, False), (False, False, False), (False, False, True)] if sky == "day" else [(True, True, False), (False, False, False)]
    for v in vs:
        variant(*v); runf("%s %s a4 loops=%s trans=%s oneLoop=%s" % (town, sky, *v))
variant(True, True, False); do("danji.set-sky-day"); runf("seoul day a4 all-on (repeat)")
front(71979)
