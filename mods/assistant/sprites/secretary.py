#!/usr/bin/env python3
"""Draws the 비서 sprites (secretary-<outfit>-<idle|working|blocked|eat|sleep>.svg) from text grids.
Run: python3 secretary.py   (writes next to this file). 24x18 cells, width/height 8x the viewBox
(Herdr rasterizes at that size; smaller art comes out blurred).

The secretary is a small, simple chibi: a big head with dot eyes and pink cheeks over a little body
in the outfit. Its base face is one of FACES (man, woman, cat, dog), picked in look.json
({"face": "<key>"}, written by the face editor); no look.json: man. The poses change only the eyes, the
mouth and the hands, at the same cells for every face, so the person's edits (face.json) line up on
any of them."""
import os

PALETTE = {
    "o": "#F7C6A3",  # face and hands (peach); a cat's or dog's fur (each face sets its own)
    "p": "#2E3A5C",  # trousers (each outfit sets its own)
    "k": "#1F2229",  # the work sunglasses' frames, the pen tip
    "e": "#3A2A33",  # eye
    "l": "#3B4252",  # the work sunglasses' dark lenses
    "x": "#FFFFFF",  # white (free for the face editor: a shine in an eye)
    "y": "#F59A9A",  # blush
    "m": "#9A4A3A",  # mouth
    "h": "#4A3426",  # hair
    "I": "#F4A6B4",  # inside the ears
    "N": "#3A2A2A",  # nose
    "D": "#8A5A3A",  # a dog's ears
    "w": "#F7F7F2",  # shirt
    "n": "#2E3A5C",  # navy blazer
    "t": "#C8453B",  # tie
    "b": "#A06A43",  # clipboard
    "c": "#C9CED6",  # clip
    "P": "#F4F1E6",  # paper
    "L": "#9AA3B5",  # lines on the paper
    "s": "#2A2A2A",  # shoes
    "q": "#3E6FD8",  # pen
    "r": "#E5484D",  # alert
    "W": "#FBF7EE",  # nightcap brim
    "S": "#F2C84B",  # nightcap stars and pompom
}

W, H = 24, 18

# The body under every face (rows 10-17): collar, tie, hands, the clipboard on the right, legs, shoes.
BODY = [
    ".....nnnnwwwwwwnnnn..c..",  # 10 collar, the clip
    "...nnnnnnnwttwnnnnnbcccb",  # 11 tie
    "...onnnnnnnttnnnnnnoPLPb",  # 12 hands
    ".....nnnnnnttnnnnnnbLLPb",  # 13
    "......nnnnnnnnnnnn.bPPPb",  # 14
    "........pp....pp...bbbbb",  # 15 two little legs
    "........pp....pp........",  # 16
    ".......sss....sss.......",  # 17 shoes
]

# The heads (rows 0-9), kept simple: a shape of hair (or ears), dot eyes, pink cheeks, a small mouth.
# Eyes and mouth are left as the face's own color; poses draw them. extra: cells drawn beside the body.
FACES = {
    "man": {
        "title": "Man",
        "rows": [
            "........................",  # 0
            "......hhhhhhhhhhhh......",  # 1  short hair
            ".....hhhhhhhhhhhhhh.....",  # 2
            ".....hhhhhhhhhhhhhh.....",  # 3
            ".....hooooooooooooh.....",  # 4
            ".....hooooooooooooh.....",  # 5  eyes
            ".....oooooooooooooo.....",  # 6
            ".....oooooooooooooo.....",  # 7  cheeks
            ".....oooooooooooooo.....",  # 8  mouth
            "......oooooooooooo......",  # 9  round chin
        ],
    },
    "woman": {
        "title": "Woman",
        "rows": [
            "..........hhhh..........",  # 0  a bun on top
            ".........hhhhhh.........",  # 1
            "......hhhhhhhhhhhh......",  # 2  hair pulled up
            ".....hhhhhhhhhhhhhh.....",  # 3
            ".....hhoooooooooohh.....",  # 4  a fringe parted in the middle
            ".....hooooooooooooh.....",  # 5  eyes
            ".....oooooooooooooo.....",  # 6
            ".....oooooooooooooo.....",  # 7  cheeks
            ".....oooooooooooooo.....",  # 8  mouth
            "......oooooooooooo......",  # 9
        ],
    },
    "cat": {
        "title": "Cat",
        "colors": {"o": "#F2B06A", "N": "#E88A9A"},
        "rows": [
            ".....oo..........oo.....",  # 0  pointed ears
            ".....oIo........oIo.....",  # 1
            ".....oooooooooooooo.....",  # 2
            ".....oooooooooooooo.....",  # 3
            ".....oooooooooooooo.....",  # 4
            ".....oooooooooooooo.....",  # 5  eyes
            ".....oooooooooooooo.....",  # 6
            ".....ooooooNNoooooo.....",  # 7  a pink nose
            ".....oooooooooooooo.....",  # 8  mouth
            "......oooooooooooo......",  # 9
        ],
    },
    "dog": {
        "title": "Dog",
        "colors": {"o": "#EBCB98"},
        "rows": [
            "........................",  # 0
            "......oooooooooooo......",  # 1
            "...DDooooooooooooooDD...",  # 2  floppy ears
            "..DDDooooooooooooooDDD..",  # 3
            "..DDDooooooooooooooDDD..",  # 4
            "..DDDooooooooooooooDDD..",  # 5  eyes
            "...DDooooooooooooooDD...",  # 6
            ".....ooooooNNoooooo.....",  # 7  a black nose
            ".....oooooooooooooo.....",  # 8  mouth
            "......oooooooooooo......",  # 9
        ],
    },
}
FACE_KEYS = list(FACES)

# Where the eyes are (one cell wide, two tall) and the cheeks, the same for every face.
EYES = [(8, 5), (15, 5)]
BLUSH = [(6, 7), (7, 7), (16, 7), (17, 7)]
MOUTHS = {
    "smile": [(11, 8), (12, 8)],
    "flat":  [(12, 8)],
    "o":     [(11, 8), (12, 8), (11, 9), (12, 9)],
    "small": [(11, 8)],
}

def head(face, eyes="open", mouth="smile"):
    """A face's rows 0-9 with its eyes (open, side: glancing right, closed) and mouth."""
    g = fix(FACES[face]["rows"])
    for ex, ey in EYES:
        if eyes == "open":
            put(g, [(ex, ey), (ex, ey + 1)], "e")
        elif eyes == "side":
            put(g, [(ex + 1, ey), (ex + 1, ey + 1)], "e")
        elif eyes == "closed":
            put(g, [(ex - 1, ey + 1), (ex, ey + 1)], "e")
    put(g, BLUSH, "y")
    # An animal's mouth sits a row lower, leaving a gap under its nose (except wide open).
    down = 1 if face in ("cat", "dog") and mouth != "o" else 0
    put(g, [(x, y + down) for x, y in MOUTHS[mouth]], "m")
    return g

def fix(rows):
    out = []
    for r in rows:
        r = (r + "." * W)[:W] if len(r) < W else r
        assert len(r) == W, (len(r), r)
        out.append(list(r))
    return out

def put(g, pts, ch):
    for x, y in pts:
        g[y][x] = ch

def svg(g):
    rects = []
    for y, row in enumerate(g):
        x = 0
        while x < W:
            ch = row[x]
            if ch == ".":
                x += 1
                continue
            run = 1
            while x + run < W and row[x + run] == ch:
                run += 1
            rects.append(f'<rect x="{x}" y="{y}" width="{run}" height="1" fill="{PALETTE[ch]}"/>')
            x += run
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W*8}" height="{H*8}" '
            f'shape-rendering="crispEdges">' + "".join(rects) + "</svg>\n")

def whole(face, eyes="open", mouth="smile"):
    g = head(face, eyes, mouth) + fix(BODY)
    for x, y, ch in FACES[face].get("extra", ()):
        put(g, [(x, y)], ch)
    return g

def idle(face):
    return whole(face)

# The sunglasses it puts on to work: two square frames, dark lenses over the eyes with a glint in
# each, a bridge, the temples.
def glasses(g):
    for x0 in (6, 13):
        put(g, [(x, y) for x in range(x0, x0 + 5) for y in (4, 7)] + [(x0, 5), (x0, 6), (x0 + 4, 5), (x0 + 4, 6)], "k")
        put(g, [(x, y) for x in range(x0 + 1, x0 + 4) for y in (5, 6)], "l")
        put(g, [(x0 + 1, 5)], "x")
    put(g, [(11, 5), (12, 5), (5, 5), (18, 5)], "k")

def working(face):
    # sunglasses on, a flat focused mouth, a pen writing
    g = whole(face, "open", "flat")
    glasses(g)
    put(g, [(23, 9), (22, 10), (21, 11)], "q")
    put(g, [(20, 12)], "k")
    return g

def blocked(face):
    # left hand up, an "o" mouth, a red "!" over the clipboard
    g = whole(face, "open", "o")
    put(g, [(3, 11), (4, 11), (3, 12), (4, 12)], ".")
    put(g, [(4, 10), (3, 9)], "n")
    put(g, [(3, 8)], "o")
    put(g, [(21, 1), (21, 2), (21, 3), (21, 5)], "r")
    return g

def eat(face):
    # no clipboard: the right hand comes up toward an open mouth (the food is on the office's table)
    g = whole(face, "open", "o")
    for y in range(7, H):
        for x in range(19, W):
            if g[y][x] in "bcPLqok":
                g[y][x] = "."
    put(g, [(19, 11), (20, 10)], "n")
    put(g, [(20, 9)], "o")
    return g

# Asleep in the office's bed, seen from the front: a nightcap in the outfit's color over the top of the
# head, eyes closed, a small mouth, arms in. office.js draws the quilt over row 12 and down, so the rest
# is left out (nothing pokes out under the quilt while it breathes).
NIGHTCAP = [
    "..........nnnnnn........",  # 0
    "........nnnnnnnSnnn.....",  # 1
    "......nnnSnnnnnnnnSnn...",  # 2
    "....WWWWWWWWWWWWWWWWnSS.",  # 3  its brim over the top of the head; the tip falls to the right
    "....................SS..",  # 4
]

def sleep(face):
    g = whole(face, "closed", "small")
    for y in range(3):
        g[y] = ["."] * W
    for y, row in enumerate(NIGHTCAP):
        for x, ch in enumerate(row):
            if ch != ".":
                g[y][x] = ch
    for y in range(13, H):
        g[y] = ["."] * W
    for x in range(19, W):  # the clipboard stays out of bed
        for y in range(10, 13):
            if g[y][x] in "bcPLq":
                g[y][x] = "."
    return g

# Outfits: the clothes' colors (blazer/body n, collar w, tie t). The mod picks one by name.
OUTFITS = {
    "suit":     {"n": "#2E3A5C", "w": "#F7F7F2", "t": "#C8453B", "p": "#2E3A5C"},  # 정장
    "hoodie":   {"n": "#8A93A3", "w": "#767F90", "t": "#F7F7F2", "p": "#3B4252"},  # 후드티 (zip)
    "cardigan": {"n": "#D9B98A", "w": "#FFFFFF", "t": "#5B7FC7", "p": "#5A5148"},  # 카디건 + ribbon
    "tee":      {"n": "#5FB7A0", "w": "#4FA08B", "t": "#5FB7A0", "p": "#3E5C8A"},  # 티셔츠 + jeans
    "pajamas":  {"n": "#9EC5E8", "w": "#B9D8F2", "t": "#F7F7F2", "p": "#9EC5E8"},  # 잠옷
}

here = os.path.dirname(os.path.abspath(__file__))
base = dict(PALETTE)
# face-editor: the person's edits from the face editor (mods/face-editor) go on top of each pose.
# face.json = {"all": {"x,y": "#rrggbb" | ""}, "idle": {...}, "working", "blocked", "eat", "sleep"};
# "" erases the cell. "all" goes on every awake pose (not sleep), then the pose's own layer. An
# edited cell is drawn in its own hex color (registered in PALETTE as itself, so svg() is unchanged).
# No face.json: nothing changes. secretary.json (written at the end) is what the editor paints over.
import json, re, sys
FACE_DIR = os.path.dirname(os.path.abspath(__file__))
FACE_PALETTE = dict(PALETTE)  # before any outfit's colors
FACE_RAW = {}  # pose -> its rows before edits
FACE_WARNED = set()
try:
    with open(os.path.join(FACE_DIR, "face.json")) as _f:
        FACE = json.load(_f)
except FileNotFoundError:
    FACE = {}
except ValueError as _e:
    sys.exit(f"face.json: {_e}")
if not isinstance(FACE, dict):
    sys.exit("face.json: not an object")

def apply_face(g, pose):
    FACE_RAW.setdefault(pose, ["".join(r) for r in g])
    for layer in (("all",) if pose != "sleep" else ()) + (pose,):
        cells = FACE.get(layer)
        for key, color in (cells.items() if isinstance(cells, dict) else ()):
            m = re.fullmatch(r"(\d+),(\d+)", str(key))
            ok = isinstance(color, str) and (color == "" or re.fullmatch(r"#[0-9a-fA-F]{6}", color))
            if not m or not ok or int(m[1]) >= W or int(m[2]) >= H:
                warn = f"face.json: skipped {layer} {key!r}: {color!r}"
                if warn not in FACE_WARNED:
                    FACE_WARNED.add(warn)
                    print(warn, file=sys.stderr)
                continue
            if color:
                color = color.upper()
                PALETTE[color] = color
            g[int(m[2])][int(m[1])] = color or "."
    return g

# The base face: look.json's "face" (written by the face editor), else man.
try:
    with open(os.path.join(FACE_DIR, "look.json")) as _f:
        _look = json.load(_f)
    LOOK = _look.get("face") if isinstance(_look, dict) else None
except (FileNotFoundError, ValueError):
    LOOK = None
if LOOK not in FACES:
    if LOOK is not None:
        print(f"look.json: unknown face {LOOK!r}, using man", file=sys.stderr)
    LOOK = "man"
base.update(FACES[LOOK].get("colors", {}))
FACE_PALETTE.update(FACES[LOOK].get("colors", {}))

for outfit, colors in OUTFITS.items():
    PALETTE.clear(); PALETTE.update(base); PALETTE.update(colors)
    for name, make in (("idle", idle), ("working", working), ("blocked", blocked), ("eat", eat), ("sleep", sleep)):
        grid = make(LOOK)
        with open(os.path.join(here, f"secretary-{outfit}-{name}.svg"), "w") as f:
            f.write(svg(apply_face(grid, name)))
print("face:", LOOK, "· outfits:", ", ".join(OUTFITS))

# face-editor: what the editor paints over (grids before the person's edits).
with open(os.path.join(FACE_DIR, "secretary.json"), "w") as f:
    json.dump({"w": W, "h": H, "face": LOOK, "faces": [[k, FACES[k]["title"]] for k in FACE_KEYS],
               "palette": FACE_PALETTE, "outfits": OUTFITS, "poses": FACE_RAW}, f, indent=1)
    f.write("\n")
