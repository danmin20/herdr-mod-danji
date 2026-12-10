#!/usr/bin/env python3
"""Draws the 비서's office in pieces, furnished to suit the building of the town it's in: a wall (with
its window and what hangs on it), a floor, a bed, a desk and a table (with its light). Each kind
lives in its own module under room/ (walls.py, floors.py, beds.py, desks.py, tables.py), one draw
function per choice, each painting a 116x40 canvas in the office's own cells; this script cuts each
piece out of its canvas and writes:

  room-wall-<key>.svg        cells 0..115 x 0..32 (the clock is drawn on every wall here)
  room-floor-<key>.svg       cells 0..115 x 33..39
  room-bed-<key>.svg         cells 0..35 x 16..39, and room-quilt-<key>.svg (the bed's quilt box)
  room-desk-<key>.svg        cells 34..79 x 16..39
  room-table-<key>.svg       cells 78..115 x 0..39, and room-tablefront-<key>.svg (its front box)
  room.json                  the pieces (key, title) and what office.js needs to know about each:
                             a wall's and a floor's bands, a bed's sleeper/quilt/hit, a table's
                             seat/food/front/hit; and "themes": THEMES below, which pieces furnish
                             the room in each kind of building of the town

Every piece a theme names must exist, and the modules keep only pieces some theme uses; any other
room-*.svg here (one this run didn't write) is removed.

office.js stacks the pieces (wall, floor, bed, desk, table), draws the secretary and the clock's
hands, the screen and the food over them, then the quilt and the table's front. The assistant mod
reads room.json and shares it as "assistant.roomArt". Run: python3 room.py (writes next to this file).
Width/height are 8x the viewBox (Herdr draws an SVG crisp only at that size)."""
import json
import math
import os

from room.base import Canvas, W, H
from room import walls, floors, beds, desks, tables
import importlib
import pkgutil
import room as room_pkg

# building key -> the room it gets
THEMES = {
    "kapt": {"title": "Korean home", "wall": "korean", "floor": "ondol", "bed": "wood", "desk": "office",
             "table": "dining"},
    "apartment": {"title": "Japanese home", "wall": "japanese", "floor": "oak", "bed": "wood", "desk": "wooden",
                  "table": "cafe"},
    "minka": {"title": "Japanese old house", "wall": "shoji", "floor": "tatami", "bed": "futon", "desk": "wooden",
              "table": "kotatsu"},
    "brownstone": {"title": "American home", "wall": "american", "floor": "walnut", "bed": "iron",
                   "desk": "wooden", "table": "rustic"},
    "terrace": {"title": "European home", "wall": "european", "floor": "parquet", "bed": "iron", "desk": "writing",
                "table": "marble"},
    "hotel": {"title": "Hotel", "wall": "hotel", "floor": "carpet", "bed": "hotel", "desk": "hotel",
              "table": "roomservice"},
    "hanok": {"title": "Korean hanok", "wall": "hanok", "floor": "ondol", "bed": "futon", "desk": "wooden",
              "table": "soban"},
}

# The newer towns' rooms each live in their own module, room/town_<key>.py. One gives THEME (its room, as
# above, under the building key KEY) and any new pieces it draws: WALLS, FLOORS, BEDS, DESKS, TABLES (the
# same shape as each kind module's VARIANTS) and CLOCKS (its walls' clocks). They join the rest here.
for _m in sorted(m.name for m in pkgutil.iter_modules(room_pkg.__path__) if m.name.startswith("town_")):
    _t = importlib.import_module(f"room.{_m}")
    for _kind_mod, _name in ((walls, "WALLS"), (floors, "FLOORS"), (beds, "BEDS"), (desks, "DESKS"), (tables, "TABLES")):
        for _k, _v in getattr(_t, _name, {}).items():
            assert _k not in _kind_mod.VARIANTS, f"{_m}: {_name} {_k} is taken"
            _kind_mod.VARIANTS[_k] = _v
    THEMES[_t.KEY] = _t.THEME

HERE = os.path.dirname(os.path.abspath(__file__))
BOX = {"wall": (0, 0, 115, 32), "floor": (0, 33, 115, 39), "bed": (0, 16, 35, 39), "desk": (34, 16, 79, 39),
       "table": (78, 0, 115, 39)}


def darken(hexc, k):
    r, g, b = (int(hexc[i:i + 2], 16) for i in (1, 3, 5))
    return "#%02x%02x%02x" % tuple(round(v * (1 - k)) for v in (r, g, b))


# Each wall's clock, to suit the room. shape: round, square or octagon (the face is at least 4 cells out from
# the middle either way, so office.js's hands fit); rim, face: colors; rays: little spikes round a
# sunburst clock; ticks: the four hour marks.
CLOCKS = {
    "korean":   dict(shape="round", rim="#7fb8a8", face="#ffffff", ticks="#9aa3b5"),
    "japanese": dict(shape="round", rim="#c9a06a", face="#fffaf0", ticks="#c9a06a"),
    "shoji":    dict(shape="square", rim="#4a3426", face="#f3ead2", ticks="#8a6a4a"),
    "hanok":    dict(shape="octagon", rim="#a8382f", face="#f6eedb", ticks="#3f7a5a"),
    "american": dict(shape="round", rim="#4f86c6", face="#ffffff", ticks="#c8453b"),
    "european": dict(shape="round", rim="#b8892e", face="#fbf3dd", ticks="#b8892e", rays="#d4a84a"),
    "hotel":    dict(shape="round", rim="#2b2d36", face="#fff8e6", ticks="#c99a3e", rays="#e3b75a"),
}
DEFAULT_CLOCK = dict(shape="round", rim="#3f4756", face="#ffffff", ticks="#9aa3b5")
for _m in sorted(m.name for m in pkgutil.iter_modules(room_pkg.__path__) if m.name.startswith("town_")):
    CLOCKS.update(getattr(importlib.import_module(f"room.{_m}"), "CLOCKS", {}))


def clock(c, style=DEFAULT_CLOCK):
    """The wall's clock over the monitor; office.js draws its hands (the time now) from its middle,
    67,9. A face in a thick rim, with a soft shadow in the wall's own color, darker, under it: it
    stands out on any wall, the light ones too."""
    wall = c.get(67, 9) or "#dce6da"
    shadow = darken(wall, 0.18)
    if style["shape"] == "square":
        inside = lambda dx, dy: max(abs(dx), abs(dy)) <= 5.5 and not (abs(dx) > 4.5 and abs(dy) > 4.5)
        rim = lambda dx, dy: max(abs(dx), abs(dy)) > 4
    elif style["shape"] == "octagon":
        inside = lambda dx, dy: max(abs(dx), abs(dy)) <= 6 and abs(dx) + abs(dy) <= 9
        rim = lambda dx, dy: max(abs(dx), abs(dy)) > 4 or abs(dx) + abs(dy) > 6
    else:
        inside = lambda dx, dy: math.hypot(dx, dy) <= 6.3
        rim = lambda dx, dy: math.hypot(dx, dy) > 4.6
    if style.get("rays"):
        for k in range(12):
            a = k * math.pi / 6
            c.dots([(round(67 + 7 * math.cos(a)), round(9 + 7 * math.sin(a)))], style["rays"])
    for y in range(2, 17):
        for x in range(60, 75):
            if inside(x - 68, y - 10):
                c.g[y][x] = shadow
    for y in range(2, 17):
        for x in range(60, 75):
            if inside(x - 67, y - 9):
                c.g[y][x] = style["rim"] if rim(x - 67, y - 9) else style["face"]
    c.dots([(67, 6), (70, 9), (67, 12), (64, 9)], style["ticks"])
    c.dots([(67, 9)], "#2b2d36")


def picture(c, x0, y0, x1, y1):
    """The cells x0..x1 by y0..y1 of a canvas as an SVG, one rect per run of a color."""
    rects = []
    for y in range(y0, y1 + 1):
        x = x0
        while x <= x1:
            col = c.g[y][x]
            run = 1
            while x + run <= x1 and c.g[y][x + run] == col:
                run += 1
            if col:
                rects.append(f'<rect x="{x - x0}" y="{y - y0}" width="{run}" height="1" fill="{col}"/>')
            x += run
    w, h = x1 - x0 + 1, y1 - y0 + 1
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w*8}" height="{h*8}" '
            f'shape-rendering="crispEdges">' + "".join(rects) + "</svg>\n")


def write(name, c, box, written):
    written.add(name)
    with open(os.path.join(HERE, name), "w") as f:
        f.write(picture(c, *box))


def inside(box, outer, what):
    assert outer[0] <= box[0] <= box[2] <= outer[2] and outer[1] <= box[1] <= box[3] <= outer[3], \
        f"{what}: {box} is outside {outer}"


def main():
    art, written = {}, set()
    for kind, mod, extra in (("wall", walls, None), ("floor", floors, None), ("bed", beds, "quilt"),
                             ("desk", desks, None), ("table", tables, "front")):
        out = []
        for key, (title, draw, meta) in mod.VARIANTS.items():
            c = Canvas()
            draw(c)
            if kind == "wall":
                clock(c, CLOCKS.get(key, DEFAULT_CLOCK))
            write(f"room-{kind}-{key}.svg", c, BOX[kind], written)
            entry = {"key": key, "title": title}
            if kind in ("wall", "floor"):
                entry["bands"] = meta
            else:
                entry.update(meta)
            if extra:
                inside(meta[extra], BOX[kind], f"{kind} {key} {extra}")
                write(f"room-{'quilt' if kind == 'bed' else 'tablefront'}-{key}.svg", c, meta[extra], written)
            out.append(entry)
        art[kind + "s"] = out
        print(kind, ", ".join(e["key"] for e in out))
    for building, theme in THEMES.items():
        for kind in ("wall", "floor", "bed", "desk", "table"):
            assert any(e["key"] == theme[kind] for e in art[kind + "s"]), f"theme {building}: no {kind} {theme[kind]}"
    art["themes"] = THEMES
    for name in sorted(os.listdir(HERE)):
        if name.startswith("room-") and name.endswith(".svg") and name not in written:
            os.remove(os.path.join(HERE, name))
            print("removed", name)
    with open(os.path.join(HERE, "room.json"), "w") as f:
        json.dump(art, f, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
