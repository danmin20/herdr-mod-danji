#!/usr/bin/env python3
"""Measures the separate Herdr instance (HERDR_APP_HOME=home, HC_SESSION=danjiperf) under conditions.
CPU: ps cputime delta over WINDOW seconds for the app and its cores; RSS of the app."""
import json, os, subprocess, sys, time
P = os.path.dirname(os.path.abspath(__file__))
ENV = dict(os.environ, HERDR_APP_HOME=os.path.join(P, "home"), HC_SESSION="danjiperf")
WINDOW = float(os.environ.get("WINDOW", 30))
STATES = ["working", "blocked", "done", "idle"]

def sh(*a):
    return subprocess.run(a, capture_output=True, text=True, env=ENV).stdout

def do(cmd, args=None):
    return sh("herdr-app", "do", cmd, *( [json.dumps(args)] if args is not None else []))

def app_pid():
    out = sh("pgrep", "-f", "Herdr.app/Contents/MacOS/Herdr")
    pids = [int(x) for x in out.split()]
    return [p for p in pids if p == int(os.environ["TEST_PID"])][0]

def cores():
    out = subprocess.run(["ps", "-axo", "pid=,ppid=,command="], capture_output=True, text=True).stdout
    tp = int(os.environ["TEST_PID"]); res = []
    for l in out.splitlines():
        f = l.split(None, 2)
        if len(f) == 3 and "herdr-core" in f[2] and (int(f[1]) == tp or f[0] == os.environ.get("CORE_PID")):
            res.append(int(f[0]))
    return res

def cpu(pid):
    o = subprocess.run(["ps", "-o", "time=", "-p", str(pid)], capture_output=True, text=True).stdout.strip()
    if not o: return None
    s = 0.0
    for part in o.split(":"): s = s * 60 + float(part)
    return s

def rss(pid):
    o = subprocess.run(["ps", "-o", "rss=", "-p", str(pid)], capture_output=True, text=True).stdout.strip()
    return int(o) // 1024 if o else None

def agents(n):
    ts = json.loads(sh("hc", "ls") or '{"terminals":[]}').get("terminals", [])
    for t in ts: sh("hc", "kill", t["address"])
    time.sleep(1)
    for t in json.loads(sh("hc", "ls", "--all") or '{"terminals":[]}').get("terminals", []): sh("hc", "rm", t["address"])
    if n == 0: return
    for i in range(n):
        argv = [os.path.join(P, "fake-agent.sh"), STATES[i % 4]]
        if not json.loads(sh("herdr-app", "ls") or '{"spaces":[]}').get("spaces"):
            do("space.new", {"name": "perf", "folder": P, "argv": argv})
        else:
            do("tab.new", {"argv": argv, "focus": False})
    time.sleep(2)
    got = len(json.loads(sh("hc", "ls") or '{"terminals":[]}').get("terminals", []))
    assert got == n, "wanted %d agents, have %d" % (n, got)

def probe():
    try:
        d = json.load(open(os.path.join(P, "home", "data", "perfprobe", "store.json")))
        return json.loads(d["probe"])
    except Exception: return None

def measure(name, settle=8):
    time.sleep(settle)
    tp = int(os.environ["TEST_PID"]); procs = [tp] + cores()
    pa = probe(); a = {p: cpu(p) for p in procs}; t0 = time.time()
    time.sleep(WINDOW)
    b = {p: cpu(p) for p in procs}; dt = time.time() - t0; pb = probe()
    app = round((b[tp] - a[tp]) / dt * 100, 2)
    core = round(sum((b[p] - a[p]) for p in procs[1:] if a[p] is not None and b[p] is not None) / dt * 100, 2)
    r = {"name": name, "app_cpu": app, "core_cpu": core, "rss_mb": rss(tp), "sec": round(dt, 1),
         "visible": round((pb["vis"] - pa["vis"]) / max(1, pb["n"] - pa["n"]), 2) if pa and pb else None,
         "active": round((pb["act"] - pa["act"]) / max(1, pb["n"] - pa["n"]), 2) if pa and pb else None}
    print(json.dumps(r), flush=True)
    with open(os.path.join(P, "results.jsonl"), "a") as f: f.write(json.dumps(r) + "\n")
    return r

if __name__ == "__main__":
    exec(open(sys.argv[1]).read())
