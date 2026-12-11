#!/usr/bin/env python3
"""summary.py [results.jsonl]: medians of the CPU plans' rows, dropping rows that weren't measured
in the state they claim (plan A and plan B "front": visible and active 1; "unfocused": visible 1,
active 0; "hidden"/"minimized": visible 0). Rows without probe numbers are kept and marked '?'."""
import json, os, statistics, sys
from collections import defaultdict
P = os.path.dirname(os.path.abspath(__file__))
rows = [json.loads(l) for l in open(sys.argv[1] if len(sys.argv) > 1 else os.path.join(P, "results.jsonl")) if l.strip()]
WANT = {None: (1, 1), "front": (1, 1), "unfocused": (1, 0), "hidden": (0, None), "minimized": (0, None)}
groups, dropped = defaultdict(list), 0
for r in rows:
    if r.get("name") == "memory" or "app_cpu" not in r: continue
    vis, act = WANT.get(r.get("state"), (1, 1))
    ok = r.get("visible") is None or ((r["visible"] >= 0.95 if vis else r["visible"] <= 0.05)
                                      and (act is None or (r["active"] >= 0.95 if act else r["active"] <= 0.05)))
    if not ok: dropped += 1; continue
    key = (r.get("state") or "front", r.get("town") or "-", r.get("sky") or "-", r.get("residents"), r.get("version"))
    groups[key].append(r)
print("%-10s %-9s %-7s %4s %-7s %4s %9s %9s %8s" % ("state", "town", "sky", "res", "version", "n", "cpu med", "cpu min", "rss med"))
for key in sorted(groups, key=lambda k: tuple(str(x) for x in k)):
    g = groups[key]; c = [x["app_cpu"] for x in g]
    print("%-10s %-9s %-7s %4s %-7s %4d %8.1f%% %8.1f%% %6s MB" % (*[str(x) for x in key], len(g), statistics.median(c), min(c),
          statistics.median([x["rss_mb"] for x in g if x.get("rss_mb")] or [0])))
print("dropped (not in the state they claim): %d" % dropped)
mem = [r for r in rows if r.get("name") == "memory"]
for v in sorted({r["version"] for r in mem}):
    m = [r for r in mem if r["version"] == v]
    cyc = [r["rss_mb"] for r in m if r["phase"] == "cycle"]; still = [r["rss_mb"] for r in m if r["phase"] == "still"]
    if cyc:
        third = max(1, len(cyc) // 3)
        print("memory %s: start %s MB; cycling first third max %d, last third max %d; still first %s, last %s MB"
              % (v, m[0]["rss_mb"], max(cyc[:third]), max(cyc[-third:]), still[0] if still else "-", still[-1] if still else "-"))
