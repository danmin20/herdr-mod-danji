exec(open(os.path.join(P, "plan3.py")).read().split("do(\"layout.switch\"")[0])
TP = int(os.environ["TEST_PID"])
def front(pid):
    subprocess.run(["osascript", "-e", 'tell application "System Events" to set frontmost of (first process whose unix id is %d) to true' % pid])
def runf(name):
    front(TP); time.sleep(6); measure(name, settle=2)
do("layout.switch", {"name": "perf-danji"}); do("danji.set-town-seoul"); do("danji.set-sky-day"); do("danji.set-season-summer")
for v, tag in [((True, False, False), "loops only, no cars"), ((False, False, False), "no animation")]:
    variant(*v)
    for n in [0, 4, 11, 32]:
        agents(n); runf("seoul day a%d %s" % (n, tag))
variant(True, True, False); agents(4); front(71979)
