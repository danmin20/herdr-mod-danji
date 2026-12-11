exec(open(os.path.join(P, "plan3.py")).read().split("do(\"layout.switch\"")[0])
TP = int(os.environ["TEST_PID"])
def front(pid):
    subprocess.run(["osascript", "-e", 'tell application "System Events" to set frontmost of (first process whose unix id is %d) to true' % pid])
def runf(name):
    front(TP); time.sleep(6); measure(name, settle=2)
do("layout.switch", {"name": "perf-danji"}); agents(0)
variant(False, False, True); runf("seoul a0 tree + one loop")
variant(False, False, True, flat=True); runf("seoul a0 FLAT picture + one loop")
variant(False, False, False, flat=True); runf("seoul a0 FLAT picture, no loop")
variant(False, False, True); runf("seoul a0 tree + one loop (repeat)")
variant(True, True, False)
agents(4); do("layout.switch", {"name": "perf-base"}); runf("base a4 (4 terminals, no danji)")
front(71979)
