"""Reykjavik: a cosy room in a corrugated-iron house. Pale painted wood panelling under a pine ceiling,
a white two-pane window onto snowy Esja across the bay with the northern lights and the town's
coloured tin roofs, a lopapeysa and a woolly hat on a peg rail, a framed puffin; wide limed-pine
planks, a birch bed under a patterned lopi throw, a birch desk with a sheepskin on the chair, a little
birch table beside a cast-iron wood stove with a kettle on it."""
from .walls import bands, blob, clear_of_clock

KEY = "tinhouse"
THEME = {"title": "Icelandic tin house", "wall": "tinhouse_panel", "floor": "tinhouse_planks",
         "bed": "tinhouse_birch", "desk": "tinhouse_desk", "table": "tinhouse_stove"}

PANEL, GROOVE, PANEL_HI = "#e1e9ec", "#c8d4d9", "#eef3f5"
PINE, PINE_DARK, PINE_LIGHT = "#d0ad78", "#b38d58", "#e2c79a"
BIRCH, BIRCH_DARK, BIRCH_LIGHT = "#e2c99f", "#c4a575", "#efdcb8"
IRON, IRON_LIGHT, IRON_DARK = "#2b2d33", "#45484f", "#1b1c20"
WOOL, WOOL_SHADE, LOPI_BROWN, LOPI_GREY = "#efe6d6", "#d9cdb8", "#5e4636", "#8c8178"


# --- wall ----------------------------------------------------------------------------------------------

def tinhouse_panel(c):
    """Pale blue-white painted tongue-and-groove panelling under a pine ceiling, a white two-pane window
    (snowy Esja across the bay, a bright green aurora in the night sky, coloured tin roofs below), a peg rail
    with a lopapeysa and a red woolly hat, and a framed puffin print."""
    bands(c, TINHOUSE_BANDS)
    for x in range(3, 113, 4):
        for y in range(2, 31):
            if clear_of_clock(x, y):
                c.dots([(x, y)], GROOVE)
                if clear_of_clock(x + 1, y):
                    c.dots([(x + 1, y)], PANEL_HI)
    # the window: a white casing, two tall panes
    c.rect(3, 3, 32, 20, "#ffffff")
    c.rect(3, 20, 32, 20, "#dfe5e8")
    sky = {5: "#0d1736", 6: "#111d40", 7: "#16244c", 8: "#1b2c58", 9: "#213465", 10: "#283d72",
           11: "#34497e", 12: "#4a5a8c"}
    for y, col in sky.items():
        c.rect(5, y, 30, y, col)
    # the aurora: a bright green curtain swinging across the sky, rays hanging from it that fade toward
    # the horizon, a touch of pink-violet where the curtain rises highest
    import math
    for x in range(5, 31):
        top = 5 + round(1.2 + 1.2 * math.sin((x - 5) * 0.38))
        if top == 5:
            c.dots([(x, top - 0)], "#d98ae0")
            top += 1
        c.dots([(x, top)], "#d4ffe4")
        c.dots([(x, top + 1)], "#7af5b0")
        ray = 2 + (x * 5) % 3
        for k in range(ray):
            c.dots([(x, top + 2 + k)], "#3fd68a" if k < ray - 1 else "#2b8f74")
    c.dots([(9, 11), (28, 12)], "#ffffff")
    # Esja: a long flat-topped ridge in snow across the bay
    blob(c, {10: (12, 25), 11: (8, 29), 12: (5, 30), 13: (5, 30)}, "#6e7d9c")
    blob(c, {10: (12, 25), 11: (9, 14)}, "#f2f6fa")
    c.dots([(17, 11), (18, 11), (22, 11), (23, 11), (27, 11), (16, 12), (24, 12), (11, 12)], "#f2f6fa")
    c.rect(5, 14, 30, 15, "#2f4a73")
    c.rect(8, 14, 12, 14, "#47648f"); c.rect(21, 15, 25, 15, "#47648f")
    # snowy shore and three tin-roofed houses with lit windows
    c.rect(5, 16, 30, 18, "#eef3f7")
    for x0, x1, roof, wall in ((6, 11, "#c8453b", "#f4f1ea"), (14, 16, "#2f6db0", "#f2c84b"),
                               (22, 28, "#3f8a5a", "#ffffff")):
        c.rect(x0 + 1, 14, x1 - 1, 14, roof)
        c.rect(x0, 15, x1, 15, roof)
        c.rect(x0, 16, x1, 18, wall)
        c.dots([(x0 + 1, 17), (x1 - 1, 17)], "#ffc94d")
    # casing and middle bar, a sill with a candle
    c.rect(17, 4, 18, 19, "#ffffff"); c.rect(18, 4, 18, 19, "#e6ebee")
    c.rect(4, 4, 31, 4, "#ffffff"); c.rect(4, 19, 31, 19, "#ffffff")
    c.rect(4, 4, 4, 19, "#ffffff"); c.rect(31, 4, 31, 19, "#ffffff")
    c.rect(2, 20, 33, 20, "#ffffff"); c.rect(2, 21, 33, 21, "#cfd8dd")
    # a peg rail with a lopapeysa on a hanger and a red woolly hat
    c.rect(38, 4, 58, 4, PINE_LIGHT); c.rect(38, 5, 58, 5, PINE_DARK)
    for x in (41, 47, 56):
        c.dots([(x, 6)], PINE_DARK)
    c.dots([(47, 7)], "#8a8f98")
    c.rect(43, 8, 51, 8, PINE)                                                      # the hanger
    blob(c, {9: (42, 52), 10: (41, 53), 11: (41, 53), 12: (42, 52)}, WOOL)          # the round yoke
    c.rect(45, 9, 49, 9, LOPI_BROWN)                                                # the neck
    for x in range(41, 54):
        if x % 2:
            c.dots([(x, 10)], LOPI_BROWN)
        if x % 4 == 1:
            c.dots([(x, 11)], LOPI_GREY)
    c.rect(42, 12, 52, 12, LOPI_BROWN)
    c.rect(43, 13, 51, 17, LOPI_GREY)                                               # the body
    c.rect(43, 18, 51, 18, LOPI_BROWN)
    for x0 in (39, 53):                                                             # the sleeves, hanging
        c.rect(x0, 12, x0 + 2, 17, LOPI_GREY)
        c.rect(x0, 18, x0 + 2, 18, LOPI_BROWN)
    c.rect(41, 12, 41, 17, "#7a6f66"); c.rect(53, 12, 53, 17, "#7a6f66")
    c.dots([(42, 13), (42, 14), (52, 13), (52, 14)], PANEL)                         # the gaps under the arms
    c.rect(42, 15, 42, 17, PANEL); c.rect(52, 15, 52, 17, PANEL)
    blob(c, {7: (56, 56), 8: (55, 57), 9: (55, 57), 10: (55, 57)}, "#c8453b")       # the hat
    c.rect(55, 10, 57, 10, WOOL); c.dots([(56, 6)], WOOL)
    # a framed puffin print
    c.rect(80, 5, 95, 17, BIRCH_DARK)
    c.rect(81, 6, 94, 16, "#fbf7ee")
    c.rect(82, 7, 93, 15, "#cfe0ea")
    c.rect(82, 13, 93, 15, "#7a8a6a"); c.rect(82, 13, 93, 13, "#93a582")
    blob(c, {8: (86, 88), 9: (85, 89), 10: (85, 89), 11: (85, 89), 12: (86, 89)}, "#1f2228")
    c.rect(86, 9, 87, 10, "#ffffff"); c.dots([(86, 9)], "#1f2228")
    c.rect(83, 9, 84, 10, "#f08a24"); c.dots([(84, 9)], "#e5484d")
    c.rect(87, 11, 88, 12, "#ffffff")
    c.dots([(86, 13), (88, 13)], "#f08a24")
    c.dots([(91, 9), (92, 8)], "#1f2228")
    # a little shelf with a candle lantern
    c.rect(97, 15, 102, 15, PINE_LIGHT); c.rect(97, 16, 102, 16, PINE_DARK)
    c.rect(98, 10, 101, 14, IRON); c.rect(99, 11, 100, 14, "#fff1c4"); c.dots([(99, 11)], "#ffcf5a")
    c.dots([(99, 9), (100, 9)], IRON)


# pine ceiling 0-1, painted panelling 2-30, pine skirting 31-32
TINHOUSE_BANDS = [[0, 1, PINE_DARK], [1, 1, PINE], [2, 29, PANEL], [31, 1, PINE_LIGHT], [32, 1, PINE_DARK]]


# --- floor ---------------------------------------------------------------------------------------------

def tinhouse_planks(c):
    """Wide limed-pine boards: two broad planks across, long joints, a few knots."""
    bands(c, PLANK_BANDS)
    for x, y0, y1 in ((40, 33, 35), (98, 33, 35), (14, 37, 39), (72, 37, 39)):
        c.rect(x, y0, x, y1, "#a98d63")
    for x, y in ((8, 34), (31, 38), (57, 34), (85, 38), (106, 34), (50, 38)):
        c.dots([(x, y), (x + 1, y)], "#b39468")
        c.dots([(x - 1, y), (x + 2, y)], "#c8ac80")
    for x0, y, n in ((18, 33, 9), (64, 33, 11), (24, 37, 7), (88, 37, 10)):
        c.rect(x0, y, x0 + n, y, "#e2cfaa")


PLANK_BANDS = [[33, 7, "#d3bb92"], [36, 1, "#a98d63"]]


# --- bed -----------------------------------------------------------------------------------------------

def tinhouse_birch(c):
    """A light birch bed with a plank headboard, a white pillow and sheet, and a lopi wool throw in cream
    with a brown and grey pattern."""
    c.rect(5, 20, 5, 37, BIRCH_DARK); c.rect(30, 20, 30, 37, BIRCH_DARK)
    c.rect(4, 19, 6, 19, BIRCH); c.rect(29, 19, 31, 19, BIRCH)
    c.rect(6, 21, 29, 21, BIRCH_LIGHT)
    c.rect(6, 22, 29, 30, BIRCH)
    for x in range(9, 29, 4):
        c.rect(x, 22, x, 30, BIRCH_DARK)
    c.rect(6, 22, 29, 22, BIRCH_DARK)
    # pillow, sheet
    c.rect(8, 27, 27, 27, "#ffffff")
    c.rect(7, 28, 28, 29, "#ffffff")
    c.rect(7, 29, 28, 29, "#e3ddd0")
    c.dots([(7, 28), (28, 28)], "#ece7dc")
    c.rect(6, 30, 29, 30, "#f4f1e6")
    c.rect(5, 31, 30, 31, "#fbf7ee")
    c.rect(5, 32, 30, 32, "#e9e2d2")
    # the lopi throw
    c.rect(5, 33, 30, 36, WOOL)
    c.rect(5, 33, 30, 33, LOPI_BROWN)
    for x in range(5, 31):
        if x % 4 == 1:
            c.dots([(x, 34)], LOPI_BROWN)
        elif x % 4 in (0, 2):
            c.dots([(x, 35)], LOPI_GREY)
    c.rect(5, 36, 30, 36, WOOL_SHADE)
    c.dots([(5, 37), (9, 37), (13, 37), (22, 37), (26, 37)], WOOL_SHADE)            # its fringe
    c.rect(4, 37, 31, 37, BIRCH_DARK)
    c.rect(6, 37, 29, 37, BIRCH)
    c.dots([(5, 38), (30, 38)], "#a88a5e")


# --- desk ----------------------------------------------------------------------------------------------

def tinhouse_desk(c):
    """A plain birch desk on white legs, a black monitor, a black task lamp, a candle in a glass, a
    birch chair with a sheepskin over it, a grey wool rug."""
    c.rect(36, 37, 77, 39, "#a4a7ab")
    c.rect(36, 37, 77, 37, "#c3c6c9"); c.rect(36, 39, 77, 39, "#8d9094")
    for x in range(38, 77, 5):
        c.rect(x, 38, x + 1, 38, "#e8e9ea")
    c.rect(37, 28, 77, 28, BIRCH_LIGHT)
    c.rect(37, 29, 77, 29, BIRCH)
    c.rect(37, 30, 77, 30, BIRCH_DARK)
    for x in (39, 75):
        c.rect(x, 31, x + 1, 37, "#f4f4f1"); c.rect(x + 1, 31, x + 1, 37, "#d8dad8")
    # monitor
    c.rect(60, 17, 73, 25, IRON)
    c.rect(61, 18, 72, 24, "#2a2f37")
    c.rect(66, 26, 67, 26, IRON)
    c.rect(63, 27, 70, 27, IRON_LIGHT)
    # a black task lamp
    c.rect(73, 27, 77, 27, IRON)
    c.dots([(76, 26), (76, 25), (77, 24), (77, 23), (77, 22), (76, 21)], IRON)
    c.rect(73, 19, 76, 20, IRON); c.rect(74, 18, 75, 18, IRON)
    c.rect(73, 21, 75, 21, "#fff1c4")
    # a candle in a glass
    c.rect(38, 25, 40, 27, "#cfe0ea"); c.rect(39, 26, 39, 27, "#fbf7ee"); c.dots([(39, 25)], "#ffcf5a")
    # a birch chair with a sheepskin hung over its back
    c.rect(43, 21, 52, 21, BIRCH_DARK)
    c.rect(43, 22, 43, 36, BIRCH_DARK); c.rect(52, 22, 52, 36, BIRCH_DARK)
    blob(c, {21: (44, 51), 22: (44, 51), 23: (43, 52), 24: (43, 52), 25: (44, 52), 26: (44, 51), 27: (45, 51)},
         "#f6f0e4")
    c.dots([(45, 22), (48, 23), (50, 22), (46, 25), (51, 25), (49, 26)], "#e2d8c4")
    c.rect(42, 30, 53, 30, BIRCH_LIGHT)
    c.rect(42, 31, 53, 31, BIRCH)
    c.rect(44, 34, 51, 34, BIRCH_DARK)


# --- table ---------------------------------------------------------------------------------------------

def tinhouse_stove(c):
    """A little birch table with a candle and a mug of coffee, and beside it a black cast-iron wood stove
    on legs, its fire glowing through the door, a kettle on top, its pipe up to the ceiling."""
    # the stove: pipe, top plate, body, a fire behind the glass, legs, a slate hearth
    c.rect(112, 0, 113, 21, IRON); c.rect(112, 0, 112, 21, IRON_LIGHT)
    c.rect(111, 9, 114, 9, IRON_LIGHT)
    c.rect(106, 22, 115, 22, IRON_LIGHT)
    c.rect(107, 23, 114, 34, IRON)
    c.rect(107, 23, 114, 23, IRON_DARK)
    c.rect(108, 25, 113, 32, IRON_DARK)
    c.rect(109, 26, 112, 31, "#3a1d14")
    c.rect(109, 30, 112, 31, "#5a2e1a")
    c.dots([(109, 29), (110, 28), (111, 29), (112, 28), (110, 27), (111, 26)], "#f08a24")
    c.dots([(110, 29), (111, 28), (110, 30), (111, 30)], "#ffd27a")
    c.dots([(114, 28)], "#c9a06a")
    c.dots([(108, 33), (110, 33), (112, 33)], IRON_LIGHT)
    c.rect(107, 35, 107, 37, IRON); c.rect(114, 35, 114, 37, IRON)
    c.rect(105, 38, 115, 39, "#5b6068"); c.rect(105, 38, 115, 38, "#767b84")
    # a kettle on the stove
    c.rect(107, 19, 110, 21, "#9aa3b5"); c.rect(107, 19, 110, 19, "#c3cad3")
    c.dots([(108, 18), (109, 18)], IRON); c.dots([(111, 20), (111, 19)], "#9aa3b5")
    # the table
    c.rect(80, 30, 104, 30, BIRCH_LIGHT)
    c.rect(79, 31, 105, 31, BIRCH)
    c.rect(80, 32, 104, 32, BIRCH_DARK)
    c.rect(81, 33, 82, 38, BIRCH_DARK); c.rect(102, 33, 103, 38, BIRCH_DARK)
    c.rect(83, 35, 101, 35, BIRCH)
    # a candle and a mug of coffee
    c.rect(81, 26, 82, 29, "#fbf7ee"); c.dots([(81, 25)], "#2b2d36"); c.dots([(81, 24)], "#ffcf5a")
    c.rect(80, 29, 83, 29, "#9aa3b5")
    c.rect(85, 26, 88, 29, "#2f6db0"); c.rect(85, 26, 88, 26, "#5a3a28"); c.dots([(89, 27), (89, 28)], "#2f6db0")


WALLS = {"tinhouse_panel": ("Icelandic panelling", tinhouse_panel, TINHOUSE_BANDS)}
FLOORS = {"tinhouse_planks": ("Wide pine planks", tinhouse_planks, PLANK_BANDS)}
BEDS = {"tinhouse_birch": ("Birch bed", tinhouse_birch,
                           {"sleeper": [6, 19], "quilt": [5, 31, 30, 36], "hit": [2, 17, 32, 23]})}
DESKS = {"tinhouse_desk": ("Birch desk", tinhouse_desk, {})}
TABLES = {"tinhouse_stove": ("Table by the stove", tinhouse_stove,
                             {"seat": [82, 17], "food": [96, 22], "front": [79, 30, 105, 38],
                              "hit": [78, 18, 38, 22]})}
CLOCKS = {"tinhouse_panel": dict(shape="square", rim="#3d4f5f", face="#fbfaf5", ticks="#c8453b")}
