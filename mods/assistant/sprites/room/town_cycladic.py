"""Santorini: a whitewashed Cycladic cave house. A barrel-vaulted white room, an arched blue-framed
window onto the Aegean with a blue-domed chapel, a vaulted niche with island pottery, hanging painted
plates and a mati charm; terracotta tiles, a built-in masonry bed with a blue-striped cover, a
blue-painted desk and a kafeneio chair with a rush seat, an olive-wood table with lemons under a
woven basket lamp."""
from .walls import bands, blob, clear_of_clock

KEY = "cycladic"
THEME = {"title": "Cycladic cave house", "wall": "cycladic_cave", "floor": "cycladic_terracotta",
         "bed": "cycladic_masonry", "desk": "cycladic_desk", "table": "cycladic_table"}

BLUE, BLUE_DARK, BLUE_LIGHT = "#2f6db0", "#245a94", "#6fa3d8"
LIME, LIME_SHADE, LIME_DEEP = "#fafaf7", "#e6e9e6", "#d5dad7"
TERRA, TERRA_DARK, TERRA_LIGHT = "#c8825c", "#a5603f", "#dc9a72"
RUSH, RUSH_DARK = "#d6b56e", "#b0904c"


def arch(x, y, cx, hw, top, spring, bottom):
    """Inside an arched opening: straight sides from spring down to bottom, an elliptical top."""
    if y > bottom or y < top or abs(x - cx) > hw:
        return False
    if y >= spring:
        return True
    return ((x - cx) / hw) ** 2 + ((y - spring) / (spring - top + 0.5)) ** 2 <= 1


def fill_arch(c, color, cx, hw, top, spring, bottom):
    for y in range(top, bottom + 1):
        for x in range(int(cx - hw) - 1, int(cx + hw) + 2):
            if arch(x, y, cx, hw, top, spring, bottom):
                c.dots([(x, y)], color)


# --- wall ----------------------------------------------------------------------------------------------

def cycladic_cave(c):
    """A whitewashed cave house: the barrel vault shading in from the ceiling, lumpy lime plaster, an
    arched window in a deep reveal with a blue frame onto the Aegean (a blue-domed chapel, white cubes,
    a far island, bougainvillea), a vaulted niche with a terracotta jug, a blue bottle and a candle,
    and three hanging painted plates with a blue mati charm over the table."""
    bands(c, CYCLADIC_BANDS)
    for y in range(5, 30):
        for x in range(2, 114):
            if (x * 11 + y * 7) % 37 == 0 and clear_of_clock(x, y):
                c.dots([(x, y)], "#efefea")
    # the window: a deep whitewashed reveal, a blue frame, the sea
    fill_arch(c, LIME_DEEP, 17.5, 14, 2, 10, 21)
    fill_arch(c, LIME_SHADE, 18.5, 13, 3, 10, 21)
    fill_arch(c, BLUE, 17.5, 11, 4, 10, 19)
    fill_arch(c, "#9fd6f2", 17.5, 10, 5, 10, 18)
    for y in range(5, 9):
        for x in range(7, 29):
            if c.get(x, y) == "#9fd6f2":
                c.dots([(x, y)], "#86c9ef")
    c.rect(8, 12, 27, 12, "#a9bccb")                      # a far island on the horizon
    blob(c, {11: (10, 15)}, "#a9bccb")
    c.rect(8, 13, 27, 18, "#2f86c6")
    for x0, y in ((9, 14), (20, 15), (12, 16), (24, 17)):
        c.rect(x0, y, x0 + 2, y, "#5fa8dc")
    c.dots([(15, 8), (16, 8), (17, 7), (14, 8)], "#ffffff")
    # white cubes and a blue-domed chapel in the foreground
    c.rect(8, 16, 13, 18, "#ffffff"); c.rect(8, 16, 13, 16, "#e9ecef"); c.dots([(10, 17)], BLUE)
    c.rect(20, 14, 27, 18, "#ffffff")
    c.rect(27, 14, 27, 18, "#dfe4e8")
    blob(c, {11: (22, 25), 12: (21, 26), 13: (20, 27)}, "#2463b8")
    c.dots([(22, 11), (21, 12)], BLUE_LIGHT)
    c.rect(23, 9, 24, 10, "#ffffff"); c.dots([(22, 9), (25, 9)], None)
    c.rect(23, 9, 23, 10, "#ffffff"); c.rect(22, 9, 24, 9, "#ffffff")
    c.rect(23, 16, 24, 18, BLUE_DARK)
    # the frame's middle bar and a sill
    c.rect(17, 10, 18, 18, BLUE); c.rect(18, 10, 18, 18, BLUE_DARK)
    c.rect(7, 10, 28, 10, BLUE)
    c.rect(3, 20, 32, 20, "#ffffff"); c.rect(3, 21, 32, 21, LIME_DEEP)
    # bougainvillea spilling over the top of the view
    for x, y in ((8, 6), (9, 5), (10, 6), (9, 7), (11, 5), (8, 8), (12, 6), (26, 6), (27, 7), (25, 5),
                 (27, 5)):
        c.dots([(x, y)], "#d8378f")
    c.dots([(10, 7), (11, 6), (26, 7), (9, 8)], "#5c9a5a")
    # a geranium in a pot on the sill
    c.rect(28, 17, 31, 19, TERRA); c.rect(28, 17, 31, 17, TERRA_LIGHT)
    c.dots([(29, 15), (30, 14), (28, 15), (31, 15)], "#d9483b")
    c.dots([(29, 16), (30, 16), (30, 15)], "#5c9a5a")
    # a vaulted niche over the desk
    fill_arch(c, LIME_DEEP, 48, 8, 3, 8, 16)
    fill_arch(c, LIME_SHADE, 48.5, 7, 4, 8, 16)
    c.rect(39, 17, 57, 17, "#ffffff"); c.rect(39, 18, 57, 18, LIME_DEEP)
    blob(c, {8: (43, 45), 9: (42, 46), 10: (41, 47), 11: (41, 47), 12: (41, 47), 13: (42, 46), 14: (42, 46),
             15: (43, 45), 16: (42, 46)}, TERRA)
    c.rect(43, 7, 45, 7, TERRA_DARK)
    c.rect(41, 12, 47, 12, "#f3e2c8")
    c.dots([(42, 9), (42, 10)], TERRA_LIGHT)
    c.dots([(47, 9), (48, 10), (48, 9)], TERRA_DARK)                  # the jug's handle
    c.rect(50, 11, 51, 16, "#2a64b8"); c.rect(50, 9, 51, 10, "#2a64b8"); c.dots([(50, 8), (51, 8)], "#c9a06a")
    c.dots([(50, 12)], "#7fb0e8")
    c.rect(53, 13, 55, 16, "#fbf3dd"); c.dots([(54, 12)], "#2b2d36"); c.dots([(54, 11)], "#ffcf5a")
    # hanging painted plates and a mati
    for cx, cy, r, inner in ((84, 8, 4, "#e9b44c"), (92, 6, 3, BLUE), (97, 12, 3.5, "#3f9a7a")):
        c.dots([(cx, int(cy - r - 2))], "#8a8f98")
        for y in range(int(cy - r) - 1, int(cy + r) + 2):
            for x in range(int(cx - r) - 1, int(cx + r) + 2):
                d = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5
                if d <= r:
                    col = BLUE if d > r - 1 else "#ffffff"
                    if d <= r - 2:
                        col = inner
                    if d < 0.8:
                        col = "#ffffff"
                    c.dots([(x, y)], col)
        c.dots([(cx + 1, cy + int(r) + 1)], LIME_SHADE)
    c.rect(88, 11, 88, 14, "#c9a06a")
    blob(c, {15: (87, 89), 16: (86, 90), 17: (87, 89)}, "#1f5fc4")
    c.dots([(87, 16), (89, 16), (88, 15), (88, 17)], "#ffffff")
    c.dots([(88, 16)], "#13284d")


# the vault 0-3, lime wall 4-30, plaster skirting 31, a blue painted line 32
CYCLADIC_BANDS = [[0, 1, "#d6dbd8"], [1, 1, "#e2e6e3"], [2, 1, "#ecefec"], [3, 1, "#f4f5f2"], [4, 27, LIME],
                  [31, 1, "#eef0ec"], [32, 1, BLUE]]


# --- floor ---------------------------------------------------------------------------------------------

def cycladic_terracotta(c):
    """Square terracotta tiles in pale lime grout, each tile a little different in tone."""
    bands(c, TERRACOTTA_BANDS)
    for row, (y0, y1) in enumerate(((34, 35), (37, 39))):
        for i, x in enumerate(range(row * 4, 116, 9)):
            tone = (TERRA, "#bf7853", "#d08d66", TERRA)[(i * 3 + row) % 4]
            c.rect(x + 1, y0, x + 8, y1, tone)
            c.rect(x, y0, x, y1, "#e4d2bd")
            c.dots([(x + 2, y0)], "#e0a37e")
    c.rect(0, 33, 115, 33, TERRA_DARK)


TERRACOTTA_BANDS = [[33, 7, TERRA], [33, 1, TERRA_DARK], [36, 1, "#e4d2bd"]]


# --- bed -----------------------------------------------------------------------------------------------

def cycladic_masonry(c):
    """A built-in masonry bed: a rounded whitewashed headboard with a blue line along its top, a white
    pillow and sheet, a white cover in Aegean blue stripes, on a plastered platform."""
    blob(c, {20: (8, 27), 21: (6, 29), 22: (5, 30)}, "#ffffff")
    c.rect(5, 23, 30, 30, "#f6f7f4")
    c.rect(8, 20, 27, 20, BLUE); c.dots([(7, 21), (6, 21), (28, 21), (29, 21), (5, 22), (30, 22)], BLUE)
    c.rect(5, 23, 5, 30, BLUE); c.rect(30, 23, 30, 30, BLUE)
    c.rect(7, 24, 28, 25, LIME_SHADE)
    c.dots([(9, 24), (14, 25), (21, 24), (26, 25)], LIME_DEEP)
    # pillow, sheet
    c.rect(8, 27, 27, 27, "#ffffff")
    c.rect(7, 28, 28, 29, "#ffffff")
    c.rect(7, 29, 28, 29, "#dfe5ea")
    c.dots([(7, 28), (28, 28)], "#ecf0f3")
    c.rect(6, 30, 29, 30, "#f1f4f6")
    c.rect(5, 31, 30, 31, "#ffffff")
    c.rect(5, 32, 30, 32, "#dfe5ea")
    # the striped cover
    c.rect(5, 33, 30, 36, "#ffffff")
    c.rect(5, 33, 30, 33, BLUE)
    c.rect(5, 35, 30, 35, BLUE)
    c.rect(5, 36, 30, 36, "#dfe5ea")
    for x in range(7, 30, 4):
        c.dots([(x, 34)], BLUE_LIGHT)
    # the plastered platform
    c.rect(3, 37, 32, 39, LIME)
    c.rect(3, 37, 32, 37, "#ffffff")
    c.rect(3, 39, 32, 39, LIME_DEEP)
    c.dots([(3, 37), (32, 37)], None)
    c.rect(3, 38, 3, 39, LIME_SHADE); c.rect(32, 38, 32, 39, LIME_DEEP)


# --- desk ----------------------------------------------------------------------------------------------

def cycladic_desk(c):
    """A blue-painted wooden table as a desk with a scrubbed top, a white monitor, a basil plant in a clay
    pot, a ceramic lamp, a kafeneio chair with a rush seat, and a striped kilim rug."""
    # kilim
    for x in range(36, 78):
        c.dots([(x, 37), (x, 39)], BLUE)
        c.dots([(x, 38)], (TERRA, "#fbf7ee", RUSH)[(x // 3) % 3])
    # top, apron, legs
    c.rect(37, 28, 77, 28, "#e2cda8")
    c.rect(37, 29, 77, 30, BLUE)
    c.rect(37, 30, 77, 30, BLUE_DARK)
    c.rect(39, 31, 40, 37, BLUE); c.rect(40, 31, 40, 37, BLUE_DARK)
    c.rect(74, 31, 75, 37, BLUE); c.rect(75, 31, 75, 37, BLUE_DARK)
    c.rect(54, 29, 59, 29, BLUE_LIGHT); c.dots([(56, 30)], "#e3c27a")
    # monitor
    c.rect(60, 17, 73, 25, "#f2f2ef")
    c.rect(61, 18, 72, 24, "#2a2f37")
    c.rect(60, 25, 73, 25, "#dcdcd6")
    c.rect(66, 26, 67, 26, "#dcdcd6")
    c.rect(64, 27, 69, 27, "#c9c9c2")
    # basil in a clay pot
    c.rect(37, 25, 40, 27, TERRA); c.rect(37, 25, 40, 25, TERRA_LIGHT)
    c.dots([(37, 23), (38, 22), (39, 23), (40, 22), (38, 24), (39, 24), (41, 24), (36, 24)], "#5c9a5a")
    c.dots([(38, 23), (40, 23)], "#7fc06a")
    # a white ceramic lamp with a linen shade
    c.rect(74, 24, 77, 27, "#ffffff"); c.rect(77, 24, 77, 27, LIME_DEEP); c.rect(74, 24, 77, 24, BLUE)
    c.rect(73, 19, 78, 22, "#f3ead6"); c.rect(73, 22, 78, 22, "#ddcfae")
    c.rect(74, 23, 77, 23, "#fff1c4")
    # the kafeneio chair: blue posts, two rails, a woven rush seat
    for x in (43, 52):
        c.rect(x, 20, x, 36, BLUE)
    c.rect(43, 21, 52, 22, BLUE); c.rect(43, 22, 52, 22, BLUE_DARK)
    c.rect(43, 25, 52, 25, BLUE)
    c.rect(42, 30, 53, 31, RUSH)
    for x in range(42, 54, 2):
        c.dots([(x, 30), (x + 1, 31)], RUSH_DARK)
    c.rect(44, 34, 51, 34, BLUE)


# --- table ---------------------------------------------------------------------------------------------

def cycladic_table(c):
    """An olive-wood table on blue legs, a bowl of lemons, a terracotta water jug and a little bottle of
    olive oil; a woven basket lamp hangs over it."""
    # basket lamp
    c.rect(109, 0, 109, 8, "#8a6a4a")
    blob(c, {9: (107, 111), 10: (105, 113), 11: (104, 114), 12: (104, 114), 13: (104, 114), 14: (104, 114)},
         "#d2ad72")
    for y in (10, 12, 14):
        c.rect(104, y, 114, y, "#b58b52")
    for x in range(105, 114, 2):
        c.dots([(x, 11), (x + 1, 13)], "#e6c88f")
    c.rect(105, 15, 113, 15, "#fff1c4"); c.rect(107, 16, 111, 16, "#fff8de")
    # the table
    OLIVE, OLIVE_DARK, OLIVE_LIGHT = "#c19a6b", "#9a774f", "#d8b88a"
    c.rect(80, 30, 113, 30, OLIVE_LIGHT)
    c.rect(79, 31, 114, 31, OLIVE)
    for x in (86, 95, 103, 110):
        c.dots([(x, 30), (x + 1, 31)], OLIVE_DARK)
    c.rect(81, 32, 112, 33, BLUE); c.rect(81, 33, 112, 33, BLUE_DARK)
    c.rect(82, 34, 83, 38, BLUE); c.rect(83, 34, 83, 38, BLUE_DARK)
    c.rect(110, 34, 111, 38, BLUE); c.rect(111, 34, 111, 38, BLUE_DARK)
    c.rect(84, 36, 109, 36, BLUE_DARK)
    # lemons in a white bowl with a blue rim
    c.rect(80, 27, 87, 27, BLUE)
    c.rect(80, 28, 87, 28, "#ffffff"); c.rect(81, 29, 86, 29, LIME_DEEP)
    for x0, y0 in ((80, 25), (84, 25), (82, 23)):
        c.rect(x0 + 1, y0, x0 + 2, y0, "#f4d03f")
        c.rect(x0, y0 + 1, x0 + 3, y0 + 1, "#f4d03f")
        c.dots([(x0 + 1, y0)], "#fbe27a")
    c.dots([(84, 22), (85, 22)], "#5c9a5a")
    # a terracotta jug and an oil bottle
    blob(c, {24: (90, 91), 25: (89, 92), 26: (89, 92), 27: (89, 92), 28: (89, 92), 29: (90, 91)}, TERRA)
    c.dots([(90, 23), (91, 23)], TERRA_DARK); c.dots([(93, 25), (93, 26)], TERRA_DARK)
    c.dots([(89, 26)], TERRA_LIGHT)
    c.rect(95, 25, 96, 29, "#9aa84a"); c.dots([(95, 24), (95, 23)], "#7a8a3a"); c.dots([(95, 26)], "#c3cf6e")


WALLS = {"cycladic_cave": ("Cycladic cave house", cycladic_cave, CYCLADIC_BANDS)}
FLOORS = {"cycladic_terracotta": ("Terracotta tiles", cycladic_terracotta, TERRACOTTA_BANDS)}
BEDS = {"cycladic_masonry": ("Masonry bed", cycladic_masonry,
                             {"sleeper": [6, 19], "quilt": [5, 31, 30, 36], "hit": [2, 17, 32, 23]})}
DESKS = {"cycladic_desk": ("Blue island desk", cycladic_desk, {})}
TABLES = {"cycladic_table": ("Olive-wood table", cycladic_table,
                             {"seat": [84, 17], "food": [104, 22], "front": [79, 30, 114, 38],
                              "hit": [79, 20, 36, 19]})}
CLOCKS = {"cycladic_cave": dict(shape="round", rim=BLUE, face="#ffffff", ticks=BLUE)}
