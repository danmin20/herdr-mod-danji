"""Jeju: a stone house (dol-jip) room. Black basalt below, lime plaster above, a window set deep in the
stone onto a batdam, a tangerine orchard and Hallasan; a dolhareubang and a heobeok water jar on a
shelf, a haenyeo's tewak float, net and goggles on pegs; a weathered maru floor; a yo on a pyeongsang
platform under a galot (persimmon-dyed) quilt; a plank desk on tangerine crates; a low table with
dombe pork and a glass fishing-float lamp."""
from .base import WOOD, WOOD_DARK, WOOD_LIGHT, GREEN, GREEN_DARK
from .walls import bands, blob, frame, clear_of_clock

KEY = "jeju"

BASALT, BASALT_D, BASALT_L, PORE = "#4a4a50", "#333338", "#66666e", "#2a2a2f"
PLASTER, PLASTER_D = "#eee6d4", "#ddd2bb"
RAFTER, RAFTER_L = "#5a4030", "#7a5a42"
TANG, TANG_D, TANG_L = "#f39a2b", "#d27a17", "#ffc06a"
GALOT, GALOT_D, GALOT_L = "#b8693a", "#934f2a", "#d08a58"


def _stones(c, x0, y0, x1, y1, seed=0):
    """Rough basalt stones laid in courses: dark joints, a lit top edge, pores."""
    c.rect(x0, y0, x1, y1, BASALT)
    y = y0
    row = 0
    while y <= y1:
        h = 3 if (row + seed) % 2 == 0 else 2
        c.rect(x0, y + h, x1, y + h, BASALT_D) if y + h <= y1 else None
        x = x0 + ((row * 5 + seed * 3) % 7)
        while x <= x1:
            c.rect(x, y, x, min(y + h - 1, y1), BASALT_D)
            w = 5 + ((x * 3 + row * 7 + seed) % 5)
            c.rect(x + 1, y, min(x + w - 2, x1), y, BASALT_L)
            for px in range(x + 2, min(x + w, x1 + 1), 3):
                py = y + 1 + ((px + row) % max(1, h - 1))
                if py <= y1:
                    c.dots([(px, py)], PORE)
            x += w
        y += h + 1
        row += 1


def jeju_stone(c):
    """A Jeju stone house: dark rafters, lime-plastered walls over a black basalt dado, a window set in
    the stone onto a batdam, a tangerine orchard and Hallasan; a shelf with a dolhareubang and a
    heobeok jar; a haenyeo's orange tewak in its net, and her goggles, on pegs."""
    bands(c, JEJU_BANDS)
    # the basalt dado (its stones stay off the edge columns)
    _stones(c, 1, 22, 114, 30, 1)
    c.rect(1, 22, 114, 22, BASALT_L)
    # rough plaster: faint trowel marks
    for y in range(4, 21):
        for x in range(2, 114):
            if (x * 7 + y * 5) % 31 == 0 and clear_of_clock(x, y):
                c.rect(x, y, min(x + 2, 113), y, PLASTER_D)
    # rafter ends along the top
    for x in range(6, 112, 12):
        c.rect(x, 2, x + 2, 3, RAFTER); c.rect(x, 2, x + 2, 2, RAFTER_L)
    # the window, deep in a basalt surround
    _stones(c, 1, 2, 34, 21, 0)
    c.rect(4, 4, 31, 19, WOOD_DARK)
    c.rect(5, 5, 30, 18, "#bfe3f3")
    c.rect(5, 5, 30, 7, "#a9d8ef")
    c.dots([(8, 6), (9, 6), (10, 6), (9, 5), (25, 7), (26, 7), (27, 7), (26, 6)], "#ffffff")
    # Hallasan: a long gentle cone, snow on its crater rim
    blob(c, {8: (14, 21), 9: (11, 24), 10: (8, 27), 11: (5, 30), 12: (5, 30)}, "#7f93a8")
    blob(c, {8: (14, 21), 9: (13, 15)}, "#ffffff")
    c.dots([(20, 9), (17, 8)], "#e6eef4")
    c.dots([(9, 10), (12, 9), (26, 10)], "#6b7f95")
    # green fields, then the orchard
    c.rect(5, 13, 30, 13, "#9cc47a")
    c.rect(5, 14, 30, 16, "#3f6e3a")
    for x0 in (5, 10, 15, 20, 25):
        blob(c, {13: (x0 + 1, x0 + 3), 14: (x0, x0 + 4), 15: (x0, x0 + 4)}, "#4f8a45")
        c.dots([(x0 + 1, 14), (x0 + 3, 15), (x0 + 2, 13)], TANG)
        c.dots([(x0 + 4, 14)], TANG_L)
    # the batdam: a black stone wall with gaps of light, across the bottom
    c.rect(5, 16, 30, 18, BASALT)
    for x in range(5, 31):
        if x % 3 == 0:
            c.dots([(x, 16)], BASALT_L)
        if x % 4 == 1:
            c.dots([(x, 17)], "#8fa06a")
        if x % 5 == 2:
            c.dots([(x, 18)], PORE)
    c.dots([(x, 15) for x in (7, 12, 18, 23, 28)], BASALT)
    # wooden mullion and the sill
    c.rect(17, 5, 18, 18, WOOD_DARK); c.rect(17, 5, 17, 18, WOOD)
    c.rect(4, 19, 31, 19, WOOD_LIGHT)
    c.rect(3, 20, 32, 20, WOOD); c.rect(3, 21, 32, 21, WOOD_DARK)
    c.dots([(15, 11), (20, 11)], "#3a2a20")
    # a plank shelf with a dolhareubang and a heobeok water jar
    c.rect(38, 15, 58, 15, WOOD_LIGHT); c.rect(38, 16, 58, 16, WOOD_DARK)
    c.dots([(40, 17), (56, 17)], WOOD_DARK)
    STONE, STONE_D, STONE_L = "#6e6e72", "#505055", "#8b8b90"
    # dolhareubang: brimmed hat, big eyes, broad nose, hands on the belly
    blob(c, {3: (42, 45), 4: (41, 46), 5: (40, 47)}, STONE_D)
    c.rect(42, 3, 45, 3, STONE)
    blob(c, {6: (41, 46), 7: (41, 46), 8: (41, 46), 9: (41, 46), 10: (40, 47), 11: (40, 47), 12: (40, 47),
             13: (40, 47), 14: (40, 47)}, STONE)
    c.dots([(42, 7), (45, 7)], "#2b2d36"); c.dots([(41, 7), (46, 7)], STONE_L)
    c.rect(43, 8, 44, 9, STONE_L)
    c.rect(42, 10, 45, 10, STONE_D)
    c.rect(41, 12, 46, 12, STONE_D); c.rect(42, 11, 42, 12, STONE_D); c.rect(45, 13, 45, 13, STONE_D)
    c.dots([(43, 13), (44, 6), (46, 11), (41, 14)], "#3d3d42")
    c.rect(47, 10, 47, 14, STONE_D)
    # heobeok: an onggi water jar with a narrow neck, carried on the back in a basket
    ONG, ONG_D, ONG_L = "#7a4a2e", "#5a3420", "#9a6644"
    c.rect(52, 6, 54, 6, ONG_D)
    c.rect(52, 7, 54, 8, ONG)
    blob(c, {9: (51, 55), 10: (50, 56), 11: (49, 57), 12: (49, 57), 13: (50, 56), 14: (51, 55)}, ONG)
    c.dots([(50, 11), (51, 10), (50, 12)], ONG_L)
    c.rect(56, 11, 57, 13, ONG_D)
    c.rect(49, 13, 57, 13, "#8a5a3a")
    # haenyeo gear on pegs: a tewak (orange float) over its mangsari net, and her goggles
    c.dots([(86, 4), (96, 4)], WOOD_DARK)
    c.rect(86, 5, 86, 6, "#c9b48c")
    blob(c, {7: (84, 88), 8: (83, 89), 9: (82, 90), 10: (82, 90), 11: (82, 90), 12: (83, 89), 13: (84, 88)}, TANG)
    c.dots([(83, 9), (84, 8), (83, 10)], TANG_L)
    c.dots([(89, 11), (88, 12), (87, 13)], TANG_D)
    c.rect(82, 10, 90, 10, "#ffffff")
    NET = "#8a7a5e"
    for y in range(14, 20):
        a, b = 83 + (y - 14) // 3, 89 - (y - 14) // 3
        for x in range(a, b + 1):
            if (x + y) % 2 == 0:
                c.dots([(x, y)], NET)
    c.rect(84, 20, 88, 20, NET)
    # goggles (the old round haenyeo "nun") on a strap
    c.rect(96, 5, 96, 7, "#3a3a40")
    c.rect(92, 8, 100, 8, "#3a3a40")
    for x0 in (92, 97):
        frame(c, x0, 9, x0 + 3, 12, "#3a3a40")
        c.rect(x0 + 1, 10, x0 + 2, 11, "#bfe3f3")
        c.dots([(x0 + 1, 10)], "#ffffff")
    c.rect(95, 10, 96, 10, "#3a3a40")


# rafters 0-1, plate 2, plaster 3-20, a stone ledge 21, basalt 22-30, skirting 31-32
JEJU_BANDS = [[0, 2, RAFTER], [2, 1, RAFTER_L], [3, 18, PLASTER], [21, 1, PLASTER_D], [22, 9, BASALT],
              [31, 1, BASALT_D], [32, 1, PORE]]


def jeju_maru(c):
    """A weathered pine maru: wide grey-brown boards laid lengthwise, dark seams, knots and worn grain."""
    bands(c, JEJU_MARU_BANDS)
    SEAM, GRAIN, KNOT = "#6a5442", "#8f7660", "#5e4636"
    for x, y0, y1 in ((26, 33, 35), (74, 33, 35), (10, 37, 38), (52, 37, 38), (98, 37, 38)):
        c.rect(x, y0, x, y1, SEAM)
    for x0, y, n in ((4, 34, 9), (34, 34, 14), (84, 34, 10), (18, 37, 12), (60, 37, 15), (104, 38, 7),
                     (40, 39, 8), (80, 39, 9)):
        c.rect(x0, y, x0 + n, y, GRAIN)
    c.dots([(46, 34), (90, 37), (16, 38), (66, 39)], KNOT)


JEJU_MARU_BANDS = [[33, 7, "#a48a72"], [33, 1, "#7a624e"], [36, 1, "#6a5442"], [39, 1, "#958068"]]


def jeju_pyeongsang(c):
    """A yo laid on a low wooden pyeongsang: a mattress, a buckwheat pillow with bojagi patch ends, a
    galot quilt (persimmon-dyed brown) with white stitching; a tangerine crate by it."""
    # the tangerine crate beside the bed
    c.rect(0, 32, 4, 39, "#c9a072")
    c.rect(0, 32, 4, 32, "#e0bd8c")
    c.rect(0, 35, 4, 35, "#a07a50"); c.rect(0, 38, 4, 38, "#a07a50")
    c.rect(1, 33, 3, 34, TANG); c.dots([(2, 33)], "#ffffff")
    blob(c, {29: (1, 3), 30: (0, 4), 31: (0, 4)}, TANG)
    c.dots([(1, 30), (3, 29)], TANG_L); c.dots([(2, 28)], GREEN_DARK)
    # mattress top and pillow
    c.rect(7, 31, 33, 33, "#f6f0e2")
    c.rect(7, 31, 33, 31, "#e8dfcc")
    c.rect(10, 29, 30, 32, "#ece0c4")
    c.rect(11, 29, 29, 29, "#f6ecd6")
    c.rect(10, 32, 30, 32, "#d4c4a2")
    for x0, cols in ((10, ("#d9483b", "#3d6fb0", "#f2c84b", "#4f8a5a")), (28, ("#4f8a5a", "#f2c84b", "#d9483b", "#3d6fb0"))):
        for i, col in enumerate(cols):
            c.dots([(x0 + i % 2, 29 + i)], col)
            c.dots([(x0 + 1 - i % 2, 29 + i)], cols[(i + 2) % 4])
    c.dots([(10, 29), (30, 29)], None)
    # folded sheet edge, the galot quilt
    c.rect(6, 34, 34, 34, "#fbf7ee")
    c.rect(6, 35, 34, 37, GALOT)
    c.rect(6, 35, 34, 35, GALOT_L)
    c.rect(6, 37, 34, 37, GALOT_D)
    for x in range(8, 34, 3):
        c.dots([(x, 36)], "#f3dcc0")
    # the pyeongsang: a plank top and short legs
    c.rect(5, 38, 35, 38, WOOD_LIGHT)
    for x in (12, 20, 28):
        c.dots([(x, 38)], WOOD)
    c.rect(6, 39, 7, 39, WOOD_DARK); c.rect(33, 39, 34, 39, WOOD_DARK); c.rect(20, 39, 21, 39, WOOD_DARK)


def jeju_desk(c):
    """A thick plank desk on two stacked tangerine crates, a monitor in a wooden bezel, a bamboo gudeok
    basket of tangerines, a straw-seated stool and a woven straw mat under it."""
    # straw mat (meongseok)
    MAT, MAT_D = "#cdb27a", "#b0955e"
    c.rect(35, 37, 78, 39, MAT)
    for x in range(35, 79):
        c.dots([(x, 37 + (x % 3))], MAT_D)
    c.rect(35, 37, 78, 37, "#9a7f4c"); c.rect(35, 39, 78, 39, "#9a7f4c")
    # the plank top
    c.rect(37, 27, 77, 27, "#9a7a5a")
    c.rect(37, 28, 77, 29, "#7d6048")
    c.rect(37, 29, 77, 29, "#634a37")
    c.dots([(44, 28), (58, 28), (70, 28)], "#5a4230")
    # tangerine crates under each end, stacked two high
    for x0 in (38, 66):
        for y0 in (30, 34):
            c.rect(x0, y0, x0 + 9, y0 + 3, "#c9a072")
            c.rect(x0, y0, x0 + 9, y0, "#e0bd8c")
            c.rect(x0, y0 + 3, x0 + 9, y0 + 3, "#a07a50")
            c.rect(x0 + 3, y0 + 1, x0 + 6, y0 + 2, TANG)
            c.dots([(x0 + 4, y0 + 1)], "#ffffff")
        c.rect(x0, 30, x0, 37, "#a07a50"); c.rect(x0 + 9, 30, x0 + 9, 37, "#a07a50")
    # a straw-seated stool (between the crates, behind the secretary)
    c.rect(50, 30, 59, 30, "#d8bf86"); c.rect(50, 31, 59, 31, "#b0955e")
    c.rect(51, 32, 51, 36, WOOD_DARK); c.rect(58, 32, 58, 36, WOOD_DARK)
    c.rect(52, 34, 57, 34, WOOD)
    # monitor in a wooden bezel
    c.rect(60, 17, 73, 25, "#8a6448")
    c.rect(61, 18, 72, 24, "#2a2f37")
    c.rect(60, 25, 73, 25, "#6e4e38")
    c.rect(66, 26, 67, 26, "#6e4e38")
    c.rect(63, 26, 70, 26, "#6e4e38")
    # gudeok: a bamboo basket of tangerines
    BAM, BAM_D = "#c9a45a", "#9e7c3a"
    c.rect(39, 24, 47, 26, BAM)
    for x in range(39, 48, 2):
        c.dots([(x, 25)], BAM_D)
    c.rect(39, 26, 47, 26, BAM_D)
    for x0 in (40, 43):
        c.rect(x0, 22, x0 + 2, 23, TANG)
        c.dots([(x0, 22)], TANG_L)
    c.rect(46, 23, 47, 23, TANG); c.dots([(41, 21), (44, 21)], GREEN_DARK); c.dots([(45, 21)], GREEN)
    # a cup of tangerine-peel tea
    c.rect(74, 25, 76, 27, "#efe6d2"); c.rect(74, 25, 76, 25, "#d9a24a")


def jeju_dombe(c):
    """A low wooden table: a dombe (cutting board) of sliced pork, a bowl of tangerines; the secretary
    sits on a straw cushion behind it. A green glass fishing float in a rope net hangs over it as the
    lamp."""
    # the float lamp: a rope, the net, the green glass ball glowing
    ROPE = "#a8916a"
    c.rect(109, 0, 109, 6, ROPE)
    blob(c, {7: (107, 111), 8: (105, 113), 9: (104, 114), 10: (104, 114), 11: (104, 114), 12: (104, 114),
             13: (105, 113), 14: (107, 111)}, "#5fa88a")
    blob(c, {9: (106, 110), 10: (105, 111), 11: (105, 111), 12: (106, 110)}, "#9fe0c0")
    c.rect(107, 10, 109, 11, "#e6fff0")
    for y in range(7, 15):
        for x in range(104, 115):
            if c.get(x, y) and (x - y) % 3 == 0:
                c.dots([(x, y)], ROPE)
    c.rect(108, 15, 110, 15, ROPE); c.dots([(109, 16)], ROPE); c.dots([(109, 17)], "#c99a3e")
    # straw cushions peeking out on both sides
    CUSH, CUSH_D = "#cdb27a", "#9a7f4c"
    for a, b in ((78, 80), (113, 115)):
        c.rect(a, 35, b, 37, CUSH)
        c.rect(a, 37, b, 37, CUSH_D)
    c.rect(91, 26, 104, 28, CUSH); c.rect(92, 26, 103, 26, "#ddc596")
    # the low table: a thick top, a plain apron, stout legs
    TOP, TOP_L, EDGE, EDGE_D = "#8a6a4c", "#a5846a", "#6e5038", "#4f3828"
    c.rect(81, 29, 112, 29, TOP_L)
    c.rect(80, 30, 113, 31, TOP)
    c.rect(80, 31, 113, 31, EDGE)
    c.rect(81, 32, 112, 33, EDGE_D)
    for x in (82, 110):
        c.rect(x, 34, x + 2, 38, EDGE)
        c.rect(x + 2, 34, x + 2, 38, EDGE_D)
    c.rect(81, 39, 85, 39, EDGE_D); c.rect(109, 39, 113, 39, EDGE_D)
    # the dombe with sliced pork
    c.rect(86, 27, 96, 28, "#d8b48a")
    c.rect(86, 28, 96, 28, "#b89068")
    for x in range(87, 96, 2):
        c.rect(x, 25, x + 1, 26, "#f4e6da")
        c.dots([(x, 25), (x + 1, 25)], "#e6c0a6")
        c.dots([(x + 1, 26)], "#c08060")
    # tangerines in a bowl
    c.rect(80, 27, 85, 27, "#efe6d2"); c.rect(81, 28, 84, 28, "#d8ccb2")
    c.rect(81, 25, 82, 26, TANG); c.rect(83, 25, 84, 26, TANG_D); c.dots([(82, 24)], TANG)
    c.dots([(81, 25)], TANG_L); c.dots([(82, 23)], GREEN_DARK)


THEME = {"title": "Jeju stone house", "wall": "jeju_stone", "floor": "jeju_maru", "bed": "jeju_pyeongsang",
         "desk": "jeju_desk", "table": "jeju_dombe"}

WALLS = {"jeju_stone": ("Jeju stone house", jeju_stone, JEJU_BANDS)}
FLOORS = {"jeju_maru": ("Weathered maru", jeju_maru, JEJU_MARU_BANDS)}
BEDS = {"jeju_pyeongsang": ("Yo on a pyeongsang", jeju_pyeongsang,
                            {"sleeper": [8, 22], "quilt": [5, 34, 35, 38], "hit": [0, 26, 36, 14]})}
DESKS = {"jeju_desk": ("Crate desk", jeju_desk, {})}
TABLES = {"jeju_dombe": ("Dombe table", jeju_dombe, {"seat": [84, 18], "food": [104, 22], "front": [78, 30, 115, 39],
                                                     "hit": [78, 20, 38, 20]})}
CLOCKS = {"jeju_stone": dict(shape="round", rim="#4a4a50", face="#fbf5e6", ticks=TANG_D)}
