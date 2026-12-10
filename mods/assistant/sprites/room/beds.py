"""The office's beds, against the wall on the left (draw within x 0-35, y 16-39). Seen from the front.
Each bed gives:
  sleeper  [x, y]: where office.js puts the 24x18 sleep sprite (its head is rows 0-9, the pillow
           should sit under rows 7-10 of it) and where the secretary stands on its way in and out
  quilt    [x0, y0, x1, y1]: the cells cut out as the bed's quilt picture, drawn over the sleeper
           (the sleep sprite shows rows 0-11; everything from its row 12 down must be under the quilt)
  hit      [x, y, w, h]: the bed's click area
The bed is drawn made and empty; the same cells under the quilt box are its quilt."""
from .base import WOOD, WOOD_DARK, WOOD_LIGHT


def wood(c):
    """A wooden bed: headboard, a pillow, the top sheet folded over a pink quilt, the foot and legs."""
    SHEET, SHEET_SHADE, QUILT, QUILT_EDGE = "#fbf7ee", "#e9e2d2", "#f2a7b8", "#d9839a"
    c.rect(6, 21, 29, 21, WOOD_LIGHT)
    c.rect(5, 22, 30, 32, WOOD)
    c.rect(5, 22, 5, 32, WOOD_DARK); c.rect(30, 22, 30, 32, WOOD_DARK)
    c.rect(7, 23, 28, 23, WOOD_DARK)
    c.rect(8, 27, 27, 27, "#ffffff")
    c.rect(7, 28, 28, 29, "#ffffff")
    c.rect(7, 29, 28, 29, "#e3ddd0")
    c.dots([(7, 28), (28, 28)], "#ece7dc")
    c.rect(6, 30, 29, 30, "#f4f1e6")
    c.rect(5, 31, 30, 31, SHEET)
    c.rect(5, 32, 30, 32, SHEET_SHADE)
    c.rect(5, 33, 30, 36, QUILT)
    c.rect(5, 36, 30, 36, "#e897ab")
    c.dots([(9, 34), (16, 35), (22, 34), (27, 35)], QUILT_EDGE)
    c.rect(4, 37, 31, 37, WOOD_DARK)
    c.dots([(5, 38), (30, 38)], "#6b4a2e")



def futon(c):
    """A futon (yo) laid on the floor: a thick white mattress, a mint buckwheat pillow, a coral quilt with white
    flowers over a folded sheet, and a paper floor lamp glowing beside it."""
    QUILT, QUILT_SHADE, FLOWER = "#f3a38f", "#dd8875", "#fff6ee"
    # paper lamp
    c.rect(1, 29, 2, 29, "#7a5236")
    c.rect(0, 30, 3, 30, "#7a5236")
    c.rect(0, 31, 3, 37, "#fff1c4")
    c.rect(0, 31, 0, 37, "#7a5236"); c.rect(3, 31, 3, 37, "#7a5236")
    c.rect(1, 34, 2, 34, "#e9d6a4")
    c.rect(0, 38, 3, 38, "#7a5236")
    # mattress top and pillow
    c.rect(6, 31, 32, 33, "#fbf7ee")
    c.rect(6, 31, 32, 31, "#efe8da")
    c.dots([(6, 31), (32, 31)], None)
    c.rect(10, 29, 30, 32, "#cfe6d8")
    c.rect(10, 32, 30, 32, "#a9cdb9")
    c.rect(11, 29, 29, 29, "#e2f1e7")
    c.rect(10, 29, 11, 32, "#9fc9b3"); c.rect(29, 29, 30, 32, "#9fc9b3")
    c.dots([(10, 29), (30, 29)], None)
    # folded sheet edge, quilt, mattress side
    c.rect(5, 34, 33, 34, "#ffffff")
    c.rect(5, 35, 33, 37, QUILT)
    c.rect(5, 37, 33, 37, QUILT_SHADE)
    for x, y in ((8, 35), (15, 36), (22, 35), (29, 36)):
        c.dots([(x, y)], FLOWER)
        c.dots([(x - 1, y), (x + 1, y)], "#f8c3b4")
    c.rect(5, 38, 33, 38, "#e9e2d2")
    c.rect(6, 39, 32, 39, "#cfc6b4")


def iron(c):
    """An iron bed: a black metal frame with bars and brass knobs, a white pillow and sheet, and a red
    plaid quilt."""
    IRON, IRON_LIGHT, BRASS = "#2f3138", "#545866", "#d9b45a"
    RED, RED_DARK, CREAM = "#d4675d", "#a94a45", "#f3dcc0"
    # posts with brass knobs
    for x in (5, 30):
        c.rect(x, 21, x, 38, IRON)
        c.dots([(x, 19)], BRASS); c.rect(x - 1, 20, x + 1, 20, BRASS)
    # arched top rail and bars
    c.rect(9, 21, 26, 21, IRON)
    c.dots([(7, 22), (8, 22), (27, 22), (28, 22), (6, 23), (29, 23)], IRON)
    c.dots([(10, 20), (11, 20), (24, 20), (25, 20)], IRON)
    c.rect(12, 20, 23, 20, IRON)
    c.rect(13, 19, 22, 19, IRON)
    c.rect(14, 19, 21, 19, IRON_LIGHT)
    c.rect(6, 26, 29, 26, IRON)
    for x in range(8, 29, 3):
        c.rect(x, 22 if 9 <= x <= 26 else 23, x, 26, IRON)
    c.dots([(17, 23), (18, 23), (16, 24), (19, 24), (17, 25), (18, 25)], IRON_LIGHT)
    # pillow, sheet
    c.rect(8, 27, 27, 27, "#ffffff")
    c.rect(7, 28, 28, 29, "#ffffff")
    c.rect(7, 29, 28, 29, "#e3ddd0")
    c.rect(6, 30, 29, 30, "#f4f1e6")
    c.rect(5, 31, 30, 31, "#fbf7ee")
    c.rect(5, 32, 30, 32, "#e9e2d2")
    # plaid quilt
    c.rect(5, 33, 30, 36, RED)
    for x in range(7, 31, 5):
        c.rect(x, 33, x, 36, RED_DARK)
    c.rect(5, 34, 30, 34, CREAM)
    for x in range(7, 31, 5):
        c.dots([(x, 34)], "#e8b9a0")
    c.rect(5, 36, 30, 36, RED_DARK)
    # foot rail and legs
    c.rect(4, 37, 31, 37, IRON)
    c.rect(6, 37, 29, 37, IRON_LIGHT)
    c.dots([(5, 39), (30, 39)], IRON)


def hotel(c):
    """A big hotel bed: a tall cream tufted headboard in a gold frame, two plump pillows, a crisp white
    duvet with a burgundy and gold runner across the foot."""
    GOLD, GOLD_DARK, TUFT, TUFT_SHADE, BUTTON = "#d4a94e", "#a87d2e", "#efe4cf", "#dccfb4", "#b9a47c"
    RUNNER, RUNNER_DARK = "#8e2234", "#6a1626"
    # headboard
    c.rect(3, 16, 32, 30, GOLD)
    c.rect(3, 16, 32, 16, "#f2d488")
    c.rect(4, 17, 31, 30, TUFT)
    for y in (19, 23):
        for x in range(6, 31, 4):
            c.dots([(x, y), (x + 2, y + 2)], BUTTON)
            c.dots([(x + 1, y + 1), (x - 1, y + 1)], TUFT_SHADE)
    c.rect(4, 26, 31, 26, TUFT_SHADE)
    # two pillows
    for x0 in (6, 18):
        c.rect(x0 + 1, 26, x0 + 10, 26, "#ffffff")
        c.rect(x0, 27, x0 + 11, 29, "#ffffff")
        c.rect(x0, 29, x0 + 11, 29, "#dcd6cc")
        c.dots([(x0, 27), (x0 + 11, 27), (x0, 29), (x0 + 11, 29)], "#e6e1d8")
        c.rect(x0 + 1, 25, x0 + 10, 25, "#e6e1d8")
    # duvet, runner
    c.rect(3, 30, 32, 30, "#f6f4ef")
    c.rect(3, 31, 32, 32, "#ffffff")
    c.rect(3, 32, 32, 32, "#ece8e0")
    c.rect(3, 33, 32, 36, "#ffffff")
    c.rect(3, 33, 32, 33, GOLD)
    c.rect(3, 34, 32, 35, RUNNER)
    c.rect(3, 35, 32, 35, RUNNER_DARK)
    for x in range(5, 32, 4):
        c.dots([(x, 34)], "#b23a4c")
    c.rect(3, 36, 32, 36, GOLD)
    c.rect(3, 37, 32, 37, "#e6e2da")
    c.rect(2, 38, 33, 38, "#3a2219")
    c.dots([(3, 39), (32, 39)], GOLD_DARK)


VARIANTS = {
    "wood": ("Wooden bed", wood, {"sleeper": [6, 19], "quilt": [5, 31, 30, 36], "hit": [2, 17, 32, 23]}),
    "futon": ("Futon", futon, {"sleeper": [8, 22], "quilt": [5, 34, 33, 38], "hit": [0, 26, 36, 14]}),
    "iron": ("Iron bed", iron, {"sleeper": [6, 19], "quilt": [5, 31, 30, 36], "hit": [2, 17, 32, 23]}),
    "hotel": ("Hotel bed", hotel, {"sleeper": [6, 19], "quilt": [3, 31, 32, 37], "hit": [2, 16, 33, 24]}),
}
