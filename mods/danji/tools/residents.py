#!/usr/bin/env python3
"""Draws Danji's residents: one little character for each coding agent.

Run: python3 tools/residents.py   (from anywhere; paths are relative to this file)
Writes, inside the mod folder:
  sprites/<kind>-<variant>-<status>.svg   10 kinds x 4 variants x 4 statuses
  residents.js                            the sizes, names and the agent -> kind table

A resident is 16x15 cells seen from the front. The engine draws a desk or a quilt over every row
from SHOULDER down, so the face, the arms and every expression live above it. Each kind is drawn
after its agent's own mascot or mark (Claude Code's Claw'd, and the agent icons Herdr ships),
with eyes and little arms added; "other" is a plain character for agents Herdr doesn't know.
The four variants add a small accessory: none, a bow, a scarf or round glasses.

To change a kind, edit its ART rows and colors below and run the script again.
"""
import os

W, H = 16, 15
SHOULDER = 10  # rows >= this are hidden behind a desk or under a quilt

EYE = "#1E1B26"          # eyes on a light body
EYE_LIGHT = "#F7F4EE"    # eyes on a dark body
FRAME = "#2B2D36"
FRAME_LIGHT = "#D8DCE4"
LENS = "#EAF2FF"
ALERT = "#E5484D"
SPARK = "#FFD34D"
BOW = ("#F27BB0", "#C9467F")      # loops, knot
SCARF = ("#F5C542", "#D89B1C")    # band, knot

# Each kind:
#   art    rows of the 16x15 grid ('.' is empty; the rest are keys of pal)
#   pal    key -> color, or {from_row: color} for a fade down the body
#   eyes   (left x, right x, top row): eyes are 1 cell wide and 2 tall
#   bow    the bow's knot cell; neck: the scarf's row
#   arms   cells for the viewer's left arm (the right one is mirrored), each (x, y, key):
#          rest: cells in art that a raised or working arm replaces
#          up:   raised (needs you: one arm; done: both)
#          desk: working, paws on the desk
#   outline (inside key, outline color): an outline drawn round that key after the arms
KINDS_DEF = {
    # Claw'd, Claude Code's mascot: the startup banner's block glyphs, each quarter cell
    # one pixel wide and two tall. Its eyes are the two notches; arms stick out at the sides.
    "claude": dict(
        pal={"B": "#D97757"},
        art=[
            "................",
            "................",
            "..BBBBBBBBBBBB..",
            "..BBBBBBBBBBBB..",
            "..BBBBBBBBBBBB..",
            "..BBBBBBBBBBBB..",
            "BBBBBBBBBBBBBBBB",
            "BBBBBBBBBBBBBBBB",
            "..BBBBBBBBBBBB..",
            "..BBBBBBBBBBBB..",
            "...B.B....B.B...",
            "...B.B....B.B...",
        ],
        eyes=(4, 11, 4), bow=(3, 1), neck=8,
        arms=dict(rest=[(0, 6), (1, 6), (0, 7), (1, 7)],
                  up=[(x, y, "B") for x in (0, 1) for y in (1, 2, 3, 4)],
                  desk=[(x, y, "B") for x in (0, 1) for y in (8, 9)]),
    ),
    # Codex: the soft blossom from its icon, lavender fading to deep blue, with its ">_" prompt.
    "codex": dict(
        pal={"B": {0: "#B1A7FF", 3: "#9DA3FF", 5: "#7A9DFF", 7: "#5C76FF", 9: "#3941FF"},
             "W": "#FFFFFF", "P": "#2E35CC"},
        art=[
            "................",
            "....BBB..BBB....",
            "...BBBBBBBBBB...",
            "..BBBBBBBBBBBB..",
            ".BBBBBBBBBBBBBB.",
            ".BBBBBBBBBBBBBB.",
            "..BBBBWBBBBBBB..",
            ".BBBBBBWBBBBBBB.",
            ".BBBBBWBWWWBBBB.",
            "..BBBBBBBBBBBB..",
            "...BBBBBBBBBB...",
            "....BBB..BBB....",
        ],
        eyes=(5, 10, 3), bow=(4, 1), neck=9,
        arms=dict(rest=[],
                  up=[(1, 3, "B"), (0, 2, "B"), (0, 1, "P")],
                  desk=[(3, 9, "P"), (4, 9, "P")]),
    ),
    # Gemini: its four-point sparkle, violet at the top fading to blue. The side points are arms.
    "gemini": dict(
        pal={"B": {0: "#9A7DD2", 2: "#8A82D8", 4: "#6E8CDD", 6: "#4F94E2", 8: "#4489DA"},
             "P": "#2F6FC0"},
        art=[
            ".......BB.......",
            ".......BB.......",
            "......BBBB......",
            "......BBBB......",
            ".....BBBBBB.....",
            "...BBBBBBBBBB...",
            "BBBBBBBBBBBBBBBB",
            "...BBBBBBBBBB...",
            ".....BBBBBB.....",
            "......BBBB......",
            "......BBBB......",
            ".......BB.......",
            ".......BB.......",
        ],
        eyes=(6, 9, 5), bow=(5, 3), neck=8,
        arms=dict(rest=[(0, 6), (1, 6), (2, 6)],
                  up=[(2, 5, "B"), (1, 4, "B"), (0, 3, "B")],
                  desk=[(2, 7, "B"), (1, 8, "B"), (0, 9, "B")]),
    ),
    # Cursor: its dark cube with the light facet cut into the upper right.
    "cursor": dict(
        pal={"B": {0: "#43434C", 4: "#2A2A30"}, "L": "#E9E9EC"},
        art=[
            ".......BB.......",
            ".....BBBBBB.....",
            "...BBBBBBBBBB...",
            "..BBBBBBBBBBBB..",
            "..BLLLLLLLLLLB..",
            "..BBBLLLLLLLLB..",
            "..BBBBLLLLLLBB..",
            "..BBBBBLLLLLBB..",
            "..BBBBBBLLLLBB..",
            "..BBBBBBLLLBBB..",
            "..BBBBBBLLBBBB..",
            "..BBBBBBLLBBBB..",
            "...BBBBBLBBBB...",
            ".....BBBBBB.....",
            ".......BB.......",
        ],
        eyes=(7, 10, 5), bow=(4, 2), neck=9,
        arms=dict(rest=[],
                  up=[(1, 7, "B"), (1, 6, "B"), (0, 5, "B"), (0, 4, "B"), (0, 3, "L")],
                  desk=[(3, 9, "L"), (4, 9, "L")]),
    ),
    # Kiro: its white ghost, outlined in Kiro purple.
    "kiro": dict(
        pal={"W": "#FFFFFF", "P": "#9046FF"},
        art=[
            "................",
            "................",
            ".....WWWWWW.....",
            "....WWWWWWWW....",
            "....WWWWWWWW....",
            "....WWWWWWWW....",
            "....WWWWWWWW....",
            "....WWWWWWWW....",
            "....WWWWWWWW....",
            "....WWWWWWWW....",
            "....WWWWWWWW....",
            "....WWWWWWWW....",
            "....W.WW.WW.W...",
        ],
        eyes=(7, 10, 4), bow=(5, 2), neck=9,
        arms=dict(rest=[],
                  up=[(3, 7, "W"), (2, 6, "W"), (2, 5, "W"), (2, 4, "W")],
                  desk=[(3, 9, "W"), (2, 9, "W")]),
        outline=("W", "#9046FF"),
    ),
    # OpenCode: its frame, dark round a light screen, which becomes the face.
    "opencode": dict(
        pal={"F": "#2B2828", "S": "#F0EDE8"},
        art=[
            "................",
            "...FFFFFFFFFF...",
            "...FFFFFFFFFF...",
            "...FFSSSSSSFF...",
            "...FFSSSSSSFF...",
            "...FFSSSSSSFF...",
            "...FFSSSSSSFF...",
            "...FFSSSSSSFF...",
            "...FFSSSSSSFF...",
            "...FFSSSSSSFF...",
            "...FFSSSSSSFF...",
            "...FFSSSSSSFF...",
            "...FFFFFFFFFF...",
            "...FFFFFFFFFF...",
        ],
        eyes=(6, 9, 5), bow=(4, 1), neck=9,
        arms=dict(rest=[],
                  up=[(2, 7, "F"), (2, 6, "F"), (1, 5, "F"), (1, 4, "F"), (1, 3, "S")],
                  desk=[(2, 9, "F"), (1, 9, "S")]),
    ),
    # Copilot: its head with the flying goggles, headphone sides and a light face.
    "copilot": dict(
        pal={"D": "#24292F", "G": "#FFFFFF", "F": "#EEF1F4"},
        art=[
            "................",
            ".....DDDDDD.....",
            "...DDDDDDDDDD...",
            "..DDGGGDDGGGDD..",
            "..DDGGGDDGGGDD..",
            "..DDDDDDDDDDDD..",
            ".DDFFFFFFFFFFDD.",
            "DDDFFFFFFFFFFDDD",
            "DDDFFFFFFFFFFDDD",
            ".DDFFFFFFFFFFDD.",
            "..DDFFFFFFFFDD..",
            "...DDDDDDDDDD...",
        ],
        eyes=(6, 9, 7), bow=(4, 1), neck=9,
        arms=dict(rest=[],
                  up=[(1, 5, "D"), (0, 4, "D"), (0, 3, "D"), (0, 2, "F")],
                  desk=[(3, 9, "F"), (4, 9, "F")]),
    ),
    # Amp: a round body in Amp's red-orange wearing its three nested chevrons on the front.
    "amp": dict(
        pal={"R": "#F34E3F", "W": "#FFFFFF", "P": "#C73A2D"},
        art=[
            "................",
            ".....RRRRRR.....",
            "....RRRRRRRR....",
            "...RRRRRRRRRR...",
            "...RRRRRRRRRR...",
            "...RRRRRRRRRR...",
            "...RRRRRWWWWR...",
            "...RRRRRRRRWR...",
            "...RRRWWWRRWR...",
            "...RRRRRWRRWR...",
            "...RRRRRWRRRR...",
            "...RRRRRRRRRR...",
        ],
        eyes=(5, 10, 3), bow=(5, 1), neck=11,
        arms=dict(rest=[],
                  up=[(2, 7, "R"), (2, 6, "R"), (1, 5, "R"), (1, 4, "R"), (1, 3, "P")],
                  desk=[(3, 9, "P"), (4, 9, "P")]),
    ),
    # Pi: its blocky mark, white with a dark outline; the square hole is the mouth.
    "pi": dict(
        pal={"W": "#F4F4F2", "K": "#1F1F24"},
        art=[
            "................",
            "..WWWWWWWWW.....",
            "..WWWWWWWWW.....",
            "..WWWWWWWWW.....",
            "..WWWKKKWWW.....",
            "..WWWKKKWWW.....",
            "..WWWKKKWWW.....",
            "..WWWWWW...WWW..",
            "..WWWWWW...WWW..",
            "..WWWWWW...WWW..",
            "..WWW......WWW..",
            "..WWW......WWW..",
            "..WWW......WWW..",
        ],
        eyes=(4, 8, 1), bow=(10, 1), neck=9,
        arms=dict(rest=[],
                  up=[(1, 8, "W"), (0, 7, "W"), (0, 6, "W"), (0, 5, "W")],
                  desk=[(1, 9, "W"), (0, 9, "W")]),
        outline=("W", "#1F1F24"),
    ),
    # Any other agent: a plain slate character with one antenna.
    "other": dict(
        pal={"B": "#7A889C", "b": "#5E6B7E", "L": "#D5DBE4"},
        art=[
            "........L.......",
            "........b.......",
            ".....BBBBBB.....",
            "....BBBBBBBB....",
            "...BBBBBBBBBB...",
            "...BBBBBBBBBB...",
            "...BBBBBBBBBB...",
            "...BBBBBBBBBB...",
            "...BBBLLLLBBB...",
            "...BBLLLLLLBB...",
            "...BBBBBBBBBB...",
            "...BBBBBBBBBB...",
        ],
        eyes=(5, 10, 5), bow=(4, 3), neck=8,
        arms=dict(rest=[],
                  up=[(2, 8, "B"), (2, 7, "B"), (1, 6, "B"), (1, 5, "B"), (1, 4, "b")],
                  desk=[(3, 9, "b"), (4, 9, "b")]),
    ),
}
KINDS = list(KINDS_DEF)
VARIANTS = ["a", "b", "c", "d"]
STATUSES = ["working", "blocked", "done", "idle"]

# Herdr program keys and reported app names -> kind. Anything else is "other".
KIND_OF = {
    "claude": "claude", "claude-code": "claude",
    "codex": "codex", "codex-cli": "codex",
    "gemini": "gemini", "gemini-cli": "gemini",
    "cursor": "cursor", "cursor-agent": "cursor",
    "agent": "other",  # Herdr's generic key for an agent it doesn't know
    "kiro": "kiro", "kiro-cli": "kiro",
    "opencode": "opencode",
    "copilot": "copilot", "copilot-cli": "copilot", "github-copilot": "copilot",
    "amp": "amp",
    "pi": "pi", "omp": "pi",
}


def col(kind, key, y):
    c = KINDS_DEF[kind]["pal"][key]
    if isinstance(c, dict):
        return c[max(r for r in c if r <= y)] if any(r <= y for r in c) else c[min(c)]
    return c


def mirror(cells):
    return [(W - 1 - c[0],) + tuple(c[1:]) for c in cells]


def inside(x, y):
    return 0 <= x < W and 0 <= y < H


def lum(c):
    r, g, b = (int(c[i:i + 2], 16) / 255 for i in (1, 3, 5))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def ink(g, x, y, dark=EYE, light=EYE_LIGHT):
    under = g[y][x]
    return light if under and lum(under) < 0.42 else dark


def put(g, cells, color):
    for x, y in cells:
        if inside(x, y):
            g[y][x] = color


def arm(g, kind, pose, right=False):
    a = KINDS_DEF[kind]["arms"]
    flip = mirror if right else (lambda cs: cs)
    for x, y in flip(a["rest"]):
        g[y][x] = None
    for x, y, key in flip(a[pose]):
        if inside(x, y):
            g[y][x] = col(kind, key, y)


def outline(g, kind):
    o = KINDS_DEF[kind].get("outline")
    if not o:
        return
    inner = {col(kind, o[0], y) for y in range(H)}
    edge = []
    for y in range(H):
        for x in range(W):
            if g[y][x] is None and any(inside(x + dx, y + dy) and g[y + dy][x + dx] in inner
                                       for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                edge.append((x, y))
    put(g, edge, o[1])


def build(kind, variant, status):
    """The resident's 16x15 grid of #RRGGBB (or None for empty cells)."""
    k = KINDS_DEF[kind]
    g = [[None] * W for _ in range(H)]
    for y, row in enumerate(k["art"]):
        for x, ch in enumerate(row):
            if ch != ".":
                g[y][x] = col(kind, ch, y)

    # arms: needs you raises one, done raises both, working rests both paws on the desk
    if status == "blocked":
        arm(g, kind, "up")
    elif status == "done":
        arm(g, kind, "up")
        arm(g, kind, "up", right=True)
    elif status == "working":
        arm(g, kind, "desk")
        arm(g, kind, "desk", right=True)
    outline(g, kind)

    lx, rx, ey = k["eyes"]
    sleeping = status == "idle"
    if variant == "b":
        kx, ky = k["bow"]
        put(g, [(kx + dx, ky + dy) for dx in (-1, 1) for dy in (-1, 0, 1)], BOW[0])
        put(g, [(kx, ky)], BOW[1])
    elif variant == "c":
        y = k["neck"]
        xs = [x for x in range(W) if g[y][x] is not None]
        if xs:
            put(g, [(x, y) for x in range(xs[0], xs[-1] + 1) if g[y][x] is not None], SCARF[0])
            end = xs[-1]
            put(g, [(end - 3, y), (end - 2, y)], SCARF[1])
            if y + 1 < SHOULDER:
                put(g, [(end - 3, y + 1), (end - 2, y + 1)], SCARF[0])
    elif variant == "d":  # pushed up onto the forehead for the night
        top = ey - 1 - (2 if sleeping else 0)
        frames, lenses = [], []
        for ex in (lx, rx):  # a round frame: the 3x4 box without its corners
            frames += [(ex, top), (ex, top + 3)] + [(x, y) for x in (ex - 1, ex + 1) for y in (top + 1, top + 2)]
            lenses += [(ex, top + 1), (ex, top + 2)]
        frames += [(x, top + 1) for x in range(lx + 2, rx - 1)]  # the bridge
        for x, y in frames:
            if inside(x, y):
                g[y][x] = ink(g, x, y, FRAME, FRAME_LIGHT) if g[y][x] else FRAME
        put(g, lenses, LENS)

    def eye(cells):
        for x, y in cells:
            if inside(x, y):
                g[y][x] = ink(g, x, y)

    if status == "working":      # eyes half down, on the keyboard
        eye([(lx, ey + 1), (rx, ey + 1)])
    elif status == "blocked":    # eyes wide, and a red "!"
        eye([(lx, ey), (lx, ey + 1), (rx, ey), (rx, ey + 1)])
        put(g, [(x, y) for x in (14, 15) for y in (0, 1, 2, 4)], ALERT)
    elif status == "done":       # happy ^ ^ eyes and sparkles
        eye([(e + dx, ey + (0 if dx == 0 else 1)) for e in (lx, rx) for dx in (-1, 0, 1)])
        put(g, [(x, y) for x, y in ((3, 0), (12, 0), (15, 9), (0, 10)) if g[y][x] is None], SPARK)
    else:                        # asleep: eyes shut as lines
        eye([(lx - 1, ey + 1), (lx, ey + 1), (rx, ey + 1), (rx + 1, ey + 1)])
    return g


def svg(g):
    rects = []
    for y, row in enumerate(g):
        x = 0
        while x < W:
            c = row[x]
            if c is None:
                x += 1
                continue
            run = 1
            while x + run < W and row[x + run] == c:
                run += 1
            rects.append(f'<rect x="{x}" y="{y}" width="{run}" height="1" fill="{c}"/>')
            x += run
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W * 8}" '
            f'height="{H * 8}" shape-rendering="crispEdges">' + "".join(rects) + "</svg>\n")


def js():
    q = lambda xs: "[" + ", ".join(f'"{x}"' for x in xs) + "]"
    pairs = "".join(f'  "{k}": "{v}",\n' for k, v in KIND_OF.items())
    return (
        "// Generated by tools/residents.py: edit that script and run it again.\n"
        f"export const RESIDENT_W = {W}, RESIDENT_H = {H};   // cells\n"
        f"export const SHOULDER = {SHOULDER};                       "
        "// rows >= this are hidden behind a desk or a quilt\n"
        f"export const KINDS = {q(KINDS)};\n"
        f"export const VARIANTS = {q(VARIANTS)};\n"
        f"export const STATUSES = {q(STATUSES)};\n"
        "// Herdr agent key or reported app -> kind; anything missing is \"other\".\n"
        "// No prototype, so keys such as \"constructor\" find nothing.\n"
        f"export const KIND_OF = {{\n  __proto__: null,\n{pairs}}};\n"
        "export const spriteFile = (kind, variant, status) => "
        "`sprites/${kind}-${variant}-${status}.svg`; // relative to the mod\n"
    )


def main():
    mod = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out = os.path.join(mod, "sprites")
    os.makedirs(out, exist_ok=True)
    n = 0
    for kind in KINDS:
        for variant in VARIANTS:
            for status in STATUSES:
                with open(os.path.join(out, f"{kind}-{variant}-{status}.svg"), "w") as f:
                    f.write(svg(build(kind, variant, status)))
                n += 1
    with open(os.path.join(mod, "residents.js"), "w") as f:
        f.write(js())
    print(f"wrote {n} sprites and residents.js")


if __name__ == "__main__":
    main()
