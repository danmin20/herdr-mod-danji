# Plan C: memory. The app's RSS every 10 s for about 20 minutes per version while danji cycles
# through every town, sky and season, then 5 minutes standing still on Seoul by day. A cache levels
# off once every arrangement has been seen (the first cycle); a leak keeps climbing cycle after cycle
# and doesn't come back down while standing still.
# One cycle is 14 towns x 3 skies (a 10 s step each, about 7 min), seasons taking turns per cycle, so
# 20 minutes is about three cycles. The window may be in front or not, but must stay visible (not
# hidden, not minimized): a hidden window doesn't render, so nothing would be exercised. 4 residents.
# Run: PERF_HOME=<home from setup.sh> HC_SESSION=danjiperf3 python3 measure.py plan_memory.py
# Optional: VERSIONS=after (default "before,after"), MINUTES=20, STEP=10.
ALL = {"before": ("perf-danji", "danji"), "after": ("perf-next", "danjinext")}
versions = os.environ.get("VERSIONS", "before,after").split(",")
minutes = float(os.environ.get("MINUTES", 20)); step = float(os.environ.get("STEP", 10))
TOWNS = ["seoul", "koreancountry", "jeju", "tokyo", "sapporo", "countryside", "hongkong", "lasvegas", "newyork",
         "london", "paris", "prague", "santorini", "reykjavik"]
SEASONS = ["spring", "summer", "autumn", "winter"]

def sample(tag, phase, k, what):
    r = {"name": "memory", "version": tag, "phase": phase, "step": k, "what": what, "rss_mb": rss(TP),
         "app_cpu_total_s": cpu(TP), "at": time.strftime("%H:%M:%S")}
    print(json.dumps(r), flush=True)
    with open(OUT, "a") as f: f.write(json.dumps(r) + "\n")

agents(4)
for tag in versions:
    layout, mod = ALL[tag]
    do("layout.switch", {"name": layout}); time.sleep(5)
    sample(tag, "start", 0, "")
    end = time.time() + minutes * 60; k = 0
    while time.time() < end:
        town = TOWNS[k % len(TOWNS)]; sky = ["day", "sunset", "night"][(k // len(TOWNS)) % 3]
        season = SEASONS[(k // (len(TOWNS) * 3)) % 4]
        do("%s.set-town-%s" % (mod, town)); do("%s.set-sky-%s" % (mod, sky)); do("%s.set-season-%s" % (mod, season))
        time.sleep(step); k += 1
        sample(tag, "cycle", k, "%s %s %s" % (town, sky, season))
    do("%s.set-town-seoul" % mod); do("%s.set-sky-day" % mod); do("%s.set-season-summer" % mod)
    for i in range(30):
        time.sleep(10); sample(tag, "still", i + 1, "seoul day summer")
agents(0)
