#!/usr/bin/env python3
"""Draws the building's SVG pieces into ../art (relative to this script):

  kapt-roof-{day,night,snow}.svg       the KR apartment's roof gear: TV antenna, machine room, water tank
  apartment-roof-{day,night,snow}.svg  the JP apartment's roof: stair house, FRP water tank, antenna
  lantern-{day,night,snow}.svg         the old house's stone lantern
  palm-{day,night}.svg                 the Las Vegas building's palm by the entrance (no snow)
  desert-bed-{day,night}.svg           its gravel bed's agave, rock and barrel cactus (no snow)

Each piece is drawn once by role ("wall", "door", ...); the day and night files color the roles (night
is the day color mixed toward the same night blue main.js uses, with lamps and windows lit), and the
snow file is a cap of snow on every flat top two or more cells wide (thin antenna struts stay bare).

Pixel-art rules: width/height are 8x the viewBox, crispEdges, whole cells, and the file ends with
"</svg>" and one newline. Run: python3 -I tools/building.py
"""
import math
import os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "art")
NIGHT = "#1f2740"
SNOW = "#f4f8fc"


def mix(a, b, t):
    pa = [int(a[i:i + 2], 16) for i in (1, 3, 5)]
    pb = [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(x + (y - x) * t):02x}" for x, y in zip(pa, pb))


class Canvas:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.px = {}

    def rect(self, x, y, w, h, role):
        for yy in range(y, y + h):
            for xx in range(x, x + w):
                if 0 <= xx < self.w and 0 <= yy < self.h:
                    self.px[(xx, yy)] = role
        return self

    def clear(self, *cells):
        for c in cells:
            self.px.pop(c, None)
        return self

    def snow(self, bare=()):
        """A canvas of snow caps: a cell above each top surface run of 2+ cells (roles in bare stay bare)."""
        cap = Canvas(self.w, self.h)
        for y in range(self.h):
            x = 0
            while x < self.w:
                def top(xx):
                    r = self.px.get((xx, y))
                    return r is not None and r not in bare and y > 0 and (xx, y - 1) not in self.px
                if not top(x):
                    x += 1
                    continue
                e = x
                while e < self.w and top(e):
                    e += 1
                if e - x >= 2:
                    cap.rect(x, y - 1, e - x, 1, "snow")
                x = e
        return cap

    def svg(self, colors):
        rects = []
        for y in range(self.h):
            x = 0
            while x < self.w:
                role = self.px.get((x, y))
                if role is None:
                    x += 1
                    continue
                e = x
                while e < self.w and self.px.get((e, y)) == role:
                    e += 1
                rects.append(f'<rect x="{x}" y="{y}" width="{e - x}" height="1" fill="{colors[role]}"/>')
                x = e
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.w} {self.h}" '
                f'width="{self.w * 8}" height="{self.h * 8}" shape-rendering="crispEdges">'
                + "".join(rects) + "</svg>\n")


def kapt_roof():
    c = Canvas(46, 22)
    # The TV antenna on a concrete block, a red light on top.
    c.rect(6, 20, 5, 2, "coping").rect(8, 2, 1, 18, "mast").rect(8, 1, 1, 1, "red")
    c.rect(4, 4, 9, 1, "mast").rect(5, 7, 7, 1, "mast").rect(6, 10, 5, 1, "mast")
    # The machine room: cap, walls with a shaded side, a door with its lamp, a vent.
    c.rect(21, 9, 22, 1, "coping").rect(22, 10, 20, 12, "wall").rect(39, 10, 3, 12, "wallShade")
    c.rect(24, 13, 7, 9, "doorDark").rect(25, 14, 5, 8, "door").rect(28, 17, 1, 1, "doorDark")
    c.rect(27, 11, 1, 1, "lamp")
    c.rect(33, 13, 5, 5, "vent").rect(33, 14, 5, 1, "ventLine").rect(33, 16, 5, 1, "ventLine")
    # The water tank on its legs.
    c.rect(26, 7, 1, 2, "leg").rect(37, 7, 1, 2, "leg").rect(26, 8, 12, 1, "leg")
    c.rect(24, 1, 16, 6, "tank").rect(36, 1, 4, 6, "tankShade").rect(24, 6, 16, 1, "tankShade").rect(24, 3, 16, 1, "band")
    c.clear((24, 1), (39, 1), (24, 6), (39, 6))
    day = {"coping": "#cdd3da", "mast": "#8a929c", "red": "#d94a3a", "wall": "#f3ede0", "wallShade": "#ddd4c2",
           "door": "#7d93a8", "doorDark": "#5c7186", "lamp": "#e9e4d4", "vent": "#bdb5a5", "ventLine": "#948c7d",
           "leg": "#6b7280", "tank": "#9fc3d9", "tankShade": "#7fa6bf", "band": "#6b8ea8"}
    return c, day, {"red": "#ff5a46", "lamp": "#ffd98a"}, ("mast", "red", "leg")


def apartment_roof():
    c = Canvas(36, 18)
    # The stair house with its door, lamp and small window.
    c.rect(3, 5, 24, 1, "coping").rect(4, 6, 22, 12, "wall").rect(23, 6, 3, 12, "wallShade")
    c.rect(7, 9, 7, 9, "doorDark").rect(8, 10, 5, 8, "door").rect(11, 13, 1, 1, "doorDark").rect(10, 8, 1, 1, "lamp")
    c.rect(16, 8, 6, 5, "frame").rect(17, 9, 4, 3, "window")
    # A blue FRP water tank on its roof, panel seams showing.
    c.rect(7, 1, 10, 4, "tank").rect(7, 2, 10, 1, "tankLine").rect(11, 1, 1, 4, "tankLine").rect(15, 1, 2, 4, "tankLine")
    # The antenna.
    c.rect(31, 2, 1, 16, "mast").rect(28, 4, 7, 1, "mast").rect(29, 7, 5, 1, "mast")
    # The same orange tiles as the building (styles.js), and its hand-picked night terracotta.
    day = {"coping": "#c4703f", "wall": "#e0905e", "wallShade": "#cb7b4b", "door": "#7a5a48", "doorDark": "#5c4236",
           "lamp": "#ebe7da", "frame": "#6e4634", "window": "#a9d1de", "tank": "#5d8fc4", "tankLine": "#4a77a8",
           "mast": "#8a929c"}
    night = {"coping": "#7a4536", "wall": "#8d5443", "wallShade": "#7b483a", "door": "#4a3a34", "doorDark": "#3a2c28",
             "frame": "#3f2e2c", "lamp": "#ffd98a", "window": "#f5d58f"}
    return c, day, night, ("mast",)


def lantern():
    c = Canvas(10, 16)
    c.rect(1, 15, 8, 1, "stoneShade").rect(2, 13, 6, 2, "stone")
    c.rect(4, 9, 2, 4, "stone").rect(5, 9, 1, 4, "stoneShade")
    c.rect(1, 8, 8, 1, "stone").rect(2, 5, 6, 3, "stone").rect(3, 5, 4, 2, "window")
    c.rect(0, 4, 10, 1, "stoneShade").rect(1, 3, 8, 1, "stone").rect(3, 2, 4, 1, "stone").rect(4, 1, 2, 1, "stoneDark")
    day = {"stone": "#aaa69c", "stoneShade": "#8d897f", "stoneDark": "#757168", "window": "#4f4a43"}
    return c, day, {"window": "#ffc966"}, ()


def palm():
    """The Las Vegas building's fan palm: a ringed trunk in a gentle S, drooping fronds, coconuts."""
    c = Canvas(28, 42)
    ground, top = 41, 7
    for y in range(ground, top, -1):
        t = (ground - y) / (ground - top)
        x = 11 + round(3 * math.sin(t * 2.2))
        ring = (ground - y) % 3 == 0
        c.rect(x, y, 3 if y > ground - 4 else 2, 1, "trunkDark" if ring else "trunk")
        if not ring:
            c.rect(x, y, 1, 1, "trunkHi")
    cx, cy = 14, top
    # (direction, length, rise per cell, drop at the tip): lower fronds first, so upper ones lie on top.
    fronds = [(-1, 8, 0.2, 8), (1, 8, 0.2, 8), (-1, 13, 0.9, 13), (1, 13, 0.9, 13),
              (-1, 9, 1.2, 8), (1, 9, 1.2, 8), (-0.4, 6, 1.4, 2), (0.4, 6, 1.4, 2)]
    for d, n, rise, drop in fronds:
        steps = int(n * 2) + 1
        for i in range(steps):
            s = i / 2
            x = round(cx + d * s)
            y = round(cy - rise * s + drop * (s / n) ** 2)
            c.rect(x, y, 1, 1, "leafHi" if s < n * 0.45 and rise >= 0.9 else "leaf")
            if s >= 1.5 and i % 2 == 0:
                c.px.setdefault((x, y + 1), "leafDark")
                if 2.5 <= s <= n - 2:
                    c.px.setdefault((x, y + 2), "leafDark")
    c.rect(cx - 2, cy + 1, 2, 2, "nut").rect(cx + 1, cy + 1, 2, 2, "nut").rect(cx - 1, cy + 2, 2, 2, "nut")
    c.rect(cx - 2, cy + 1, 1, 1, "nutHi").rect(cx + 1, cy + 1, 1, 1, "nutHi")
    day = {"trunk": "#9a7653", "trunkHi": "#b8936a", "trunkDark": "#6f5239", "leaf": "#4f8f4a", "leafHi": "#6fae5a",
           "leafDark": "#3a6f3d", "nut": "#7a5530", "nutHi": "#9c7244"}
    return c, day, {}, None


def desert_bed():
    """What grows in the gravel bed by the Las Vegas entrance: an agave, a rock, a flowering barrel cactus."""
    c = Canvas(24, 11)
    bx, by = 6, 10
    leaves = [(-1, -0.45, 6, "agaveDark"), (1, -0.45, 6, "agaveDark"), (-0.8, -0.8, 6, "agave"), (0.8, -0.8, 6, "agave"),
              (-0.35, -1, 7, "agave"), (0.35, -1, 7, "agave"), (0, -1, 8, "agaveHi")]
    for dx, dy, n, role in leaves:
        for i in range(n + 1):
            x, y = round(bx + dx * i), round(by + dy * i)
            c.rect(x, y, 1, 1, "tip" if i == n else role)
            if i < n / 2:
                c.px.setdefault((x + (1 if dx >= 0 else -1), y), role)
    c.rect(12, 8, 3, 3, "rock").rect(12, 8, 2, 1, "rockHi")
    c.rect(16, 3, 5, 1, "cactus").rect(15, 4, 7, 6, "cactus").rect(16, 10, 5, 1, "cactus")
    c.rect(17, 4, 1, 6, "cactusDark").rect(19, 4, 1, 6, "cactusDark").rect(16, 4, 1, 5, "cactusHi")
    for x, y in ((15, 5), (21, 6), (18, 7), (20, 4), (16, 9), (18, 4)):
        c.rect(x, y, 1, 1, "spine")
    c.rect(17, 2, 3, 1, "flower").rect(18, 1, 1, 1, "flower").rect(18, 2, 1, 1, "flowerHi")
    day = {"agave": "#7fa89a", "agaveHi": "#a2c4b4", "agaveDark": "#5f8a7c", "tip": "#8a6a4a", "rock": "#a58e74",
           "rockHi": "#c2ab8f", "cactus": "#4f8f5a", "cactusHi": "#6fae6a", "cactusDark": "#3a6f45", "spine": "#efe2b0",
           "flower": "#ef6a9a", "flowerHi": "#ffd36a"}
    return c, day, {}, None


def write(name, text):
    path = os.path.join(OUT, name)
    with open(path, "w") as f:
        f.write(text)
    print("wrote", os.path.relpath(path))


def main():
    os.makedirs(OUT, exist_ok=True)
    pieces = (("kapt-roof", kapt_roof), ("apartment-roof", apartment_roof), ("lantern", lantern),
              ("palm", palm), ("desert-bed", desert_bed))
    for name, make in pieces:
        c, day, lit, bare = make()
        night = {k: mix(v, NIGHT, 0.6) for k, v in day.items()}
        night.update(lit)
        write(f"{name}-day.svg", c.svg(day))
        write(f"{name}-night.svg", c.svg(night))
        # bare None: no snow file (Las Vegas plants stay bare in winter).
        if bare is not None:
            write(f"{name}-snow.svg", c.snow(bare).svg({"snow": SNOW}))


if __name__ == "__main__":
    main()
