#!/usr/bin/env python3
"""Danji's town band: seven towns drawn as pixel art.

Every town is a far row that repeats across the band plus a few landmarks, each drawn by day
and by night. At night the windows light up here and there and the edges that face the sky
darken. The tool also draws the cloud, the sun and the moon, and writes towns.js, the table
the scene reads.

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
# The towns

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
    dict(key="tokyo", title="Tokyo", place=(35.68, 139.77), street="road", keepLeft=True,
         cars=["#f4f4f1", "#24324f", "#a9afb7", "#c63d31"],
         sky=dict(day=("#92c5ec", "#dcebf6"), sunset=("#6962a8", "#ffab8a"), night=("#141936", "#38355f")),
         ground=dict(day="#b2aea6", night="#45465a"),
         parts=[("far", tokyo_far, "tile"), ("skytree", tokyo_skytree, {"right": 27}),
                ("offices", tokyo_offices, {"at": 0.38}), ("tower", tokyo_tower, {"left": 22}),
                ("store", tokyo_store, {"right": 3})]),
    dict(key="countryside", title="Countryside (JP)", place=(36.30, 137.90), street="fields", keepLeft=True,
         cars=["#f2f2ef", "#8fb6cc", None, "#d8cfb8"],
         sky=dict(day=("#7cc0f0", "#e0f2fb"), sunset=("#6a6cae", "#ffbf80"), night=("#0c1330", "#283463")),
         ground=dict(day="#7caa4e", night="#2c4636"),
         parts=[("far", country_far, "tile"), ("shrine", country_shrine, {"left": 5}),
                ("farmhouse", country_farmhouse, {"at": 0.31}), ("poles", country_poles, {"right": 3})]),
    dict(key="lasvegas", title="Las Vegas", place=(36.17, -115.14), street="road", keepLeft=False,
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
            '    street: "%s", keepLeft: %s,' % (town["street"], js_str(town["keepLeft"])),
            "    cars: %s," % js_list(town["cars"]),
            "    sky: { day: %s, sunset: %s, night: %s }," % (js_list(sky["day"]), js_list(sky["sunset"]),
                                                             js_list(sky["night"])),
            '    ground: { day: "%s", night: "%s" },' % (town["ground"]["day"], town["ground"]["night"]),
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
        "export const partFile = (town, part, time) => `icons/town-${town}-${part}-${time}.svg`;  "
        '// time: "day" | "night"',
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


def band(town, drawn, time, width):
    """The SVG body of the whole band: sky, sun or moon, a cloud, far row, landmarks, ground."""
    sky = town["sky"][time]
    pics = "day" if time == "sunset" else time
    gid = "sky-" + time
    body = ['<defs><linearGradient id="%s" x1="0" y1="0" x2="0" y2="1">'
            '<stop offset="0" stop-color="%s"/><stop offset="1" stop-color="%s"/></linearGradient></defs>'
            % ((gid,) + tuple(sky)),
            '<rect x="0" y="0" width="%d" height="%d" fill="url(#%s)"/>' % (width, TOWN_H, gid)]

    def put(grid, x, y):
        body.append('<g transform="translate(%d %d)">%s</g>' % (x, y, rects_svg(grid)))

    if pics == "day":
        put(sun_pic(), 5, 3 if time == "day" else 11)
        put(cloud_pic(), 52, 4)
    else:
        put(moon_pic(), 6, 3)
    for name, _, rule in town["parts"]:
        pic = drawn[(town["key"], name)]
        grid = colors(pic, pics, town["key"] + "-" + name)
        if rule == "tile":
            for x in range(0, width, pic.w):
                put(grid, x, TOWN_H - pic.h)
        else:
            put(grid, place_x(rule, pic.w, width), TOWN_H - pic.h)
    ground = town["ground"]["night" if time == "night" else "day"]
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
        for i, time in enumerate(times):
            body = band(town, drawn, time, width)
            path = os.path.join(folder, "band-%s-%s.svg" % (town["key"], time))
            with open(path, "w", encoding="utf-8") as f:
                f.write(svg_doc(width, tall, body))
            written.append(path)
            rows.append('<svg y="%d" width="%d" height="%d" viewBox="0 0 %d %d">%s</svg>'
                        % (i * (tall + 1), width, tall, width, tall, body))
        side = max(width, len(times) * (tall + 1))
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
    changed = 0
    for town in TOWNS:
        for name, draw, _ in town["parts"]:
            pic = draw()
            if pic.h > TOWN_H:
                raise SystemExit("%s/%s is taller than the band" % (town["key"], name))
            drawn[(town["key"], name)] = pic
            for time in ("day", "night"):
                changed += svg_file(os.path.join(icons, "town-%s-%s-%s.svg" % (town["key"], name, time)),
                                    colors(pic, time, town["key"] + "-" + name))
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
    print("%d town pictures, 3 sky pictures and towns.js; %d files changed" % (2 * len(drawn), changed))

    if args.preview:
        for path in previews(drawn, args.preview, args.width, args.times.split(",")):
            print(path)
    return 1 if problems else 0


if __name__ == "__main__":
    raise SystemExit(main())
