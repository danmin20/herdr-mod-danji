# TASK-HERDR-PERF-002: measuring plans (CPU, window states, memory)

Ready to run on a separate test Herdr. Nothing here touches the live app (default home) or its
herdr-core. The scripts are in `docs/perf/tools/`; every plan runs through `measure.py`
(`python3 measure.py <plan>.py`), which appends one JSON line per measurement to `results.jsonl`
(or `$OUT`), and `summary.py` prints the medians.

## 0. Set up once

1. Make the measuring home (two danji copies side by side, so before and after are a layout switch
   apart, no reload between them):

   ```sh
   cd ~/herdr-mod-danji-perf2/docs/perf/tools
   FROM=/private/tmp/claude-501/s/560273367849/scratchpad/herdr-perf2/home \
   PERF_HOME=$HOME/herdr-perf-measure sh setup.sh          # BEFORE=main AFTER=perf-002 by default
   ```

   `FROM` must be a test home that has the `perf-danji` and `perf-base` layouts and the `perfprobe`
   mod (the perf2 scratch home above has them; so does the perf-001 one). Layouts afterwards:
   `perf-danji` (main), `perf-next` (perf-002, mod `danjinext`), `perf-base` (no danji).
2. Start it (zoom 1.1 and the 280 px sidebar come from the copied home):

   ```sh
   HERDR_APP_HOME=$HOME/herdr-perf-measure HC_SESSION=danjiperf3 /Applications/Herdr.app/Contents/MacOS/Herdr &
   ```
3. Every plan below is run with the same two variables:
   `export PERF_HOME=$HOME/herdr-perf-measure HC_SESSION=danjiperf3`.
   `measure.py` finds the test app's pid itself (by its `HERDR_APP_HOME`); `TEST_PID` overrides.
   Stand-in residents are `fake-agent.sh` (an OSC 7501 status and nothing else); `agents(n)` makes
   exactly n, creating the space first when there is none, and asserts the count.

Close other heavy apps, keep the machine on power, and don't use it during a run.

## A. CPU before vs after, window in front (`plan_cpu.py`)

Seoul, Paris, Jeju (summer) and Sapporo (winter, snowing) × day, sunset, night × residents 0, 4,
11, 32 × 3 repeats × {before, after}, the two versions alternating per condition; then base Herdr
(no danji) for each resident count, 3 repeats. 30 s per measurement after 8 s settling.

```sh
python3 measure.py plan_cpu.py          # about 3 h 15 min
# shorter: RESIDENTS=0,4 REPEATS=2 WINDOW=20 python3 measure.py plan_cpu.py   (about 1 h)
python3 summary.py
```

Bring the test window to the front before starting and leave it alone. Rows where perfprobe saw
the window not presented or not focused are dropped by `summary.py`.

## B. Window states (`plan_window.py`)

Before, after and base; Seoul and Paris by day; 4 residents; 3 repeats; four states: in front and
focused; **visible but unfocused**; hidden (`app.hide`); minimized (`window.minimize`). The plan
pauses with a prompt whenever a state needs your hands.

Visible but unfocused, set up like this: drag the test Herdr window to the left half of the screen
(the sidebar and the building fully in view), put another app's window (Terminal, for example) on
the right half so the two don't overlap, then click into that other window. perfprobe should then
report visible 1, active 0 (summary.py keeps only those rows).

```sh
python3 measure.py plan_window.py       # about 35 min plus the pauses
python3 summary.py
```

## C. Memory: cache or leak (`plan_memory.py`)

RSS every 10 s for 20 minutes per version while danji cycles through every town × sky (a step every
10 s, seasons taking turns per cycle, so about three full cycles), then 5 minutes still on Seoul by
day; 4 residents. A cache levels off after the first cycle (every arrangement seen); a leak keeps
climbing cycle after cycle and stays up while still. perf-002 keeps per-arrangement plans (at most
6 per list length) and danji already caches pixel-art runs, so a rise in the first cycle and a flat
line after it is the expected cache.

Run each version on a freshly started app, so one version's memory doesn't sit under the other's:

```sh
VERSIONS=before python3 measure.py plan_memory.py      # 25 min
# quit the test app (HERDR_APP_HOME=... herdr-app do app.quit), start it again, then:
VERSIONS=after python3 measure.py plan_memory.py       # 25 min
python3 summary.py                                      # prints the memory lines at the end
```

The window must stay visible (in front or not) for this plan; a hidden window doesn't render.

## After

Quit the test app with `HERDR_APP_HOME=$HOME/herdr-perf-measure herdr-app do app.quit` and its core
with `HC_SESSION=danjiperf3 hc server stop`.
