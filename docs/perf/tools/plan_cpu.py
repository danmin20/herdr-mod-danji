# Plan A: CPU before (main, layout perf-danji) vs after (perf-002, layout perf-next), window in front.
# Run: PERF_HOME=<home from setup.sh> HC_SESSION=danjiperf3 python3 measure.py plan_cpu.py
# Bring the test window to the front and leave it there (don't touch anything) for the whole run;
# rows with active < 1 or visible < 1 were not in front and should be dropped (summary.py does).
# For each condition the two versions alternate (A B, A B, A B), so drift hits both alike.
# Size: 4 towns x 3 skies x 4 resident counts x 3 repeats x 2 versions = 288 rows; at WINDOW=30 and
# 8 s settle about 3 h. Narrow it with TOWNS, SKIES, RESIDENTS, REPEATS (comma lists / a number),
# e.g. RESIDENTS=0,4 REPEATS=2 WINDOW=20 is about 1 h.
VERSIONS = [("before", "perf-danji", "danji"), ("after", "perf-next", "danjinext")]
CASES = {  # town: season
    "seoul": "summer", "paris": "summer", "jeju": "summer", "sapporo": "winter",  # Sapporo in winter: snowing
}
towns = os.environ.get("TOWNS", ",".join(CASES)).split(",")
skies = os.environ.get("SKIES", "day,sunset,night").split(",")
residents = [int(x) for x in os.environ.get("RESIDENTS", "0,4,11,32").split(",")]
repeats = int(os.environ.get("REPEATS", 3))

def show(layout, mod, town, sky):
    do("layout.switch", {"name": layout})
    do("%s.set-town-%s" % (mod, town)); do("%s.set-sky-%s" % (mod, sky)); do("%s.set-season-%s" % (mod, CASES[town]))
    # Empty floors folded (the default), so every count shows the same floors in both versions.

for n in residents:
    agents(n)
    for town in towns:
        for sky in skies:
            for rep in range(repeats):
                for tag, layout, mod in VERSIONS:
                    show(layout, mod, town, sky)
                    measure("%s %s %s a%d" % (tag, town, sky, n), version=tag, town=town, sky=sky,
                            season=CASES[town], residents=n, rep=rep + 1)
# Base Herdr with no danji, same terminals, for scale.
for n in residents:
    agents(n)
    do("layout.switch", {"name": "perf-base"})
    for rep in range(repeats):
        measure("base a%d" % n, version="base", residents=n, rep=rep + 1)
agents(0)
