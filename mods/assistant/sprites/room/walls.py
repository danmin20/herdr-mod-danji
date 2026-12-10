"""The office's walls: the wall from the ceiling down to the skirting (rows 0-32), with what hangs on
it: the window over the bed (about x 2-33, y 2-20), something over the desk (about x 38-58, y 4-17),
and something over the table (about x 79-100, y 4-17; the table's own light hangs at about x 104-114).
Keep x 60-74 by y 2-16 clear: room.py draws the clock there on every wall (office.js draws its
hands). Each wall also gives `bands`: its plain rows, [first row, rows, color], which office.js runs
on past both sides of the picture, so a wall's pattern stays off its edge columns (x 0 and 115)."""
import math
from .base import WOOD_DARK, WOOD_LIGHT, GREEN, GREEN_DARK


def bands(c, rows):
    for y, h, color in rows:
        c.rect(0, y, 115, y + h - 1, color)


def blob(c, rows, color):
    """Paints rows given as {y: (x0, x1)}."""
    for y, (x0, x1) in rows.items():
        c.rect(x0, y, x1, y, color)


def clear_of_clock(x, y):
    return not (59 <= x <= 75 and 1 <= y <= 17)


def frame(c, x0, y0, x1, y1, color, shade=None):
    """A one-cell outline, its bottom and right side in shade (if given)."""
    c.rect(x0, y0, x1, y0, color); c.rect(x0, y0, x0, y1, color)
    c.rect(x0, y1, x1, y1, shade or color); c.rect(x1, y0, x1, y1, shade or color)


def drape(c, x0, x1, y0, y1, color, fold, tie=None, tie_y=None):
    """A curtain x0..x1 by y0..y1 with a fold line every other column (and a tie-back)."""
    c.rect(x0, y0, x1, y1, color)
    for x in range(x0 + 1, x1 + 1, 2):
        c.rect(x, y0, x, y1, fold)
    if tie:
        c.rect(x0, tie_y, x1, tie_y, tie)


# --- kapt: a modern Korean apartment -----------------------------------------------------------------

ALU, ALU_DARK, ALU_LIGHT = "#b7bec6", "#8f979f", "#dfe3e7"


def korean(c):
    """A modern Korean apartment: pale beige wallpaper with a faint print, a wide aluminium sliding
    balcony window with sheer curtains (apartment blocks outside), a wall-mounted air conditioner and a
    calendar over the desk, a framed family photo over the table."""
    bands(c, KOREAN_BANDS)
    for y in range(3, 30):
        for x in range(2, 114):
            if y % 5 == 4 and (x + 4 * ((y // 5) % 2)) % 8 == 2 and clear_of_clock(x, y):
                c.dots([(x, y)], "#e3d9c8")
    # the balcony window: aluminium frame, two sliding panes, sky and apartment blocks outside
    c.rect(2, 3, 33, 20, ALU)
    c.rect(2, 20, 33, 20, ALU_DARK)
    c.rect(4, 5, 31, 18, "#d3e9f5")
    c.rect(4, 5, 31, 8, "#c2e1f2")
    for x0, x1, top in ((5, 10, 9), (12, 15, 12), (21, 27, 8), (28, 31, 13)):
        c.rect(x0, top, x1, 18, "#eef0ee")
        c.rect(x0, top, x1, top, "#c9ced3")
        for wy in range(top + 2, 18, 2):
            for wx in range(x0 + 1, x1, 2):
                c.dots([(wx, wy)], "#b3c3d1")
    c.dots([(7, 6), (8, 6), (9, 6), (6, 7), (7, 7), (8, 7), (9, 7), (10, 7), (24, 6), (25, 6), (23, 7), (24, 7),
            (25, 7), (26, 7)], "#ffffff")
    c.rect(4, 17, 31, 18, "#a9cf9a"); c.dots([(6, 16), (7, 16), (14, 16), (18, 16), (19, 16), (29, 16)], "#a9cf9a")
    c.rect(17, 4, 18, 19, ALU); c.rect(18, 4, 18, 19, ALU_DARK)
    c.rect(3, 4, 32, 4, ALU_LIGHT)
    c.dots([(16, 11), (16, 12), (19, 11), (19, 12)], "#6f777f")
    # sheer curtains on a ceiling track, drawn aside
    c.rect(1, 2, 34, 2, "#d5d9dd")
    drape(c, 2, 7, 3, 21, "#f8f6f1", "#e9e5dc")
    drape(c, 28, 33, 3, 21, "#f8f6f1", "#e9e5dc")
    c.dots([(8, 4), (8, 5), (27, 4), (27, 5)], "#eef2f3")
    # a wall-mounted air conditioner with its little display
    c.rect(38, 4, 57, 9, "#fbfbf8")
    c.rect(38, 4, 57, 4, "#ffffff")
    c.rect(38, 4, 38, 9, "#e4e4df"); c.rect(57, 4, 57, 9, "#d6d6d0")
    c.rect(39, 8, 56, 8, "#d6d8dc")
    c.rect(39, 9, 56, 9, "#aeb3b9")
    for x in range(40, 56, 2):
        c.dots([(x, 8)], "#c3c7cc")
    c.rect(51, 6, 54, 6, "#bfe0f0"); c.dots([(52, 6)], "#4fa3d9")
    c.dots([(41, 6)], "#9fd39a")
    # a month calendar under it
    c.dots([(46, 11)], "#7a7f88")
    c.rect(42, 12, 50, 18, "#ffffff")
    c.rect(42, 12, 50, 13, "#e46a5e")
    c.dots([(44, 12), (48, 12)], "#ffffff")
    for y in (15, 17):
        for x in range(43, 50, 2):
            c.dots([(x, y)], "#b9bdc6")
    c.dots([(47, 17)], "#e46a5e")
    c.rect(42, 18, 50, 18, "#e6e6e2")
    # a family photo in a light wooden frame
    c.rect(80, 5, 97, 16, "#c9a27a")
    c.rect(80, 16, 97, 16, "#a88259"); c.rect(97, 5, 97, 16, "#a88259")
    c.rect(81, 6, 96, 15, "#fbf7ee")
    c.rect(82, 7, 95, 14, "#cfe6f2")
    c.rect(82, 12, 95, 14, "#bfdcae")
    SKIN, HAIR = "#f6d2b4", "#3a2f2b"
    for x, top, shirt in ((84, 8, "#5b7fc7"), (88, 9, "#f2a7b8"), (91, 10, "#f2c84b"), (93, 8, "#7fae97")):
        tall = 14 - top
        c.rect(x, top, x + 1, top, HAIR)
        c.rect(x, top + 1, x + 1, top + 2, SKIN)
        c.rect(x, top + 3, x + 1, 14, shirt)
        if tall > 5:
            c.dots([(x - 1, top + 4)], shirt)
    c.dots([(89, 9)], HAIR)


# moulding 0-1, wallpaper 2-30, baseboard 31-32
KOREAN_BANDS = [[0, 1, "#ddd4c4"], [1, 1, "#faf7f1"], [2, 29, "#efe8dc"], [31, 1, "#f7f3ec"], [32, 1, "#c4b296"]]


# --- apartment: a modern Japanese apartment -----------------------------------------------------------

TRIM, TRIM_DARK = "#e0c49a", "#c4a476"


def japanese(c):
    """A modern Japanese apartment: white walls with light wood trim, a sliding glass window onto a little
    balcony rail (a teru teru bozu hanging in it), linen curtains, a wooden shelf with a daruma and a
    maneki-neko, a wall calendar with Mt Fuji."""
    bands(c, JAPANESE_BANDS)
    # the window: wood casing, a silver sash, sky, the balcony rail
    c.rect(3, 3, 32, 20, TRIM)
    c.rect(3, 20, 32, 20, TRIM_DARK)
    c.rect(5, 4, 30, 18, "#a9adb2")
    c.rect(6, 5, 29, 17, "#cfe8f6")
    c.rect(6, 5, 29, 8, "#bfe1f4")
    c.dots([(9, 7), (10, 7), (11, 7), (10, 6), (22, 9), (23, 9), (24, 9), (23, 8), (25, 9)], "#ffffff")
    c.rect(6, 15, 29, 17, "#d9dde2")
    c.rect(6, 12, 29, 12, "#7c838c"); c.rect(6, 13, 29, 13, "#9aa1aa")
    for x in range(8, 29, 3):
        c.rect(x, 14, x, 17, "#9aa1aa")
    c.rect(17, 5, 18, 17, "#a9adb2"); c.rect(18, 5, 18, 17, "#8d9197")
    c.rect(5, 18, 30, 18, "#8d9197")
    c.dots([(16, 10), (19, 10)], "#6f747a")
    # a teru teru bozu hanging from the frame
    c.rect(12, 5, 12, 6, "#9aa1aa")
    c.rect(11, 7, 13, 8, "#ffffff"); c.dots([(11, 7), (13, 7)], "#e8eef2")
    c.dots([(11, 8), (13, 8)], "#2b2d36")
    c.rect(10, 9, 14, 10, "#ffffff"); c.dots([(10, 10), (14, 10)], "#e3e8ec")
    c.rect(11, 9, 13, 9, "#f2a7b8")
    # linen curtains on a wooden rod
    c.rect(2, 2, 33, 2, TRIM_DARK)
    c.dots([(1, 2), (34, 2)], "#a8875c")
    drape(c, 2, 6, 3, 21, "#e9dfcc", "#d8cbb3", "#b9a582", 15)
    drape(c, 29, 33, 3, 21, "#e9dfcc", "#d8cbb3", "#b9a582", 15)
    # a wooden shelf with a daruma, a maneki-neko and a little plant
    c.rect(39, 15, 57, 15, TRIM)
    c.rect(39, 16, 57, 16, TRIM_DARK)
    c.dots([(41, 17), (55, 17)], TRIM_DARK)
    blob(c, {9: (42, 44), 10: (41, 45), 11: (40, 46), 12: (40, 46), 13: (40, 46), 14: (41, 45)}, "#d9483b")
    c.rect(42, 10, 44, 12, "#fbefe0")
    c.dots([(42, 11), (44, 11)], "#2b2d36")
    c.rect(41, 13, 45, 13, "#e3b75a")
    c.dots([(45, 10), (46, 11)], "#ee7a6c")
    # maneki-neko: white, a raised paw, red collar and a gold bell
    CAT = "#fffdf8"
    c.dots([(48, 8), (52, 8)], CAT)
    c.rect(48, 9, 52, 11, CAT)
    c.dots([(49, 10), (51, 10)], "#2b2d36"); c.dots([(50, 11)], "#f2a7b8")
    c.rect(48, 12, 52, 12, "#d9483b"); c.dots([(50, 13)], "#e3b75a")
    c.rect(48, 13, 52, 14, CAT)
    c.rect(53, 9, 53, 12, CAT); c.dots([(53, 9)], "#f2a7b8")
    c.dots([(48, 14), (52, 14)], "#ece6da")
    c.rect(55, 13, 56, 14, "#c0703a")
    c.dots([(55, 12), (56, 11), (55, 10), (57, 12)], GREEN)
    c.dots([(56, 12)], GREEN_DARK)
    # a wall calendar: Mt Fuji over the dates
    c.dots([(87, 4)], "#7a7f88")
    c.rect(82, 5, 92, 17, "#ffffff")
    c.rect(82, 5, 92, 5, "#c9ced6")
    c.rect(83, 6, 91, 11, "#bfe1f4")
    blob(c, {8: (86, 88), 9: (85, 89), 10: (84, 90), 11: (83, 91)}, "#5b7fc7")
    c.rect(87, 7, 87, 7, "#ffffff"); blob(c, {8: (86, 88), 9: (86, 86)}, "#ffffff"); c.dots([(88, 9)], "#ffffff")
    c.dots([(90, 7)], "#e5484d")
    for y in (13, 15):
        for x in range(83, 92, 2):
            c.dots([(x, y)], "#b9bdc6")
    c.dots([(83, 13), (83, 15)], "#e5484d")
    c.dots([(91, 13), (91, 15)], "#5b7fc7")
    c.rect(82, 17, 92, 17, "#e6e6e2")


# trim 0-1, white wall 2-30, baseboard 31-32
JAPANESE_BANDS = [[0, 1, TRIM_DARK], [1, 1, TRIM], [2, 29, "#f7f5f0"], [31, 1, TRIM], [32, 1, "#b8966a"]]


# --- minka: an old Japanese house ---------------------------------------------------------------------

BEAM, BEAM_LIGHT, PLASTER, PAPER = "#3f2c20", "#5d4130", "#d8c49f", "#f7f0dc"


def shoji(c):
    """An old Japanese house: dark posts and beams, earthen walls, a shoji window with a fine lattice, a
    shelf with kokeshi dolls, and a tokonoma alcove with a hanging scroll and an ikebana."""
    bands(c, SHOJI_BANDS)
    for y in range(4, 30):
        for x in range(2, 114):
            if (x * 7 + y * 13) % 23 == 0 and clear_of_clock(x, y):
                c.dots([(x, y)], "#cdb791")
    for x in (35, 102):
        c.rect(x, 2, x + 1, 31, BEAM); c.rect(x, 2, x, 31, BEAM_LIGHT)
    # the shoji: a dark frame, two panels of paper in a fine lattice
    c.rect(3, 3, 32, 20, BEAM)
    c.rect(4, 4, 31, 19, PAPER)
    c.rect(4, 16, 31, 19, "#f6e5bf")
    for x in (7, 10, 13, 22, 25, 28):
        c.rect(x, 4, x, 19, "#b08a62")
    for y in (6, 8, 10, 12, 14, 16, 18):
        c.rect(4, y, 31, y, "#b08a62")
    c.rect(16, 4, 19, 19, BEAM); c.rect(17, 4, 18, 19, BEAM_LIGHT)
    c.rect(2, 20, 33, 20, BEAM)
    c.rect(2, 21, 33, 21, BEAM_LIGHT)
    # a little shelf with two kokeshi and a tea bowl
    c.rect(40, 15, 56, 15, WOOD_LIGHT); c.rect(40, 16, 56, 16, WOOD_DARK)
    c.dots([(42, 17), (54, 17)], WOOD_DARK)
    for x0, top, robe in ((42, 8, "#d9483b"), (46, 10, "#5b7fc7")):
        c.rect(x0, top, x0 + 2, top, "#2b2d36")
        c.rect(x0, top + 1, x0 + 2, top + 2, "#fbefe0"); c.dots([(x0 - 1, top + 1)], "#2b2d36")
        c.dots([(x0 + 3, top + 1)], "#2b2d36")
        c.rect(x0, top + 3, x0 + 2, 14, "#f2e2c2")
        c.rect(x0, top + 4, x0 + 2, 14, robe)
        c.dots([(x0 + 1, top + 5), (x0, top + 7)], "#f2c84b")
    c.rect(50, 13, 54, 14, "#6f8f7a"); c.rect(51, 14, 53, 14, "#557a5f"); c.rect(50, 13, 54, 13, "#9cbfa6")
    # the tokonoma: a recess under a lintel, a hanging scroll and an ikebana on the lacquered floorboard
    c.rect(79, 3, 101, 28, "#c9b48c")
    c.rect(79, 3, 101, 4, BEAM); c.rect(79, 5, 101, 5, BEAM_LIGHT)
    c.rect(78, 3, 78, 29, BEAM_LIGHT)
    c.rect(80, 6, 81, 26, "#bba57d")
    c.rect(78, 27, 101, 28, "#2a1f1a"); c.rect(79, 27, 101, 27, "#4a3a30")
    c.rect(78, 29, 101, 29, BEAM)
    c.dots([(88, 6)], "#2b2d36")
    c.rect(85, 7, 91, 7, BEAM)
    c.rect(85, 8, 91, 21, "#41557a")
    c.rect(86, 9, 90, 20, "#f4ecd8")
    c.rect(86, 13, 90, 13, "#efe3c8")
    c.dots([(89, 10)], "#e5484d")
    blob(c, {16: (88, 88), 17: (87, 89), 18: (86, 90)}, "#9a958d")
    c.dots([(87, 18), (89, 17)], "#6f6a63")
    c.rect(84, 22, 92, 22, BEAM)
    c.dots([(84, 22), (92, 22)], "#2b2d36")
    # ikebana: low plum sprigs in a shallow dark basin (kept low: the seated secretary covers it)
    c.rect(92, 25, 99, 26, "#2f3a44"); c.rect(92, 25, 99, 25, "#4d5d6b"); c.rect(93, 26, 98, 26, "#26303a")
    c.dots([(95, 24), (95, 23), (94, 22), (93, 21), (96, 23), (97, 22), (98, 21), (96, 24)], "#5a3f2d")
    c.dots([(93, 20), (92, 21), (94, 21), (97, 21), (98, 20), (99, 21), (95, 22)], "#f4a7b9")
    c.dots([(93, 21), (98, 21)], "#e5484d")
    c.dots([(93, 24), (94, 24), (98, 24), (99, 24)], GREEN)


# beam 0-1, lintel 2, earthen wall 3-30 (rail 21), skirting 31-32
SHOJI_BANDS = [[0, 2, BEAM], [2, 1, BEAM_LIGHT], [3, 18, PLASTER], [21, 1, BEAM_LIGHT], [22, 9, "#d0bb93"],
               [31, 1, BEAM_LIGHT], [32, 1, BEAM]]


# --- brownstone: an American home ---------------------------------------------------------------------

def american(c):
    """An American home: cream wallpaper with little flowers over white wainscoting, a double-hung window
    with green shutters and a gingham valance, framed family photos over the desk, a pennant and a
    round frame over the table."""
    bands(c, AMERICAN_BANDS)
    for y in range(3, 19):
        for x in range(3, 113):
            if y % 5 == 4 and (x + 5 * ((y // 5) % 2)) % 10 == 3 and clear_of_clock(x, y):
                c.dots([(x, y)], "#d98a7a")
                c.dots([(x - 1, y + 1), (x + 1, y + 1)], "#a9bd92")
    for x0 in range(3, 108, 14):
        frame(c, x0, 23, x0 + 10, 29, "#ffffff", "#e2dccf")
    # the double-hung window: white frame, sky and a tree, two sashes
    c.rect(7, 3, 28, 19, "#ffffff")
    c.rect(8, 5, 27, 17, "#cfe8f6")
    c.rect(8, 5, 27, 8, "#bfe1f4")
    blob(c, {9: (20, 24), 10: (19, 26), 11: (18, 27), 12: (18, 27), 13: (19, 27), 14: (20, 26)}, "#7fb26a")
    c.dots([(21, 10), (23, 11), (20, 12), (25, 12), (22, 13)], "#5c9a5a")
    c.rect(22, 15, 23, 17, "#8a5a3a")
    c.rect(8, 15, 27, 17, "#b8dca2")
    c.dots([(10, 7), (11, 7), (12, 7), (11, 6), (13, 7)], "#ffffff")
    c.rect(8, 11, 27, 11, "#ffffff"); c.rect(8, 10, 27, 10, "#e6e1d6")
    for x in (14, 21):
        c.rect(x, 5, x, 17, "#ffffff")
    c.rect(6, 18, 29, 19, "#ffffff"); c.rect(6, 19, 29, 19, "#e2dccf")
    # gingham valance
    for x in range(7, 29):
        for y in (3, 4):
            c.dots([(x, y)], "#d9483b" if (x + y) % 2 == 0 else "#fbefe8")
    c.dots([(x, 5) for x in range(8, 28, 3)], "#d9483b")
    # shutters
    for x0 in (2, 29):
        c.rect(x0, 3, x0 + 4, 19, "#4f7a63")
        frame(c, x0, 3, x0 + 4, 19, "#3f6551")
        for y in range(5, 18, 2):
            c.rect(x0 + 1, y, x0 + 3, y, "#3f6551")
    # framed family photos
    c.rect(39, 6, 46, 14, "#8a5a3a"); c.rect(40, 7, 45, 13, "#f6efe0")
    c.rect(41, 8, 44, 12, "#cfe6f2"); c.rect(41, 11, 44, 12, "#5b7fc7")
    c.rect(42, 9, 43, 10, "#f6d2b4"); c.rect(42, 8, 43, 8, "#c98b4a")
    c.rect(48, 5, 57, 11, "#2b2d36"); c.rect(49, 6, 56, 10, "#f7c9b0")
    for x, col in ((50, "#d9483b"), (53, "#5c9a5a"), (55, "#f2c84b")):
        c.dots([(x, 7)], "#3a2f2b"); c.dots([(x, 8)], "#f6d2b4"); c.rect(x, 9, x, 10, col)
    c.rect(49, 13, 55, 18, "#d9b45a"); c.rect(50, 14, 54, 17, "#fbf7ee")
    c.rect(51, 15, 53, 16, "#e9a99b"); c.dots([(52, 15)], "#f2c84b")
    # a pennant and a round frame
    c.rect(80, 4, 80, 12, "#8a5a3a")
    blob(c, {5: (81, 94), 6: (81, 92), 7: (81, 90), 8: (81, 88), 9: (81, 86), 10: (81, 84), 11: (81, 82)},
         "#c8453b")
    c.rect(81, 5, 82, 11, "#fbf7ee")
    c.dots([(86, 6), (85, 7), (86, 7), (87, 7), (86, 8), (85, 8), (87, 8)], "#fbf7ee")
    c.dots([(85, 6), (87, 6)], "#c8453b")
    c.rect(89, 7, 92, 7, "#f2c84b")
    for y in range(7, 17):
        for x in range(95, 106):
            d = math.hypot(x - 100, y - 11.5)
            if d <= 4.2:
                c.g[y][x] = "#8a5a3a" if d > 3.2 else ("#bfe3f5" if y < 12 else "#7fb26a")
    c.dots([(99, 10), (100, 10), (99, 11), (100, 11)], "#f6d2b4")
    c.dots([(100, 6)], "#5f6e84")


# crown 0-1, wallpaper 2-19, chair rail 20-21, wainscot 22-30, baseboard 31-32
AMERICAN_BANDS = [[0, 1, "#ffffff"], [1, 1, "#d9ccb2"], [2, 18, "#f0e5cc"], [20, 1, "#ffffff"], [21, 1, "#d6cfc1"],
                  [22, 9, "#f8f5ee"], [31, 1, "#ffffff"], [32, 1, "#c8bfae"]]


# --- terrace: a European home -------------------------------------------------------------------------

GILT, GILT_DARK, GILT_LIGHT = "#d4a94e", "#a8812f", "#f2d488"
PANEL, PANEL_HI, PANEL_LO = "#cfe0dc", "#eef4f1", "#b2c7c1"


def european(c):
    """A European home: pale duck-egg walls with moulded panels, a tall French window with long rose
    drapes on a gilt rod, a gilded oval mirror over the desk and a portrait in a gilt frame."""
    bands(c, EUROPEAN_BANDS)
    for x0, x1 in ((38, 57), (78, 101)):
        frame(c, x0, 5, x1, 18, PANEL_LO, PANEL_HI)
    for x0 in range(4, 106, 13):
        frame(c, x0, 23, x0 + 9, 29, PANEL_LO, PANEL_HI)
    # the French window: white casements with many panes, sky and rooftops
    c.rect(7, 3, 28, 24, "#f7f6f1")
    c.rect(9, 5, 26, 22, "#d8ebf3")
    c.rect(9, 5, 26, 9, "#c7e3f0")
    c.rect(9, 18, 26, 22, "#a9b6c6")
    c.rect(10, 16, 14, 17, "#a9b6c6"); c.rect(20, 15, 25, 17, "#a9b6c6")
    c.dots([(12, 15), (22, 14), (23, 14)], "#c8705a")
    c.dots([(11, 19), (14, 19), (21, 19), (24, 19), (11, 21), (21, 21)], "#f3e2a0")
    c.dots([(12, 7), (13, 7), (14, 7), (13, 6)], "#ffffff")
    for y in (10, 15, 20):
        c.rect(9, y, 26, y, "#f7f6f1")
    for x in (12, 23):
        c.rect(x, 5, x, 22, "#f7f6f1")
    c.rect(17, 4, 18, 23, "#f7f6f1"); c.rect(18, 4, 18, 23, "#e2e0d8")
    c.dots([(16, 13), (19, 13)], GILT)
    # long drapes on a gilt rod with finials
    c.rect(1, 2, 34, 2, GILT)
    c.dots([(0, 2), (35, 2)], GILT_DARK)
    c.rect(3, 3, 32, 4, "#c9878f")
    for x in range(3, 33, 3):
        c.dots([(x + 1, 5)], "#c9878f")
    drape(c, 1, 6, 3, 32, "#dca4aa", "#c8878f", GILT, 18)
    drape(c, 29, 34, 3, 32, "#dca4aa", "#c8878f", GILT, 18)
    c.rect(7, 18, 7, 18, GILT); c.rect(28, 18, 28, 18, GILT)
    # a gilded oval mirror
    for y in range(4, 17):
        for x in range(41, 55):
            d = ((x - 47.5) / 6.4) ** 2 + ((y - 10.5) / 6.0) ** 2
            if d <= 1:
                c.g[y][x] = GILT if d > 0.6 else "#e3eef0"
                if d > 0.6 and (x > 49 and y > 11):
                    c.g[y][x] = GILT_DARK
    c.dots([(47, 3), (48, 3), (46, 4), (49, 4)], GILT)
    c.dots([(47, 17), (48, 17)], GILT_DARK)
    c.dots([(45, 8), (46, 7), (45, 9)], "#ffffff")
    c.dots([(50, 12), (51, 11)], "#f7fbfb")
    # a portrait in a gilt frame
    c.rect(82, 6, 97, 18, GILT)
    c.rect(82, 18, 97, 18, GILT_DARK); c.rect(97, 6, 97, 18, GILT_DARK)
    c.dots([(82, 6), (97, 6), (82, 18), (97, 18)], GILT_LIGHT)
    c.rect(84, 8, 95, 16, "#3f4f3e")
    c.rect(84, 8, 95, 9, "#4b5c48")
    blob(c, {9: (88, 91), 10: (87, 92), 11: (87, 92), 12: (87, 88), 13: (87, 87)}, "#5a3a28")
    c.rect(89, 11, 91, 13, "#f3d6bf"); c.dots([(89, 12), (91, 12)], "#e9a99b")
    blob(c, {13: (92, 92), 14: (87, 93), 15: (86, 94), 16: (85, 95)}, "#5b7fc7")
    c.rect(89, 14, 91, 14, "#f3d6bf")
    c.dots([(90, 15)], "#fbf7ee")


# cornice 0-2, panelled wall 3-19, dado rail 20-21, dado 22-30, skirting 31-32
EUROPEAN_BANDS = [[0, 1, "#f2f5f1"], [1, 1, "#dde8e4"], [2, 1, "#aec4be"], [3, 17, PANEL], [20, 1, "#f2f5f1"],
                  [21, 1, "#b3c8c2"], [22, 9, "#c3d6d1"], [31, 1, "#f2f5f1"], [32, 1, "#9fb6b0"]]


# --- hotel: a Las Vegas hotel room --------------------------------------------------------------------

DAMASK, DAMASK_HI, DAMASK_LO, GOLD, GOLD_DARK = "#7a1f2b", "#8e2d39", "#5c1621", "#d4a94e", "#a87d2e"


def hotel(c):
    """A Las Vegas hotel room: deep red damask under a gold picture rail, a big window with heavy gold
    drapes over the night city and its neon, a gold-framed art deco piece over the desk and a framed
    ace of hearts on casino felt over the table."""
    bands(c, HOTEL_BANDS)
    MOTIF = [".X.", "XXX", ".X.", "X.X"]
    for gy in range(5, 18, 6):
        for gx in range(4, 110, 8):
            ox = gx + (4 if (gy // 6) % 2 else 0)
            for j, row in enumerate(MOTIF):
                for i, ch in enumerate(row):
                    if ch == "X" and clear_of_clock(ox + i, gy + j) and 2 <= ox + i <= 113:
                        c.dots([(ox + i, gy + j)], DAMASK_HI)
    for x in range(10, 110, 12):
        c.rect(x, 24, x, 29, "#511320")
    # the window: the city at night, neon
    c.rect(5, 5, 30, 21, "#2a2236")
    c.rect(6, 6, 29, 20, "#161b3f")
    c.rect(6, 13, 29, 20, "#241f4f")
    c.dots([(9, 8), (15, 7), (24, 7), (27, 9), (13, 9)], "#ffffff")
    for x0, x1, top, col in ((6, 9, 12, "#2d3266"), (10, 13, 9, "#363b78"), (14, 16, 14, "#2d3266"),
                             (17, 21, 8, "#3b3f80"), (22, 25, 11, "#2d3266"), (26, 29, 13, "#363b78")):
        c.rect(x0, top, x1, 20, col)
        for wy in range(top + 2, 20, 2):
            for wx in range(x0 + 1, x1, 2):
                if (wx * 3 + wy) % 4 != 0:
                    c.dots([(wx, wy)], "#ffd66b")
    c.rect(19, 6, 19, 7, "#f2d488"); c.dots([(19, 5)], "#fff4c2")
    c.rect(11, 9, 12, 14, "#ff5fae"); c.dots([(11, 9), (12, 12)], "#ffc0de")
    c.rect(22, 11, 26, 11, "#5fe8ff"); c.rect(22, 13, 26, 13, "#5fe8ff"); c.dots([(22, 12), (26, 12)], "#5fe8ff")
    c.dots([(15, 12), (16, 13), (15, 14)], "#f2d488")
    c.rect(6, 20, 29, 20, "#120f24")
    # heavy gold drapes with a valance and tassels
    c.rect(1, 3, 34, 3, GOLD_DARK)
    drape(c, 1, 7, 4, 32, "#c99a3e", "#a87d2e", "#f2d488", 18)
    drape(c, 28, 34, 4, 32, "#c99a3e", "#a87d2e", "#f2d488", 18)
    c.rect(1, 4, 34, 5, "#b8893a")
    c.rect(1, 4, 34, 4, "#d9b25e")
    for x in range(3, 34, 4):
        c.dots([(x, 6)], "#f2d488")
    # a gold-framed art deco print: a gold sun setting over a dark sea
    c.rect(40, 6, 57, 18, GOLD)
    c.rect(40, 18, 57, 18, GOLD_DARK); c.rect(57, 6, 57, 18, GOLD_DARK)
    c.rect(42, 8, 55, 16, "#1d2a3a")
    c.rect(42, 8, 55, 12, "#2b2440")
    for y in range(8, 13):
        for x in range(42, 56):
            if math.hypot(x - 48.5, y - 13) <= 4.2:
                c.g[y][x] = GOLD
    c.dots([(43, 9), (54, 8), (52, 9)], "#f2d488")
    c.rect(42, 13, 55, 13, GOLD_DARK)
    c.rect(45, 14, 52, 14, GOLD_DARK); c.rect(47, 16, 50, 16, GOLD_DARK)
    # an ace of hearts on green felt, in a gold frame
    c.rect(81, 6, 94, 19, GOLD)
    c.rect(81, 19, 94, 19, GOLD_DARK); c.rect(94, 6, 94, 19, GOLD_DARK)
    c.rect(83, 8, 92, 17, "#1f5a3f")
    c.rect(84, 9, 90, 16, "#fbf7ee")
    HEART = ["XX.XX", "XXXXX", ".XXX.", "..X.."]
    c.dots([(85 + i, 11 + j) for j, row in enumerate(HEART) for i, ch in enumerate(row) if ch == "X"], "#c8453b")


# ceiling 0-1, gold picture rail 2, damask 3-20, gold rail 21, lower panels 22-30, skirting 31-32
HOTEL_BANDS = [[0, 2, "#3a0d14"], [2, 1, GOLD], [3, 1, DAMASK_LO], [4, 17, DAMASK], [21, 1, GOLD], [22, 1, GOLD_DARK],
               [23, 8, "#641a26"], [31, 1, "#3a1d14"], [32, 1, "#24110c"]]


# --- hanok: a Korean traditional house ----------------------------------------------------------------

HANOK_WOOD, HANOK_WOOD_LIGHT, HANJI = "#4a3022", "#6b4630", "#f3ecdc"


def hanok(c):
    """A Korean hanok room: white hanji walls between dark wood posts under a beam, a changho window of
    hanji over a ttisal lattice (thin bars in bands), a wall shelf with a moon jar and a brush holder,
    and a byeongpung folding screen painted with a plum branch behind the table."""
    bands(c, HANOK_BANDS)
    for y in range(4, 30):
        for x in range(2, 114):
            if (x * 5 + y * 11) % 29 == 0 and clear_of_clock(x, y):
                c.dots([(x, y)], "#e4d9c2")
    for x in (35, 102):
        c.rect(x, 2, x + 1, 31, HANOK_WOOD); c.rect(x, 2, x, 31, HANOK_WOOD_LIGHT)
    # the changho: a dark frame, two leaves of warm hanji over a ttisal lattice
    c.rect(3, 3, 32, 20, HANOK_WOOD)
    c.rect(4, 4, 31, 19, "#fbf3dc")
    c.rect(4, 14, 31, 19, "#f8e8c2")
    BAR = "#b8946c"
    for x in (7, 10, 13, 22, 25, 28):
        c.rect(x, 4, x, 19, BAR)
    for y in (5, 6, 11, 12, 17, 18):
        c.rect(4, y, 31, y, BAR)
    c.rect(16, 4, 19, 19, HANOK_WOOD); c.rect(17, 4, 18, 19, HANOK_WOOD_LIGHT)
    c.dots([(14, 12), (21, 12)], "#d9b45a")          # the leaves' brass pulls
    c.rect(2, 20, 33, 20, HANOK_WOOD)
    c.rect(2, 21, 33, 21, HANOK_WOOD_LIGHT)
    # a wall shelf with a moon jar and a brush holder
    c.rect(39, 15, 57, 15, WOOD_LIGHT); c.rect(39, 16, 57, 16, WOOD_DARK)
    c.dots([(41, 17), (55, 17)], WOOD_DARK)
    JAR, JAR_SHADE, JAR_HI = "#f7f3ea", "#dcd6c8", "#ffffff"
    blob(c, {4: (44, 47), 5: (42, 49), 6: (41, 50), 7: (40, 51), 8: (40, 51), 9: (40, 51), 10: (40, 51),
             11: (41, 50), 12: (41, 50), 13: (42, 49), 14: (43, 48)}, JAR)
    c.rect(44, 3, 47, 3, JAR_SHADE)
    blob(c, {7: (50, 51), 8: (50, 51), 9: (51, 51), 10: (50, 51), 11: (49, 50), 12: (48, 50), 13: (47, 49),
             14: (45, 48)}, JAR_SHADE)
    c.dots([(42, 7), (42, 8), (43, 6)], JAR_HI)
    c.rect(53, 9, 56, 14, "#6f8f7a"); c.rect(53, 9, 56, 9, "#9cbfa6"); c.rect(56, 10, 56, 14, "#557a5f")
    for x, top in ((54, 5), (55, 6)):
        c.rect(x, top, x, 8, "#a07a4a")
        c.dots([(x, top - 1)], "#2b2d36")
    # the byeongpung: four panels in a dark frame with blue silk borders, a plum branch across them
    c.rect(78, 6, 100, 31, "#3a2a22")
    c.rect(79, 7, 99, 30, "#3d5a8a")
    for x0 in (80, 85, 90, 95):
        c.rect(x0, 8, x0 + 3, 28, "#efe4c8")
    for x in (84, 89, 94):
        c.rect(x, 7, x, 30, "#3a2a22")
    BR = "#4a3a30"
    for x, y in ((80, 22), (81, 21), (82, 20), (83, 19), (85, 18), (86, 17), (87, 16), (88, 15), (90, 14),
                 (91, 13), (92, 12), (93, 12), (95, 11), (96, 10), (97, 9), (86, 19), (87, 20), (91, 11),
                 (92, 10), (93, 15), (95, 16)):
        c.dots([(x, y)], BR)
    for x, y in ((82, 19), (86, 16), (88, 14), (91, 12), (93, 11), (96, 9), (87, 19), (92, 9), (95, 15),
                 (97, 11), (81, 20), (88, 21)):
        c.dots([(x, y)], "#e86f8a")
    for x, y in ((83, 18), (90, 13), (97, 8), (93, 14)):
        c.dots([(x, y)], "#fbe9ee")
    c.dots([(98, 25), (98, 26)], "#2b2d36")
    c.dots([(98, 27)], "#c8453b")


# beam 0-1, lintel 2, hanji wall 3-30, skirting 31-32
HANOK_BANDS = [[0, 2, HANOK_WOOD], [2, 1, HANOK_WOOD_LIGHT], [3, 28, HANJI], [31, 1, HANOK_WOOD_LIGHT],
               [32, 1, HANOK_WOOD]]


# key -> (title, draw, bands).
VARIANTS = {
    "korean": ("Korean apartment", korean, KOREAN_BANDS),
    "japanese": ("Japanese apartment", japanese, JAPANESE_BANDS),
    "shoji": ("Shoji room", shoji, SHOJI_BANDS),
    "american": ("American home", american, AMERICAN_BANDS),
    "european": ("European salon", european, EUROPEAN_BANDS),
    "hotel": ("Hotel suite", hotel, HOTEL_BANDS),
    "hanok": ("Hanok room", hanok, HANOK_BANDS),
}
