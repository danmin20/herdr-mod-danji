#!/usr/bin/env python3
"""Draws the 비서's care pictures: food-{rice,coffee,snack}.svg and heart.svg (the sleeper is secretary.py's
sleep pose under the bed's quilt, room-quilt-<bed>.svg). Run: python3 care.py. width/height 8x the viewBox (Herdr draws an SVG crisp only at that size)."""
import os

def draw(w, h, paint):
    g = [[None] * w for _ in range(h)]
    def rect(x0, y0, x1, y1, c):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                g[y][x] = c
    def dots(pts, c):
        for x, y in pts:
            g[y][x] = c
    paint(rect, dots)
    rects = []
    for y, row in enumerate(g):
        x = 0
        while x < w:
            c = row[x]; run = 1
            while x + run < w and row[x + run] == c:
                run += 1
            if c:
                rects.append(f'<rect x="{x}" y="{y}" width="{run}" height="1" fill="{c}"/>')
            x += run
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w*8}" height="{h*8}" '
            f'shape-rendering="crispEdges">' + "".join(rects) + "</svg>\n")

def rice(rect, dots):  # 8x8 bowl of rice
    rect(2, 1, 5, 1, "#ffffff"); rect(1, 2, 6, 3, "#ffffff"); dots([(2, 2), (5, 3)], "#ece6d6")
    rect(0, 4, 7, 4, "#5b7fc7"); rect(1, 5, 6, 5, "#5b7fc7"); rect(1, 6, 6, 6, "#ffffff"); rect(2, 7, 5, 7, "#3e5fa3")

def coffee(rect, dots):  # 8x8 cup with steam
    dots([(2, 0), (4, 0), (3, 1), (5, 1)], "#cfd8e3")
    rect(1, 2, 5, 2, "#6b4a2e"); rect(1, 3, 5, 6, "#f4f1e8"); rect(2, 7, 4, 7, "#e2ddcf")
    dots([(6, 3), (7, 4), (6, 5)], "#f4f1e8")

def snack(rect, dots):  # 8x8 donut
    rect(2, 1, 5, 1, "#d9a86c"); rect(1, 2, 6, 6, "#d9a86c"); rect(2, 7, 5, 7, "#c4925e")
    rect(2, 1, 5, 2, "#f2a7b8"); rect(1, 2, 6, 4, "#f2a7b8"); dots([(1, 5), (6, 5)], "#f2a7b8")
    rect(3, 3, 4, 4, None if False else "#c4925e")
    dots([(2, 2), (5, 2), (6, 3), (1, 4)], "#ffffff"); dots([(4, 2), (2, 3)], "#5b7fc7"); dots([(5, 4)], "#5c9a5a")

def heart(rect, dots):  # 7x6
    rect(1, 0, 2, 0, "#e5484d"); rect(4, 0, 5, 0, "#e5484d")
    rect(0, 1, 6, 2, "#e5484d"); rect(1, 3, 5, 3, "#e5484d"); rect(2, 4, 4, 4, "#e5484d"); dots([(3, 5)], "#e5484d")
    dots([(1, 1)], "#ff9aa0")

here = os.path.dirname(os.path.abspath(__file__))
for name, (w, h, paint) in {"food-rice": (8, 8, rice), "food-coffee": (8, 8, coffee),
                            "food-snack": (8, 8, snack), "heart": (7, 6, heart)}.items():
    with open(os.path.join(here, f"{name}.svg"), "w") as f:
        f.write(draw(w, h, paint))
    print(name)
