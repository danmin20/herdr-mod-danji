#!/usr/bin/env python3
"""Danji's town band: fourteen towns drawn as pixel art.

Every town is a far row that repeats across the band plus a few landmarks, each drawn by day
and by night. At night the windows light up here and there and the edges that face the sky
darken. A town with snow also gets each picture under deep snow for winter, and the tool draws
the falling snow's tiles, the cloud, the sun and the moon, and writes towns.js, the table the
scene reads.

    python3 tools/towns.py                      write icons/ and towns.js beside tools/
    python3 tools/towns.py --preview DIR        also draw each whole band into DIR
                                                (one SVG per town and time; --width N cells)

Pictures are drawn in materials (names, see MATS); each material has a day color, a night
color and a kind that says how night treats it.
"""
import argparse
import math
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOWN_H = 44          # band height in cells; parts stand on its bottom line
PX = 8               # SVG pixels per cell
SUN_CORNER = (21, 28)  # nothing taller than 28 cells may stand in x 0..20
PREVIEW_GROUND = 4     # rows of ground under the band in previews

# ---------------------------------------------------------------------------------------------
# Small helpers


def h01(*parts):
    """A stable pseudo-random number in [0, 1) made from any values."""
    v = 2166136261
    for ch in "|".join(map(str, parts)).encode():
        v = ((v ^ ch) * 16777619) & 0xFFFFFFFF
    v ^= v >> 13
    v = (v * 0x5BD1E995) & 0xFFFFFFFF
    v ^= v >> 15
    return v / 4294967296.0


def rgb(c):
    return int(c[1:3], 16), int(c[3:5], 16), int(c[5:7], 16)


def mix(a, b, t):
    ra, ga, ba = rgb(a)
    rb, gb, bb = rgb(b)
    return "#%02x%02x%02x" % (round(ra + (rb - ra) * t), round(ga + (gb - ga) * t), round(ba + (bb - ba) * t))


def rnd(v):
    """Round half up (Python's round() goes to even)."""
    return int(math.floor(v + 0.5))


# ---------------------------------------------------------------------------------------------
# Materials
#
# kind  solid  ordinary surface; at night its sky-facing cells darken
#       flat   thin things (wires, spokes) that keep their color
#       glow   lights and lit surfaces: never darkened
#       win    a window: day color by day; at night lit (warm) by chance, else its night color

MATS = {}


class Mat:
    __slots__ = ("day", "night", "kind")

    def __init__(self, day, night, kind):
        self.day, self.night, self.kind = day, night, kind


def mats(kind="solid", **pairs):
    for name, (day, night) in pairs.items():
        if name in MATS:
            raise ValueError("material defined twice: " + name)
        MATS[name] = Mat(day, night, kind)


RIM, RIM_T = "#0a0d1f", 0.42            # what sky-facing edges lean toward at night
WARM = ["#ffe6a0", "#ffe6a0", "#ffe6a0", "#ffd277", "#ffd277", "#fff3d2", "#ffc66a"]


def warm(*key):
    return WARM[int(h01("warm", *key) * len(WARM))]


# ---------------------------------------------------------------------------------------------
# A picture: a grid of material names (plus a window id per cell)


class Pic:
    def __init__(self, w, h, tile=False):
        self.w, self.h, self.tile = w, h, tile
        self.m = [[None] * w for _ in range(h)]
        self.wid = [[0] * w for _ in range(h)]
        self.chance = {}

    def put(self, x, y, m, wid=0):
        if self.tile:
            x %= self.w
        if 0 <= x < self.w and 0 <= y < self.h:
            self.m[y][x] = m
            self.wid[y][x] = wid

    def at(self, x, y):
        if self.tile:
            x %= self.w
        if 0 <= x < self.w and 0 <= y < self.h:
            return self.m[y][x]
        return None

    def rect(self, x, y, w, h, m):
        for j in range(y, y + h):
            for i in range(x, x + w):
                self.put(i, j, m)

    def row(self, y, x0, x1, m):
        """Cells x0..x1 (inclusive) of row y."""
        for i in range(min(x0, x1), max(x0, x1) + 1):
            self.put(i, y, m)

    def col(self, x, y0, y1, m):
        """Cells y0..y1 (inclusive) of column x."""
        for j in range(min(y0, y1), max(y0, y1) + 1):
            self.put(x, j, m)

    def line(self, x0, y0, x1, y1, m):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        for k in range(n + 1):
            self.put(rnd(x0 + (x1 - x0) * k / n), rnd(y0 + (y1 - y0) * k / n), m)

    def erase(self, x, y, w, h):
        self.rect(x, y, w, h, None)

    def oval(self, cx, cy, rx, ry, m):
        """Fills the cells whose centers fall inside the ellipse."""
        for j in range(int(cy - ry) - 1, int(cy + ry) + 2):
            for i in range(int(cx - rx) - 1, int(cx + rx) + 2):
                if ((i - cx) / rx) ** 2 + ((j - cy) / ry) ** 2 <= 1.0:
                    self.put(i, j, m)

    def window(self, x, y, w=1, h=1, m="win", chance=0.6):
        wid = len(self.chance) + 1
        self.chance[wid] = chance
        for j in range(y, y + h):
            for i in range(x, x + w):
                self.put(i, j, m, wid)

    def windows(self, x, y, cols, rows, m="win", sx=2, sy=2, w=1, h=1, chance=0.6):
        for r in range(rows):
            for c in range(cols):
                self.window(x + c * sx, y + r * sy, w, h, m, chance)

    def stamp(self, x, y, rows, key, chance=0.6):
        """Draws ASCII art: each character names a material in `key`; '.' is left alone."""
        for j, line in enumerate(rows):
            for i, ch in enumerate(line):
                if ch == ".":
                    continue
                m = key[ch]
                if m is not None and MATS[m].kind == "win":
                    self.window(x + i, y + j, 1, 1, m, chance)
                else:
                    self.put(x + i, y + j, m)


def colors(pic, time, seed):
    """The picture's cell colors for a time of day ("day" or "night")."""
    night = time == "night"
    out = [[None] * pic.w for _ in range(pic.h)]
    for y in range(pic.h):
        for x in range(pic.w):
            name = pic.m[y][x]
            if name is None:
                continue
            mat = MATS[name]
            c = mat.night if night else mat.day
            if night and c is not None and mat.kind == "win":
                wid = pic.wid[y][x]
                if h01(seed, wid) < pic.chance.get(wid, 0.6):
                    c = warm(seed, wid)
            out[y][x] = c
    if not night:
        return out

    def open_sky(x, y):
        if y < 0:
            return True
        if x < 0 or x >= pic.w:
            if not pic.tile:
                return True
            x %= pic.w
        return out[y][x] is None

    rimmed = [r[:] for r in out]
    for y in range(pic.h):
        for x in range(pic.w):
            c = out[y][x]
            if c is None or MATS[pic.m[y][x]].kind != "solid":
                continue
            if open_sky(x, y - 1) or open_sky(x - 1, y) or open_sky(x + 1, y):
                rimmed[y][x] = mix(c, RIM, RIM_T)
    return rimmed


def boxes(grid):
    """Merges equal cells into rectangles: rows into runs, then equal runs downward."""
    h, w = len(grid), len(grid[0])
    done, open_ = [], {}
    for y in range(h):
        runs, x = [], 0
        while x < w:
            c = grid[y][x]
            if c is None:
                x += 1
                continue
            x0 = x
            while x < w and grid[y][x] == c:
                x += 1
            runs.append((x0, x - x0, c))
        nxt = {}
        for r in runs:
            b = open_.pop(r, None)
            if b is not None:
                b[3] += 1
            else:
                b = [r[0], y, r[1], 1, r[2]]
            nxt[r] = b
        done.extend(open_.values())
        open_ = nxt
    done.extend(open_.values())
    done.sort(key=lambda b: (b[1], b[0]))
    return done


def rects_svg(grid):
    return "".join('<rect x="%d" y="%d" width="%d" height="%d" fill="%s"/>' % tuple(b) for b in boxes(grid))


def write_text(path, text):
    """Writes a file only when its text changes (Herdr reloads the mod on every write)."""
    try:
        with open(path, encoding="utf-8") as f:
            if f.read() == text:
                return False
    except FileNotFoundError:
        pass
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    return True


def svg_file(path, grid):
    h, w = len(grid), len(grid[0])
    return write_text(path, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" width="%d" height="%d" '
                            'shape-rendering="crispEdges">%s</svg>\n' % (w, h, w * PX, h * PX, rects_svg(grid)))


# =============================================================================================
# Shared materials (the three towns kept from before use these colors)

mats(far_lt=("#a7bccb", "#313b5d"), far_dk=("#6a7a98", "#262c50"), pale=("#c9d6e3", "#3a4468"),
     steel=("#b9c0c8", "#8a93a6"), steel_dk=("#7d8791", "#5a6378"), ink=("#4a5163", "#1b2038"),
     stone=("#efe8d8", "#aaa4b8"), sand=("#d9c38e", "#8d7f6a"), sand_dk=("#b39a62", "#6a5e4e"),
     copper=("#7cc0a4", "#4d8a7c"), copper_dk=("#4f9a80", "#335f57"), bluesteel=("#6f9fd0", "#4a6a9a"),
     desert=("#ddb07e", "#3a2f50"), glass_dk=("#3b3f52", "#151830"), glass_face=("#5c6278", "#2b3050"),
     glass=("#a9c6dc", "#46507a"), glass_lt=("#d4e6f2", "#6a78a8"), palm=("#4f9a4a", "#234a33"),
     wood=("#8a6a45", "#4a3a30"))
mats("flat", spokes=("#c3cad3", "#5a6a9a"), hands=("#3a3f47", "#5a4a30"), eye_spokes=("#b4bfcb", "#5a6a9a"))
mats(river=("#7fa9cf", "#2c3c6a"), river_lt=("#b3cfe6", "#4a5d92"))
mats("glow", gold=("#e6b450", "#ffd75e"), crown=("#c9d6e3", "#ffd36e"), red_light=("#e8553f", "#ff6b5e"),
     flame=("#ffb347", "#ffd36e"), dial=("#f7f3e6", "#fff3c4"), neon_pink=("#e8609a", "#ff6fb5"),
     neon_cyan=("#4fc8de", "#6ff0ff"), neon_amber=("#f2a33a", "#ffcc5c"), neon_violet=("#9a7bd9", "#c39bff"),
     pyr_edge=("#7a8096", "#ffcc5c"), beam=(None, "#fff7c8"), glint=("#c4dbea", "#ffe9a8"),
     wheel_rim=("#93a2b4", "#8fb8ff"), lamp=("#4a5163", "#ffe9a8"), sign_face=("#efe8d8", "#e2dbee"))
mats("win", win=("#e6eef5", "#232a4a"), win_dk=("#4a5163", "#1f2442"), pod=("#f6f9fb", "#2a3356"))


# =============================================================================================
# Las Vegas (the look of the earlier town, drawn again)


def vegas_far():
    p = Pic(48, 16, tile=True)
    for x in range(48):
        a = 2 * math.pi * x / 48
        top = 5 + rnd(2 * math.sin(2 * a) + 1.5 * math.sin(3 * a + 1))
        p.col(x, top, 15, "desert")
    trims = ["neon_pink", "neon_cyan", "neon_amber", "neon_violet"]
    x = 0
    for i, (w, h) in enumerate([(6, 7), (5, 10), (8, 6), (4, 9), (9, 5), (6, 11), (10, 7)]):
        top = 16 - h
        p.rect(x, top, w, h, "far_dk" if i % 2 else "far_lt")
        p.row(top, x, x + w - 1, trims[i % 4])
        p.windows(x + 1, top + 2, (w + 0) // 2, (h - 1) // 2, chance=0.7)
        x += w
    for px in (17, 44):
        p.col(px, 9, 15, "wood")
        for dx, dy in [(-2, 9), (-1, 8), (0, 8), (1, 8), (2, 9), (-1, 9), (1, 9)]:
            p.put(px + dx, dy, "palm")
    return p


def vegas_tower():
    p = Pic(13, 42)
    p.put(6, 0, "red_light")
    p.col(6, 1, 6, "steel")
    p.row(7, 4, 8, "steel_dk")
    p.row(8, 2, 10, "steel")
    for x in range(1, 12):
        p.window(x, 9, chance=0.75)
    p.row(10, 1, 11, "steel")
    p.row(11, 2, 10, "steel_dk")
    p.row(12, 3, 9, "ink")
    p.row(13, 4, 8, "steel_dk")
    p.rect(5, 14, 3, 27, "steel")
    p.col(6, 14, 40, "steel_dk")
    for y in range(29, 41):
        d = (y - 29) // 3
        p.put(5 - d, y, "steel_dk")
        p.put(7 + d, y, "steel_dk")
    p.row(41, 1, 11, "ink")
    return p


def vegas_pyramid():
    p = Pic(31, 26)
    p.col(15, 0, 9, "beam")
    for y in range(10, 26):
        half = y - 10
        p.row(y, 15 - half, 15, "glass_dk")
        p.row(y, 16, 15 + half, "glass_face")
        p.put(15 - half, y, "pyr_edge")
        p.put(15 + half, y, "pyr_edge")
    p.row(25, 0, 30, "ink")
    return p


def vegas_sign():
    p = Pic(13, 18)
    p.stamp(4, 0, ["..r..", "rrrrr", ".r.r."], {"r": "red_light"})
    for y in range(3, 14):
        half = 6 - abs(y - 8)
        p.row(y, 6 - half, 6 + half, "sign_face")
        p.put(6 - half, y, "neon_amber" if y % 2 else "red_light")
        p.put(6 + half, y, "red_light" if y % 2 else "neon_amber")
    p.put(6, 3, "neon_amber")
    p.put(6, 13, "neon_amber")
    p.row(7, 3, 9, "neon_pink")
    p.row(9, 2, 10, "neon_cyan")
    p.row(11, 4, 8, "neon_pink")
    p.col(4, 14, 17, "steel_dk")
    p.col(8, 14, 17, "steel_dk")
    return p


def vegas_hotel():
    p = Pic(11, 34)
    p.rect(0, 0, 11, 6, "ink")
    for x in range(2, 9):
        p.put(x, 2, "neon_pink" if x % 2 else "neon_violet")
        p.put(x, 3, "neon_violet" if x % 2 else "neon_pink")
    p.rect(1, 6, 9, 28, "pale")
    p.col(9, 6, 33, "far_lt")
    p.windows(2, 8, 4, 13, chance=0.7)
    p.col(0, 8, 31, "neon_cyan")
    p.row(33, 0, 10, "ink")
    return p


# =============================================================================================
# New York (the look of the earlier town, drawn again)


def ny_far():
    p = Pic(48, 16, tile=True)
    x = 0
    sizes = [(4, 12), (5, 8), (3, 14), (6, 10), (4, 13), (5, 7), (4, 11), (6, 9), (3, 14), (5, 10), (3, 8)]
    for i, (w, h) in enumerate(sizes):
        top = 16 - h
        p.rect(x, top, w, h, "far_lt" if i % 2 else "far_dk")
        p.windows(x + 1, top + 1, w // 2, h // 2, chance=0.65)
        if i in (1, 5):     # a wooden water tank on legs
            p.rect(x + 1, top - 3, 3, 2, "wood")
            p.put(x + 1, top - 1, "wood")
            p.put(x + 3, top - 1, "wood")
            p.put(x + 2, top - 4, "wood")
        x += w
    return p


def ny_empire():
    p = Pic(13, 42)
    p.put(6, 0, "red_light")
    p.col(6, 1, 5, "steel")
    p.rect(5, 6, 3, 4, "crown")
    p.rect(4, 10, 5, 4, "crown")
    p.rect(3, 14, 7, 4, "crown")
    p.rect(2, 18, 9, 6, "pale")
    p.rect(1, 24, 11, 18, "pale")
    p.col(11, 24, 41, "far_lt")
    p.col(10, 18, 23, "far_lt")
    p.windows(3, 19, 4, 2, chance=0.7)
    for y in range(25, 41, 2):
        for x in (2, 4, 6, 8, 10):
            p.window(x, y, chance=0.72)
    return p


def ny_chrysler():
    p = Pic(9, 38)
    p.col(4, 0, 6, "steel")
    for y, (x0, x1) in [(7, (3, 5)), (8, (3, 5)), (9, (2, 6)), (10, (2, 6)), (11, (1, 7)), (12, (1, 7))]:
        p.row(y, x0, x1, "steel")
    p.rect(0, 13, 9, 4, "steel")
    for x, y in [(4, 8), (3, 10), (5, 10), (2, 12), (4, 12), (6, 12), (1, 14), (3, 14), (5, 14), (7, 14)]:
        p.put(x, y, "glint")
    p.rect(1, 17, 7, 21, "far_dk")
    p.col(7, 17, 37, "ink")
    p.windows(2, 18, 3, 10, chance=0.65)
    return p


def ny_liberty():
    p = Pic(13, 32)
    for x, y in [(10, 0), (10, 1), (11, 1)]:
        p.put(x, y, "flame")
    p.col(10, 2, 3, "copper_dk")
    for x, y in [(10, 4), (9, 5), (9, 6), (8, 7), (4, 6), (6, 6), (5, 5)]:
        p.put(x, y, "copper")
    p.row(7, 3, 7, "copper")
    p.rect(4, 8, 3, 2, "copper")
    p.rect(3, 10, 6, 2, "copper")
    p.rect(2, 12, 7, 10, "copper")
    for y in range(12, 22):
        p.put(3 + y % 2, y, "copper_dk")
        p.put(6 + y % 2, y, "copper_dk")
    p.rect(1, 13, 2, 3, "copper_dk")
    p.row(22, 2, 8, "copper_dk")
    p.rect(1, 23, 9, 2, "stone")
    p.rect(2, 25, 7, 6, "stone")
    p.col(8, 25, 30, "sand")
    p.put(4, 27, "lamp")
    p.put(6, 27, "lamp")
    p.row(31, 0, 10, "stone")
    return p


def ny_bridge():
    p = Pic(26, 20)

    def cable(x0, y0, x1, y1, sag):
        for x in range(min(x0, x1), max(x0, x1) + 1):
            t = (x - x0) / (x1 - x0)
            p.put(x, rnd(y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)), "steel")

    cable(5, 3, 20, 3, 9)
    cable(5, 3, 0, 14, 0)
    cable(20, 3, 25, 14, 0)
    for x in range(8, 18, 2):
        t = (x - 5) / 15
        top = rnd(3 + 9 * 4 * t * (1 - t))
        p.col(x, top, 14, "spokes")
    for tx in (3, 18):
        p.rect(tx, 2, 5, 18, "sand")
        p.row(2, tx, tx + 4, "sand_dk")
        for ax in (tx + 1, tx + 3):
            p.erase(ax, 5, 1, 6)
            p.erase(ax, 13, 1, 3)
    p.rect(0, 15, 26, 2, "steel_dk")
    for x in range(1, 26, 3):
        p.put(x, 15, "lamp")
    for y in range(17, 20):                    # the East River under the deck
        for x in range(26):
            if p.at(x, y) is None:
                p.put(x, y, "river_lt" if (x + 3 * y) % 7 == 0 else "river")
    return p


# =============================================================================================
# London (the look of the earlier town, drawn again)


def ldn_far():
    p = Pic(48, 16, tile=True)
    for x0, w, h in [(9, 6, 12), (29, 7, 13)]:
        p.rect(x0, 16 - h, w, h, "far_dk")
        p.windows(x0 + 1, 17 - h, w // 2, h // 2, chance=0.6)
    for i in range(8):
        x = i * 6
        p.rect(x, 9, 6, 7, "far_lt" if i % 2 else "pale")
        p.row(8, x + 1, x + 4, "far_dk")
        p.row(7, x + 2, x + 3, "far_dk")
        if i % 3 != 1:
            p.col(x + 4, 5, 6, "ink")      # chimney
        for wx, wy in [(1, 11), (4, 11), (1, 13), (4, 13)]:
            p.window(x + wx, wy, chance=0.6)
        p.rect(x + 2, 13, 2, 3, "ink" if i % 2 else "steel_dk")   # front door
    return p


def ldn_bigben():
    p = Pic(11, 42)
    p.put(5, 0, "gold")
    p.col(5, 1, 3, "ink")
    p.rect(4, 4, 3, 2, "ink")
    p.row(6, 3, 7, "ink")
    p.rect(2, 7, 7, 2, "ink")
    p.put(2, 8, "gold")
    p.put(8, 8, "gold")
    p.row(9, 1, 9, "gold")
    p.rect(1, 10, 9, 3, "sand")
    for x in (3, 5, 7):
        p.col(x, 10, 11, "ink")
    p.rect(0, 13, 11, 8, "sand")
    for y, (x0, x1) in [(14, (4, 6)), (15, (3, 7)), (16, (2, 8)), (17, (2, 8)), (18, (3, 7)), (19, (4, 6))]:
        p.row(y, x0, x1, "dial")
    for x, y in [(5, 15), (5, 16), (5, 17), (6, 17), (7, 17)]:
        p.put(x, y, "hands")
    p.rect(1, 21, 9, 20, "sand")
    for x in (2, 4, 6, 8):
        p.col(x, 21, 40, "sand_dk")
    for y in range(23, 40, 4):
        for x in (3, 5, 7):
            p.window(x, y, 1, 2, "win_dk", chance=0.75)
    p.row(41, 0, 10, "sand_dk")
    return p


def ldn_eye():
    p = Pic(29, 32)
    cx, cy, r = 14, 14, 13
    for k in range(12):
        a = 2 * math.pi * k / 12
        p.line(cx, cy, rnd(cx + r * math.cos(a)), rnd(cy + r * math.sin(a)), "eye_spokes")
    for d in range(360):
        a = math.radians(d)
        p.put(rnd(cx + r * math.cos(a)), rnd(cy + r * math.sin(a)), "wheel_rim")
    for k in range(16):
        a = 2 * math.pi * (k + 0.5) / 16
        p.window(rnd(cx + (r + 1) * math.cos(a)), rnd(cy + (r + 1) * math.sin(a)), m="pod", chance=0.85)
    p.line(cx, cy, 9, 31, "steel_dk")
    p.line(cx, cy, 19, 31, "steel_dk")
    p.rect(cx - 1, cy - 1, 3, 3, "steel_dk")
    p.row(31, 7, 21, "ink")
    return p


def ldn_bridge():
    p = Pic(26, 18)
    for tx in (3, 18):
        p.rect(tx, 4, 5, 14, "stone")
        p.put(tx + 2, 0, "ink")
        p.row(1, tx + 1, tx + 3, "ink")
        p.rect(tx, 2, 5, 2, "ink")
        p.put(tx, 1, "ink")
        p.put(tx + 4, 1, "ink")
        p.window(tx + 2, 6, 1, 2, "win_dk", chance=0.8)
        p.window(tx + 2, 10, 1, 2, "win_dk", chance=0.8)
        p.erase(tx + 1, 13, 3, 5)
    p.rect(8, 5, 10, 2, "bluesteel")
    for x in range(8, 18, 2):
        p.put(x, 5, "glass_lt")
    p.line(3, 6, 0, 12, "bluesteel")
    p.line(22, 6, 25, 12, "bluesteel")
    p.row(13, 0, 25, "bluesteel")
    p.row(14, 0, 25, "steel_dk")
    return p


def ldn_shard():
    p = Pic(11, 40)
    for y in range(40):
        h = rnd(5 * (y + 2) / 41)
        for x in range(5 - h, 6 + h):
            p.put(x, y, "glass" if x < 5 else "glass_lt" if x > 5 else "steel_dk")
        if h >= 2 and y % 3 == 1:
            p.put(5 - h + 1 + y % 2, y, "glint")
            p.put(5 + h - 1 - y % 2, y, "glint")
    for x, y in [(5, 0), (4, 2), (6, 3)]:
        p.put(x, y, "glint")
    return p


# =============================================================================================
# Seoul

mats(mtn=("#93adb0", "#222a4a"), mtn_lt=("#adc2c2", "#2a3354"), mtn_rock=("#c4d0cd", "#323b5c"),
     apt=("#ece6d8", "#3b426b"), apt_sd=("#d2c9b6", "#30375c"), apt_roof=("#bdb3a0", "#2a3052"),
     low_a=("#c9c1b2", "#2f3557"), low_b=("#aeb6bd", "#2a3052"),
     hill=("#5f9c57", "#22392f"), hill_dk=("#4c8648", "#1c3029"), hill_lt=("#7ab468", "#2a4436"),
     twr_base=("#d9dde2", "#4b5378"),
     gate_ridge=("#3b3f49", "#1d2030"), gate_roof=("#545b68", "#2b3040"), gate_tile=("#646c7a", "#343a4c"),
     gate_stone=("#d5cbb5", "#8c8170"), gate_joint=("#bcb29b", "#766c5e"), gate_arch=("#3e3838", "#191521"),
     gate_green=("#3f8a73", "#2e5f57"), gate_blue=("#4d7eae", "#36577c"), gate_red=("#ad3a2f", "#a8483b"),
     lwt_l=("#a3cbee", "#3e5f9e"), lwt_r=("#74a9db", "#30508a"), lwt_edge=("#5f93c6", "#284378"),
     lwt_lit=("#c9e3f7", "#4d72b4"),
     mall=("#d7dce1", "#444b6e"), mall_sd=("#b9c1c9", "#3a4063"), mall_top=("#a9b2bb", "#353b5d"))
mats("glow", twr=("#f1f3f5", "#b9c3ef"), twr_sd=("#c7cfd8", "#8e9ad2"), twr_red=("#d8473c", "#ff7a6e"),
     hill_lamp=("#5f9c57", "#ffd98a"), lwt_seam=("#e4f2fd", "#e3ebff"), lwt_crown=("#d3e8f8", "#fff0c4"))
mats("win", apt_win=("#b4c4cf", "#272d4d"), twr_win=("#5d6e80", "#38406a"), lwt_win_l=("#8dbde8", "#2f4b85"),
     lwt_win_r=("#6399cf", "#273f72"), gate_lattice=("#5e9b84", "#3a5a5a"), mall_glass=("#9fb8ca", "#3b4466"),
     low_win=("#8e9aa4", "#262b48"))


def seoul_far():
    p = Pic(48, 22, tile=True)
    tops = []
    for x in range(48):
        a = 2 * math.pi * x / 48
        hgt = 12.5 + 4.5 * math.sin(a + 0.4) + 2.4 * math.sin(2 * a + 2.1) + 1.4 * math.sin(3 * a + 0.2)
        tops.append(22 - rnd(hgt))
    for x, top in enumerate(tops):
        p.col(x, top, 21, "mtn")
        left, right = tops[x - 1], tops[(x + 1) % 48]
        if top <= left:                       # the sunlit (left-facing) slope
            p.put(x, top, "mtn_lt")
            p.put(x, top + 1, "mtn_lt")
        if top < 8 and h01("rock", x) < 0.6:   # bare granite near the peaks
            p.put(x, top + 2 + int(h01("rk", x) * 2), "mtn_rock")
    # low town at the foot
    x = 0
    k = 0
    while x < 48:
        w = 3 + int(h01("lw", k) * 3)
        h = 2 + int(h01("lh", k) * 3)
        m = "low_a" if k % 2 else "low_b"
        p.rect(x, 22 - h, w, h, m)
        if h >= 3:
            p.window(x + 1, 22 - h + 1, chance=0.55, m="low_win")
        x += w
        k += 1
    # apartment slabs
    for i, (x, w, h) in enumerate([(1, 8, 15), (12, 7, 11), (22, 8, 16), (34, 8, 13), (44, 3, 6)]):
        top = 22 - h
        p.rect(x, top, w, h, "apt")
        p.col(x + w - 1, top, 21, "apt_sd")
        p.row(top, x, x + w - 1, "apt_roof")
        if w >= 7:
            p.rect(x + 1, top - 1, 3, 1, "apt_roof")     # the machine room on the roof
            for y in range(top + 2, 21, 2):
                for wx in range(x + 1, x + w - 2, 2):
                    p.window(wx, y, 2, 1, "apt_win", chance=0.62)
        else:
            p.windows(x, top + 2, 1, (h - 2) // 2, m="apt_win", chance=0.6)
    return p


def seoul_namsan():
    w = 34
    p = Pic(w, 42)
    c = (w - 1) / 2
    tops = []
    for x in range(w):
        d = abs(x - c) / (w / 2)
        hgt = 12.5 * max(0.0, 1 - d ** 2.2) ** 0.7
        tops.append(42 - rnd(hgt))
    # treetops: small bumps along the ridge
    for x in range(1, w - 1, 3):
        if tops[x] < 41:
            k = 1 if h01("bump", x) < 0.7 else 0
            tops[x] -= k
            tops[x + 1] -= k
    for x, top in enumerate(tops):
        if top > 41:
            continue
        p.col(x, top, 41, "hill")
        if x < c - 2:
            p.put(x, top, "hill_lt")
            if x < c - 8:
                p.put(x, top + 1, "hill_lt")
    # rows of round tree crowns: a lit top, a shaded underside
    for j, y in enumerate(range(31, 42, 3)):
        for x in range((j % 2) * 2, w, 4):
            if p.at(x, y - 1) and p.at(x + 1, y - 1):
                p.put(x, y, "hill_dk")
                p.put(x + 1, y, "hill_dk")
                if x < c:
                    p.put(x, y - 1, "hill_lt")
    for x in range(int(c) + 4, w):                # the shaded east side
        for y in range(tops[x] + 1, 42):
            if (x + y) % 3 == 0:
                p.put(x, y, "hill_dk")
    # lamps along the winding path up the hill (only seen at night)
    for x, y in [(5, 40), (8, 39), (11, 37), (9, 35), (13, 34), (22, 39), (25, 38), (28, 40)]:
        if p.at(x, y):
            p.put(x, y, "hill_lamp")
    # N Seoul Tower: a slim white shaft, a round lookout, a red and white antenna
    top = min(tops[16], tops[17])
    p.rect(14, top - 2, 6, 2, "twr_base")
    p.col(16, 14, top - 3, "twr")
    p.col(17, 14, top - 3, "twr_sd")
    p.row(13, 15, 18, "twr_sd")
    p.row(12, 14, 19, "twr")
    p.row(11, 13, 20, "twr")
    for x in range(13, 21):
        p.window(x, 10, m="twr_win", chance=0.8)
    p.row(9, 13, 20, "twr")
    p.row(8, 14, 19, "twr_sd")
    p.row(7, 15, 18, "twr")
    for y in range(2, 7):
        m = "twr_red" if y in (3, 5) else "twr"
        p.put(16, y, m)
        p.put(17, y, m)
    p.col(16, 0, 1, "twr_sd")
    p.put(16, 0, "red_light")
    return p


GATE = [
    "......r...............r......",
    ".......rrrrrrrrrrrrrrr.......",
    "..R..RRRRRRRRRRRRRRRRRRR..R..",
    "..RRRTRRRTRRRTRRRTRRRTRRRRR..",
    "....RRRRRRRRRRRRRRRRRRRRR....",
    ".....gbgbgbgbgbgbgbgbgbg.....",
    "......pllpllpllllpllpllp.....",
    "......pllpllpllllpllpllp.....",
    "R...RRRRRRRRRRRRRRRRRRRRR...R",
    "RRRRTRRRTRRRTRRRTRRRTRRRTRRRR",
    "..RRRRRRRRRRRRRRRRRRRRRRRRR..",
    "...gbgbgbgbgbgbgbgbgbgbgb....",
    ".SSSSSSSSSSSSSSSSSSSSSSSSSSS.",
    ".SSSSSSSSSSSDDDDDSSSSSSSSSSS.",
    ".SSSSSDDDSSDDDDDDDSSDDDSSSSS.",
    ".SSSSDDDDDSDDDDDDDSDDDDDSSSS.",
    ".SSSSDDDDDSDDDDDDDSDDDDDSSSS.",
]


def seoul_gate():
    p = Pic(29, 17)
    key = {"r": "gate_ridge", "R": "gate_roof", "T": "gate_tile", "g": "gate_green", "b": "gate_blue",
           "p": "gate_red", "l": "gate_lattice", "S": "gate_stone", "D": "gate_arch"}
    p.stamp(0, 0, GATE, key, chance=0.85)
    for y in range(13, 17):                    # stone courses
        for x in range(1, 28):
            if p.at(x, y) == "gate_stone" and (x + (y % 2) * 2) % 4 == 0:
                p.put(x, y, "gate_joint")
    return p


def seoul_lotte():
    w = 17
    p = Pic(w, 43)
    cx = 8
    # the mall at its foot
    p.rect(0, 38, w, 5, "mall")
    p.row(38, 0, w - 1, "mall_top")
    p.col(w - 1, 39, 42, "mall_sd")
    for x in range(1, w - 1, 3):
        p.window(x, 40, 2, 1, m="mall_glass", chance=0.9)
    # the tower: a long, gentle taper with a bright seam down its face
    for y in range(4, 38):
        t = (y - 4) / 33
        hw = rnd(1.0 + 4.3 * t ** 0.85)
        for x in range(cx - hw, cx + hw + 1):
            if x == cx:
                m = "lwt_seam"
            elif x == cx + hw:
                m = "lwt_edge"
            elif x == cx - hw:
                m = "lwt_lit"
            else:
                m = "lwt_l" if x < cx else "lwt_r"
            p.put(x, y, m)
        if y >= 7 and y % 2 == 1:
            for x in range(cx - hw + 1, cx + hw):
                if x != cx and h01("lw", x, y) < 0.8:
                    p.window(x, y, m="lwt_win_l" if x < cx else "lwt_win_r", chance=0.42)
    # the split crown
    p.stamp(cx - 1, 0, ["c.c", "c.c", "c.c", "cSc"], {"c": "lwt_crown", "S": "lwt_seam"})
    return p


# =============================================================================================
# Countryside (Japan)

mats(alps=("#97b6cb", "#1e2947"), alps_lt=("#b3cadb", "#27335a"), hill_back=("#88b99c", "#233849"), hill_front=("#6ea85d", "#20372e"), hill_tree=("#5a9550", "#1a2e27"),
     paddy=("#a8d066", "#2b4332"), paddy_ln=("#8fbd54", "#24392c"),
     tiny_wall=("#ece6d6", "#4a4c63"), tiny_roof=("#56606e", "#262b3c"),
     torii=("#d9462f", "#9d3d36"), torii_top=("#2e2a2c", "#18161f"),
     trunk=("#7b5b40", "#3a2e2e"), trunk_dk=("#5f4430", "#2c2428"),
     leaf=("#3f7e4b", "#1d3529"), leaf_lt=("#58995a", "#26432f"), leaf_dk=("#2f6741", "#172a22"),
     rope=("#e7dbb0", "#8f8870"), shide=("#ffffff", "#b9bccb"),
     hokora=("#9b6b42", "#4e3a33"), hokora_roof=("#4d4f55", "#24252f"), stone_base=("#aaa79c", "#55566a"),
     roof=("#4e5968", "#272e3e"), roof_lt=("#606c7c", "#30384a"), roof_ridge=("#383f4b", "#1a1f2c"),
     plaster=("#efe9da", "#5d5c73"), timber=("#6f4f36", "#352a2c"), deck=("#a67c52", "#4c3d38"),
     found=("#a9a499", "#4a4b5c"), hedge=("#4d8a45", "#1f3a2c"), hedge_lt=("#62a052", "#28452f"),
     pole=("#a19d93", "#5b5c70"), pole_sd=("#7f7b72", "#46475a"), arm=("#6b6861", "#383a4c"),
     mirror_pole=("#e8742f", "#9a5236"), mirror=("#cfe4f0", "#5d7593"),
     vend=("#eef1f4", "#6c7290"), vend_sd=("#c8ced6", "#565c78"), grass=("#5e9a4c", "#203a2c"))
mats("flat", wire=("#5d626c", "#3a416b"))
mats("glow", insul=("#eeeeea", "#a9adbf"), street_lamp=("#e0e4e6", "#fff1b0"), vend_glow=("#9ec7e6", "#e9f6ff"),
     hokora_lamp=("#9b6b42", "#ffd36e"), can_r=("#e0574f", "#ff8a7a"), can_y=("#f2c94c", "#ffe28a"),
     can_b=("#4a8fd6", "#8cc2ff"))
mats("flat", shoji_bar=("#b89a74", "#5a4a40"))
mats("win", shoji=("#efe7cf", "#3a3a52"), glassdoor=("#c3d4db", "#33364f"), tiny_win=("#ece6d6", "#2a2d45"))


def country_far():
    H = 24
    p = Pic(48, H, tile=True)

    def ridge(x, base, waves):
        a = 2 * math.pi * x / 48
        return base + sum(amp * math.sin(k * a + ph) for k, amp, ph in waves)

    # blue mountains far away, then green hills, then the paddies
    tops = [H - rnd(ridge(x, 14, [(1, 5, 1.1), (2, 2.6, 0.2), (3, 1.2, 2.4)])) for x in range(48)]
    for x, top in enumerate(tops):
        p.col(x, top, H - 1, "alps")
        if top <= tops[x - 1]:
            p.put(x, top, "alps_lt")
    for x in range(48):
        top = H - rnd(ridge(x, 9, [(1, 2.2, 3.4), (2, 1.5, 1.7), (3, 0.7, 0.3)]))
        p.col(x, top, H - 1, "hill_back")
    for x in range(48):
        top = H - rnd(ridge(x, 5.5, [(1, 2.0, 0.4), (2, 1.3, 2.6), (4, 0.6, 0)]))
        p.col(x, top, H - 1, "hill_front")
        if h01("crown", x) < 0.45:
            p.put(x, top - 1, "hill_tree")
        for y in range(top + 1, H):
            if h01("tree", x, y) < 0.25:
                p.put(x, y, "hill_tree")
    hx, base = 31, H - 3                    # a far-off farmhouse
    p.rect(hx, base - 2, 5, 2, "tiny_wall")
    p.row(base - 3, hx - 1, hx + 5, "tiny_roof")
    p.row(base - 4, hx, hx + 4, "tiny_roof")
    p.window(hx + 1, base - 2, m="tiny_win", chance=0.9)
    p.window(hx + 3, base - 2, m="tiny_win", chance=0.5)
    p.rect(0, H - 2, 48, 2, "paddy")
    for x in range(0, 48, 4):
        p.put(x, H - 2, "paddy_ln")
        p.put(x + 2, H - 1, "paddy_ln")
    return p


def country_shrine():
    w = 28
    p = Pic(w, 24)
    # the sacred tree
    for cx, cy, rx, ry, m in [(20, 9, 7.5, 7.5, "leaf"), (15, 11, 4, 4, "leaf"), (24, 11, 3.5, 4.5, "leaf"),
                              (19, 4, 5, 4, "leaf"), (22, 13, 5, 3.5, "leaf_dk"), (17, 6, 3, 2.5, "leaf_lt"),
                              (22, 3, 2.5, 2, "leaf_lt"), (14, 10, 2, 2, "leaf_lt")]:
        p.oval(cx, cy, rx, ry, m)
    for y in range(1, 17):
        for x in range(10, w):
            if p.at(x, y) == "leaf" and h01("lf", x, y) < 0.18:
                p.put(x, y, "leaf_dk")
    p.rect(19, 15, 3, 9, "trunk")
    p.col(21, 15, 23, "trunk_dk")
    p.put(18, 23, "trunk")
    p.put(22, 23, "trunk_dk")
    p.row(17, 18, 22, "rope")                  # the straw rope and its paper zigzags
    p.put(19, 18, "shide")
    p.put(21, 18, "shide")
    p.put(19, 19, "shide")
    # a little shrine house
    p.row(17, 12, 16, "hokora_roof")
    p.row(18, 11, 17, "hokora_roof")
    p.rect(12, 19, 5, 3, "hokora")
    p.col(14, 19, 21, "hokora_lamp")
    p.row(22, 11, 17, "stone_base")
    p.row(23, 10, 18, "stone_base")
    # the torii in front
    p.stamp(0, 12, [
        "k.........k",
        "kkkkkkkkkkk",
        ".rrrrrrrrr.",
        "..r..r..r..",
        "..r.....r..",
        "rrrrrrrrrrr",
        "..r.....r..",
        "..r.....r..",
        "..r.....r..",
        "..r.....r..",
        "..r.....r..",
        ".kkk...kkk.",
    ], {"k": "torii_top", "r": "torii"})
    return p


FARMHOUSE = [
    "........d............d........",
    "........dddddddddddddd........",
    "......RRRRRRRRRRRRRRRRRR......",
    ".....RRRRRRRRRRRRRRRRRRRR.....",
    "...RRRRRRRRRRRRRRRRRRRRRRRR...",
    ".LLLLLLLLLLLLLLLLLLLLLLLLLLLL.",
    "...tPPPPtPPPPPPPPPPtPPPPPt....",
    "...tPPssPPPPtPPPPPPPPssPPt....",
    "...tPPssPPPPtPPPPPPPPssPPt....",
    "...ttttttttttttttttttttttt....",
    ".RRRRRRRRRRRRRRRRRRRRRRRRRRR..",
    "LLLLLLLLLLLLLLLLLLLLLLLLLLLLL.",
    "...tooootoooootggggtooootPt...",
    "...tooootoooootggggtooootPt...",
    "...tooootoooootggggtooootPt...",
    "...tttttttttttttttttttttttt...",
    "..eeeeeeeeeeeeeeeeeeeeeeeee...",
    "..ffffffffffffffffffffffffff..",
]


def country_farmhouse():
    p = Pic(30, 18)
    # s, o and g only mark where the screens and the glass door go; they are drawn as windows below
    key = {"d": "roof_ridge", "R": "roof", "L": "roof_lt", "P": "plaster", "t": "timber", "s": "plaster",
           "o": "plaster", "g": "plaster", "e": "deck", "f": "found"}
    p.stamp(0, 0, FARMHOUSE, key)
    for x in range(4, 28, 3):                  # tile seams on the main roof
        p.put(x, 3, "roof_lt")
    # paper screens and a glass door, each lit or dark as a whole at night
    p.window(6, 7, 2, 2, "glassdoor", chance=0.5)
    p.window(21, 7, 2, 2, "glassdoor", chance=0.8)
    for x, w in [(4, 4), (9, 5), (20, 4)]:
        p.window(x, 12, w, 3, "shoji", chance=0.7)
    p.window(15, 12, 4, 3, "glassdoor", chance=0.6)
    for x in (5, 11, 21):                      # the screens' lattice
        p.col(x + 1, 12, 14, "shoji_bar")
    # a trimmed hedge at the left
    p.rect(0, 13, 3, 4, "hedge")
    p.put(1, 13, "hedge_lt")
    p.put(0, 14, "hedge_lt")
    return p


def country_poles():
    w = 46
    p = Pic(w, 24)
    poles = [3, 22, 41]
    for x in poles:
        p.col(x, 2, 23, "pole")
        p.col(x + 1, 2, 23, "pole_sd")
        p.row(4, x - 1, x + 2, "arm")
        p.put(x - 1, 3, "insul")
        p.put(x + 2, 3, "insul")
    # three wires between each pair of poles, each sagging its own way
    for a, b in zip(poles, poles[1:]):
        for x0, x1, y0, sag in [(a + 2, b - 1, 3, 2.6), (a + 1, b, 11, 1.6)]:
            prev = None
            for x in range(x0 + 1, x1):
                t = (x - x0) / (x1 - x0)
                y = rnd(y0 + sag * 4 * t * (1 - t))
                p.put(x, y, "wire")
                if prev is not None and abs(y - prev) > 1:
                    p.col(x, prev, y, "wire")
                prev = y
    # a transformer on the middle pole, a street lamp on the last
    p.rect(poles[1] + 2, 13, 2, 3, "steel")
    p.put(poles[1] + 3, 13, "steel_dk")
    p.row(9, poles[2] - 3, poles[2] - 1, "arm")
    p.put(poles[2] - 3, 10, "street_lamp")
    # a curved road mirror on its own orange post
    p.stamp(29, 7, [".ooo.", "ommmo", "ommmo", ".ooo."], {"o": "mirror_pole", "m": "mirror"})
    p.col(31, 11, 23, "mirror_pole")
    # a vending machine
    vx = 13
    p.rect(vx, 17, 4, 7, "vend")
    p.col(vx + 3, 17, 23, "vend_sd")
    p.row(18, vx, vx + 2, "vend_glow")
    for i, m in enumerate(["can_r", "can_y", "can_b"]):
        p.put(vx + i, 19, m)
    p.row(21, vx, vx + 1, "vend_sd")
    # tufts of grass at the foot of the poles
    for x in poles:
        p.row(23, x - 1, x + 2, "grass")
        p.put(x - 1, 22, "grass")
    return p


# =============================================================================================
# Countryside (Korea)

mats(kr_mtn_back=("#8fb4a6", "#1f2d45"), kr_mtn_back_lt=("#a9c8bb", "#283a55"),
     kr_mtn=("#5f9a5a", "#1c3329"), kr_mtn_lt=("#78b067", "#244232"), kr_mtn_dk=("#4b8249", "#162a22"),
     kr_paddy=("#9fca62", "#2a4231"), kr_paddy_ln=("#86b552", "#22382a"),
     kr_vinyl=("#eef2f0", "#5d6478"), kr_vinyl_sd=("#c9d3d0", "#474e63"), kr_vinyl_rib=("#aab8b4", "#3c4257"),
     kr_tiny_wall=("#efe9dc", "#4a4c63"), kr_tiny_roof=("#3f7fb8", "#243553"),
     kr_wall_stone=("#b5ad9c", "#4d4c5c"), kr_wall_stone_lt=("#cdc6b5", "#5b5a6c"), kr_wall_joint=("#8f877a", "#36364a"),
     kr_wall_cap=("#575d66", "#262a39"),
     kr_jang_wood=("#c9a77a", "#5e5048"), kr_jang_sd=("#a8865d", "#4b4039"), kr_jang_hat=("#2d2a2c", "#151420"),
     kr_jang_red=("#c2463a", "#6e3636"), kr_jang_blue=("#3d7fa8", "#2c4a68"), kr_jang_ink=("#2d2a2c", "#1a1824"),
     kr_jang_eye=("#ffffff", "#c4c2cc"), kr_mound=("#8a7b5c", "#3a3a40"),
     kr_sotdae=("#a68459", "#4e4239"), kr_bird=("#6e5038", "#3a302e"),
     kr_house_wall=("#f1ece0", "#5b5b72"), kr_house_sd=("#d9d2c2", "#4b4b60"), kr_house_base=("#a59d8f", "#3f3f52"),
     kr_house_roof=("#3d86c4", "#27406a"), kr_house_roof_lt=("#5fa2d6", "#30497a"), kr_house_roof_dk=("#2c6a9e", "#1d3257"),
     kr_porch=("#b9c2c8", "#4a5064"), kr_post=("#d9dde0", "#5a5f74"), kr_chimney=("#8c8478", "#3a3a4c"),
     kr_dish=("#e8eaec", "#6c7088"), kr_tank=("#2f6fae", "#233a60"),
     kr_kaki_leaf=("#4f8f43", "#1d3527"), kr_kaki_leaf_lt=("#6aa653", "#26432f"), kr_kaki_leaf_dk=("#3d7438", "#172b21"),
     kr_kaki_trunk=("#6e5038", "#352b2c"), kr_kaki=("#f08a24", "#8a5a3a"),
     kr_zelk=("#4c8a46", "#1b3226"), kr_zelk_lt=("#66a356", "#24402e"), kr_zelk_dk=("#3a7139", "#152820"),
     kr_zelk_trunk=("#6b5643", "#33292b"),
     kr_jeong_roof=("#4f5560", "#242836"), kr_jeong_roof_lt=("#666d7a", "#2f3445"), kr_jeong_wood=("#7a5538", "#3a2e2e"),
     kr_jeong_floor=("#b08a5c", "#4d4039"), kr_jeong_stone=("#a9a497", "#4a4b5c"),
     kr_pole=("#b4b2ab", "#5e6072"), kr_pole_sd=("#8f8d86", "#484a5c"), kr_arm=("#6b6861", "#383a4c"),
     kr_trans=("#9aa2a8", "#4f566a"), kr_trans_dk=("#737b82", "#3e4458"),
     kr_horn=("#e6e8ea", "#8a8fa3"), kr_horn_dk=("#b5bac0", "#62677c"),
     kr_mirror_pole=("#e8742f", "#9a5236"), kr_mirror=("#cfe4f0", "#5d7593"), kr_grass=("#5e9a4c", "#203a2c"))
mats("flat", kr_wire=("#5d626c", "#3a416b"))
mats("glow", kr_insul=("#eeeeea", "#a9adbf"), kr_lamp=("#e0e4e6", "#fff1b0"), kr_jeong_lamp=("#7a5538", "#ffd36e"))
mats("win", kr_glass=("#b8d3e0", "#2d334d"), kr_tiny_win=("#efe9dc", "#2a2d45"))


def kr_far():
    H = 24
    p = Pic(48, H, tile=True)

    def ridge(x, base, waves):
        a = 2 * math.pi * x / 48
        return base + sum(amp * math.sin(k * a + ph) for k, amp, ph in waves)

    # soft blue-green mountains behind, then the near wooded hills, rounder and lower than the Alps
    tops = [H - rnd(ridge(x, 12, [(1, 3.6, 0.3), (2, 2.4, 1.9), (3, 1.0, 0.8)])) for x in range(48)]
    for x, top in enumerate(tops):
        p.col(x, top, H - 1, "kr_mtn_back")
        if top <= tops[x - 1]:
            p.put(x, top, "kr_mtn_back_lt")
    near = [H - rnd(ridge(x, 7, [(1, 2.4, 2.6), (2, 1.6, 0.5), (3, 0.9, 2.2), (5, 0.4, 1)])) for x in range(48)]
    for x, top in enumerate(near):
        p.col(x, top, H - 1, "kr_mtn")
        if top <= near[x - 1]:
            p.put(x, top, "kr_mtn_lt")
        for y in range(top + 1, H):
            if h01("krtree", x, y) < 0.22:
                p.put(x, y, "kr_mtn_dk")
            elif h01("krtl", x, y) < 0.08:
                p.put(x, y, "kr_mtn_lt")
    # a row of vinyl greenhouses and a far-off house with a blue roof
    for gx in (34, 40):
        p.stamp(gx, H - 5, [".vvvv.", "vvvvvv", "vrvvrv", "srsssr"],
                {"v": "kr_vinyl", "r": "kr_vinyl_rib", "s": "kr_vinyl_sd"})
    hx, base = 23, H - 2
    p.rect(hx, base - 2, 5, 2, "kr_tiny_wall")
    p.row(base - 3, hx - 1, hx + 5, "kr_tiny_roof")
    p.window(hx + 1, base - 2, m="kr_tiny_win", chance=0.9)
    p.window(hx + 3, base - 2, m="kr_tiny_win", chance=0.4)
    p.rect(0, H - 2, 48, 2, "kr_paddy")
    for x in range(0, 48, 4):
        p.put(x, H - 2, "kr_paddy_ln")
        p.put(x + 2, H - 1, "kr_paddy_ln")
    return p


def kr_jangseung():
    """The village guardians: a pair of jangseung by a stone wall, and a sotdae (a pole with a
    wooden bird) behind them."""
    w = 26
    p = Pic(w, 24)
    # the stone wall (doldam) with a tiled cap, running behind
    for y in range(17, 24):
        for x in range(0, w):
            p.put(x, y, "kr_wall_stone")
    p.row(16, 0, w - 1, "kr_wall_cap")
    p.row(15, 1, w - 2, "kr_wall_cap")
    for y in range(17, 24):
        off = (y % 2) * 2
        for x in range(off, w, 4):
            p.put(x, y, "kr_wall_joint")
            if x + 1 < w and h01("krst", x, y) < 0.5:
                p.put(x + 1, y, "kr_wall_stone_lt")
    # the sotdae: a tall thin pole, a wooden duck on top
    sx = 20
    p.col(sx, 2, 23, "kr_sotdae")
    p.stamp(sx - 2, 0, [".bb..", "bbbbb", "..bbb"], {"b": "kr_bird"})
    p.put(sx + 2, 1, "kr_bird")
    p.put(sx - 3, 0, "kr_bird")
    # Cheonha daejanggun: a black hat, the big eyes, the grin, a red body with an ink column
    A = [
        "..kkk..",
        "..kkk..",
        "kkkkkkk",
        ".WWWWW.",
        ".eWWWe.",
        ".WWnWW.",
        ".WtttW.",
        ".WWWWW.",
        "..rrr..",
        "..rkr..",
        "..rkr..",
        "..rkr..",
        "..rkr..",
        "..rrr..",
        "..rrr..",
        ".mmmmm.",
    ]
    key = {"k": "kr_jang_hat", "W": "kr_jang_wood", "e": "kr_jang_ink", "n": "kr_jang_sd", "t": "kr_jang_eye",
           "r": "kr_jang_red", "m": "kr_mound"}
    p.stamp(2, 24 - len(A), A, key)
    # Jiha yeojanggun: no hat, a rounded head, a blue body
    B = [
        "..WWW..",
        ".WWWWW.",
        ".eWWWe.",
        ".WWnWW.",
        ".WtttW.",
        ".WWWWW.",
        "..bbb..",
        "..bkb..",
        "..bkb..",
        "..bkb..",
        "..bkb..",
        "..bbb..",
        "..bbb..",
        ".mmmmm.",
    ]
    key["b"] = "kr_jang_blue"
    p.stamp(10, 24 - len(B), B, key)
    return p


def kr_house():
    """A village house: cream walls under a blue roof, a glassed porch, a satellite dish and a water
    tank on top, and a persimmon tree heavy with fruit beside it."""
    w = 32
    p = Pic(w, 19)
    # the persimmon tree, behind the house's right end
    for cx, cy, rx, ry, m in [(25, 6, 6, 5, "kr_kaki_leaf"), (21, 8, 3.5, 3.5, "kr_kaki_leaf"),
                              (28, 8, 3.5, 4, "kr_kaki_leaf"), (24, 3, 3.5, 2.5, "kr_kaki_leaf_lt"),
                              (27, 10, 4, 2.5, "kr_kaki_leaf_dk")]:
        p.oval(cx, cy, rx, ry, m)
    p.rect(24, 11, 2, 8, "kr_kaki_trunk")
    p.put(23, 12, "kr_kaki_trunk")
    p.put(26, 13, "kr_kaki_trunk")
    for x, y in [(21, 6), (24, 4), (27, 7), (29, 5), (23, 9), (26, 10), (30, 9), (20, 9), (25, 7), (28, 11)]:
        p.put(x, y, "kr_kaki")
    # the house
    x0, x1 = 1, 21
    p.row(6, x0 + 3, x1 - 3, "kr_house_roof_dk")          # a low hipped roof, its ridge
    p.row(7, x0 + 2, x1 - 2, "kr_house_roof_lt")
    p.row(8, x0 + 1, x1 - 1, "kr_house_roof")
    p.row(9, x0, x1, "kr_house_roof")
    p.row(10, x0 - 1, x1 + 1, "kr_house_roof_dk")
    for x in range(x0 + 2, x1 - 1, 2):
        p.put(x, 8, "kr_house_roof_lt")
    p.rect(x0 + 13, 4, 1, 2, "kr_chimney")                 # a stovepipe and a satellite dish
    p.stamp(x0 + 4, 3, [".dd", "ddd", ".d."], {"d": "kr_dish"})
    p.rect(x0 + 16, 4, 3, 2, "kr_tank")                    # a blue water tank on the roof
    p.rect(x0, 11, x1 - x0 + 1, 6, "kr_house_wall")
    p.col(x1, 11, 16, "kr_house_sd")
    # the glassed-in porch along the front, a door, a small window
    p.rect(x0 + 1, 12, 11, 4, "kr_porch")
    for i, wx in enumerate(range(x0 + 2, x0 + 12, 3)):
        p.window(wx, 12, 2, 4, "kr_glass", chance=0.75 if i in (1, 2) else 0.45)
    p.window(x0 + 14, 12, 2, 2, "kr_glass", chance=0.5)
    p.window(x0 + 17, 12, 2, 2, "kr_glass", chance=0.6)
    p.row(17, x0 - 1, x1 + 1, "kr_house_base")
    p.row(18, x0 - 1, x1 + 1, "kr_house_base")
    return p


def kr_poles():
    """The village lane: concrete poles with sagging wires and the village loudspeakers, a big
    zelkova shading a little pavilion (jeongja), a road mirror."""
    w = 46
    p = Pic(w, 24)
    poles = [1, 29, 43]
    for x in poles:
        p.col(x, 2, 23, "kr_pole")
        p.col(x + 1, 2, 23, "kr_pole_sd")
        p.row(4, x - 1, x + 2, "kr_arm")
        p.put(x - 1, 3, "kr_insul")
        p.put(x + 2, 3, "kr_insul")
    for a, b in zip(poles, poles[1:]):
        for x0, x1, y0, sag in [(a + 2, b - 1, 3, 2.4), (a + 1, b, 9, 1.6)]:
            prev = None
            for x in range(x0 + 1, x1):
                t = (x - x0) / (x1 - x0)
                y = rnd(y0 + sag * 4 * t * (1 - t))
                p.put(x, y, "kr_wire")
                if prev is not None and abs(y - prev) > 1:
                    p.col(x, prev, y, "kr_wire")
                prev = y
    # the old zelkova by the lane, in front of the first pole
    for cx, cy, rx, ry, m in [(10, 8, 8.5, 6, "kr_zelk"), (4, 11, 4, 3, "kr_zelk"), (16, 10, 4, 3.5, "kr_zelk"),
                              (9, 4, 5.5, 3.5, "kr_zelk_lt"), (12, 11, 5.5, 2.5, "kr_zelk_dk")]:
        p.oval(cx, cy, rx, ry, m)
    for y in range(1, 15):
        for x in range(0, 20):
            if p.at(x, y) == "kr_zelk" and h01("zk", x, y) < 0.16:
                p.put(x, y, "kr_zelk_dk")
    p.rect(9, 12, 3, 12, "kr_zelk_trunk")
    p.put(8, 23, "kr_zelk_trunk")
    p.put(12, 23, "kr_zelk_trunk")
    p.put(8, 13, "kr_zelk_trunk")
    p.put(12, 14, "kr_zelk_trunk")
    # the pavilion in its shade: a tiled roof with upturned ends, four posts, a raised wooden floor
    J = [
        "......ddddd......",
        "k...RRRRRRRRR...k",
        "kRRRRRRRRRRRRRRRk",
        ".LLLLLLLLLLLLLLL.",
        "..w...w...w...w..",
        "..w...w.l.w...w..",
        "..w...w...w...w..",
        ".fffffffffffffff.",
        "..w...........w..",
        ".sssssssssssssss.",
    ]
    p.stamp(12, 14, J, {"d": "kr_jeong_roof", "k": "kr_jeong_roof_lt", "R": "kr_jeong_roof", "L": "kr_jeong_roof_lt",
                        "w": "kr_jeong_wood", "f": "kr_jeong_floor", "s": "kr_jeong_stone", "l": "kr_jeong_lamp"})
    # a transformer and the village loudspeakers on the middle pole, a lamp on the last
    q = poles[1]
    p.rect(q + 2, 11, 2, 4, "kr_trans")
    p.col(q + 3, 11, 14, "kr_trans_dk")
    p.stamp(q - 3, 5, ["hh.", "hhH", "hh."], {"h": "kr_horn", "H": "kr_horn_dk"})
    p.stamp(q + 2, 5, [".hh", "Hhh", ".hh"], {"h": "kr_horn", "H": "kr_horn_dk"})
    p.row(9, poles[2] - 3, poles[2] - 1, "kr_arm")
    p.put(poles[2] - 3, 10, "kr_lamp")
    # a road mirror on its orange post
    p.stamp(35, 8, [".ooo.", "ommmo", "ommmo", ".ooo."], {"o": "kr_mirror_pole", "m": "kr_mirror"})
    p.col(37, 12, 23, "kr_mirror_pole")
    for x in poles[1:] + [37]:
        p.row(23, x - 1, x + 2, "kr_grass")
        p.put(x - 1, 22, "kr_grass")
    return p


# =============================================================================================
# Tokyo

mats(tt_deck=("#e2e5ea", "#5a5f80"), tt_deck_sd=("#c2c7cf", "#4a4f70"),
     st_body=("#cfdbe6", "#5f8fc8"), st_lat=("#adbfd0", "#4a76b0"), st_deck=("#d0dde8", "#6c7fb8"),
     ofa=("#86aecd", "#37446e"), ofa_lt=("#b9d5e8", "#46548a"), ofa_top=("#5f7f99", "#2b345a"),
     ofb=("#6994b8", "#2f3b66"), ofb_lt=("#9cc0da", "#3e4b7c"),
     ofc=("#c8cfd6", "#454b6e"), ofc_sd=("#aab3bd", "#3a4062"),
     tk_a=("#d9d3c7", "#333a60"), tk_b=("#b7bcc3", "#2b3156"), tk_c=("#a9b8c6", "#2f365c"),
     tk_d=("#e5e6e8", "#383f66"), tk_roof=("#8d939b", "#232948"), tank=("#c9ccd0", "#3a3f5c"),
     shop=("#f4f4f1", "#7a7f9a"), shop_sd=("#d6d8da", "#62677f"), shop_base=("#9a9ea3", "#3f4258"),
     awn_a=("#3d8fd1", "#3e6c9e"), awn_b=("#f7f7f5", "#b9bfcb"), shop_frame=("#9aa4ad", "#4f5470"))
mats("glow", tt_red=("#e8502e", "#ffa040"), tt_shade=("#c63f26", "#f0862e"), tt_white=("#f5f2ec", "#ffe3a8"),
     tt_white_sd=("#dcd8d0", "#f5c77e"),
     st_glow=("#e6eef5", "#9ad6f7"), st_ring=("#c3d2df", "#c9b0ff"),
     shop_in=("#cfe3ee", "#fff3d6"),
     band_o=("#f28c1e", "#ffa94a"), band_g=("#1f8a4c", "#2fae66"), band_r=("#d8312a", "#f2524a"),
     goods_r=("#e0574f", "#ff7f72"), goods_y=("#f2c94c", "#ffe082"), goods_g=("#5bb06a", "#8fe39c"),
     bill_a=("#e9a23b", "#ffc44f"), bill_b=("#d9574a", "#ff7a6a"), bill_c=("#4aa3d9", "#7fd0ff"))
mats("win", of_win=("#a3c3da", "#2a3358"), of_win_b=("#83a8c6", "#262e52"), ribbon=("#5d6f82", "#2a2f4c"),
     tk_win=("#8d98a3", "#242a48"))


mats(tk_fuji=("#a9b6cf", "#262d52"), tk_fuji_dk=("#98a6c2", "#222849"), tk_fuji_snow=("#f3f6fb", "#7d87ad"),
     tk_fuji_snow_dk=("#dbe3ef", "#6a7399"))


def tokyo_fuji():
    """Mt Fuji far off past the city, pale in the haze: a wide cone with concave flanks, a flat top and
    a snowcap whose lower edge runs down in streaks along the gullies."""
    w, H = 72, 30
    p = Pic(w, H)
    c = (w - 1) / 2
    tops = []
    for x in range(w):
        d = min(1.0, abs(x - c) / (w / 2))
        tops.append(H - rnd(28 * (1 - d) ** 1.8) if abs(x - c) > 3 else H - 28)
    for x, top in enumerate(tops):
        if top >= H:
            continue
        p.col(x, top, H - 1, "tk_fuji" if x <= c else "tk_fuji_dk")
        snow = top + 3 + rnd(2.5 * h01("fj", x)) if abs(x - c) < 12 else top
        for y in range(top, min(H, snow)):
            p.put(x, y, "tk_fuji_snow" if x <= c + 1 else "tk_fuji_snow_dk")
    return p


def tokyo_far():
    p = Pic(48, 20, tile=True)
    blocks = [(4, 11, "tk_a"), (3, 15, "tk_b"), (5, 9, "tk_d"), (4, 17, "tk_c"), (3, 12, "tk_a"),
              (6, 8, "tk_b"), (4, 14, "tk_d"), (3, 19, "tk_c"), (5, 10, "tk_a"), (4, 13, "tk_b"),
              (3, 7, "tk_d"), (4, 16, "tk_c")]
    x = 0
    for i, (w, h, m) in enumerate(blocks):
        top = 20 - h
        p.rect(x, top, w, h, m)
        p.row(top, x, x + w - 1, "tk_roof")
        for y in range(top + 2, 19, 2):
            for wx in range(x + 1 - (w % 2 == 0 and w > 3), x + w - 1):
                if h01("tkw", x, wx, y) < 0.75:
                    p.window(wx, y, m="tk_win", chance=0.58)
        if i == 3:
            p.put(x + 1, top - 1, "tank")
            p.put(x + 2, top - 1, "tank")
            p.col(x + 3, top - 4, top - 1, "steel_dk")
            p.put(x + 3, top - 5, "red_light")
        if i == 7:
            p.col(x + 1, top - 3, top - 1, "steel_dk")
            p.put(x + 1, top - 4, "red_light")
        if i in (1, 6, 9):
            p.rect(x, top - 2, w, 2, ["bill_a", "bill_b", "bill_c"][i % 3])
        x += w
    return p


def tokyo_tower():
    w = 21
    p = Pic(w, 40)
    cx = 10
    p.put(cx, 0, "red_light")
    for y in range(1, 8):
        p.put(cx, y, "tt_red" if (y // 2) % 2 else "tt_white")
    # the top lookout
    p.row(8, cx - 1, cx + 1, "tt_deck")
    p.window(cx - 1, 9, 3, 1, m="win", chance=0.9)
    p.row(10, cx - 1, cx + 1, "tt_deck_sd")
    # the upper body: solid, in red and white bands
    for y in range(11, 24):
        hw = rnd(1 + 2.4 * ((y - 11) / 12) ** 1.3)
        face = "tt_white" if (y - 11) // 2 % 3 == 1 else "tt_red"
        p.row(y, cx - hw, cx + hw, face)
        if hw >= 2:
            p.put(cx, y, "tt_shade" if face == "tt_red" else "tt_white_sd")
    # the main lookout
    p.row(24, cx - 5, cx + 5, "tt_deck")
    p.window(cx - 4, 25, 9, 1, m="win", chance=0.9)
    p.put(cx - 5, 25, "tt_deck")
    p.put(cx + 5, 25, "tt_deck")
    p.row(26, cx - 5, cx + 5, "tt_deck_sd")
    # four legs spreading to the ground, braced, with the arch between them
    for y in range(27, 40):
        t = (y - 27) / 12
        hw = rnd(4 + 6 * t ** 1.6)
        face = "tt_white" if y in (32, 33) else "tt_red"
        p.put(cx - hw, y, face)
        p.put(cx + hw, y, face)
        p.put(cx - hw + 1, y, "tt_shade" if face == "tt_red" else "tt_white_sd")
        p.put(cx + hw - 1, y, "tt_shade" if face == "tt_red" else "tt_white_sd")
        if y in (27, 30):
            p.row(y, cx - hw, cx + hw, face)
        elif y < 30:
            for x in range(cx - hw + 1, cx + hw):
                if abs(x - cx) == (y - 27) * 2 or abs(x - cx) == 6 - (y - 27) * 2:
                    p.put(x, y, face)
        elif y == 31:
            p.row(y, cx - hw + 1, cx - hw + 2, face)
            p.row(y, cx + hw - 2, cx + hw - 1, face)
    return p


def tokyo_skytree():
    w = 11
    p = Pic(w, 43)
    cx = 5
    p.put(cx, 0, "red_light")
    p.col(cx, 1, 7, "st_glow")
    p.put(cx, 4, "st_lat")
    p.row(8, cx - 1, cx + 1, "st_ring")
    p.row(9, cx - 2, cx + 2, "st_deck")
    p.window(cx - 1, 9, 3, 1, m="win", chance=0.9)
    p.row(10, cx - 1, cx + 1, "st_ring")
    for y in range(11, 16):
        p.put(cx - 1, y, "st_glow")
        p.put(cx, y, "st_body")
        p.put(cx + 1, y, "st_lat")
    p.row(16, cx - 2, cx + 2, "st_ring")
    p.row(17, cx - 3, cx + 3, "st_deck")
    p.row(18, cx - 3, cx + 3, "st_deck")
    p.window(cx - 2, 17, 5, 1, m="win", chance=0.9)
    p.row(19, cx - 2, cx + 2, "st_ring")
    for y in range(20, 43):
        hw = rnd(1 + 4.2 * ((y - 20) / 22) ** 1.8)
        for x in range(cx - hw, cx + hw + 1):
            d = x - cx
            if x == cx + hw or (abs(d) < hw and (d + y) % 4 == 0) or (abs(d) < hw and (y - d) % 4 == 0):
                p.put(x, y, "st_lat")                 # the lattice's crossing braces
            else:
                p.put(x, y, "st_glow" if d <= 0 else "st_body")
    return p


def tokyo_offices():
    w = 28
    p = Pic(w, 31)
    # tower A
    p.rect(0, 9, 9, 22, "ofa")
    p.row(9, 0, 8, "ofa_top")
    for y in range(11, 30, 2):
        for x in range(1, 8, 2):
            p.window(x, y, m="of_win", chance=0.6)
    for k in range(8):
        p.put(1 + k, 12 + k, "ofa_lt")
        p.put(2 + k, 12 + k, "ofa_lt")
    p.put(7, 8, "red_light")
    # tower B, with a slanted top
    for y in range(0, 31):
        x1 = min(17, 9 + y * 2 + 2)
        p.row(y, 9, x1, "ofb")
    p.col(9, 0, 30, "ofb_lt")
    for y in range(4, 30, 2):
        for x in range(11, 17, 2):
            p.window(x, y, m="of_win_b", chance=0.55)
    p.put(9, 0, "red_light")
    # tower C, ribbon windows
    p.rect(18, 13, 10, 18, "ofc")
    p.col(27, 13, 30, "ofc_sd")
    p.row(13, 18, 27, "ofc_sd")
    for y in range(15, 30, 2):
        for x in range(19, 27, 2):
            p.window(x, y, 2, 1, m="ribbon", chance=0.55)
    p.put(26, 12, "red_light")
    return p


STORE = [
    ".sssssssssssssss.",
    "ooooooooooooooooo",
    "GGGGGGGGGGGGGGGGG",
    "RRRRRRRRRRRRRRRRR",
    "sssssssssssssssss",
    "siiiiiiffffiiiiis",
    "srygirifiifryigrs",
    "siiiiiifiifiiiiis",
    "sgiryiifiifiyrgis",
    "siiiiiifiifiiiiis",
    "kkkkkkkkkkkkkkkkk",
]


def tokyo_store():
    p = Pic(17, 11)
    key = {"s": "shop", "o": "band_o", "G": "band_g", "R": "band_r", "i": "shop_in", "f": "shop_frame",
           "r": "goods_r", "y": "goods_y", "g": "goods_g", "k": "shop_base"}
    p.stamp(0, 0, STORE, key)
    p.col(16, 0, 9, "shop_sd")
    return p


# =============================================================================================
# The sky pictures


def cloud_pic():
    rows = [
        ".....wwww.................",
        "...wwwwwwww.www...........",
        "..wwwwwwwwwwwwwww....www..",
        ".wwwwwwwwwwwwwwww..wwwwww.",
        "wwwwwwwwwwwwwwwwww.wwwwwww",
        ".llllllllllllllll..bbbbbb.",
        "...bbbbbbbbbbbbb..........",
    ]
    key = {"w": "#ffffff", "l": "#e6edf5", "b": "#cbd7e5"}
    return [[key.get(ch) for ch in line] for line in rows]


def sun_pic():
    rows = [
        "...oooo...",
        ".ooYYYYoo.",
        ".oYYyyYYo.",
        "oYYyyyyYYo",
        "oYyyhhyyYo",
        "oYyyhyyyYo",
        "oYYyyyyYYo",
        ".oYYyyYYo.",
        ".ooYYYYoo.",
        "...oooo...",
    ]
    key = {"o": "#ffb43c", "Y": "#ffd34d", "y": "#ffe682", "h": "#fff6c8"}
    return [[key.get(ch) for ch in line] for line in rows]


def moon_pic():
    rows = [
        "...hoo...",
        "..hoo....",
        ".hoo.....",
        "hooo.....",
        "hcoo.....",
        "hooo.....",
        ".hoo.....",
        "..hoo....",
        "...hoo...",
    ]
    key = {"h": "#fffbe6", "o": "#f3e9b8", "c": "#e2d6a0"}
    return [[key.get(ch) for ch in line] for line in rows]


# =============================================================================================
# Jeju

mats(jj_sea=("#6fb0d6", "#1c2c58"), jj_sea_lt=("#a9d4ea", "#2c4274"), jj_sea_dk=("#5a9cc6", "#18264e"),
     jj_oreum=("#86b878", "#21392f"), jj_oreum_lt=("#a2cb8c", "#2a4636"), jj_oreum_dk=("#6fa265", "#1a3028"),
     jj_field=("#8fbf5e", "#26402f"), jj_field_dk=("#79aa4f", "#203729"), jj_canola=("#f2d43c", "#6a6440"),
     jj_bwall=("#4a4a4e", "#1d1e2a"), jj_tiny_wall=("#efe9dc", "#4a4c63"),
     jj_tiny_roof_o=("#e07a3a", "#5e3b3a"), jj_tiny_roof_b=("#4a86c0", "#243553"),
     jj_halla=("#7fa6bb", "#1f2b48"), jj_halla_lt=("#9dbecf", "#283656"), jj_halla_dk=("#6d94ab", "#1a2540"),
     jj_halla_rock=("#c3d2d6", "#334063"), jj_halla_wood=("#6f9f8c", "#1c2e3c"),
     jj_tuff=("#a98b68", "#3b3442"), jj_tuff_lt=("#c4a782", "#4a414f"), jj_tuff_dk=("#8a6f52", "#2d2836"),
     jj_sgrass=("#6fa75a", "#1f3a2c"), jj_sgrass_lt=("#8cbf6a", "#284733"), jj_sgrass_dk=("#5a914b", "#182e24"),
     jj_rock=("#3f3f45", "#1a1a24"),
     jj_basalt=("#4d4e55", "#1f2029"), jj_basalt_lt=("#6a6b71", "#2a2b36"), jj_basalt_dk=("#38393e", "#17171f"),
     jj_thatch=("#d6b36a", "#5c5046"), jj_thatch_lt=("#e6c983", "#6a5c50"), jj_thatch_dk=("#b8944f", "#4a4039"),
     jj_rope=("#8f7448", "#3d342f"), jj_door=("#7a5538", "#3a2e2e"), jj_eave=("#9a7a44", "#40372f"),
     jj_post=("#7c7d82", "#34353f"), jj_post_lt=("#9a9b9f", "#40414d"), jj_bar=("#a87b4c", "#54402f"),
     jj_tang=("#3f7d3e", "#1a3125"), jj_tang_lt=("#5a9a4a", "#22402e"), jj_tang_dk=("#2f6631", "#14271e"),
     jj_tang_trunk=("#6e5038", "#352b2c"), jj_tang_fruit=("#f28a1e", "#8a5a3a"),
     jj_hb=("#6c6d73", "#33343f"), jj_hb_lt=("#85868b", "#3e3f4b"), jj_hb_dk=("#4e4f55", "#25262f"),
     jj_hb_base=("#56575c", "#2a2b34"),
     jj_palm_trunk=("#9a7f5c", "#41373a"), jj_palm_ring=("#836a4a", "#362e31"), jj_palm_skirt=("#a88a55", "#4a3f36"),
     jj_palm=("#4f9a4a", "#1f3d2c"), jj_palm_lt=("#6db45e", "#284a34"), jj_palm_dk=("#3d7f3d", "#183224"),
     jj_grass=("#5e9a4c", "#203a2c"))
mats("glow", jj_lamp=("#7a5538", "#ffd36e"))
mats("win", jj_paper=("#efe7cf", "#2e2f47"), jj_tiny_win=("#efe9dc", "#2a2d45"))


def jeju_far():
    """The sea horizon, a row of oreum (small volcanic cones) and fields walled with black stone."""
    H = 20
    p = Pic(48, H, tile=True)
    p.rect(0, H - 9, 48, 9, "jj_sea")
    p.row(H - 9, 0, 47, "jj_sea_lt")
    for x in range(0, 48, 5):
        p.row(H - 7 + (x // 5) % 2, x, x + 1, "jj_sea_dk")
    # the oreum: rounded cones, one with a shallow crater on top
    for cx, r, hgt, crater in [(7, 8, 8, True), (22, 5, 5, False), (35, 9, 7, False), (44, 4, 4, False)]:
        tops = {}
        for x in range(int(cx - r), int(cx + r) + 1):
            d = abs(x - cx) / r
            if d >= 1:
                continue
            h = hgt * (1 - d ** 2) ** 0.7
            if crater and abs(x - cx) <= 1:
                h -= 1
            tops[x] = H - 4 - rnd(h)
        for x, top in tops.items():
            p.col(x, top, H - 4, "jj_oreum")
            if x < cx - 1:
                p.put(x, top, "jj_oreum_lt")
            elif x > cx + 1:
                for y in range(top + 1, H - 3):
                    if (x + y) % 3 == 0:
                        p.put(x, y, "jj_oreum_dk")
    # fields and black stone walls, a few yellow canola patches, two small houses
    p.rect(0, H - 4, 48, 4, "jj_field")
    for x in range(48):
        if h01("jjf", x) < 0.3:
            p.put(x, H - 2, "jj_field_dk")
    for x0, x1 in [(14, 19), (38, 43)]:
        p.rect(x0, H - 3, x1 - x0 + 1, 2, "jj_canola")
    for x in range(48):
        if h01("jjw", x) < 0.75:
            p.put(x, H - 4, "jj_bwall")
    for x in (5, 13, 20, 29, 37, 44):
        p.col(x, H - 4, H - 1, "jj_bwall")
    for hx, roof in [(24, "jj_tiny_roof_o"), (31, "jj_tiny_roof_b")]:
        p.rect(hx, H - 6, 4, 2, "jj_tiny_wall")
        p.row(H - 7, hx - 1, hx + 4, roof)
        p.window(hx + 1, H - 5, m="jj_tiny_win", chance=0.7)
    return p


def jeju_halla():
    """Hallasan: a broad, gentle shield volcano with a notched crater on top and small cones
    (oreum) on its flanks."""
    w, H = 76, 25
    p = Pic(w, H)
    c = (w - 1) / 2
    ci = int(c)
    tops = []
    for x in range(w):
        d = abs(x - c) / (w / 2)
        h = 21 * max(0.0, 1 - d ** 2) ** 1.25
        for bx, br, bh in [(13, 4, 1.6), (61, 5, 1.6), (22, 3, 0.9)]:
            if abs(x - bx) < br:
                h += bh * (1 - ((x - bx) / br) ** 2)
        tops.append(H - rnd(h))
    # the summit: a short flat crater rim, the notch of Baengnokdam, a higher rocky west rim
    for x in range(ci - 4, ci + 6):
        tops[x] = H - 21
    for x in (ci - 3, ci - 2):
        tops[x] -= 1
    for x in (ci + 1, ci + 2):
        tops[x] += 1
    for x, top in enumerate(tops):
        if top >= H:
            continue
        p.col(x, top, H - 1, "jj_halla")
        if x < c and (x == 0 or top <= tops[x - 1]):
            p.put(x, top, "jj_halla_lt")
        elif x > c + 4:
            p.put(x, top, "jj_halla_dk")
    # lava ridges running down the slopes, forest on the lower flanks, bare rock at the top
    for x0, side in [(ci - 7, -1), (ci - 15, -1), (ci + 9, 1), (ci + 17, 1), (ci + 25, 1)]:
        for k in range(7):
            x = x0 + side * (k // 2)
            y = tops[x] + 2 + k
            if y < H and p.at(x, y):
                p.put(x, y, "jj_halla_dk" if side > 0 else "jj_halla_lt")
    for x in range(w):
        edge = H - 6 + rnd(1.5 * math.sin(x * 0.7) + h01("tl", x))
        for y in range(max(tops[x] + 1, edge), H):
            p.put(x, y, "jj_halla_wood")
        if abs(x - c) <= 6 and tops[x] < H:
            p.put(x, tops[x], "jj_halla_rock")
            if abs(x - c) <= 3:
                p.put(x, tops[x] + 1, "jj_halla_rock")
    return p


SEONGSAN = [2, 2, 3, 3, 3, 4, 4, 5, 6, 8, 10, 13, 15, 16] + [17] * 14 + [16, 15, 13, 10, 7, 4, 2]
SEONGSAN_CROWN = [2, 1, 0, 1, 2, 0, 1, 0, 1, 2, 0, 1, 0, 2]


def jeju_seongsan():
    """Seongsan Ilchulbong: a tuff cone rising straight from the sea, its flat crater rim jagged
    like a crown, its cliffs ribbed by the rain, green at its foot."""
    w, H = 40, 22
    p = Pic(w, H)
    c0, c1 = 14, 27                         # the crater rim
    tops = {x: H - h for x, h in enumerate(SEONGSAN)}
    for x, top in tops.items():
        p.col(x, top, H - 1, "jj_tuff")
        if x < c0 and (x - 1 not in tops or top < tops[x - 1]):
            p.put(x, top, "jj_tuff_lt")
            p.put(x + 1, top, "jj_tuff_lt")
        if x > c1:
            p.put(x, top, "jj_tuff_dk")
        if 9 <= x <= 32 and x % 2 == 0:     # rain-cut ribs down the cliffs
            p.col(x, top + 2, H - 4, "jj_tuff_dk" if x > c0 + 2 else "jj_tuff_lt")
    # the crown: a ring of rock teeth with grass between them
    for i, x in enumerate(range(c0, c1 + 1)):
        top = tops[x]
        p.put(x, top, "jj_sgrass" if x > c0 + 1 else "jj_sgrass_lt")
        for k in range(1, SEONGSAN_CROWN[i] + 1):
            p.put(x, top - k, "jj_tuff_lt" if x < (c0 + c1) / 2 else "jj_tuff")
    # green skirt on the lower slopes, a black rock shore and the sea on the east
    for x, top in tops.items():
        edge = H - 5 + rnd(1.2 * math.sin(x * 0.9)) if x > 6 else top
        if x < 6:
            edge = top
        for y in range(max(top, edge), H):
            m = "jj_sgrass_dk" if (x + 2 * y) % 7 == 0 else "jj_sgrass"
            if y == max(top, edge) and x < c0:
                m = "jj_sgrass_lt"
            p.put(x, y, m)
    p.rect(29, H - 3, w - 29, 3, "jj_sea")
    p.row(H - 3, 31, w - 1, "jj_sea_lt")
    for x in range(31, w, 4):
        p.row(H - 2 + (x // 4) % 2, x, x + 1, "jj_sea_dk")
    for x, y in [(29, H - 3), (30, H - 3), (29, H - 2), (30, H - 2), (31, H - 2), (32, H - 1), (29, H - 1),
                 (30, H - 1), (31, H - 1), (28, H - 1)]:
        p.put(x, y, "jj_rock")
    return p


def jeju_tangerine(p, cx, cy, r):
    ty = int(cy + r - 1)
    p.rect(cx, ty, 1, p.h - ty, "jj_tang_trunk")
    p.oval(cx, cy, r + 0.5, r, "jj_tang")
    p.oval(cx - 1, cy - 1, r * 0.6, r * 0.5, "jj_tang_lt")
    p.oval(cx + 1, cy + r * 0.5, r * 0.6, r * 0.4, "jj_tang_dk")
    for i in range(int(r * r * 0.8)):
        fx = cx + rnd((h01("tf", cx, i) - 0.5) * 2 * r)
        fy = cy + rnd((h01("tfy", cx, i) - 0.5) * 2 * r * 0.9)
        if p.at(fx, fy) in ("jj_tang", "jj_tang_dk", "jj_tang_lt") and h01("tff", cx, i) < 0.8:
            p.put(fx, fy, "jj_tang_fruit")


CHOGA = [
    ".......tttttttttttttttttttt.......",
    "....tttttttttttttttttttttttttt....",
    "..tttttttttttttttttttttttttttttt..",
    ".tttttttttttttttttttttttttttttttt.",
    ".tttttttttttttttttttttttttttttttt.",
    "..eeeeeeeeeeeeeeeeeeeeeeeeeeeeee..",
    "....bbbbbbbbbbbbbbbbbbbbbbbbbb....",
    "....bbbbbbbbbbbbbbbbbbbbbbbbbb....",
    "....bbbbbbbbbbbbbbbbbbbbbbbbbb....",
    "....bbbbbbbbbbbbbbbbbbbbbbbbbb....",
    "....bbbbbbbbbbbbbbbbbbbbbbbbbb....",
    "....BBBBBBBBBBBBBBBBBBBBBBBBBB....",
]


def jeju_house():
    """A choga: dark basalt walls under a loaf of thatch held by a rope net, tangerine trees, a
    black stone wall (batdam) with a jeongnang gate: two stone posts and three wooden bars."""
    w, H = 44, 19
    p = Pic(w, H)
    jeju_tangerine(p, 39, 9, 4)
    hx, hy = 3, 4
    p.stamp(hx, hy, CHOGA, {"t": "jj_thatch", "e": "jj_eave", "b": "jj_basalt", "B": "jj_basalt_dk"})
    jeju_tangerine(p, 3, 11, 3)
    # the thatch: lit on top, darker toward the eave, a net of ropes over it
    for x in range(hx, hx + 34):
        for y in range(hy, hy + 5):
            if p.at(x, y) == "jj_thatch":
                if p.at(x, y - 1) is None:
                    p.put(x, y, "jj_thatch_lt")
                elif y == hy + 4:
                    p.put(x, y, "jj_thatch_dk")
    for x in range(hx + 5, hx + 30, 4):
        for y in range(hy, hy + 5):
            if p.at(x, y) is not None and p.at(x, y).startswith("jj_thatch"):
                p.put(x, y, "jj_rope")
    for x in range(hx + 2, hx + 32):
        if p.at(x, hy + 2).startswith("jj_thatch"):
            p.put(x, hy + 2, "jj_rope")
    # the basalt walls, a wooden door and paper windows
    for y in range(hy + 6, hy + 11):
        for x in range(hx + 4, hx + 30):
            if h01("bs", x, y) < 0.25:
                p.put(x, y, "jj_basalt_lt")
    p.rect(hx + 15, hy + 7, 4, 5, "jj_door")
    p.col(hx + 17, hy + 7, hy + 11, "jj_eave")
    p.window(hx + 7, hy + 7, 4, 2, "jj_paper", chance=0.75)
    p.window(hx + 23, hy + 7, 4, 2, "jj_paper", chance=0.6)
    p.put(hx + 17, hy + 6, "jj_lamp")
    # the batdam in front, its top uneven, an opening for the gate
    g0, g1 = 16, 26                         # the gate posts
    for x in range(w):
        if g0 <= x <= g1:
            continue
        top = H - 4 + (1 if h01("bd", x) < 0.35 else 0)
        p.col(x, top, H - 1, "jj_basalt")
        for y in range(top, H):
            r = h01("bdl", x, y)
            if r < 0.22:
                p.put(x, y, "jj_basalt_lt")
            elif r < 0.4:
                p.put(x, y, "jj_basalt_dk")
    for gx in (g0, g1):
        p.rect(gx - 1, H - 7, 3, 7, "jj_post")
        p.col(gx - 1, H - 7, H - 1, "jj_post_lt")
        p.put(gx + 1, H - 7, "jj_post_lt")
    for y in (H - 6, H - 4, H - 2):
        p.row(y, g0 + 2, g1 - 2, "jj_bar")
    return p


HAREUBANG = [
    "...hhhh...",
    "..hhhhhh..",
    "..hhhhhh..",
    ".HHHHHHHH.",
    "..ssssss..",
    ".sLEssLEs.",
    ".sEEssEEs.",
    ".sssnnsss.",
    "..ssnnss..",
    "..ssmmss..",
    ".ssssssss.",
    ".sHHHHsss.",
    ".ssssssss.",
    ".sssHHHHs.",
    ".ssssssss.",
    "bbbbbbbbbb",
]


def jeju_palms():
    """Two Washingtonia palms, one taller, with skirts of old fronds under their fans."""
    w, H = 15, 33
    p = Pic(w, H)

    def palm(x, top):
        p.col(x, top + 3, H - 1, "jj_palm_trunk")
        for y in range(top + 7, H, 3):
            p.put(x, y, "jj_palm_ring")
        for y, hw in [(top + 3, 2), (top + 4, 2), (top + 5, 1), (top + 6, 1)]:     # the skirt of old fronds
            p.row(y, x - hw, x + hw, "jj_palm_skirt")
        for dx, dy, m in [(-5, 2, "jj_palm"), (-4, 0, "jj_palm_lt"), (-2, -2, "jj_palm_lt"), (0, -3, "jj_palm"),
                          (2, -2, "jj_palm"), (4, 0, "jj_palm"), (5, 2, "jj_palm_dk")]:
            p.line(x, top + 2, x + dx, top + 2 + dy, m)
        for dx, dy, m in [(-5, 3, "jj_palm"), (-4, 1, "jj_palm"), (5, 3, "jj_palm_dk"), (4, 1, "jj_palm_dk"),
                          (-1, -2, "jj_palm"), (1, -2, "jj_palm_dk")]:
            p.put(x + dx, top + 2 + dy, m)
        p.row(top + 2, x - 1, x + 1, "jj_palm_dk")

    palm(5, 3)
    palm(9, 11)
    for x in range(2, 13):
        p.put(x, H - 1, "jj_grass")
    return p


def jeju_hareubang():
    """A dol hareubang, the stone grandfather: a mushroom hat, bulging eyes, a broad nose and his
    hands on his belly, one above the other."""
    p = Pic(12, 17)
    p.stamp(1, 1, HAREUBANG,
            {"h": "jj_hb", "H": "jj_hb_dk", "s": "jj_hb", "L": "jj_hb_lt", "E": "jj_hb_dk", "n": "jj_hb_lt",
             "m": "jj_hb_dk", "b": "jj_hb_base"})
    p.col(2, 6, 14, "jj_hb_lt")                      # the lit side of the stone
    p.put(0, 16, "jj_grass")
    p.put(11, 16, "jj_grass")
    p.put(11, 15, "jj_grass")
    return p


# =============================================================================================
# Hong Kong

mats(hk_peak=("#7fa88c", "#1d2a40"), hk_peak_lt=("#9cbf9f", "#243450"), hk_peak_dk=("#6a937b", "#192437"),
     hk_fa=("#d8d3c8", "#30365c"), hk_fb=("#b5c4cf", "#2a3156"), hk_fc=("#e4d5c4", "#353a60"),
     hk_fd=("#9fb2c3", "#2c3359"), hk_froof=("#8f98a2", "#222846"),
     hk_boc=("#7296bd", "#2c3a66"), hk_boc_dk=("#557aa2", "#222d56"),
     hk_ifc=("#b9c9d6", "#38436e"), hk_ifc_sd=("#94a8ba", "#2e3862"), hk_ifc_rib=("#dde6ee", "#46527f"),
     hk_pod=("#cdd3d8", "#3d4467"),
     hk_ta=("#e6c9c0", "#4a3c5e"), hk_ta_sd=("#cdafa6", "#3d3252"),
     hk_tb=("#bcd6c9", "#34465e"), hk_tb_sd=("#a1bfb0", "#2b3b52"), hk_troof=("#9a958e", "#262b45"),
     hk_ac=("#d9dcdf", "#4a5070"), hk_shop=("#6d6a70", "#2a2b40"),
     hk_hull=("#7a4a2c", "#3a2a2c"), hk_hull_dk=("#5c3520", "#2a1f24"), hk_deck=("#a7774a", "#4a3a34"),
     hk_sail=("#c9482f", "#93384a"), hk_sail_dk=("#a83826", "#6e2a3c"),
     hk_sea=("#6f9fc6", "#1c2a52"), hk_sea_lt=("#a6c8e2", "#3a4f86"))
mats("flat", hk_pole=("#8c8f96", "#555a78"), hk_batten=("#5a2a1e", "#3a1c22"), hk_mast=("#5a3a24", "#3a2a2c"))
mats("glow", hk_frame=("#e9eef3", "#d6e2ff"), hk_crown=("#dfe8ef", "#bfe4ff"), hk_peak_lamp=("#7fa88c", "#ffd98a"),
     hk_neon_r=("#d9453a", "#ff5a6e"), hk_neon_y=("#efc23e", "#ffe36a"), hk_neon_g=("#3fae7a", "#5dffb0"),
     hk_neon_b=("#4a8fd6", "#6fc8ff"), hk_neon_p=("#d65a9e", "#ff7ad0"), hk_shop_in=("#e6e1d2", "#ffe6a8"),
     hk_lantern=("#d9453a", "#ffb35e"), hk_glint=("#a6c8e2", "#c9a46a"), hk_cloth_a=("#e8e2d6", "#6a6f8c"), hk_cloth_b=("#6fa6d8", "#3f5a86"),
     hk_cloth_c=("#e3a24a", "#7a5a44"))
mats("win", hk_fwin=("#8f9ea9", "#232945"), hk_bwin=("#9ab9d6", "#2a3662"), hk_bwin_dk=("#7799bd", "#222c54"), hk_iwin=("#a6bccd", "#2b3561"),
     hk_twin=("#7f8a95", "#24284a"), hk_pwin=("#b9d2e2", "#36416e"))


def hk_far():
    h = 28
    p = Pic(48, h, tile=True)
    # Victoria Peak: a green ridge, highest near the middle of the tile
    tops = []
    for x in range(48):
        a = 2 * math.pi * x / 48
        hgt = 20.5 + 5.0 * math.sin(a - 1.2) + 1.8 * math.sin(2 * a + 0.6) + 0.9 * math.sin(5 * a)
        tops.append(h - rnd(hgt))
    for x, top in enumerate(tops):
        p.col(x, top, h - 1, "hk_peak")
        if top <= tops[x - 1]:
            p.put(x, top, "hk_peak_lt")
        for y in range(top + 2, h):
            if h01("pk", x, y) < 0.12:
                p.put(x, y, "hk_peak_dk")
    # the Peak Tower: a small bowl on the ridge, and a few lamps on the slopes
    px = min(range(48), key=lambda i: tops[i])
    pt = tops[px]
    p.row(pt - 3, px - 2, px + 2, "hk_fa")
    p.row(pt - 2, px - 1, px + 1, "hk_fb")
    p.col(px - 1, pt - 1, pt, "hk_froof")
    p.col(px + 1, pt - 1, pt, "hk_froof")
    for x, dy in [(px - 9, 3), (px - 5, 2), (px + 4, 2), (px + 8, 4), (px + 13, 6), (px - 14, 5)]:
        x %= 48
        p.put(x, tops[x] + dy, "hk_peak_lamp")
    # dense towers at the foot of the hill
    blocks = [(3, 11, "hk_fa"), (4, 15, "hk_fb"), (3, 8, "hk_fc"), (4, 13, "hk_fd"), (3, 17, "hk_fa"),
              (4, 10, "hk_fc"), (3, 14, "hk_fb"), (4, 7, "hk_fa"), (3, 12, "hk_fd"), (4, 16, "hk_fc"),
              (3, 9, "hk_fb"), (4, 13, "hk_fa"), (3, 6, "hk_fc"), (3, 11, "hk_fd")]
    x = 0
    for i, (w, bh, m) in enumerate(blocks):
        top = h - bh
        p.rect(x, top, w, bh, m)
        p.row(top, x, x + w - 1, "hk_froof")
        for y in range(top + 2, h - 1, 2):
            for wx in range(x + (w > 3), x + w - 1):
                if h01("hkw", x, wx, y) < 0.8:
                    p.window(wx, y, m="hk_fwin", chance=0.66)
        if i in (4, 9):
            p.col(x + 1, top - 3, top - 1, "steel_dk")
            p.put(x + 1, top - 4, "red_light")
        if i in (2, 7):
            p.rect(x, top - 2, w, 2, ["hk_neon_r", "hk_neon_b"][i % 2 == 1])
        x += w
    return p


def hk_boc():
    """The Bank of China Tower: stepped glass prisms with slanted tops, white X bracing, twin masts."""
    w, h = 15, 44
    p = Pic(w, h)
    x0, x1 = 1, 13

    def top(x):                       # the sawtooth: three prisms, each top slanting up to the right
        if x <= 4:
            return 31 - (x - 1)
        if x <= 8:
            return 21 - (x - 5) * 2
        return 12 - (x - 9) * 2

    mods = [(31, 43, x0, x1), (21, 31, 5, x1), (12, 21, 9, x1)]
    for x in range(x0, x1 + 1):
        for y in range(top(x), h):
            m = "hk_boc"
            for y0, y1, xa, xb in mods:
                if y0 <= y <= y1 and xa <= x <= xb:      # side triangles of the X are the shaded facets
                    u, v = (x - xa) / (xb - xa), (y - y0) / (y1 - y0)
                    if (u < v) != (u < 1 - v):
                        m = "hk_boc_dk"
                    break
            p.put(x, y, m)
    for x in range(x0 + 1, x1):
        for y in range(top(x) + 2, h - 2, 2):
            if h01("boc", x, y) < 0.5:
                p.window(x, y, m="hk_bwin" if p.at(x, y) == "hk_boc" else "hk_bwin_dk", chance=0.35)
    # the white frame: edges, slanted tops, module lines and the big X in each module
    for x in range(x0, x1 + 1):
        p.put(x, top(x), "hk_frame")
    p.col(x0, top(x0), h - 1, "hk_frame")
    p.col(x1, top(x1), h - 1, "hk_frame")
    p.col(5, top(5), 31, "hk_frame")
    p.col(9, top(9), 21, "hk_frame")
    for y0, y1, xa, xb in mods:
        p.row(y0, xa, xb, "hk_frame")
        p.line(xa, y0, xb, y1, "hk_frame")
        p.line(xb, y0, xa, y1, "hk_frame")
    for mx, mt in [(10, 3), (12, 0)]:                    # twin masts
        p.col(mx, mt + 1, top(mx) - 1, "steel")
        p.put(mx, mt, "red_light")
    p.row(h - 1, 0, w - 1, "ink")
    return p


def hk_ifc():
    """IFC2: a tall pale tower tapering in small steps, ribbed glass, an open crown of fins."""
    w, h = 15, 44
    p = Pic(w, h)
    cx = 7
    for y in range(6, 40):
        hw = 3 if y < 12 else (4 if y < 22 else 5)
        for x in range(cx - hw, cx + hw + 1):
            if x == cx + hw:
                m = "hk_ifc_sd"
            elif x == cx - hw or (x - cx) % 2 == 0:
                m = "hk_ifc_rib"
            else:
                m = "hk_ifc"
            p.put(x, y, m)
        if y % 2 == 1 and y > 7:
            for x in range(cx - hw + 1, cx + hw, 2):
                p.window(x, y, m="hk_iwin", chance=0.55)
    p.row(12, cx - 4, cx + 4, "hk_ifc_sd")
    p.row(22, cx - 5, cx + 5, "hk_ifc_sd")
    # the crown: uneven fins around an open top
    for x, t in [(cx - 3, 3), (cx - 2, 1), (cx, 0), (cx + 2, 1), (cx + 3, 3)]:
        p.col(x, t, 5, "hk_crown")
    for x in (cx - 1, cx + 1):
        p.col(x, 4, 5, "hk_crown")
    p.row(6, cx - 3, cx + 3, "hk_crown")
    p.put(cx, 0, "red_light")
    # the podium (the mall) at its foot
    p.rect(0, 40, w, 4, "hk_pod")
    p.row(40, 0, w - 1, "hk_ifc_sd")
    for x in range(1, w - 1, 3):
        p.window(x, 42, 2, 1, m="hk_pwin", chance=0.9)
    return p


def hk_tenements():
    """Two narrow, crowded residential blocks: tiny windows, AC boxes, laundry poles, neon below."""
    w, h = 22, 27
    p = Pic(w, h)
    for bx, bw, top, face, side in [(3, 9, 0, "hk_ta", "hk_ta_sd"), (12, 9, 4, "hk_tb", "hk_tb_sd")]:
        p.rect(bx, top, bw, h - top, face)
        p.col(bx + bw - 1, top, h - 1, side)
        p.row(top, bx, bx + bw - 1, "hk_troof")
        p.rect(bx + 1, top - 2, 2, 2, "hk_troof")           # water tank / stair hut
        p.col(bx + bw - 2, top - 3, top - 1, "hk_pole")     # aerial
        for y in range(top + 2, 20, 2):
            for wx in range(bx + 1, bx + bw - 1, 2):
                p.window(wx, y, m="hk_twin", chance=0.72)
                r = h01("hkac", wx, y)
                if r < 0.3:
                    p.put(wx + 1, y, "hk_ac")                # an AC box beside the window
                elif r < 0.42 and y < 18:
                    p.put(wx + 1, y + 1, ["hk_cloth_a", "hk_cloth_b", "hk_cloth_c"][int(r * 100) % 3])
    # laundry poles sticking out of the left block
    for y in (7, 13):
        p.row(y, 0, 2, "hk_pole")
        p.put(1, y + 1, "hk_cloth_a" if y == 7 else "hk_cloth_c")
        p.put(0, y + 1, "hk_cloth_b")
    # ground-floor shops
    p.rect(3, 23, 18, 4, "hk_shop")
    for x in range(4, 20, 4):
        p.rect(x, 24, 3, 3, "hk_shop_in")
    # neon signs hanging over the street
    p.rect(0, 15, 3, 8, "hk_neon_r")
    for y in range(16, 22, 2):
        p.put(1, y, "hk_neon_y")
    p.rect(13, 20, 8, 2, "hk_neon_b")
    p.row(20, 14, 19, "hk_neon_p")
    p.rect(4, 20, 6, 2, "hk_neon_g")
    p.row(21, 5, 8, "hk_neon_y")
    p.rect(19, 13, 3, 5, "hk_neon_p")
    p.put(20, 14, "hk_neon_y")
    p.put(20, 16, "hk_neon_y")
    return p


def hk_junk():
    """A junk with red battened sails on the harbour."""
    w, h = 20, 18
    p = Pic(w, h)
    # sails: fan-shaped, with dark battens
    for mx, top, bot, span in [(6, 1, 12, 5), (12, 3, 12, 4), (16, 7, 12, 3)]:
        p.col(mx, top - 1, 13, "hk_mast")
        for y in range(top, bot + 1):
            t = (y - top) / (bot - top)
            reach = rnd(span * (0.55 + 0.45 * t))
            for x in range(mx - reach, mx + 1):
                p.put(x, y, "hk_sail_dk" if x == mx - reach else "hk_sail")
            if (y - top) % 3 == 2:
                p.row(y, mx - reach, mx - 1, "hk_batten")
    # hull: raised stern on the right
    p.row(13, 2, 19, "hk_deck")
    p.rect(15, 11, 5, 2, "hk_hull")
    p.row(14, 2, 19, "hk_hull")
    p.row(15, 4, 18, "hk_hull_dk")
    p.put(1, 13, "hk_hull")
    p.put(17, 10, "hk_lantern")
    p.put(3, 12, "hk_lantern")
    p.put(10, 12, "hk_lantern")
    # the harbour
    for y in range(15, h):
        for x in range(w):
            if p.at(x, y) is None:
                p.put(x, y, "hk_sea_lt" if (x * 2 + y * 3) % 7 == 0 else "hk_sea")
    for x, y in [(3, 16), (10, 16), (17, 16), (16, 17)]:      # lantern light on the water
        p.put(x, y, "hk_glint")
    return p


# =============================================================================================
# Paris

mats(pa_stone=("#ebe5d6", "#3d3f61"), pa_stone_b=("#e2dbca", "#383a5b"), pa_stone_sd=("#cfc6b1", "#30324f"),
     pa_zinc=("#9dabbe", "#2b3052"), pa_zinc_dk=("#808fa5", "#232849"), pa_chim=("#c9a38c", "#3a3550"),
     pa_shopf=("#6f7889", "#272b49"),
     pa_hill=("#86ad6a", "#24382f"), pa_hill_lt=("#9cbd7c", "#2a4034"), pa_tree=("#5f9452", "#1b2e27"),
     pa_steps=("#ddd6c6", "#4a4c62"),
     pa_morris=("#3f6e55", "#243c38"), pa_morris_lt=("#5a8a6c", "#2f4a44"),
     pa_cafe_wall=("#efe4cc", "#45465f"), pa_awn_r=("#c9473d", "#7a3a44"), pa_awn_w=("#f4eee3", "#8a8496"),
     pa_table=("#5a4a40", "#2a2636"))
mats("flat", pa_iron=("#454a59", "#1c2038"))
mats("glow", pa_eif=("#98795f", "#eba845"), pa_eif_lt=("#b59777", "#ffd66e"), pa_eif_dk=("#7a604d", "#c98a36"),
     pa_eif_deck=("#836853", "#ffe08a"), pa_spark=("#b59777", "#fff6d8"), pa_beacon=("#d8473c", "#ff7a6e"),
     pa_arc=("#dfcca4", "#d9c69c"), pa_arc_sd=("#c5af84", "#b59e74"), pa_arc_dk=("#a38d64", "#8f7a58"),
     pa_sc=("#f6f3ec", "#e0deee"), pa_sc_sd=("#d9d6cf", "#b3b3d0"), pa_sc_dk=("#b8b5ae", "#8d8fb4"), pa_sc_hi=("#ffffff", "#f2f0fa"),
     pa_cafe_in=("#d6cab0", "#ffdf9a"), pa_post_a=("#e0b24a", "#f2c66a"), pa_post_b=("#d9604f", "#f08070"),
     pa_post_c=("#5e8fc8", "#7fb0e8"), pa_poster=("#eee3c8", "#e6d3a0"), pa_poster_sd=("#d3c6a8", "#bfa97c"), pa_lamp=("#3f4452", "#ffe9a8"))
mats("win", pa_win=("#b6c3d2", "#262b4c"), pa_dormer=("#c6d0dc", "#2a2f50"), pa_sc_win=("#9aa6b4", "#3a3d5e"))


def paris_far():
    p = Pic(48, 18, tile=True)
    x = 0
    for i, w in enumerate([13, 11, 12, 12]):
        roof = 5 if i % 2 == 0 else 6        # the mansard's top line
        body = "pa_stone" if i % 2 == 0 else "pa_stone_b"
        p.rect(x, roof + 4, w, 18 - roof - 4, body)
        # zinc mansard: steep sides, flat top, dormers
        for k in range(4):
            p.row(roof + k, x + (1 if k < 3 else 0) + (1 if k == 0 else 0), x + w - 1 - (1 if k < 3 else 0) - (1 if k == 0 else 0), "pa_zinc")
        p.row(roof, x + 2, x + w - 3, "pa_zinc_dk")
        for dx in range(2, w - 2, 3):
            p.put(x + dx, roof + 1, "pa_stone_sd")
            p.window(x + dx, roof + 2, m="pa_dormer", chance=0.45)
        # chimney stacks with pots
        for cx in (x + 2, x + w - 4):
            if h01("pa_chim", i, cx) < 0.8:
                p.rect(cx, roof - 2, 2, 2, "pa_chim")
                p.put(cx, roof - 3, "pa_chim")
        # cornice, windows and wrought-iron balconies
        p.row(roof + 4, x, x + w - 1, "pa_stone_sd")
        for y in range(roof + 6, 15, 2):
            for wx in range(x + 1, x + w - 1, 2):
                p.window(wx, y, m="pa_win", chance=0.55)
            if y in (roof + 6, 13 - (roof % 2)):
                p.row(y + 1, x + 1, x + w - 2, "pa_iron")
        # ground floor shops
        p.row(15, x, x + w - 1, "pa_stone_sd")
        for sx in range(x + 1, x + w - 2, 4):
            p.rect(sx, 16, 2, 2, "pa_shopf")
        p.col(x + w - 1, roof + 4, 17, "pa_stone_sd")
        x += w
    return p


def paris_eiffel():
    w = 21
    p = Pic(w, 43)
    cx = 10

    def hw(y):
        return 0.3 + 9.7 * ((y - 4) / 38) ** 2.1

    p.put(cx, 0, "pa_beacon")
    p.col(cx, 1, 3, "pa_eif_dk")
    p.put(cx, 4, "pa_eif_deck")
    # the upper shaft, a needle thickening downward
    for y in range(5, 21):
        h = rnd(hw(y) - 0.15)
        p.row(y, cx - h, cx + h, "pa_eif")
        if h >= 1:
            p.put(cx + h, y, "pa_eif_dk")
        if h >= 2 and y % 3 == 0:
            p.row(y, cx - h + 1, cx + h - 1, "pa_eif_lt")
    for y in (8, 13, 17):
        p.put(cx - (y % 2), y, "pa_spark")
    # the second floor
    p.row(21, cx - 3, cx + 3, "pa_eif_deck")
    p.row(22, cx - 2, cx + 2, "pa_eif_dk")
    # the middle: open lattice between solid edges
    for y in range(23, 30):
        h = rnd(hw(y))
        p.put(cx - h, y, "pa_eif")
        p.put(cx + h, y, "pa_eif_dk")
        for x in range(cx - h + 1, cx + h):
            d = abs(x - cx)
            if (d + y) % 3 == 0 or (y - d) % 3 == 0 or d == h - 1:
                p.put(x, y, "pa_eif_lt" if d < h - 1 else "pa_eif")
    for x, y in [(cx - 1, 25), (cx + 2, 28)]:
        p.put(x, y, "pa_spark")
    # the first floor
    p.row(30, cx - 6, cx + 6, "pa_eif_deck")
    p.row(31, cx - 5, cx + 5, "pa_eif")
    for x in range(cx - 4, cx + 5, 2):
        p.put(x, 31, "pa_eif_lt")
    p.row(32, cx - 5, cx + 5, "pa_eif_dk")
    # the legs, with the great arch between them
    for y in range(33, 43):
        h = rnd(hw(y))
        t = (42 - y) / 9.6
        xi = rnd(6.5 * math.sqrt(max(0.0, 1 - t * t)))
        for s in (-1, 1):
            for d in range(xi, h + 1):
                x = cx + s * d
                if d == h:
                    p.put(x, y, "pa_eif_dk" if s > 0 else "pa_eif")
                elif d == xi:
                    p.put(x, y, "pa_eif_lt")
                elif (d + y) % 2 == 0:
                    p.put(x, y, "pa_eif")
    p.row(33, cx - 1, cx + 1, "pa_eif_lt")
    p.put(cx - 8, 41, "pa_spark")
    p.put(cx + 6, 37, "pa_spark")
    return p


def paris_arc():
    w = 17
    p = Pic(w, 18)
    p.row(0, 1, w - 2, "pa_arc_sd")              # the attic's top
    p.rect(1, 1, w - 2, 3, "pa_arc")
    for x in range(2, w - 2, 2):
        p.put(x, 2, "pa_arc_sd")
    p.row(4, 0, w - 1, "pa_arc_dk")               # cornice
    p.rect(1, 5, w - 2, 13, "pa_arc")
    p.row(5, 1, w - 2, "pa_arc_sd")
    # relief panels on the piers
    for x0 in (2, w - 5):
        p.rect(x0, 7, 3, 3, "pa_arc_sd")
        p.put(x0 + 1, 8, "pa_arc_dk")
    # the great arch
    p.erase(6, 9, 5, 9)
    p.row(8, 7, 9, None)
    p.put(5, 9, "pa_arc_sd")
    p.put(11, 9, "pa_arc_sd")
    p.row(7, 6, 10, "pa_arc_sd")
    p.put(8, 7, "pa_arc_dk")                      # keystone
    # side arches
    for x0 in (2, w - 4):
        p.erase(x0, 13, 2, 5)
    p.col(0, 5, 17, "pa_arc_sd")
    p.col(w - 1, 5, 17, "pa_arc_sd")
    p.col(1, 5, 17, "pa_arc_sd")
    return p


def paris_sacrecoeur():
    w = 30
    p = Pic(w, 30)
    # the hill of Montmartre, with trees and the long steps
    for x in range(w):
        t = (x - 14.5) / 15
        top = 20 + rnd(8 * t * t)
        p.col(x, top, 29, "pa_hill")
        p.put(x, top, "pa_hill_lt")
    for x0, y0 in [(1, 25), (4, 23), (24, 22), (27, 24), (7, 21), (20, 21)]:
        p.oval(x0 + 1, y0 + 1, 1.6, 1.4, "pa_tree")
    for y in range(21, 30):
        k = (y - 19) // 2
        p.row(y, 14 - k, 15 + k, "pa_steps" if y % 2 else "pa_hill_lt")
    # the campanile behind, right
    p.rect(22, 6, 3, 9, "pa_sc_sd")
    p.row(5, 22, 24, "pa_sc_sd")
    p.put(23, 4, "pa_sc_sd")
    p.put(23, 3, "pa_sc_dk")
    p.window(23, 8, 1, 2, "pa_sc_win", chance=0.7)
    # the great dome: lantern, egg-shaped shell, drum
    p.put(15, 0, "pa_sc_dk")
    p.put(15, 1, "pa_sc")
    p.row(2, 14, 16, "pa_sc")
    p.row(3, 14, 16, "pa_sc_sd")
    for y, h in [(4, 2), (5, 3), (6, 3), (7, 4), (8, 4)]:
        p.row(y, 15 - h, 15 + h, "pa_sc")
        p.put(15 + h, y, "pa_sc_sd")
        p.put(16 + h // 2, y, "pa_sc_sd")
    p.put(14, 5, "pa_sc_hi")
    p.put(13, 6, "pa_sc_hi")
    p.row(9, 11, 19, "pa_sc_dk")
    p.rect(11, 10, 9, 5, "pa_sc")
    p.col(19, 10, 14, "pa_sc_sd")
    for x in (12, 14, 16, 18):
        p.window(x, 11, 1, 2, "pa_sc_win", chance=0.6)
    # the two small front domes on their towers
    for dx in (7, 23):
        p.put(dx, 9, "pa_sc_dk")
        p.put(dx, 10, "pa_sc")
        p.row(11, dx - 1, dx + 1, "pa_sc")
        p.row(12, dx - 1, dx + 1, "pa_sc")
        p.put(dx + 1, 12, "pa_sc_sd")
        p.row(13, dx - 1, dx + 1, "pa_sc_dk")
        p.rect(dx - 1, 14, 3, 2, "pa_sc")
    # the body and its porch of three arches
    p.rect(6, 15, 19, 6, "pa_sc")
    p.row(15, 6, 24, "pa_sc_sd")
    p.col(24, 15, 20, "pa_sc_sd")
    for wx in (8, 22):
        p.window(wx, 17, 1, 2, "pa_sc_win", chance=0.6)
    for ax in (11, 14, 17):
        p.window(ax, 17, 2, 3, "pa_sc_win", chance=0.8)
    p.row(20, 6, 24, "pa_sc_sd")
    return p


CAFE = [
    "..........zzzzzzzzzzzzz",
    ".........ZZZZZZZZZZZZZZ",
    "..mm.....wwwwwwwwwwwwww",
    ".mMMm....wpwwpwwpwwpwwp",
    ".MMMM....wpwwpwwpwwpwwp",
    ".oooo....wiiiiiiiiiiiii",
    ".eeeE.lll.wwwwwwwwwwwww",
    ".ebeE..i.rWrWrWrWrWrWrW",
    ".eeaE..i.RWRWRWRWRWRWRW",
    ".eeeE..i.wqqqqwddwqqqqq",
    ".eceE..i.wqqqqwddwqqqqq",
    ".eeeE..i.wqqqqwddwqqqqq",
    ".oooo..i....t..t.....t.",
    ".MMMM.iii..tTt.Tt...tTt",
]


def paris_cafe():
    p = Pic(23, 14)
    key = {"e": "pa_poster", "E": "pa_poster_sd", "z": "pa_zinc_dk", "Z": "pa_zinc", "m": "pa_morris_lt", "M": "pa_morris", "o": "pa_morris", "a": "pa_post_a", "b": "pa_post_b",
           "c": "pa_post_c", "w": "pa_cafe_wall", "p": "pa_win", "i": "pa_iron", "r": "pa_awn_r",
           "R": "pa_awn_r", "W": "pa_awn_w", "q": "pa_cafe_in", "d": "pa_shopf", "t": "pa_table",
           "T": "pa_table", "l": "pa_lamp"}
    p.stamp(0, 0, CAFE, key, chance=0.65)
    return p


# =============================================================================================
# Prague

mats(pr_roof=("#d9784a", "#4b3048"), pr_roof_dk=("#b65f3c", "#3c2740"), pr_roof_lt=("#e8956a", "#563752"),
     pr_fa=("#efe3c6", "#3d4068"), pr_fb=("#ecd598", "#433f66"), pr_fc=("#e9c3b3", "#40395f"),
     pr_fd=("#c9dcc5", "#36425f"), pr_fe=("#f3eee2", "#3a3d64"),
     pr_cu=("#72b59c", "#2f5a58"), pr_cu_dk=("#4f927d", "#25484b"), pr_spire=("#4a4e5c", "#1d2138"),
     pr_hill=("#6c9c55", "#22392f"), pr_hill_dk=("#578646", "#1c3029"), pr_hill_lt=("#86b468", "#2a4436"),
     pr_wall=("#cfc3a6", "#5a5068"), pr_br=("#bcb19c", "#4f4b62"), pr_br_dk=("#998e7a", "#3b384f"),
     pr_statue=("#4b4a52", "#1b1e33"), pr_slate=("#454a58", "#1f2238"), pr_slate_lt=("#5d6372", "#2a2e48"),
     pr_tram_roof=("#9fa2a6", "#4a4c60"), pr_wheel=("#33353d", "#15172a"))
mats("glow", pr_cas=("#ece4d1", "#e9c47e"), pr_cas_sd=("#d3c8b1", "#c99f62"),
     pr_vit=("#77747a", "#b98a52"), pr_vit_dk=("#5a5862", "#8e6640"), pr_vit_lt=("#9a969a", "#dcab66"),
     pr_tyn=("#55565f", "#8a6a4a"), pr_tyn_dk=("#3f404a", "#5e4636"),
     pr_oth=("#cdbf9c", "#d6a560"), pr_oth_sd=("#b0a283", "#b0844c"),
     pr_brt=("#77706a", "#b0864f"), pr_brt_dk=("#5e5852", "#8a6640"),
     pr_dial=("#3d6fb2", "#5f92e0"), pr_dial_lt=("#8fb6de", "#9cc4ff"), pr_gold=("#e0b04a", "#ffd56a"),
     pr_tram=("#d23c33", "#e0564a"), pr_tram_cr=("#f1e7cb", "#d9cfb4"), pr_hill_lamp=("#6c9c55", "#ffd98a"))
mats("win", pr_win=("#7f8c9b", "#262b4a"), pr_cwin=("#9a978c", "#7a5a48"), pr_gwin=("#3f4a66", "#6a4a3a"),
     pr_twin=("#cfe0ea", "#3a3a58"))


def pr_house(p, x0, w, h, face, H, roof="pr_roof", rh=3, key=0):
    """A pastel house with a steep terracotta roof standing on row H-1."""
    top = H - h
    p.rect(x0, top, w, h, face)
    for k in range(rh):
        a, b = x0 + k, x0 + w - 1 - k
        if a > b:
            break
        p.row(top - 1 - k, a, b, roof)
        p.put(a, top - 1 - k, "pr_roof_lt")
    for y in range(top + 1, H - 1, 2):
        for x in range(x0 + 1, x0 + w - 1, 2):
            if h01("prw", x, y, key) < 0.85:
                p.window(x, y, m="pr_win", chance=0.55)


def prague_far():
    H = 18
    p = Pic(48, H, tile=True)
    # a back row of roofs, a step higher
    x = 0
    k = 0
    while x < 48:
        w = 5 + int(h01("prb", k) * 3)
        h = 8 + int(h01("prbh", k) * 3)
        pr_house(p, x, w, h, ["pr_fd", "pr_fa", "pr_fc"][k % 3], H, roof="pr_roof_dk", rh=3, key=k + 50)
        x += w
        k += 1
    # a green dome and two spires behind the front row
    p.oval(11, 5.5, 2.6, 2.4, "pr_cu")
    p.rect(9, 6, 5, 6, "pr_fe")
    p.row(6, 9, 13, "pr_cu_dk")
    p.col(11, 1, 3, "pr_cu_dk")
    p.put(11, 0, "pr_gold")
    for x in (10, 12):
        p.window(x, 8, 1, 2, m="pr_win", chance=0.6)
    for sx, top in [(31, 0), (42, 3)]:
        p.col(sx, top, top + 3, "pr_spire")
        p.rect(sx - 1, top + 4, 3, 2, "pr_spire")
        p.rect(sx - 1, top + 6, 3, 8, "pr_fa")
        p.window(sx, top + 8, 1, 2, m="pr_win", chance=0.6)
    # the front row: pastel houses with steep red roofs
    x = 0
    k = 0
    faces = ["pr_fa", "pr_fb", "pr_fc", "pr_fe", "pr_fd", "pr_fb", "pr_fc", "pr_fa"]
    while x < 48:
        w = 5 + int(h01("prf", k) * 3)
        w = min(w, 48 - x) if 48 - x >= 4 else w
        h = 5 + int(h01("prfh", k) * 3)
        pr_house(p, x, w, h, faces[k % len(faces)], H, rh=3, key=k)
        if k % 3 == 1:
            p.col(x + 1, H - h - 3, H - h - 2, "pr_roof_dk")     # chimney
        x += w
        k += 1
    return p


def prague_castle():
    W, H = 50, 42
    p = Pic(W, H)
    # the hill
    tops = []
    for x in range(W):
        if x < 14:
            hgt = 2 + 10 * (x / 14) ** 1.3
        elif x < 40:
            hgt = 12
        else:
            hgt = 12 - 8 * ((x - 39) / 10) ** 1.2
        tops.append(H - rnd(hgt))
    for x, top in enumerate(tops):
        p.col(x, top, H - 1, "pr_hill")
        if x < 14:
            p.put(x, top, "pr_hill_lt")
    for j, y in enumerate(range(33, H, 3)):
        for x in range((j % 2) * 2, W, 4):
            if p.at(x, y - 1) and p.at(x + 1, y - 1):
                p.put(x, y, "pr_hill_dk")
                p.put(x + 1, y, "pr_hill_dk")
                p.put(x, y - 1, "pr_hill_lt")
    for x, y in [(4, 39), (8, 37), (12, 35), (20, 38), (26, 36), (33, 39), (40, 36), (44, 39)]:
        if p.at(x, y):
            p.put(x, y, "pr_hill_lamp")
    # the castle wall along the hilltop
    p.row(30, 8, 43, "pr_wall")
    p.row(31, 7, 44, "pr_wall")
    # St. Vitus: a steep dark roof over a row of tall windows, pinnacles along the eaves
    for y in range(12, 17):
        k = 16 - y
        p.row(y, 23 + k, 43 - k // 2, "pr_vit_dk")
    p.rect(22, 17, 23, 4, "pr_vit")
    for x in range(23, 44, 2):
        p.window(x, 18, 1, 3, m="pr_gwin", chance=0.9)
    for x in range(24, 45, 4):
        p.col(x, 14, 16, "pr_vit_lt")
        p.put(x, 13, "pr_vit_lt")
    # the west front: twin spires
    for tx in (16, 21):
        p.rect(tx, 10, 3, 11, "pr_vit")
        p.col(tx + 2, 10, 20, "pr_vit_dk")
        p.window(tx + 1, 12, 1, 2, m="pr_gwin", chance=0.85)
        p.window(tx + 1, 16, 1, 3, m="pr_gwin", chance=0.85)
        p.row(9, tx - 1, tx + 3, "pr_vit_lt")
        p.put(tx - 1, 8, "pr_vit_lt")
        p.put(tx + 3, 8, "pr_vit_lt")
        p.row(8, tx, tx + 2, "pr_vit")
        p.row(7, tx, tx + 2, "pr_vit")
        p.put(tx + 2, 7, "pr_vit_dk")
        p.put(tx + 2, 8, "pr_vit_dk")
        p.col(tx + 1, 3, 6, "pr_vit")
        p.put(tx + 1, 2, "pr_gold")
    p.rect(19, 12, 2, 9, "pr_vit")
    p.row(11, 19, 20, "pr_vit_lt")
    p.oval(19.5, 15.5, 1.1, 1.1, "pr_gwin")
    # the great south tower with its green bulbous top
    tx = 30
    p.rect(tx, 7, 5, 14, "pr_vit")
    p.col(tx + 4, 7, 20, "pr_vit_dk")
    p.row(6, tx - 1, tx + 5, "pr_vit_lt")
    p.window(tx + 2, 9, 1, 2, m="pr_gwin", chance=0.9)
    p.window(tx + 1, 13, 1, 3, m="pr_gwin", chance=0.85)
    p.window(tx + 3, 13, 1, 3, m="pr_gwin", chance=0.85)
    p.row(5, tx, tx + 4, "pr_cu")
    p.row(4, tx, tx + 4, "pr_cu")
    p.row(3, tx + 1, tx + 3, "pr_cu")
    p.col(tx + 4, 4, 5, "pr_cu_dk")
    p.put(tx + 3, 3, "pr_cu_dk")
    p.col(tx + 2, 1, 2, "pr_cu_dk")
    p.put(tx + 2, 0, "pr_gold")
    # the apse pinnacles at the east end
    for x in (42, 44):
        p.col(x, 14, 20, "pr_vit")
        p.put(x, 13, "pr_vit_lt")
    # the long palace front
    p.rect(4, 22, 44, 8, "pr_cas")
    p.col(47, 22, 29, "pr_cas_sd")
    p.row(21, 4, 47, "pr_roof_dk")
    p.row(20, 5, 15, "pr_roof_dk")
    p.row(20, 45, 46, "pr_roof_dk")
    p.row(22, 4, 47, "pr_cas_sd")
    for y in (24, 27):
        for x in range(5, 47, 2):
            p.window(x, y, 1, 2 if y == 27 else 1, m="pr_cwin", chance=0.65)
    p.rect(25, 26, 3, 4, "pr_cas_sd")      # the gate
    p.rect(26, 27, 1, 3, "pr_slate")
    return p


def prague_bridge():
    W, H = 32, 22
    p = Pic(W, H)
    deck = 14
    # the stone body, pierced by round arches with the river beneath
    p.rect(0, deck, 24, H - deck, "pr_br")
    p.row(deck + 2, 0, 23, "pr_br_dk")
    for a, b in [(2, 7), (10, 15), (18, 23)]:
        p.erase(a + 2, deck + 3, b - a - 3, 1)
        p.erase(a + 1, deck + 4, b - a - 1, 1)
        p.erase(a, deck + 5, b - a + 1, H - deck - 5)
        p.rect(a, H - 3, b - a + 1, 3, "river")
        p.put(a + 2, H - 2, "river_lt")
        p.put(a + 4, H - 1, "river_lt")
    for px in (0, 8, 16):
        p.col(px + 1, deck + 3, H - 1, "pr_br_dk")
    # the parapet with saints and lamps
    p.row(deck - 1, 0, 24, "pr_br_dk")
    for sx in (3, 11, 19):
        p.put(sx, deck - 2, "pr_br_dk")
        p.col(sx, deck - 4, deck - 3, "pr_statue")
        p.put(sx + 1, deck - 3, "pr_statue")
    for lx in (7, 15):
        p.col(lx, deck - 3, deck - 2, "pr_slate")
        p.put(lx, deck - 4, "lamp")
    # the Old Town bridge tower
    tx = 23
    p.rect(tx, 7, 9, H - 7, "pr_brt")
    p.col(tx + 8, 7, H - 1, "pr_brt_dk")
    p.row(7, tx, tx + 8, "pr_brt_dk")
    p.erase(tx + 3, H - 6, 3, 6)
    p.row(H - 7, tx + 3, tx + 5, "pr_brt_dk")
    p.window(tx + 2, 10, 1, 2, m="pr_gwin", chance=0.85)
    p.window(tx + 6, 10, 1, 2, m="pr_gwin", chance=0.85)
    p.window(tx + 4, 12, 1, 3, m="pr_gwin", chance=0.85)
    p.row(15, tx + 1, tx + 7, "pr_brt_dk")
    # the steep slate roof with corner turrets
    for y in range(1, 7):
        k = (6 - y) // 2
        p.row(y, tx + 1 + k, tx + 7 - k, "pr_slate")
        p.put(tx + 1 + k, y, "pr_slate_lt")
    p.put(tx + 4, 0, "pr_gold")
    for cx in (tx, tx + 8):
        p.col(cx, 3, 6, "pr_slate")
        p.put(cx, 2, "pr_gold")
    return p


def prague_tyn():
    W, H = 17, 41
    p = Pic(W, H)
    # the nave gable between the towers
    for y in range(13, 26):
        k = (y - 13) // 2
        p.row(y, 8 - k, 8 + k, "pr_tyn_dk")
    # two dark towers, each crowned by a cluster of small spires
    for tx in (1, 11):
        p.rect(tx, 13, 5, H - 13, "pr_tyn")
        p.col(tx + 4, 13, H - 1, "pr_tyn_dk")
        p.row(13, tx, tx + 4, "pr_tyn_dk")
        for y in range(16, 30, 4):
            p.window(tx + 2, y, 1, 2, m="pr_gwin", chance=0.75)
        # the cluster: a tall middle spire among four small spirelets
        p.row(12, tx, tx + 4, "pr_tyn_dk")
        p.rect(tx + 1, 8, 3, 4, "pr_tyn_dk")
        p.col(tx + 2, 3, 7, "pr_tyn_dk")
        p.put(tx + 2, 2, "pr_gold")
        for cx in (tx, tx + 4):
            p.col(cx, 9, 11, "pr_tyn_dk")
            p.put(cx, 8, "pr_gold")
        for cx in (tx + 1, tx + 3):
            p.col(cx, 6, 7, "pr_tyn_dk")
            p.put(cx, 5, "pr_gold")
    # the Týn school in front: cream, with arcades and twin gables
    p.rect(0, 30, W, H - 30, "pr_fe")
    p.col(W - 1, 30, H - 1, "pr_fa")
    for gx in (1, 9):
        p.row(29, gx, gx + 6, "pr_fe")
        p.row(28, gx + 1, gx + 5, "pr_fe")
        p.row(27, gx + 2, gx + 4, "pr_fe")
        p.put(gx + 3, 26, "pr_fe")
        p.window(gx + 3, 28, m="pr_win", chance=0.6)
    p.row(29, 0, W - 1, "pr_fe")
    p.row(28, 7, 9, "pr_roof")
    for x in range(1, W - 1, 2):
        p.window(x, 32, 1, 2, m="pr_win", chance=0.55)
    for x in range(1, W - 1, 4):
        p.rect(x, 37, 3, 4, "pr_slate")
        p.put(x, 37, "pr_fe")
        p.put(x + 2, 37, "pr_fe")
    return p


def prague_hall():
    W, H = 13, 37
    p = Pic(W, H)
    tx = 3
    # the tower
    p.rect(tx, 9, 7, H - 9, "pr_oth")
    p.col(tx + 6, 9, H - 1, "pr_oth_sd")
    p.row(9, tx - 1, tx + 7, "pr_oth_sd")
    p.row(8, tx - 1, tx + 7, "pr_oth")
    for x in range(tx, tx + 7, 2):
        p.put(x, 8, "pr_oth_sd")
    # the roof: a slate pyramid, corner turrets, gold tips
    for y in range(2, 8):
        k = (7 - y) // 2
        p.row(y, tx + 1 + k, tx + 5 - k, "pr_slate")
        p.put(tx + 1 + k, y, "pr_slate_lt")
    p.col(tx + 3, 0, 1, "pr_slate")
    p.put(tx + 3, 0, "pr_gold")
    for cx in (tx - 1, tx + 7):
        p.col(cx, 5, 7, "pr_slate")
        p.put(cx, 4, "pr_gold")
    p.window(tx + 3, 11, 1, 2, m="pr_gwin", chance=0.85)
    p.oval(tx + 3, 15.5, 1.2, 1.2, "pr_gold")       # the small upper clock
    p.window(tx + 1, 19, 1, 2, m="pr_gwin", chance=0.8)
    p.window(tx + 5, 19, 1, 2, m="pr_gwin", chance=0.8)
    # the astronomical clock: a blue dial in a gold ring
    cx, cy = tx + 3, 25
    p.oval(cx, cy, 3.4, 3.4, "pr_gold")
    p.oval(cx, cy, 2.5, 2.5, "pr_dial")
    p.row(cy, cx - 2, cx + 2, "pr_dial_lt")
    p.put(cx, cy - 1, "pr_gold")
    p.put(cx + 1, cy + 1, "pr_gold")
    p.put(cx, cy, "pr_gold")
    p.rect(tx + 1, 30, 5, 3, "pr_oth_sd")           # the calendar below
    p.oval(cx, 31, 1.6, 1.3, "pr_gold")
    # the hall wing at its foot
    p.rect(0, 30, tx, H - 30, "pr_fc")
    p.row(29, 0, tx - 1, "pr_roof")
    p.row(28, 0, tx - 2, "pr_roof")
    p.window(1, 32, 1, 2, m="pr_win", chance=0.7)
    p.rect(tx + 7, 31, 3, H - 31, "pr_fb")
    p.row(30, tx + 7, W - 1, "pr_roof")
    p.row(29, tx + 8, W - 1, "pr_roof")
    p.window(tx + 8, 33, 1, 2, m="pr_win", chance=0.7)
    return p


def prague_tram():
    W, H = 18, 7
    p = Pic(W, H)
    p.row(0, 4, 13, "pr_tram_roof")
    p.rect(1, 1, 16, 2, "pr_tram_cr")
    p.rect(1, 3, 16, 3, "pr_tram")
    p.put(0, 2, "pr_tram_cr")
    p.put(17, 2, "pr_tram_cr")
    p.rect(0, 3, 1, 2, "pr_tram")
    p.rect(17, 3, 1, 2, "pr_tram")
    for x in range(2, 16, 3):
        p.window(x, 1, 2, 1, m="pr_twin", chance=0.95)
    p.row(4, 1, 16, "pr_tram_cr")
    for x in (3, 4, 13, 14):
        p.put(x, 6, "pr_wheel")
    return p


# =============================================================================================
# Santorini (Greece)

mats(sa_sea=("#2f6fb3", "#142350"), sa_sea_dk=("#245d9e", "#101c42"),
     sa_isle=("#9aa6c4", "#262e52"), sa_isle_lt=("#b2bcd5", "#2e3760"),
     sa_cliff=("#b4806a", "#3b2d40"), sa_cliff_dk=("#8f5f52", "#2d2336"), sa_cliff_lt=("#d1a184", "#48374c"),
     sa_cliff_ash=("#e0c7a4", "#4f4352"),
     sa_far_wall=("#f6f3ec", "#5c6182"), sa_far_blue=("#3a78c8", "#26386a"), sa_hull=("#355b8e", "#1d2444"),
     sa_wall=("#f8f6f0", "#61668a"), sa_wall_sd=("#dedad0", "#4f5476"), sa_wall_dk=("#c9c4b8", "#43476a"),
     sa_ochre=("#f0cf8a", "#6c5c58"), sa_ochre_sd=("#d9b673", "#5a4c4c"),
     sa_pink=("#f2c3b2", "#6b5468"), sa_pink_sd=("#dba897", "#59465a"),
     sa_blue=("#2f6cc4", "#213a72"), sa_blue_lt=("#5592dc", "#2c4a86"), sa_blue_dk=("#24569e", "#1a2e5e"),
     sa_door=("#2f6cc4", "#23325c"),
     sa_bougain=("#d6358b", "#5e2a52"), sa_bougain_lt=("#f262ac", "#70325f"), sa_leaf=("#4e8a40", "#1e3529"),
     sa_mill=("#f5f2ea", "#5f6486"), sa_mill_sd=("#d8d3c6", "#4c5174"),
     sa_thatch=("#a87b4a", "#4a3a36"), sa_thatch_lt=("#c39a62", "#56443c"), sa_thatch_dk=("#7e5a38", "#382c2e"),
     sa_cypress=("#3f6e3a", "#18291f"), sa_cypress_lt=("#55894a", "#203527"))
mats("flat", sa_sail=("#ffffff", "#8e93ad"), sa_spoke=("#6b5034", "#4a3e3a"), sa_cloth=("#efe6d2", "#7c7f98"),
     sa_mast=("#5a4a3c", "#3a3440"), sa_bell=("#c9973a", "#8c6c3c"), sa_glint=("#7fb4e6", "#2a3d72"))
mats("glow", sa_lamp=("#e8e2d0", "#ffe08a"), sa_cross=("#f8f6f0", "#e8e4f2"))
mats("win", sa_win=("#3a74c4", "#262c4c"), sa_far_win=("#5d8fcf", "#2a2d48"), sa_arch=("#5b4a3e", "#2a2640"))


def santorini_far():
    """The caldera seen across the water: red and ash cliffs with a white village along the rim,
    a low hazy island beyond, the deep blue Aegean and a sailboat."""
    H = 22
    p = Pic(48, H, tile=True)
    sea = H - 7
    # the far island, low and hazy
    for x in range(48):
        a = 2 * math.pi * x / 48
        top = sea - max(0, rnd(2.5 + 2.5 * math.sin(a + 2.2) + 1.0 * math.sin(3 * a)))
        if top < sea:
            p.col(x, top, sea - 1, "sa_isle")
            p.put(x, top, "sa_isle_lt")
    # the caldera rim: a long wall of layered cliffs, steep where it meets the sea
    rim = {}
    for x in range(17, 51):
        d = abs(x - 34) / 17.0
        h = 12 + 2.2 * math.sin(x * 0.45) + 1.0 * math.sin(x * 1.3) - 11 * max(0, d - 0.72) / 0.28
        if h >= 1:
            rim[x % 48] = sea - rnd(h)
    for x, top in rim.items():
        for y in range(top, sea):
            k = (y + (x // 6)) % 5
            m = "sa_cliff_dk" if k == 0 else "sa_cliff_ash" if k == 2 and y < sea - 3 else "sa_cliff"
            if h01("sacl", x, y) < 0.1:
                m = "sa_cliff_lt"
            p.put(x, y, m)
    # the village along the rim: little white cubes, two rows up, a few spilling down the slope
    x = 21
    while x < 48:
        bw = 2 + int(h01("sab", x) * 2)
        top = min(rim[i % 48] for i in range(x, x + bw))
        bh = 1 + int(h01("sah", x) * 2)
        p.rect(x, top - bh, bw, bh + 1, "sa_far_wall")
        if h01("saw", x) < 0.6:
            p.window(x + int(h01("sax", x) * bw), top - bh + 1, m="sa_far_win", chance=0.75)
        for k in range(2, 6):
            if h01("sad", x, k) < 0.45 - 0.08 * k:
                p.row(top + k, x, x + 1, "sa_far_wall")
        x += bw + (1 if h01("sag", x) < 0.25 else 0)
    for x in (26, 37, 43):
        top = min(rim[x - 1], rim[x], rim[x + 1])
        p.row(top - 3, x - 1, x, "sa_far_blue")
        p.rect(x - 1, top - 2, 2, 2, "sa_far_wall")
    # the sea, with glints, and a sailboat
    p.rect(0, sea, 48, H - sea, "sa_sea")
    for y in range(sea, H):
        for x in range(48):
            r = h01("sag", x, y)
            if r < 0.07:
                p.row(y, x, x + 1, "sa_glint")
            elif r > 0.9:
                p.put(x, y, "sa_sea_dk")
    bx = 9
    p.col(bx, sea - 6, sea, "sa_mast")
    for y in range(sea - 5, sea):
        p.row(y, bx + 1, bx + 1 + (y - (sea - 5)) // 2 + 1, "sa_sail")
        if y >= sea - 3:
            p.put(bx - 1, y, "sa_sail")
    p.row(sea, bx - 2, bx + 3, "sa_hull")
    p.row(sea + 1, bx - 1, bx + 2, "sa_hull")
    return p


def santorini_mill():
    """A windmill on the headland: a round white tower, a thatched cone cap and six spokes with
    their sail cloths, and a low wall beside it."""
    w, h = 21, 27
    p = Pic(w, h)
    cx = 10
    # the tower, wider at the foot
    for y in range(10, h):
        hw = 3 + (y - 10) // 8
        p.row(y, cx - hw, cx + hw, "sa_mill")
        p.row(y, cx + hw - 1, cx + hw, "sa_mill_sd")
    p.window(cx - 2, 16, m="sa_win", chance=0.6)
    p.rect(cx - 1, h - 4, 2, 4, "sa_door")
    p.put(cx - 1, h - 5, "sa_door")
    p.window(cx + 1, 20, m="sa_win", chance=0.4)
    p.row(h - 1, cx - 5, cx + 5, "sa_mill_sd")
    # the thatched cone cap
    for y in range(3, 11):
        hw = (y - 2) * 5 // 8
        p.row(y, cx - hw, cx + hw, "sa_thatch")
        p.put(cx + hw, y, "sa_thatch_dk")
        if hw > 1 and y % 2:
            p.put(cx - hw + 1, y, "sa_thatch_lt")
    p.put(cx, 2, "sa_thatch_dk")
    p.row(10, cx - 4, cx + 4, "sa_thatch_dk")
    # eight spokes on the cap's face, each with a sail cloth furled beside it
    hx, hy = cx, 8
    dirs = [(0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1)]
    for i, (dx, dy) in enumerate(dirs):
        n = 6 if i % 2 == 0 else 5
        ox, oy = dirs[(i + 2) % 8] if i % 2 == 0 else dirs[(i + 1) % 8]
        for d in range(2, n):
            p.put(hx + dx * d + ox, hy + dy * d + oy, "sa_cloth")
        for d in range(1, n + 1):
            p.put(hx + dx * d, hy + dy * d, "sa_spoke")
    p.put(hx, hy, "sa_thatch_dk")
    # a cypress and a whitewashed wall to the right, a low wall to the left
    p.col(17, 12, h - 3, "sa_cypress")
    p.col(18, 14, h - 3, "sa_cypress")
    p.col(16, 15, h - 3, "sa_cypress_lt")
    p.put(17, 11, "sa_cypress_lt")
    p.rect(14, h - 3, 7, 3, "sa_wall")
    p.row(h - 3, 14, 20, "sa_wall_sd")
    p.rect(0, h - 2, 5, 2, "sa_wall")
    p.row(h - 2, 0, 4, "sa_wall_sd")
    return p


def _sa_house(p, x, base, w, h, face="sa_wall", side="sa_wall_sd", roof="flat", door=None, wins=(), key=""):
    """A whitewashed cube standing on row `base` (its lowest row): flat with a parapet or a
    barrel vault, a blue door and blue-shuttered windows."""
    top = base - h + 1
    p.rect(x, top, w, h, face)
    p.col(x + w - 1, top, base, side)
    if roof == "vault":
        p.row(top - 1, x + 1, x + w - 2, face)
        if w > 5:
            p.row(top - 2, x + 2, x + w - 3, face)
        p.put(x + w - 2, top - 1, side)
    else:
        p.row(top, x, x + w - 1, "sa_wall_dk" if face == "sa_wall" else side)
    if door is not None:
        p.col(x + door, base - 1, base, "sa_door")
    for i, (wx, wy) in enumerate(wins):
        p.window(x + wx, top + wy, m="sa_win", chance=0.45 + 0.4 * h01("saw", key, i))


def santorini_village():
    """Oia's houses stacked up the caldera's side: white cubes and cave houses, a few washed in
    ochre and pink, blue doors, stairs, bougainvillea, and a small blue dome."""
    w, h = 44, 31
    p = Pic(w, h)
    # the cliff they cling to, highest at the right
    for x in range(w):
        top = rnd(h - 4 - 22 * min(1, max(0, (x - 2) / 28.0)) ** 0.8)
        for y in range(top, h):
            p.put(x, y, "sa_cliff_dk" if (y + x // 4) % 5 == 0 else "sa_cliff")
            if h01("svc", x, y) < 0.1:
                p.put(x, y, "sa_cliff_lt")
    # terraces, back (high) first; each house: x, base row, w, h, face, roof, door, windows
    W, O, P = ("sa_wall", "sa_wall_sd"), ("sa_ochre", "sa_ochre_sd"), ("sa_pink", "sa_pink_sd")
    houses = [
        (36, 9, 8, 5, W, "vault", 2, [(5, 2)]),
        (29, 10, 7, 5, O, "flat", None, [(1, 2), (4, 2)]),
        (24, 12, 6, 4, W, "vault", 4, [(1, 1)]),
        (38, 15, 6, 6, W, "flat", None, [(1, 2), (3, 2)]),
        (31, 16, 7, 6, W, "flat", 1, [(4, 2)]),
        (18, 16, 7, 5, P, "flat", None, [(1, 2), (4, 2)]),
        (25, 18, 6, 6, W, "vault", 3, [(1, 2)]),
        (11, 20, 7, 5, W, "vault", 1, [(4, 2)]),
        (34, 22, 10, 6, P, "flat", None, [(1, 2), (5, 2), (7, 2)]),
        (18, 23, 8, 7, W, "flat", 5, [(1, 2), (1, 5)]),
        (4, 24, 7, 5, O, "flat", None, [(1, 2), (4, 2)]),
        (26, 26, 8, 7, W, "vault", 1, [(4, 2), (4, 5)]),
        (0, 30, 9, 5, W, "flat", 6, [(1, 1), (3, 1)]),
        (9, 30, 9, 6, W, "vault", None, [(1, 2), (4, 2), (7, 2)]),
        (34, 30, 10, 7, W, "flat", 2, [(5, 2), (7, 2), (5, 5)]),
    ]
    for i, (x, base, hw, hh, (face, side), roof, door, wins) in enumerate(houses):
        _sa_house(p, x, base, hw, hh, face, side, roof, door, wins, key=i)
    # a little chapel with a blue dome among the roofs
    cx, cb = 22, 12
    p.rect(cx - 2, cb - 3, 5, 4, "sa_wall")
    p.col(cx + 2, cb - 3, cb, "sa_wall_sd")
    p.row(cb - 4, cx - 2, cx + 2, "sa_blue")
    p.row(cb - 5, cx - 1, cx + 1, "sa_blue")
    p.put(cx - 1, cb - 5, "sa_blue_lt")
    p.put(cx, cb - 6, "sa_cross")
    p.put(cx, cb - 1, "sa_door")
    p.put(cx, cb, "sa_door")
    # whitewashed stairs zigzagging down between the houses
    for x0, y0, n, d in [(31, 17, 4, -1), (25, 24, 3, -1), (17, 24, 6, 1)]:
        for k in range(n):
            p.put(x0 + d * k, y0 + k, "sa_wall_dk")
    # bougainvillea spilling over walls, a lantern or two
    for bx, by, r in [(17, 18, 2.2), (33, 23, 2.4), (10, 25, 1.8), (43, 16, 1.6), (25, 13, 1.5), (8, 29, 1.6)]:
        p.oval(bx, by, r, r * 0.8, "sa_bougain")
        p.put(bx, by - 1, "sa_bougain_lt")
        p.put(bx - 1, by, "sa_bougain_lt")
        p.put(bx + 1, by + 1, "sa_leaf")
    p.put(29, 20, "sa_lamp")
    p.put(14, 27, "sa_lamp")
    p.put(41, 24, "sa_lamp")
    return p


def santorini_church():
    """The blue-domed church: a white cube under a ribbed blue dome on its drum, a bell wall with
    three bells in arches, crosses, and a terrace wall below."""
    w, h = 28, 36
    p = Pic(w, h)
    # the terrace it stands on
    p.rect(0, h - 6, w, 6, "sa_wall")
    p.row(h - 6, 0, w - 1, "sa_wall_dk")
    p.col(w - 1, h - 6, h - 1, "sa_wall_sd")
    for x in range(2, w - 2, 5):
        p.window(x, h - 3, 2, 2, m="sa_win", chance=0.55)
    # the church body
    bx0, bx1, btop = 2, 16, 17
    p.rect(bx0, btop, bx1 - bx0 + 1, h - 6 - btop, "sa_wall")
    p.col(bx1, btop, h - 7, "sa_wall_sd")
    p.row(btop, bx0, bx1, "sa_wall_dk")
    p.rect(8, h - 11, 3, 5, "sa_door")
    p.put(9, h - 12, "sa_door")
    p.window(4, btop + 4, 1, 3, m="sa_win", chance=0.8)
    p.window(14, btop + 4, 1, 3, m="sa_win", chance=0.8)
    p.put(9, btop + 2, "sa_blue")
    # the drum and the dome
    dcx = 9
    p.rect(dcx - 4, btop - 4, 9, 4, "sa_wall")
    p.col(dcx + 4, btop - 4, btop - 1, "sa_wall_sd")
    for x in range(dcx - 3, dcx + 4, 2):
        p.window(x, btop - 3, 1, 2, m="sa_win", chance=0.7)
    p.row(btop - 5, dcx - 5, dcx + 5, "sa_wall_dk")
    for y in range(btop - 11, btop - 5):
        t = (btop - 5 - y) / 6.0
        hw = rnd(5 * (1 - t * t) ** 0.5)
        p.row(y, dcx - hw, dcx + hw, "sa_blue")
        p.put(dcx + hw, y, "sa_blue_dk")
        if hw >= 2:
            p.put(dcx - hw + 1, y, "sa_blue_lt")
    p.put(dcx - 2, btop - 9, "sa_blue_lt")
    p.col(dcx, btop - 10, btop - 6, "sa_blue_dk")
    p.put(dcx, btop - 12, "sa_wall")
    p.col(dcx, btop - 15, btop - 13, "sa_cross")
    p.row(btop - 14, dcx - 1, dcx + 1, "sa_cross")
    # the bell wall, stepped, with three bells in arches
    tx0, tx1, ttop = 18, 26, 8
    p.rect(tx0, ttop, tx1 - tx0 + 1, h - 6 - ttop, "sa_wall")
    p.col(tx1, ttop, h - 7, "sa_wall_sd")
    p.rect(tx0 + 2, ttop - 4, 5, 4, "sa_wall")
    p.col(tx0 + 6, ttop - 4, ttop - 1, "sa_wall_sd")
    p.put(tx0 + 4, ttop - 5, "sa_wall")
    p.col(tx0 + 4, ttop - 8, ttop - 6, "sa_cross")
    p.row(ttop - 7, tx0 + 3, tx0 + 5, "sa_cross")
    for ax, ay, aw in [(tx0 + 3, ttop - 3, 3), (tx0 + 1, ttop + 2, 3), (tx0 + 5, ttop + 2, 3)]:
        p.rect(ax, ay, aw, 3, "sa_arch")
        p.row(ay - 1, ax + 1, ax + aw - 2, "sa_arch")
        p.put(ax + aw // 2, ay, "sa_bell")
        p.row(ay + 1, ax + aw // 2 - (aw > 2), ax + aw // 2 + (aw > 2), "sa_bell")
    p.row(ttop, tx0, tx1, "sa_wall_dk")
    p.window(tx0 + 3, ttop + 9, 2, 3, m="sa_win", chance=0.6)
    p.put(tx0 + 2, ttop + 15, "sa_lamp")
    # bougainvillea over the terrace wall
    p.oval(23, h - 7, 3, 2, "sa_bougain")
    p.oval(1, h - 7, 2, 1.6, "sa_bougain")
    for x, y in [(22, h - 8), (24, h - 7), (1, h - 8), (21, h - 6)]:
        p.put(x, y, "sa_bougain_lt")
    p.put(26, h - 6, "sa_leaf")
    return p


# =============================================================================================
# Reykjavik

mats(rv_esja=("#8d9cae", "#222a48"), rv_esja_lt=("#a6b3c2", "#2a3354"), rv_esja_dk=("#76869a", "#1c2340"),
     rv_snow=("#eef3f7", "#5d6a92"), rv_snow_sd=("#d3dde6", "#48557d"),
     rv_sea=("#6f9cbc", "#1d2b52"), rv_sea_lt=("#9dc0d8", "#2d3f6c"),
     rv_far_a=("#d8d2c6", "#343a60"), rv_far_b=("#b8c4cc", "#2d3358"), rv_far_red=("#c06a5c", "#4a3550"),
     rv_far_roof=("#5f6672", "#232843"),
     rv_red=("#cf5a48", "#5e3446"), rv_red_dk=("#b44a3b", "#4f2c3e"),
     rv_yel=("#ecc659", "#6a5a48"), rv_yel_dk=("#d4ad44", "#58493e"),
     rv_teal=("#5fa8a6", "#2f4c5e"), rv_teal_dk=("#4c9190", "#273f52"),
     rv_wht=("#f1efe8", "#5c6080"), rv_wht_dk=("#d8d6ce", "#4c506e"),
     rv_roof_red=("#b5473c", "#4a2a3a"), rv_roof_blk=("#474d58", "#1f2336"), rv_roof_grn=("#4f8a6c", "#24394a"),
     rv_trim=("#fbfaf6", "#8a8ea8"), rv_found=("#9c9a94", "#3e4056"), rv_chim=("#8b8780", "#3a3a4e"),
     rv_harpa_base=("#4b5363", "#1a1e34"), rv_harpa_frame=("#56657a", "#20263f"),
     rv_lh_red=("#c8463a", "#7a3440"), rv_rock=("#7b7e86", "#2e3248"), rv_rock_lt=("#959aa2", "#3a3f58"),
     rv_plinth=("#a9aab0", "#4a4e66"),
     rv_glass=("#7fa3bf", "#2c3a68"), rv_glass_lt=("#a6c4d9", "#3a4a7e"), rv_glass_dk=("#5f8099", "#232d56"))
mats("flat", rv_ship=("#5f6b78", "#a3aecb"), rv_ship_dk=("#48525e", "#7a85a5"))
mats("glow", rv_kirk=("#e6e4de", "#b4bbdf"), rv_kirk_md=("#cecbc3", "#959dc8"), rv_kirk_dk=("#b3b0a8", "#7880ac"),
     rv_kirk_ink=("#7d7b78", "#4a5080"), rv_clock=("#f4f2ea", "#fff1c0"),
     rv_lh=("#f3f2ee", "#c3c8e0"), rv_lh_lamp=("#f6e7a8", "#fff3b8"),
     rv_glint_c=("#b9d8e8", "#6fe6ff"), rv_glint_g=("#a9ccd8", "#7cf0a8"), rv_glint_m=("#b3cfe0", "#e07cff"),
     rv_glint_y=("#c6e0ec", "#ffd76a"),
     rv_aur_hi=(None, "#2b8c8a"), rv_aur_md=(None, "#3fd08e"), rv_aur_lo=(None, "#8affc0"),
     rv_aur_top=(None, "#6a5ab0"), rv_aur_pink=(None, "#b06ac0"), rv_aur_haze=(None, "#1b3a55"))
mats("win", rv_win=("#dfe8ee", "#262c4c"), rv_win_far=("#e8e4da", "#2a3050"),
     rv_hwin=("#b4cfe1", "#2e3a68"), rv_kirk_win=("#8d8a85", "#ffe6a0"))


def reykjavik_far():
    H = 22
    p = Pic(48, H, tile=True)
    # Mount Esja across the bay: long and flat-topped, snow lying in its gullies
    tops = []
    for x in range(48):
        a = 2 * math.pi * x / 48
        hgt = 16 + 1.3 * math.sin(a + 0.6) + 0.7 * math.sin(2 * a + 2.4) + 0.4 * math.sin(4 * a + 1.0)
        tops.append(H - rnd(hgt))
    for x, top in enumerate(tops):
        p.col(x, top, H - 1, "rv_esja")
        if top < tops[x - 1]:
            p.put(x, top, "rv_esja_lt")
        if top < tops[(x + 1) % 48]:
            p.put(x, top + 1, "rv_esja_dk")
    for gx, n in [(2, 5), (7, 2), (12, 6), (15, 3), (21, 4), (27, 6), (31, 2), (36, 5), (42, 3), (45, 2)]:
        y0 = tops[gx]                           # snow lying in the gullies below the rim
        for k in range(n):
            x = gx + (k * 2 // 5)
            p.put(x, y0 + 1 + k, "rv_snow" if k < n - 1 else "rv_snow_sd")
        p.put(gx, y0, "rv_snow")
        if n >= 5:
            p.put(gx + 1, y0, "rv_snow_sd")
    for x in range(48):                         # darker scree at the foot
        if h01("scree", x) < 0.35:
            p.put(x, H - 8, "rv_esja_dk")
    # the bay
    p.rect(0, H - 7, 48, 4, "rv_sea")
    for x in range(0, 48, 6):
        p.row(H - 6 + (x // 6) % 2, x + 1, x + 3, "rv_sea_lt")
    # the low town along the shore
    x, k = 0, 0
    while x < 48:
        w = 3 + int(h01("rw", k) * 2)
        h = 2 + int(h01("rh", k) * 2)
        m = ["rv_far_a", "rv_far_b", "rv_far_red", "rv_far_a", "rv_far_b"][k % 5]
        p.rect(x, H - h, w, h, m)
        p.row(H - h - 1, x + 1, x + w - 2, "rv_far_roof")
        p.window(x + 1, H - h + 1, m="rv_win_far", chance=0.55)
        x += w + (2 if h01("gap", k) < 0.4 else 0)
        k += 1
    return p


def reykjavik_aurora():
    """The northern lights: drawn only at night (no day color). A wide curtain swinging across the sky:
    a bright green lower edge, rays rising from it that fade to teal, a violet fringe at their tips
    (pink where they rise highest), and a faint haze around it; folds every few columns."""
    w, H = 72, 42
    p = Pic(w, H)
    for x in range(w):
        t = x / (w - 1)
        fade = math.sin(math.pi * t) ** 0.5
        if fade < 0.2:
            continue
        base = rnd(24 - 8 * t + 3.5 * math.sin(2 * math.pi * t * 1.3 + 0.4))
        ray = rnd(fade * (8 + 8 * h01("ray", x)))
        if x % 4 == 3:                          # the curtain's folds
            ray = max(2, ray - 5)
        for k in range(ray + 3):                 # the haze behind it
            if base - k - 1 >= 0:
                p.put(x, base - k - 1, "rv_aur_haze")
        for k in range(ray):
            y = base - k
            m = "rv_aur_lo" if k < 2 else "rv_aur_md" if k < ray * 0.6 else "rv_aur_hi"
            p.put(x, y, m)
        p.put(x, base - ray, "rv_aur_pink" if ray >= 13 else "rv_aur_top")
        if x % 2:
            p.put(x, base + 1, "rv_aur_md")
    return p


def reykjavik_houses():
    w = 27
    p = Pic(w, 15)

    def house(x0, wd, hw, wall, dk, roof, gable=True):
        top = 15 - 1 - hw
        p.rect(x0, top, wd, hw, wall)
        for x in range(x0 + 1, x0 + wd, 2):       # corrugated iron
            p.col(x, top, 13, dk)
        p.row(14, x0, x0 + wd - 1, "rv_found")
        c = x0 + (wd - 1) / 2
        if gable:                                  # a steep gable to the street
            rows = (wd + 1) // 2 + 1
            for r in range(rows):
                half = r // 1 * 0.5 + 0.5
                p.row(top - rows + r, rnd(c - half + 0.01), rnd(c + half - 0.01), roof)
            p.put(x0 - 1, top, roof)
            p.put(x0 + wd, top, roof)
            p.row(top, x0, x0 + wd - 1, roof)
        else:                                      # a long roof seen from the side
            p.row(top, x0 - 1, x0 + wd, roof)
            p.row(top - 1, x0, x0 + wd - 1, roof)
            p.row(top - 2, x0 + 1, x0 + wd - 2, roof)
        return top

    # white with a red roof
    t = house(1, 7, 8, "rv_wht", "rv_wht_dk", "rv_roof_red")
    for wx in (2, 5):
        p.rect(wx - 0 , t + 2, 1, 2, "rv_trim")
        p.window(wx + 1, t + 2, 1, 2, "rv_win", chance=0.65)
    p.rect(3, t + 5, 2, 3, "rv_roof_red")
    p.put(4, t - 5, "rv_wht")
    # yellow, side-on, with a chimney
    t = house(9, 6, 7, "rv_yel", "rv_yel_dk", "rv_roof_blk", gable=False)
    p.col(13, t - 4, t - 3, "rv_chim")
    for wx in (10, 13):
        p.row(t + 1, wx - 0, wx + 1, "rv_trim")
        p.window(wx, t + 2, 2, 2, "rv_win", chance=0.6)
    p.rect(11, t + 5, 2, 2, "rv_trim")
    # teal
    t = house(16, 5, 9, "rv_teal", "rv_teal_dk", "rv_roof_blk")
    p.window(18, t - 2, 1, 1, "rv_win", chance=0.5)
    p.row(t + 1, 17, 19, "rv_trim")
    p.window(17, t + 2, 1, 2, "rv_win", chance=0.6)
    p.window(19, t + 2, 1, 2, "rv_win", chance=0.6)
    p.rect(18, t + 6, 1, 3, "rv_trim")
    # red, with a green roof
    t = house(22, 4, 6, "rv_red", "rv_red_dk", "rv_roof_grn")
    p.row(t + 1, 22, 25, "rv_trim")
    p.window(23, t + 2, 2, 2, "rv_win", chance=0.7)
    return p


def reykjavik_church():
    w = 25
    p = Pic(w, 43)
    c = 12
    base = 42
    # the stepped wings, rising like basalt columns toward the tower
    for i, top in enumerate([29, 25, 21, 17, 14]):
        for dx in range(2):
            for x in (2 * i + dx, w - 1 - 2 * i - dx):
                lit = x < c
                m = ("rv_kirk" if dx == 0 else "rv_kirk_md") if lit else ("rv_kirk_md" if dx == 1 else "rv_kirk_dk")
                p.col(x, top + (1 if dx == 0 else 0), base, m)
    # the central tower
    for y in range(9, base + 1):
        p.put(c - 2, y, "rv_kirk")
        p.put(c - 1, y, "rv_kirk")
        p.put(c, y, "rv_kirk_md")
        p.put(c + 1, y, "rv_kirk_md")
        p.put(c + 2, y, "rv_kirk_dk")
    for y in range(13, 34, 4):                 # tall narrow slits up the tower
        p.window(c, y, 1, 3, "rv_kirk_win", chance=0.5)
    # belfry with a clock, then the spire and its cross
    p.row(8, c - 2, c + 2, "rv_kirk_ink")
    p.rect(c - 2, 5, 5, 3, "rv_kirk_md")
    p.put(c - 1, 6, "rv_kirk_ink")
    p.put(c + 1, 6, "rv_kirk_ink")
    p.put(c, 6, "rv_clock")
    p.row(4, c - 1, c + 1, "rv_kirk_dk")
    p.col(c, 1, 3, "rv_kirk_dk")
    p.row(1, c - 1, c + 1, "rv_kirk_dk")
    p.put(c, 0, "rv_kirk_dk")
    # the door under the tower and the low stair before it
    p.rect(c - 1, 37, 3, 5, "rv_kirk_ink")
    p.put(c, 36, "rv_kirk_ink")
    p.window(c - 1, 38, 3, 1, "rv_kirk_win", chance=0.9)
    p.row(base, 0, w - 1, "rv_kirk_dk")
    return p


def reykjavik_harpa():
    w = 22
    p = Pic(w, 18)
    base = 17
    # a faceted glass box whose roof climbs toward the water side, then drops sheer
    tops = [rnd(8 - 6 * x / 17) if x < 18 else 2 for x in range(w)]
    tones = ["rv_glass_lt", "rv_glass", "rv_glass", "rv_glass_dk"]
    glints = ["rv_glint_c", "rv_glint_g", "rv_glint_m", "rv_glint_y"]
    for x, top in enumerate(tops):
        for y in range(top, base - 1):
            # big diamond facets, each its own shade of glass
            fa, fb = (x - y + 40) // 7, (x + y) // 7
            tone = tones[int(h01("facet", fa, fb) * 4)]
            if x >= 18:
                tone = "rv_glass_dk"
            row = y // 3
            if (x + (row % 2) * 2) % 4 == 0 and y % 3 != 0:
                p.put(x, y, "rv_harpa_frame" if tone != "rv_glass_lt" else "rv_glass")
            elif h01("glint", x, y) < 0.09:
                p.put(x, y, glints[(x // 2 + y) % 4])
            else:
                p.put(x, y, tone)
    for x in range(w - 1):                      # the bright roof edge
        p.put(x, tops[x], "rv_glass_lt")
    p.col(w - 4, 2, base - 2, "rv_harpa_frame")
    # a few lit rooms behind the glass, and the glazed entrance
    for x, y in [(5, 12), (12, 10), (15, 13), (2, 14), (9, 8)]:
        p.window(x, y, 2, 1, "rv_hwin", chance=0.65)
    p.row(base - 1, 0, w - 1, "rv_harpa_base")
    p.row(base, 0, w - 1, "rv_harpa_base")
    p.window(8, base - 2, 4, 2, "rv_hwin", chance=0.95)
    return p


def reykjavik_shore():
    w = 26
    p = Pic(w, 24)
    # the lighthouse on its rocks: a white tower, a red lantern house
    lx = 20
    p.rect(lx - 1, 22, 7, 2, "rv_rock")
    p.row(22, lx, lx + 3, "rv_rock_lt")
    for y in range(7, 22):
        hw = 1 + (y - 7) // 8
        p.row(y, lx + 2 - hw, lx + 2 + hw, "rv_lh")
        p.put(lx + 2 + hw, y, "rv_kirk_dk")
    p.window(lx + 2, 11, 1, 1, "rv_win", chance=0.7)
    p.window(lx + 2, 16, 1, 1, "rv_win", chance=0.7)
    p.row(6, lx, lx + 4, "rv_lh_red")
    p.rect(lx + 1, 4, 3, 2, "rv_lh_lamp")
    p.row(3, lx + 1, lx + 3, "rv_lh_red")
    p.put(lx + 2, 2, "rv_lh_red")
    # the Sun Voyager: a steel ship's skeleton, prow and stern swept high, on a low plinth
    p.row(23, 1, 17, "rv_plinth")
    p.row(22, 3, 15, "rv_plinth")
    keel = {}
    for x in range(1, 18):
        t = (x - 9) / 8
        keel[x] = 20 - rnd(9 * abs(t) ** 3.2)
    for x in range(1, 18):
        y = keel[x]
        p.put(x, y, "rv_ship")
        if 3 <= x <= 15:
            p.put(x, y + 1, "rv_ship_dk")
        prev = keel.get(x - 1)
        if prev is not None and prev - y > 1:
            p.col(x, y, prev - 1, "rv_ship")
    p.col(9, 21, 21, "rv_ship_dk")               # the post on the plinth
    p.put(0, keel[1] - 1, "rv_ship")             # stern tip
    p.put(18, keel[17] - 1, "rv_ship")           # prow tip
    for x in range(4, 15, 2):                     # ribs, spiking upward
        top = keel[x] - 3 - rnd(1.2 * math.sin(math.pi * (x - 3) / 12))
        p.col(x, top, keel[x] - 1, "rv_ship")
        p.put(x, top, "rv_ship_dk")
    p.line(4, 17, 14, 17, "rv_ship_dk")           # the rail joining the ribs
    return p


# =============================================================================================
# Sapporo

mats(sp_hill=("#9aabc0", "#252d4e"), sp_hill_dk=("#899bb2", "#20284a"), sp_hill_wood=("#8294ab", "#1d2443"),
     sp_a=("#d9d3c8", "#353b60"), sp_b=("#c0c7ce", "#2e3459"), sp_c=("#cdb9a5", "#3a3a5e"),
     sp_d=("#e4e2dc", "#3a4066"), sp_brickfar=("#b98370", "#3f3656"), sp_roof=("#7f868f", "#252a47"),
     sp_tank=("#c4c8cd", "#3a3f5c"),
     sp_base=("#d9d4c9", "#3d4266"), sp_base_sd=("#bdb8ad", "#33385a"),
     sp_ct_wall=("#f1eee6", "#5f6384"), sp_ct_line=("#d9d5cb", "#4f5374"), sp_ct_roof=("#9a3b34", "#4a2638"),
     sp_ct_roof_dk=("#7e2f2a", "#3d2030"), sp_ct_trim=("#6d6a66", "#2c2f48"),
     sp_brick=("#b4513d", "#4f2c3e"), sp_brick_dk=("#9a4333", "#42263a"), sp_stone=("#e3dccd", "#6a6884"),
     sp_slate=("#55636d", "#202640"), sp_slate_lt=("#6b7a84", "#2a3150"), sp_plinth=("#9d9a93", "#3e4056"))
mats("glow", sp_tv=("#e2623d", "#f08a5c"), sp_tv_dk=("#c14f30", "#d06a44"), sp_tv_white=("#f2efe8", "#ffe2b0"),
     sp_clock_bg=("#2c2f38", "#1a1c26"), sp_digit=("#f4f1e4", "#ffe9a0"),
     sp_dial=("#f6f3ea", "#fff1c0"), sp_star=("#d8392f", "#ff5a4a"))
mats("flat", sp_hand=("#3a3d47", "#4a3c2c"))
mats("win", sp_win=("#dde6ee", "#262c4c"), sp_win_far=("#e6e2d8", "#2a3050"), sp_deck=("#a9c6dc", "#2c3460"),
     sp_ct_win=("#6f8aa3", "#242a4c"), sp_ak_win=("#e9ecef", "#2a2e50"))


def sapporo_hills():
    """Mt Moiwa and the hills west of the city, hazy blue past the town and dark with forest in
    patches; the TV masts on Moiwa's top."""
    w, H = 96, 28
    p = Pic(w, H)
    peak = 30
    tops = []
    for x in range(w):
        hgt = (23 * math.exp(-((x - peak) / 13) ** 2) + 15 * math.exp(-((x - 68) / 18) ** 2)
               + 9 * math.exp(-((x - 50) / 8) ** 2) + 5 * math.exp(-((x - 88) / 10) ** 2))
        tops.append(H - rnd(hgt))
    for x, top in enumerate(tops):
        if top >= H:
            continue
        lit = x <= peak or 50 <= x <= 66
        p.col(x, top, H - 1, "sp_hill" if lit else "sp_hill_dk")
        for y in range(top + 2, H):
            if h01("spwood", x // 2, y // 2) < 0.16:
                p.put(x, y, "sp_hill_wood")
    t = tops[peak]
    p.col(peak - 1, t - 4, t - 1, "steel_dk")
    p.put(peak - 1, t - 5, "red_light")
    p.col(peak + 2, t - 3, t - 1, "steel_dk")
    p.put(peak + 2, t - 4, "red_light")
    return p


def sapporo_far():
    H = 18
    p = Pic(48, H, tile=True)
    blocks = [(5, 9, "sp_a"), (4, 13, "sp_b"), (3, 7, "sp_brickfar"), (5, 11, "sp_d"), (4, 15, "sp_c"),
              (3, 8, "sp_a"), (6, 10, "sp_b"), (4, 14, "sp_d"), (3, 6, "sp_c"), (5, 12, "sp_a"),
              (3, 9, "sp_brickfar"), (3, 11, "sp_b")]
    x = 0
    for i, (w, h, m) in enumerate(blocks):
        top = H - h
        p.rect(x, top, w, h, m)
        p.row(top, x, x + w - 1, "sp_roof")
        for y in range(top + 2, H - 1, 2):
            for wx in range(x + 1, x + w - 1):
                if h01("spw", x, wx, y) < 0.7:
                    p.window(wx, y, m="sp_win_far", chance=0.55)
        if i in (1, 7):
            p.row(top - 1, x + 1, x + 2, "sp_tank")
        if i == 4:
            p.col(x + 2, top - 3, top - 1, "steel_dk")
            p.put(x + 2, top - 4, "red_light")
        x += w
    return p


SP_CLOCK = [
    "ttttttttttttt",
    "tkkkkkkkkkkkt",
    "tkd.dd.d.ddkt",
    "tkd..d...d.kt",
    "tkd.dd.d.ddkt",
    "tkkkkkkkkkkkt",
    "ttttttttttttt",
]


def sapporo_tv():
    """Sapporo TV Tower at the east end of Odori Park: an orange lattice tower on a low base building,
    the big digital clock under its observation deck, a mast above."""
    w, H = 23, 42
    p = Pic(w, H)
    cx = 11
    # the mast
    p.put(cx, 0, "red_light")
    p.col(cx, 1, 7, "sp_tv")
    for y in (2, 5):
        p.put(cx, y, "sp_tv_white")
    # the upper lattice down to the deck
    for y in range(8, 12):
        hw = 1 + (y - 8) // 2
        p.put(cx - hw, y, "sp_tv")
        p.put(cx + hw, y, "sp_tv_dk")
        if y % 2 == 0:
            p.row(y, cx - hw, cx + hw, "sp_tv")
    # the observation deck: a band of glass under a roof
    p.row(12, cx - 3, cx + 3, "sp_tv_dk")
    p.rect(cx - 4, 13, 9, 3, "sp_tv")
    p.window(cx - 3, 14, 7, 1, m="sp_deck", chance=0.9)
    p.row(16, cx - 4, cx + 4, "sp_tv_dk")
    for y in (17, 18):
        hw = 4 + (y - 17)
        p.put(cx - hw, y, "sp_tv")
        p.put(cx + hw, y, "sp_tv_dk")
        p.put(cx - 2 + (y - 17) * 4, y, "sp_tv")
    # the clock
    p.stamp(cx - 6, 19, SP_CLOCK, {"t": "sp_tv", "k": "sp_clock_bg", "d": "sp_digit"})
    # the lattice spreading from under the clock to the legs, braced
    for y in range(26, 36):
        t = (y - 26) / 9
        hw = rnd(5 + 4 * t ** 1.4)
        p.put(cx - hw, y, "sp_tv")
        p.put(cx + hw, y, "sp_tv_dk")
        for x in range(cx - hw + 1, cx + hw):
            d = abs(x - cx)
            if (d + y) % 4 == 0 or (y - d) % 4 == 0:
                p.put(x, y, "sp_tv" if x <= cx else "sp_tv_dk")
        if y in (26, 31):
            p.row(y, cx - hw, cx + hw, "sp_tv")
    # the legs, down past the base building
    for y in range(36, 42):
        hw = 9 + (y - 36) * 2 // 5
        p.row(y, cx - hw, cx - hw + 1, "sp_tv")
        p.row(y, cx + hw - 1, cx + hw, "sp_tv_dk")
    # the base building between the legs
    p.rect(cx - 7, 36, 15, 6, "sp_base")
    p.col(cx + 7, 36, 41, "sp_base_sd")
    p.row(36, cx - 7, cx + 7, "sp_base_sd")
    p.windows(cx - 6, 38, 7, 2, m="sp_win", sx=2, sy=2, chance=0.7)
    return p


def sapporo_clocktower():
    """The Clock Tower (the old agricultural college's drill hall): white clapboard, a red roof, a
    porch with a balcony, the clock tower over the gable with its belfry, and the red star of the
    Hokkaido settlers under the gable's peak."""
    w, H = 25, 26
    p = Pic(w, H)
    cx = 12
    # the tower: a vane, a little red spire, the belfry, the clock stage
    p.put(cx, 0, "sp_ct_trim")
    p.row(1, cx - 1, cx + 1, "sp_ct_roof")
    p.row(2, cx - 2, cx + 2, "sp_ct_roof")
    p.rect(cx - 2, 3, 5, 2, "sp_ct_wall")
    p.put(cx - 1, 3, "sp_ct_trim")
    p.put(cx + 1, 3, "sp_ct_trim")
    p.row(5, cx - 3, cx + 3, "sp_ct_roof")
    p.rect(cx - 3, 6, 7, 6, "sp_ct_wall")
    p.col(cx + 3, 6, 11, "sp_ct_line")
    p.oval(cx, 8.5, 2.2, 2.2, "sp_dial")
    p.col(cx, 7, 8, "sp_hand")
    p.put(cx + 1, 9, "sp_hand")
    # the gable: red bargeboards over the white end wall, its peak under the clock
    for r in range(6):
        y, half = 12 + r, 3 + 2 * r
        p.row(y, cx - half, cx + half, "sp_ct_wall")
        p.row(y, cx - half, cx - half + 1, "sp_ct_roof")
        p.row(y, cx + half - 1, cx + half, "sp_ct_roof_dk")
    for x, y in ((cx, 13), (cx - 1, 14), (cx, 14), (cx + 1, 14), (cx, 15)):
        p.put(x, y, "sp_star")
    # the walls, clapboard in two storeys
    p.rect(1, 18, w - 2, 7, "sp_ct_wall")
    for y in (19, 21, 23):
        p.row(y, 1, w - 2, "sp_ct_line")
    for x in (3, 6, 17, 20):
        p.window(x, 19, 1, 2, m="sp_ct_win", chance=0.6)
        p.window(x, 22, 1, 2, m="sp_ct_win", chance=0.6)
    # the porch, with the balcony on it
    p.window(cx - 1, 18, 3, 2, m="sp_ct_win", chance=0.7)
    for x in range(cx - 4, cx + 5, 2):
        p.put(x, 20, "sp_ct_trim")
    p.row(21, cx - 4, cx + 4, "sp_ct_trim")
    p.col(cx - 4, 22, 24, "sp_ct_trim")
    p.col(cx + 4, 22, 24, "sp_ct_trim")
    p.rect(cx - 1, 22, 3, 3, "sp_ct_trim")
    p.row(25, 0, w - 1, "sp_plinth")
    return p


def sapporo_akarenga():
    """The old Hokkaido Government Office, Akarenga: red brick in two storeys on a stone plinth,
    white-trimmed windows, a slate roof with dormers, a pediment over the middle bay and the
    octagonal cupola above it."""
    w, H = 33, 25
    p = Pic(w, H)
    cx = 16
    # the cupola: a finial, a dome, the drum with its windows, its base
    p.put(cx, 0, "sp_slate")
    p.row(1, cx - 1, cx + 1, "sp_slate_lt")
    p.row(2, cx - 2, cx + 2, "sp_slate")
    p.rect(cx - 2, 3, 5, 3, "sp_stone")
    p.window(cx - 1, 4, 1, 1, m="sp_ak_win", chance=0.7)
    p.window(cx + 1, 4, 1, 1, m="sp_ak_win", chance=0.7)
    p.row(6, cx - 3, cx + 3, "sp_slate")
    # the roof, with dormers
    p.row(8, 3, w - 4, "sp_slate_lt")
    p.row(9, 2, w - 3, "sp_slate")
    p.row(10, 1, w - 2, "sp_slate")
    for x in (5, 9, 23, 27):
        p.put(x, 7, "sp_slate")
        p.window(x, 8, 1, 1, m="sp_ak_win", chance=0.5)
    # the pediment over the middle bay
    for r in range(4):
        y, half = 7 + r, 1 + 2 * r
        p.row(y, cx - half, cx + half, "sp_brick")
        p.put(cx - half, y, "sp_stone")
        p.put(cx + half, y, "sp_stone")
    # the cornice, the walls, the string course between the storeys
    p.row(11, 0, w - 1, "sp_stone")
    p.rect(0, 12, w, 11, "sp_brick")
    p.col(w - 1, 12, 22, "sp_brick_dk")
    p.col(cx - 4, 12, 22, "sp_brick_dk")
    p.col(cx + 4, 12, 22, "sp_brick_dk")
    p.row(17, 0, w - 1, "sp_stone")
    for x in range(2, w - 1, 3):
        p.put(x, 13, "sp_stone")
        p.window(x, 14, 1, 2, m="sp_ak_win", chance=0.6)
        if abs(x - cx) > 1:
            p.put(x, 18, "sp_stone")
            p.window(x, 19, 1, 2, m="sp_ak_win", chance=0.6)
    # the door in the middle bay, and the plinth
    p.put(cx, 18, "sp_stone")
    p.rect(cx - 1, 19, 3, 4, "sp_ct_trim")
    p.rect(0, 23, w, 2, "sp_plinth")
    return p


# =============================================================================================
# Snow: a deep cap on a picture's skyline, and the falling flakes

mats("flat", snow_cap=("#f4f8fc", "#c6cfe2"), snow_cap_sd=("#dce4ee", "#aab4cb"))


def snowed(pic):
    """The picture under deep snow: a cap on its skyline wherever snow can lie: two cells deep on
    level stretches, one on slopes and edges, none on thin spikes (masts, finials) or windows."""
    q = Pic(pic.w, pic.h, pic.tile)
    q.m = [r[:] for r in pic.m]
    q.wid = [r[:] for r in pic.wid]
    q.chance = dict(pic.chance)

    def top(x):
        if pic.tile:
            x %= pic.w
        elif not 0 <= x < pic.w:
            return None
        for y in range(pic.h):
            m = pic.m[y][x]
            if m is not None and MATS[m].day is not None:
                return y
        return None

    for x in range(pic.w):
        t = top(x)
        if t is None or MATS[pic.m[t][x]].kind == "win":
            continue
        near = [n - t for n in (top(x - 1), top(x + 1)) if n is not None]
        if all(d >= 3 for d in near):
            continue                            # a spike: nothing to lie on
        deep = len(near) == 2 and all(abs(d) <= 1 for d in near)
        cells = [t - 2, t - 1] if deep else [t - 1]
        cells = [y for y in cells if y >= 0] or [t]
        for k, y in enumerate(cells):
            q.put(x, y, "snow_cap_sd" if deep and k == len(cells) - 1 and len(cells) > 1 else "snow_cap")
    return q


SNOWFALL = dict(w=60, h=40)
# The flake layers: (grid step, flake size in cells, share of grid cells with a flake,
# (day color, opacity), (night color, opacity)).
FLAKES = dict(far=(6, 1, 0.75, ("#ffffff", 0.8), ("#cfd8ec", 0.7)),
              near=(11, 2, 0.8, ("#ffffff", 0.95), ("#e1e7f4", 0.9)))


def snowfall_svg(layer, variant, time):
    """One tile of falling snow, seamless both ways: a flake in most cells of a grid, jittered."""
    W, H = SNOWFALL["w"], SNOWFALL["h"]
    step, size, share, day, night = FLAKES[layer]
    color, alpha = night if time == "night" else day
    rects = []
    for gy in range(0, H, step):
        for gx in range(0, W, step):
            if h01("sf", layer, variant, gx, gy) >= share:
                continue
            x = gx + int(h01("sfx", layer, variant, gx, gy) * (min(step, W - gx) - size + 1))
            y = gy + int(h01("sfy", layer, variant, gx, gy) * (min(step, H - gy) - size + 1))
            rects.append('<rect x="%d" y="%d" width="%d" height="%d"/>' % (x, y, size, size))
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" width="%d" height="%d" '
            'shape-rendering="crispEdges"><g fill="%s" fill-opacity="%s">%s</g></svg>\n'
            % (W, H, W * PX, H * PX, color, alpha, "".join(rects)))


# =============================================================================================
# The towns

# seasons=False: a town with no seasons to see (no snow, no blossom or autumn leaves): it always
# looks as drawn, whatever the season menu says, and has no street or door trees.
# snow=True: a snowy winter: its pictures under deep snow, deep snow on the street, snow falling,
# and the snowSky colors instead of sky, with no sun, moon or stars.
# months: the months (0 = January) its spring, summer, autumn and winter start, when not
# March, June, September and December.
TOWNS = [
    dict(key="seoul", title="Seoul", place=(37.57, 126.98), street="road", keepLeft=False,
         cars=["#f2f2ee", "#2b2f37", "#9aa4ae", "#e8772d"],
         sky=dict(day=("#87c0ec", "#d8edfa"), sunset=("#5c6db0", "#f7b489"), night=("#111a37", "#2d3867")),
         ground=dict(day="#b6ae9e", night="#474a5e"),
         parts=[("far", seoul_far, "tile"), ("namsan", seoul_namsan, {"left": 8}),
                ("gate", seoul_gate, {"at": 0.42}), ("lotte", seoul_lotte, {"right": 7})]),
    dict(key="koreancountry", title="Countryside (KR)", place=(35.82, 127.15), street="fields", keepLeft=False,
         cars=["#f2f2ef", "#3b6fb6", None, "#c8402e"],
         sky=dict(day=("#78bdf0", "#ddf0fb"), sunset=("#626aae", "#ffb886"), night=("#0d1432", "#2a3666")),
         ground=dict(day="#83ad52", night="#2d4636"),
         parts=[("far", kr_far, "tile"), ("jangseung", kr_jangseung, {"left": 5}),
                ("house", kr_house, {"at": 0.31}), ("poles", kr_poles, {"right": 3})]),
    dict(key="jeju", title="Jeju", place=(33.50, 126.53), street="olle", keepLeft=False,
         cars=["#f2f2ee", "#f08a24", None, "#3b6fb6"],
         sky=dict(day=("#7cc0ee", "#dff1fb"), sunset=("#6168ad", "#ffb684"), night=("#0d1533", "#2a3768")),
         ground=dict(day="#6f9a4e", night="#2c4636"),
         parts=[("far", jeju_far, "tile"), ("halla", jeju_halla, {"left": 0}),
                ("seongsan", jeju_seongsan, {"right": 2}), ("house", jeju_house, {"at": 0.34}),
                ("palms", jeju_palms, {"left": 20}),
                ("hareubang", jeju_hareubang, {"left": 35})]),
    dict(key="tokyo", title="Tokyo", place=(35.68, 139.77), street="road", keepLeft=True,
         cars=["#f4f4f1", "#24324f", "#a9afb7", "#c63d31"],
         sky=dict(day=("#92c5ec", "#dcebf6"), sunset=("#6962a8", "#ffab8a"), night=("#141936", "#38355f")),
         ground=dict(day="#b2aea6", night="#45465a"),
         parts=[("fuji", tokyo_fuji, {"at": 0.5}), ("far", tokyo_far, "tile"), ("skytree", tokyo_skytree, {"right": 27}),
                ("offices", tokyo_offices, {"at": 0.38}), ("tower", tokyo_tower, {"left": 22}),
                ("store", tokyo_store, {"right": 3})]),
    dict(key="sapporo", title="Sapporo", place=(43.06, 141.35), street="road", keepLeft=True, snow=True,
         months=(3, 5, 8, 10),
         cars=["#f2f2ef", "#2f3a4f", "#b8bec6", "#c8402e"],
         sky=dict(day=("#86bcea", "#dbecf7"), sunset=("#6466aa", "#ffb08a"), night=("#10183a", "#323a66")),
         snowSky=dict(day=("#a3afbf", "#dfe5ec"), sunset=("#8a87a6", "#e8c0aa"), night=("#1b2138", "#46506c")),
         ground=dict(day="#b0aea8", night="#44465a"),
         parts=[("hills", sapporo_hills, {"at": 0.2}), ("far", sapporo_far, "tile"),
                ("tvtower", sapporo_tv, {"left": 22}), ("clocktower", sapporo_clocktower, {"at": 0.48}),
                ("akarenga", sapporo_akarenga, {"right": 4})]),
    dict(key="countryside", title="Countryside (JP)", place=(36.30, 137.90), street="fields", keepLeft=True,
         cars=["#f2f2ef", "#8fb6cc", None, "#d8cfb8"],
         sky=dict(day=("#7cc0f0", "#e0f2fb"), sunset=("#6a6cae", "#ffbf80"), night=("#0c1330", "#283463")),
         ground=dict(day="#7caa4e", night="#2c4636"),
         parts=[("far", country_far, "tile"), ("shrine", country_shrine, {"left": 5}),
                ("farmhouse", country_farmhouse, {"at": 0.31}), ("poles", country_poles, {"right": 3})]),
    dict(key="hongkong", title="Hong Kong", place=(22.28, 114.16), street="road", keepLeft=True, seasons=False,
         cars=["#d33a2f", "#f1f1ec", None, "#d33a2f"],
         sky=dict(day=("#8cc0e4", "#e2edf2"), sunset=("#5e5ca6", "#ffa98a"), night=("#0f1433", "#3b2f62")),
         ground=dict(day="#aaa9a3", night="#40415a"),
         parts=[("far", hk_far, "tile"), ("boc", hk_boc, {"left": 22}),
                ("tenements", hk_tenements, {"at": 0.38}), ("ifc", hk_ifc, {"at": 0.6}),
                ("junk", hk_junk, {"right": 3})]),
    dict(key="lasvegas", title="Las Vegas", place=(36.17, -115.14), street="road", keepLeft=False, seasons=False,
         cars=["#ebe7de", "#d2453b", None, "#3b6fb6"],
         sky=dict(day=("#6fb3ec", "#f3e3c6"), sunset=("#5a4f9f", "#ff9b6b"), night=("#140f2e", "#3e2b5d")),
         ground=dict(day="#d6be92", night="#4a3d52"),
         parts=[("far", vegas_far, "tile"), ("tower", vegas_tower, {"left": 22}),
                ("hotel", vegas_hotel, {"at": 0.31}), ("sign", vegas_sign, {"at": 0.47}),
                ("pyramid", vegas_pyramid, {"right": 4})]),
    dict(key="newyork", title="New York", place=(40.71, -74.01), street="road", keepLeft=False,
         cars=["#f6c21c", "#f6c21c", None, "#f6c21c"],
         sky=dict(day=("#8abbe0", "#dde8f0"), sunset=("#5c6aa6", "#f7b27e"), night=("#111a33", "#33395e")),
         ground=dict(day="#a9a7a2", night="#444657"),
         parts=[("far", ny_far, "tile"), ("empire", ny_empire, {"left": 22}),
                ("chrysler", ny_chrysler, {"at": 0.28}), ("bridge", ny_bridge, {"at": 0.43}),
                ("liberty", ny_liberty, {"right": 8})]),
    dict(key="london", title="London", place=(51.51, -0.13), street="road", keepLeft=True,
         cars=["#1f2126", "#1f2126", "#cf2a2c", "#1f2126"],
         sky=dict(day=("#8fb2d4", "#d6e2ec"), sunset=("#6a6c9e", "#f0b090"), night=("#141a30", "#323a58")),
         ground=dict(day="#a8a49a", night="#41454f"),
         parts=[("far", ldn_far, "tile"), ("bigben", ldn_bigben, {"left": 22}),
                ("shard", ldn_shard, {"at": 0.31}), ("bridge", ldn_bridge, {"at": 0.45}),
                ("eye", ldn_eye, {"right": 3})]),
    dict(key="paris", title="Paris", place=(48.86, 2.35), street="road", keepLeft=False,
     cars=["#f1efe9", "#2c3a5a", None, "#b8433b"],
     sky=dict(day=("#8fbde6", "#e3edf5"), sunset=("#62649e", "#f8b48e"), night=("#121935", "#36365e")),
     ground=dict(day="#b3aa9a", night="#46465a"),
     parts=[("far", paris_far, "tile"), ("eiffel", paris_eiffel, {"left": 23}),
            ("arc", paris_arc, {"at": 0.46}), ("sacrecoeur", paris_sacrecoeur, {"right": 3}),
            ("cafe", paris_cafe, {"left": 1})]),
    dict(key="prague", title="Prague", place=(50.09, 14.42), street="road", keepLeft=False,
         cars=["#d23c33", "#f1e7cb", None, "#3b5a8a"],
         sky=dict(day=("#8dbce6", "#e0ebf2"), sunset=("#5f64a8", "#f6b08a"), night=("#121933", "#33385e")),
         ground=dict(day="#aba394", night="#43455a"),
         parts=[("far", prague_far, "tile"), ("castle", prague_castle, {"left": 8}),
                ("bridge", prague_bridge, {"at": 0.34}), ("tyn", prague_tyn, {"at": 0.67}),
                ("hall", prague_hall, {"right": 2}), ("tram", prague_tram, {"at": 0.12})]),
    dict(key="santorini", title="Santorini", place=(36.42, 25.43), street="road", keepLeft=False, seasons=False,
         cars=["#f4f2ec", "#2f6cc4", None, "#e2c26a"],
         sky=dict(day=("#5fa8ea", "#dcefff"), sunset=("#41358a", "#ff7e45"), night=("#0d1638", "#2c3470")),
         ground=dict(day="#d8cdb8", night="#4a4658"),
         parts=[("far", santorini_far, "tile"), ("mill", santorini_mill, {"left": 3}),
                ("village", santorini_village, {"at": 0.25}), ("church", santorini_church, {"right": 5})]),
    dict(key="reykjavik", title="Reykjavik", place=(64.15, -21.94), street="road", keepLeft=False,
         cars=["#f1f0ec", "#c9463a", None, "#3f6f9e"],
         sky=dict(day=("#9cc3df", "#e4eef4"), sunset=("#5f6aa4", "#f5b38e"), night=("#0b1230", "#23315e")),
         ground=dict(day="#a3a39e", night="#3f4356"),
         parts=[("far", reykjavik_far, "tile"), ("aurora", reykjavik_aurora, {"at": 0.36}),
                ("houses", reykjavik_houses, {"left": 1}), ("church", reykjavik_church, {"at": 0.29}),
                ("harpa", reykjavik_harpa, {"at": 0.53}), ("shore", reykjavik_shore, {"right": 2})]),
]


def place_x(rule, w, width):
    """Where a part's left edge goes in a band `width` cells wide (None for a tiled part)."""
    if rule == "tile":
        return None
    if "left" in rule:
        return rule["left"]
    if "right" in rule:
        return width - rule["right"] - w
    return rnd(rule["at"] * width)


# ---------------------------------------------------------------------------------------------
# towns.js


def js_str(v):
    if v is None:
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, (int, float)):
        return repr(v)
    return '"%s"' % v


def js_list(vs):
    return "[" + ", ".join(js_str(v) for v in vs) + "]"


def sky_tops(pic):
    """Each column's first drawn row, counted from the picture's top (its height where the column
    is empty): the scene keeps its night stars above these."""
    tops = []
    for x in range(pic.w):
        y = 0
        while y < pic.h and (pic.m[y][x] is None
                             or (MATS[pic.m[y][x]].day is None and MATS[pic.m[y][x]].night is None)):
            y += 1
        tops.append(y)
    return tops


def towns_js(drawn):
    out = ["// Written by tools/towns.py: change the tool and run it again rather than editing this file.",
           "export const TOWN_H = %d;   // the town band's height in cells (ground line at the bottom)" % TOWN_H,
           "export const TOWNS = ["]
    for town in TOWNS:
        sky = town["sky"]
        out += [
            "  {",
            '    key: "%s", title: "%s", place: %s,' % (town["key"], town["title"], js_list(town["place"])),
            '    street: "%s", keepLeft: %s,%s%s' % (town["street"], js_str(town["keepLeft"]),
                                               "" if town.get("seasons", True) else " seasons: false,",
                                               " snow: true," if town.get("snow") else ""),
            "    cars: %s," % js_list(town["cars"]),
            "    sky: { day: %s, sunset: %s, night: %s }," % (js_list(sky["day"]), js_list(sky["sunset"]),
                                                             js_list(sky["night"])),
            '    ground: { day: "%s", night: "%s" },' % (town["ground"]["day"], town["ground"]["night"]),
        ]
        if "months" in town:
            out.append("    months: %s," % js_list(town["months"]))
        if "snowSky" in town:
            snow = town["snowSky"]
            out.append("    snowSky: { day: %s, sunset: %s, night: %s }," % (
                js_list(snow["day"]), js_list(snow["sunset"]), js_list(snow["night"])))
        out += [
            "    parts: [",
        ]
        for name, _, rule in town["parts"]:
            pic = drawn[(town["key"], name)]
            if rule == "tile":
                x = '"tile"'
            else:
                (k, v), = rule.items()
                x = "{ %s: %s }" % (k, js_str(v))
            out.append('      { name: "%s", w: %d, h: %d, x: %s, tops: %s },'
                       % (name, pic.w, pic.h, x, js_list(sky_tops(pic))))
        out += ["    ],", "  },"]
    out += [
        "];",
        "export const partFile = (town, part, time, snow = false) =>",
        '  `icons/town-${town}-${part}-${time}${snow ? "-snow" : ""}.svg`;  // time: "day" | "night"; '
        "snow: the snowed one (a town with snow)",
        "// The falling snow: tiles w by h cells, seamless both ways; layer far | near, variant a | b.",
        "export const SNOWFALL = { w: %d, h: %d };" % (SNOWFALL["w"], SNOWFALL["h"]),
        "export const snowfallFile = (layer, variant, time) => `icons/snowfall-${layer}-${variant}-${time}.svg`;",
        'export const CLOUD = { file: "icons/cloud.svg", w: 26, h: 7 };',
        'export const SUN = { file: "icons/sun.svg", w: 10, h: 10 };',
        'export const MOON = { file: "icons/moon.svg", w: 9, h: 9 };',
    ]
    return "\n".join(out) + "\n"


# ---------------------------------------------------------------------------------------------
# Checks and previews


def sun_corner_problems(town, drawn, widths):
    """Parts taller than the sun corner allows inside x 0..20, at any of the given widths."""
    xmax, hmax = SUN_CORNER
    found = []
    for width in widths:
        for name, _, rule in town["parts"]:
            pic = drawn[(town["key"], name)]
            xs = range(0, width, pic.w) if rule == "tile" else [place_x(rule, pic.w, width)]
            for x0 in xs:
                for x in range(pic.w):
                    if not 0 <= x0 + x < xmax:
                        continue
                    for y in range(pic.h):
                        if pic.m[y][x] is not None and MATS[pic.m[y][x]].day is not None:
                            if pic.h - y > hmax:
                                found.append((width, name, x0 + x, pic.h - y))
                            break
    return found


def band(town, drawn, time, width, snow=False):
    """The SVG body of the whole band: sky, sun or moon, a cloud, far row, landmarks, ground. snow:
    the town's winter (the snowed pictures under the snow sky, no sun, moon or cloud)."""
    sky = town["snowSky" if snow else "sky"][time]
    pics = "day" if time == "sunset" else time
    gid = "sky-" + time + ("-snow" if snow else "")
    body = ['<defs><linearGradient id="%s" x1="0" y1="0" x2="0" y2="1">'
            '<stop offset="0" stop-color="%s"/><stop offset="1" stop-color="%s"/></linearGradient></defs>'
            % ((gid,) + tuple(sky)),
            '<rect x="0" y="0" width="%d" height="%d" fill="url(#%s)"/>' % (width, TOWN_H, gid)]

    def put(grid, x, y):
        body.append('<g transform="translate(%d %d)">%s</g>' % (x, y, rects_svg(grid)))

    if snow:
        pass
    elif pics == "day":
        put(sun_pic(), 5, 3 if time == "day" else 11)
        put(cloud_pic(), 52, 4)
    else:
        put(moon_pic(), 6, 3)
    for name, _, rule in town["parts"]:
        pic = drawn[(town["key"], name)]
        if snow:
            pic = snowed(pic)
        grid = colors(pic, pics, town["key"] + "-" + name)
        if rule == "tile":
            for x in range(0, width, pic.w):
                put(grid, x, TOWN_H - pic.h)
        else:
            put(grid, place_x(rule, pic.w, width), TOWN_H - pic.h)
    ground = town["ground"]["night" if time == "night" else "day"]
    if snow:
        ground = "#c3cde0" if time == "night" else "#f4f8fc"
    body.append('<rect x="0" y="%d" width="%d" height="%d" fill="%s"/>' % (TOWN_H, width, PREVIEW_GROUND, ground))
    return "".join(body)


def svg_doc(w, h, body):
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" width="%d" height="%d" '
            'shape-rendering="crispEdges">%s</svg>\n' % (w, h, w * PX, h * PX, body))


def previews(drawn, folder, width, times):
    """Writes band-<town>-<time>.svg, and sheet-<town>.svg (the times stacked in a square, for
    viewers such as QuickLook that only draw square thumbnails)."""
    os.makedirs(folder, exist_ok=True)
    tall = TOWN_H + PREVIEW_GROUND
    written = []
    for town in TOWNS:
        rows = []
        looks = [(t, False) for t in times] + ([(t, True) for t in times] if town.get("snow") else [])
        for i, (time, snow) in enumerate(looks):
            body = band(town, drawn, time, width, snow)
            path = os.path.join(folder, "band-%s-%s%s.svg" % (town["key"], time, "-snow" if snow else ""))
            with open(path, "w", encoding="utf-8") as f:
                f.write(svg_doc(width, tall, body))
            written.append(path)
            rows.append('<svg y="%d" width="%d" height="%d" viewBox="0 0 %d %d">%s</svg>'
                        % (i * (tall + 1), width, tall, width, tall, body))
        side = max(width, len(looks) * (tall + 1))
        path = os.path.join(folder, "sheet-%s.svg" % town["key"])
        with open(path, "w", encoding="utf-8") as f:
            f.write(svg_doc(side, side, '<rect width="%d" height="%d" fill="#ffffff"/>' % (side, side) + "".join(rows)))
        written.append(path)
    return written


# ---------------------------------------------------------------------------------------------


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--preview", metavar="DIR", help="also draw each whole band into DIR")
    ap.add_argument("--width", type=int, default=145, help="band width in cells for the previews")
    ap.add_argument("--times", default="day,sunset,night", help="times to preview (day, sunset, night)")
    args = ap.parse_args()

    icons = os.path.join(ROOT, "icons")
    os.makedirs(icons, exist_ok=True)
    drawn = {}
    changed = snowy = 0
    for town in TOWNS:
        for name, draw, _ in town["parts"]:
            pic = draw()
            if pic.h > TOWN_H:
                raise SystemExit("%s/%s is taller than the band" % (town["key"], name))
            drawn[(town["key"], name)] = pic
            for time in ("day", "night"):
                changed += svg_file(os.path.join(icons, "town-%s-%s-%s.svg" % (town["key"], name, time)),
                                    colors(pic, time, town["key"] + "-" + name))
                if town.get("snow"):
                    changed += svg_file(os.path.join(icons, "town-%s-%s-%s-snow.svg" % (town["key"], name, time)),
                                        colors(snowed(pic), time, town["key"] + "-" + name))
                    snowy += 1
    for layer in FLAKES:
        for variant in ("a", "b"):
            for time in ("day", "night"):
                changed += write_text(os.path.join(icons, "snowfall-%s-%s-%s.svg" % (layer, variant, time)),
                                      snowfall_svg(layer, variant, time))
    changed += svg_file(os.path.join(icons, "cloud.svg"), cloud_pic())
    changed += svg_file(os.path.join(icons, "sun.svg"), sun_pic())
    changed += svg_file(os.path.join(icons, "moon.svg"), moon_pic())
    changed += write_text(os.path.join(ROOT, "towns.js"), towns_js(drawn))

    problems = 0
    for town in TOWNS:
        for width, name, x, h in sun_corner_problems(town, drawn, range(80, 241)):
            print("sun corner: %s/%s is %d tall at x %d (band %d wide)" % (town["key"], name, h, x, width))
            problems += 1
            break
    print("%d town pictures (%d snowed), %d snowfall tiles, 3 sky pictures and towns.js; %d files changed"
          % (2 * len(drawn) + snowy, snowy, 4 * len(FLAKES), changed))

    if args.preview:
        for path in previews(drawn, args.preview, args.width, args.times.split(",")):
            print(path)
    return 1 if problems else 0


if __name__ == "__main__":
    raise SystemExit(main())
