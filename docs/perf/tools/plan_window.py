# Plan B: the window's state. Before (perf-danji), after (perf-next) and base (perf-base), Seoul and
# Paris by day, 4 residents, 3 repeats each, in four window states:
#   front      the test window in front and focused                      (expect visible 1, active 1)
#   unfocused  in view but another app focused: put the test window on the left half of the screen
#              and another app's window (a Terminal, say) on the right half, not overlapping it, and
#              click into that other window                               (expect visible 1, active 0)
#   hidden     the app hidden (app.hide; the plan does it)               (expect visible 0)
#   minimized  the window minimized (window.minimize; the plan does it)  (expect visible 0)
# The plan stops and asks (press Enter) whenever a state needs your hands. Rows whose probe numbers
# don't match the expected state should be dropped. About 3 versions x 2 towns x 4 states x 3 x 38 s
# = 30 min plus the pauses.
# Run: PERF_HOME=<home from setup.sh> HC_SESSION=danjiperf3 python3 measure.py plan_window.py
VERSIONS = [("before", "perf-danji", "danji"), ("after", "perf-next", "danjinext"), ("base", "perf-base", None)]
towns = os.environ.get("TOWNS", "seoul,paris").split(",")
repeats = int(os.environ.get("REPEATS", 3))

def ask(text):
    input("\n>>> %s\n    then press Enter: " % text)

def show(layout, mod, town):
    do("layout.switch", {"name": layout})
    if mod:
        do("%s.set-town-%s" % (mod, town)); do("%s.set-sky-day" % mod); do("%s.set-season-summer" % mod)

def run_state(state):
    for town in towns:
        for rep in range(repeats):
            for tag, layout, mod in VERSIONS:
                if tag == "base" and town != towns[0]: continue  # base has no town
                if state in ("hidden", "minimized"):
                    # Switch while it can draw, then put it away again.
                    restore(state); show(layout, mod, town); time.sleep(3); put_away(state)
                else:
                    show(layout, mod, town)
                measure("%s %s %s a4" % (state, tag, town), state=state, version=tag, town=town if mod else None,
                        residents=4, rep=rep + 1)

def put_away(state):
    if state == "hidden": do("app.hide")
    elif state == "minimized": do("window.minimize")
    time.sleep(2)

def restore(state):
    if state == "hidden": do("app.show_all"); time.sleep(2)
    elif state == "minimized": ask("Click the test Herdr's icon in the Dock (or its minimized window) to bring it back")

agents(4)
ask("Bring the test Herdr window to the front, full size, and leave it focused")
run_state("front")
ask("Unfocused: test window on the left half, another app's window on the right half (not covering it); click into the other app")
run_state("unfocused")
ask("Bring the test window back to the front (it will be hidden by the plan next)")
run_state("hidden")
do("app.show_all")
ask("Make sure the test window is back and in front (it will be minimized by the plan next)")
run_state("minimized")
ask("Bring the test window back")
agents(0)
