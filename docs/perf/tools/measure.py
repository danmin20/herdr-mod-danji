#!/usr/bin/env python3
"""Measuring kit for a separate Herdr test instance. Plans (plan_*.py) are exec'd with this file's
names in scope: `python3 measure.py plan_cpu.py`.

Environment:
  PERF_HOME   the test instance's HERDR_APP_HOME (default: <this folder>/home)
  HC_SESSION  its herdr-core session (default: danjiperf)
  TEST_PID    the test Herdr's pid (default: the Herdr process whose HERDR_APP_HOME is PERF_HOME)
  WINDOW      seconds per measurement (default 30)
  OUT         results file (default: <this folder>/results.jsonl)

CPU is the `ps` cputime delta of the test app (and its herdr-core) over WINDOW seconds, in percent of
one core. RSS is the app's. visible/active: the share of seconds the perfprobe mod saw the window
presented / focused during the measurement (needs perfprobe in the layout; None without it)."""
import json, os, subprocess, sys, time
P = os.path.dirname(os.path.abspath(__file__))
HOME = os.environ.get("PERF_HOME", os.path.join(P, "home"))
SESSION = os.environ.get("HC_SESSION", "danjiperf")
ENV = dict(os.environ, HERDR_APP_HOME=HOME, HC_SESSION=SESSION)
WINDOW = float(os.environ.get("WINDOW", 30))
OUT = os.environ.get("OUT", os.path.join(P, "results.jsonl"))
STATES = ["working", "blocked", "done", "idle"]

def sh(*a):
    return subprocess.run(a, capture_output=True, text=True, env=ENV).stdout

def do(cmd, args=None):
    return sh("herdr-app", "do", cmd, *([json.dumps(args)] if args is not None else []))

def test_pid():
    if os.environ.get("TEST_PID"): return int(os.environ["TEST_PID"])
    for pid in sh("pgrep", "-f", "Herdr.app/Contents/MacOS/Herdr").split():
        env = subprocess.run(["ps", "eww", "-p", pid], capture_output=True, text=True).stdout
        if "HERDR_APP_HOME=" + HOME in env: return int(pid)
    raise SystemExit("no test Herdr running with HERDR_APP_HOME=" + HOME)

TP = test_pid()

def cores():
    out = subprocess.run(["ps", "-axo", "pid=,ppid=,command="], capture_output=True, text=True).stdout
    res = []
    for l in out.splitlines():
        f = l.split(None, 2)
        if len(f) == 3 and "herdr-core" in f[2] and (int(f[1]) == TP or f[0] == os.environ.get("CORE_PID")):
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
    """Exactly n stand-in agents (fake-agent.sh), states in turn working, blocked, done, idle."""
    ts = json.loads(sh("hc", "ls") or '{"terminals":[]}').get("terminals", [])
    for t in ts: sh("hc", "kill", t["address"])
    time.sleep(1)
    for t in json.loads(sh("hc", "ls", "--all") or '{"terminals":[]}').get("terminals", []): sh("hc", "rm", t["address"])
    for i in range(n):
        argv = [os.path.join(P, "fake-agent.sh"), STATES[i % 4]]
        # tab.new fails quietly with no space, so the first agent makes one.
        if not json.loads(sh("herdr-app", "ls") or '{"spaces":[]}').get("spaces"):
            do("space.new", {"name": "perf", "folder": P, "argv": argv})
        else:
            do("tab.new", {"argv": argv, "focus": False})
    time.sleep(2)
    got = len(json.loads(sh("hc", "ls") or '{"terminals":[]}').get("terminals", []))
    assert got == n, "wanted %d agents, have %d" % (n, got)

def probe():
    try:
        d = json.load(open(os.path.join(HOME, "data", "perfprobe", "store.json")))
        return json.loads(d["probe"])
    except Exception: return None

def measure(name, settle=8, **extra):
    time.sleep(settle)
    procs = [TP] + cores()
    pa = probe(); a = {p: cpu(p) for p in procs}; t0 = time.time()
    time.sleep(WINDOW)
    b = {p: cpu(p) for p in procs}; dt = time.time() - t0; pb = probe()
    app = round((b[TP] - a[TP]) / dt * 100, 2)
    core = round(sum((b[p] - a[p]) for p in procs[1:] if a[p] is not None and b[p] is not None) / dt * 100, 2)
    r = {"name": name, **extra, "app_cpu": app, "core_cpu": core, "rss_mb": rss(TP), "sec": round(dt, 1),
         "visible": round((pb["vis"] - pa["vis"]) / max(1, pb["n"] - pa["n"]), 2) if pa and pb else None,
         "active": round((pb["act"] - pa["act"]) / max(1, pb["n"] - pa["n"]), 2) if pa and pb else None,
         "at": time.strftime("%H:%M:%S")}
    print(json.dumps(r), flush=True)
    with open(OUT, "a") as f: f.write(json.dumps(r) + "\n")
    return r

if __name__ == "__main__":
    exec(open(sys.argv[1]).read())
