import re, shutil
W = os.path.expanduser("~/herdr-mod-danji-perf/mods/danji")
DST = os.path.join(P, "home", "mods", "danji")
STORE = os.path.join(P, "home", "data", "danji", "store.json")
def variant(loops, transitions, one, prop="opacity", flat=False):
    shutil.copytree(W, DST, dirs_exist_ok=True)
    f = os.path.join(DST, "perf.js"); s = open(f).read()
    s = re.sub(r"export const PERF = \{[^}]*\};", "export const PERF = { loops: %s, transitions: %s, oneLoop: %s, oneProp: '%s', flat: %s };" % (str(loops).lower(), str(transitions).lower(), str(one).lower(), prop, str(flat).lower()), s)
    open(f, "w").write(s)
def renders():
    try: return int(json.load(open(STORE)).get("perf.renders", "0"))
    except Exception: return None
def run(name):
    time.sleep(6); r0 = renders(); r = measure(name); r1 = renders()
    print("   renders/s", None if r0 is None or r1 is None else round((r1 - r0) / (WINDOW + 0.0), 2), flush=True)
do("layout.switch", {"name": "perf-danji"}); agents(4)
for town in ["seoul", "paris"]:
    do("danji.set-town-" + town); do("danji.set-sky-day"); do("danji.set-season-summer")
    for v in [(True, True, False), (False, True, False), (False, False, False), (False, False, True)]:
        variant(*v); run("%s day a4 loops=%s trans=%s oneLoop=%s" % (town, *v))
variant(True, True, False)
