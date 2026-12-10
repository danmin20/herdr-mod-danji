"""Prague: a room in an old burgher house. A painted Renaissance beam ceiling over limewashed walls with
a stencilled folk frieze and an ochre dado, a deep-set box window (red roofs, the Tyn church's spires and
a green copper dome outside, geraniums on the sill), a plate rack with blue onion-pattern porcelain over
the desk, a green tiled stove (kachlova kamna) behind the table; wide scrubbed plank floor, a carved oak
bed with a blue-and-white kanafas duvet, an oak writing table with an oil lamp, a heart-back chair and a
rag rug, and a sturdy oak table with an embroidered runner, a jug and a beer, under an iron candle ring."""
import math
from .walls import bands, blob, frame, clear_of_clock
from .desks import screen

KEY = "burgher"

BEAM_D, BEAM, BEAM_L = "#3b2618", "#5a3a22", "#7a5232"
RED, OCHRE, GREEN_P = "#a8473a", "#d9a64a", "#5f7f4e"
PLASTER, PLASTER_D, DADO = "#f0e9d8", "#e2d8c2", "#e1cd9f"
OAK, OAK_D, OAK_L = "#6a4328", "#4a2e1b", "#8a5a36"
BRASS = "#c9a24a"


# --- wall ---------------------------------------------------------------------------------------------

def prague_burgher(c):
    bands(c, PRAGUE_BANDS)
    # the painted ceiling: motifs on the red boards, a zigzag on the beam, corbels under it
    for x in range(2, 114, 4):
        c.dots([(x, 1)], OCHRE)
        c.dots([(x + 2, 1)], GREEN_P)
    for x in range(2, 114):
        if x % 4 == 0:
            c.dots([(x, 2)], "#c98d3a")
        elif x % 4 == 2:
            c.dots([(x, 3)], "#c98d3a")
    for x in range(8, 110, 14):
        if clear_of_clock(x, 5) and clear_of_clock(x + 2, 5):
            c.rect(x, 5, x + 2, 5, BEAM_D)
            c.dots([(x + 1, 6)], BEAM_D)
            c.dots([(x + 1, 5)], OCHRE)
    # limewash texture and a stencilled frieze of tulips
    for y in range(8, 23):
        for x in range(2, 114):
            if (x * 7 + y * 11) % 31 == 0 and clear_of_clock(x, y):
                c.dots([(x, y)], PLASTER_D)
    for x in range(4, 113, 7):
        if clear_of_clock(x, 6) and clear_of_clock(x + 1, 7):
            c.dots([(x, 6)], RED)
            c.dots([(x - 1, 7), (x + 1, 7)], GREEN_P)
    # the deep-set window: a splayed recess in the thick wall, the box window's frame
    c.rect(3, 7, 32, 22, "#d8ccb2")
    c.rect(3, 7, 32, 8, "#c4b597")
    c.rect(3, 9, 5, 22, "#e8dfcb"); c.rect(30, 9, 32, 22, "#cbbda0")
    FR = "#6b4a30"
    c.rect(6, 9, 29, 21, FR)
    c.rect(7, 10, 28, 20, "#cfe3f1")
    c.rect(7, 10, 28, 11, "#bcd9ee")
    c.dots([(21, 11), (22, 11), (23, 11), (22, 10), (26, 12), (27, 12)], "#ffffff")
    # the Tyn church's two spires, each with gilt corner turrets, on the church's dark roof
    SLATE = "#3a3d47"
    for x in (10, 14):
        c.dots([(x, 10)], "#e3b75a")
        c.rect(x, 11, x, 12, SLATE)
        c.rect(x - 1, 13, x + 1, 17, SLATE)
        c.dots([(x - 2, 14), (x + 2, 14), (x - 2, 13), (x + 2, 13)], SLATE)
        c.dots([(x - 2, 12), (x + 2, 12)], "#e3b75a")
    c.rect(8, 16, 16, 17, SLATE)
    c.dots([(12, 15)], SLATE)
    # a green copper dome with its lantern
    COPPER = "#6fa58a"
    c.rect(23, 11, 23, 13, "#5c8a74")
    blob(c, {14: (22, 24), 15: (21, 25), 16: (20, 26)}, COPPER)
    c.dots([(22, 14), (21, 15)], "#9ccab3")
    c.rect(20, 17, 26, 17, "#e9dcc2")
    # red tiled roofs
    TILE, TILE_D, TILE_L = "#c4583a", "#a3452d", "#d9724f"
    for x in range(7, 29):
        top = 18 if 8 <= x <= 16 or 20 <= x <= 26 else 17 + abs((x % 6) - 3) // 2
        c.rect(x, top, x, 20, TILE)
        c.dots([(x, top)], TILE_L)
        if x % 2 == 0:
            c.dots([(x, 19)], TILE_D)
    c.rect(7, 20, 28, 20, TILE_D)
    # mullion and transom, brass catches
    c.rect(17, 10, 18, 20, FR); c.rect(18, 10, 18, 20, "#5a3a22")
    c.rect(7, 14, 28, 14, FR)
    c.dots([(16, 16), (19, 16)], "#d9b45a")
    # the deep sill and a pot of red geraniums
    c.rect(3, 21, 32, 21, "#ece3cf")
    c.rect(3, 22, 32, 22, "#bfae8e")
    c.rect(26, 19, 29, 20, "#c0703a"); c.rect(26, 19, 29, 19, "#d98a52")
    c.dots([(25, 18), (27, 17), (28, 18), (30, 17), (26, 16), (29, 16)], GREEN_P)
    c.dots([(26, 17), (27, 16), (29, 17), (28, 15), (30, 16)], "#d9483b")
    c.dots([(27, 15), (29, 15)], "#f07a6c")
    # a plate rack: blue onion-pattern porcelain, a folk-painted plate, a pewter jug
    c.rect(38, 16, 58, 16, OAK_L)
    c.rect(38, 17, 58, 17, OAK_D)
    c.rect(38, 11, 58, 11, OAK)
    c.dots([(40, 18), (56, 18)], OAK_D)
    for cx, rim, ground in ((42, "#3f5f9a", "#f7f5ef"), (49, "#a8473a", "#f1e2b8")):
        for y in range(8, 16):
            for x in range(cx - 4, cx + 5):
                d = math.hypot(x - cx, y - 12)
                if d <= 3.5:
                    c.g[y][x] = rim if d > 2.5 else ground
    c.dots([(42, 12), (41, 11), (43, 13), (41, 13), (43, 11)], "#3f5f9a")
    c.dots([(42, 11), (42, 13)], "#6f8fc0")
    c.dots([(49, 12)], "#e3b75a")
    c.dots([(48, 12), (50, 12), (49, 11), (49, 13)], "#c8453b")
    c.dots([(47, 14), (51, 10)], GREEN_P)
    PEW, PEW_D, PEW_L = "#9aa0a8", "#747a84", "#c3c8ce"
    c.rect(54, 9, 56, 9, PEW_L)
    c.rect(53, 10, 57, 15, PEW)
    c.rect(57, 10, 57, 15, PEW_D)
    c.dots([(54, 11), (54, 12)], PEW_L)
    c.dots([(58, 11), (58, 12), (58, 13)], PEW_D)
    c.dots([(53, 9)], PEW_D)
    # the tiled stove: a crowned top, a tower of green tiles, a cornice, the wider firebox, the plinth
    GT, GT_L, GT_D, GROUT = "#4f7a4e", "#79a56f", "#3a5c3a", "#2e4630"

    def tiles(x0, y0, x1, y1):
        c.rect(x0, y0, x1, y1, GT)
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if (x - x0) % 5 == 0 or (y - y0) % 5 == 0:
                    c.dots([(x, y)], GROUT)
                elif (x - x0) % 5 == 2 and (y - y0) % 5 == 2:
                    c.dots([(x, y)], GT_L)
        c.rect(x1, y0, x1, y1, GT_D)

    c.dots([(90, 2)], GT_L)
    blob(c, {3: (87, 93), 4: (83, 97)}, GT_L)
    c.rect(82, 5, 98, 5, GT_D)
    tiles(83, 6, 98, 15)
    c.rect(80, 16, 100, 16, GT_L)
    c.rect(80, 17, 100, 17, GT_D)
    tiles(81, 18, 99, 28)
    c.rect(88, 21, 92, 24, "#2b2d36")
    c.rect(89, 22, 91, 23, "#3d3f48")
    c.dots([(92, 22)], "#d9b45a")
    c.rect(80, 29, 100, 31, GT_D)
    c.rect(80, 29, 100, 29, GT)
    c.dots([(81, 31), (99, 31)], BEAM_D)


# ceiling: dark board 0, red painted board 1, beam 2-3, beam shadow 4; lime plaster 5-22, red line 23,
# ochre dado 24-30, skirting 31-32
PRAGUE_BANDS = [[0, 1, "#4a2f1d"], [1, 1, "#b4553f"], [2, 2, BEAM], [4, 1, BEAM_D], [5, 18, PLASTER],
                [23, 1, RED], [24, 7, DADO], [31, 1, BEAM_L], [32, 1, BEAM_D]]


# --- floor --------------------------------------------------------------------------------------------

def prague_planks(c):
    """Wide scrubbed softwood boards: two broad planks deep, forged nail heads at the joints, a few knots."""
    bands(c, PLANK_BANDS)
    for x, y0, y1 in ((26, 34, 35), (71, 34, 35), (104, 34, 35), (12, 37, 39), (49, 37, 39), (90, 37, 39)):
        c.rect(x, y0, x, y1, "#6e5034")
        c.dots([(x - 1, y0), (x + 1, y0), (x - 1, y1), (x + 1, y1)], "#3f2f22")
    for x0, y in ((6, 34), (40, 35), (84, 34), (28, 38), (66, 37), (100, 38)):
        c.rect(x0, y, x0 + 6, y, "#b8936a")
    for x, y in ((18, 35), (58, 34), (95, 35), (36, 38), (78, 39), (110, 38)):
        c.dots([(x - 1, y), (x + 1, y)], "#8a6640")
        c.dots([(x, y)], "#5f4430")


PLANK_BANDS = [[33, 7, "#a7825a"], [33, 1, "#6e5034"], [36, 1, "#6e5034"]]


# --- bed ----------------------------------------------------------------------------------------------

def prague_carved(c):
    """A carved oak bed: turned posts, an arched crest with a rosette, two panels painted with folk
    flowers, a tall lace-edged pillow and a puffy blue-and-white striped kanafas duvet; a heart cut in the
    footboard."""
    # posts with turned knobs
    for x in (4, 31):
        c.rect(x, 20, x, 38, OAK_D)
        c.dots([(x, 19)], OAK_L)
        c.rect(x - 1, 21, x + 1, 21, OAK_L)
    # headboard and crest
    blob(c, {20: (13, 22), 21: (9, 26)}, OAK)
    c.dots([(17, 19), (18, 19)], OAK)
    c.rect(5, 22, 30, 30, OAK)
    c.dots([(17, 21), (18, 21)], OCHRE); c.dots([(16, 21), (19, 21), (17, 20), (18, 20)], OAK_L)
    for x0, x1 in ((7, 16), (19, 28)):
        frame(c, x0, 22, x1, 29, OAK_D, OAK_L)
        c.rect(x0 + 1, 23, x1 - 1, 28, "#7a4e30")
        cx = (x0 + x1) // 2
        c.dots([(cx, 24), (cx + 1, 24)], "#c8453b")
        c.dots([(cx, 23), (cx + 1, 25)], "#e3b75a")
        c.dots([(cx - 1, 25), (cx + 2, 25), (cx - 2, 24), (cx + 3, 24)], GREEN_P)
    # a tall pillow with a lace edge
    c.rect(8, 26, 27, 26, "#fbf7ee")
    c.rect(7, 27, 28, 29, "#ffffff")
    c.rect(7, 29, 28, 29, "#e3ddd0")
    for x in range(8, 28, 2):
        c.dots([(x, 26)], "#e6dfcf")
    c.rect(6, 30, 29, 30, "#f4f1e6")
    # the kanafas duvet: blue and white stripes, puffed up
    STRIPE, WHITE = "#3f6aa8", "#f3f1ea"
    for y in range(31, 37):
        a, b = (6, 29) if y == 31 else (5, 30)
        for x in range(a, b + 1):
            c.dots([(x, y)], STRIPE if x % 3 == 0 else WHITE)
    c.rect(5, 36, 30, 36, "#d9dbe2")
    for x in range(6, 30, 3):
        c.dots([(x, 36)], "#2f528a")
    c.dots([(10, 33), (19, 34), (25, 32)], "#e3e6ee")
    # footboard with a heart, legs
    c.rect(4, 37, 31, 37, OAK_L)
    c.rect(4, 38, 31, 38, OAK)
    c.dots([(17, 38), (18, 38)], "#c8453b")
    c.dots([(4, 39), (31, 39)], OAK_D)


# --- desk ---------------------------------------------------------------------------------------------

def prague_desk(c):
    """A heavy oak writing table on turned legs with a stretcher, a dark monitor, a brass oil lamp with a
    milk-glass shade, a stack of old books and a beer; a folk chair with a heart cut in its back, a
    striped rag rug."""
    # rag rug: stripes of rag colours, fringes
    RAGS = ["#c8453b", "#e8d8b8", "#3f6aa8", "#e8d8b8", "#5f7f4e", "#e3b75a"]
    for x in range(36, 78):
        col = RAGS[(x // 2) % len(RAGS)]
        c.rect(x, 37, x, 39, col)
        if x % 5 == 0:
            c.dots([(x, 38)], "#f3ead6" if col != "#e8d8b8" else "#c9b48f")
    c.dots([(35, 37), (35, 39), (78, 37), (78, 39)], "#efe3cf")
    # top, apron, turned legs, stretcher
    c.rect(37, 28, 77, 28, OAK_L)
    c.rect(36, 29, 78, 29, OAK)
    c.rect(38, 30, 76, 32, OAK_D)
    for x in range(40, 75, 4):
        c.dots([(x, 31)], OAK)
    c.dots([(57, 31)], "#d9b45a")
    for x in (38, 74):
        c.rect(x, 33, x + 2, 37, OAK)
        c.rect(x - 1, 35, x + 3, 35, OAK_L)
        c.rect(x + 2, 33, x + 2, 37, OAK_D)
    c.rect(41, 36, 73, 36, OAK_D)
    # monitor
    screen(c, "#3b2a1e")
    c.rect(60, 25, 73, 25, OAK_D)
    c.rect(66, 26, 67, 26, OAK_D)
    c.rect(63, 27, 70, 27, OAK_D)
    # oil lamp: brass foot and font, a glass chimney, a milk-glass shade
    c.rect(74, 27, 78, 27, BRASS)
    c.rect(75, 25, 77, 26, BRASS); c.dots([(75, 25)], "#e3c27a")
    c.dots([(76, 24)], BRASS)
    c.rect(73, 18, 79, 19, "#f6efe0"); c.rect(74, 17, 78, 17, "#f6efe0")
    c.rect(73, 20, 79, 20, "#e3d8c0")
    c.rect(75, 21, 77, 23, "#eaf4f6"); c.dots([(76, 22)], "#ffcf6a")
    # books and a beer
    c.rect(38, 27, 44, 27, "#7a2e2a")
    c.rect(39, 26, 43, 26, "#3f5f4a")
    c.rect(38, 25, 43, 25, "#b98a4a")
    c.rect(56, 24, 58, 27, "#e3a83a")
    c.rect(56, 23, 58, 23, "#fbf7ee"); c.dots([(56, 24)], "#fbf7ee")
    c.dots([(57, 25)], "#f2c46a")
    c.dots([(59, 24), (59, 25), (59, 26)], "#d6e4e8")
    # folk chair: a plank back with a heart cut out, seat, legs
    c.rect(45, 20, 50, 20, OAK_L)
    c.rect(44, 21, 51, 28, OAK)
    c.rect(44, 21, 51, 21, OAK_L)
    c.dots([(45, 23), (46, 23), (49, 23), (50, 23), (47, 26), (48, 26)], None)
    c.rect(45, 24, 50, 24, None); c.rect(46, 25, 49, 25, None)
    c.rect(42, 30, 53, 30, OAK_L)
    c.rect(42, 31, 53, 31, OAK)
    c.dots([(43, 32), (43, 33), (42, 34), (42, 35), (42, 36), (52, 32), (52, 33), (53, 34), (53, 35), (53, 36)],
           OAK_D)


# --- table --------------------------------------------------------------------------------------------

def prague_table(c):
    """A sturdy oak table: a thick plank top, a deep apron, heavy turned legs on a stretcher, a linen runner
    with red cross-stitch hanging over the edge, a glazed jug and a beer in a mug; an iron ring of candles
    hangs over it."""
    IRON, IRON_L = "#2b2b30", "#4a4a52"
    # iron candle ring on a chain
    for y in range(0, 12):
        c.dots([(109, y)], IRON if y % 2 == 0 else IRON_L)
    c.dots([(107, 11), (111, 11), (106, 12), (112, 12)], IRON)
    c.rect(105, 12, 113, 12, IRON_L)
    c.rect(103, 13, 115, 13, IRON)
    for x in (104, 107, 111, 114):
        c.rect(x, 10, x, 12, "#f6efe0")
        c.dots([(x, 9)], "#ffcf6a")
        c.dots([(x, 8)], "#fff1c4")
    c.dots([(108, 14), (110, 14), (109, 15)], IRON)
    c.dots([(109, 16)], IRON_L)
    # top, apron
    c.rect(79, 30, 115, 30, OAK_L)
    c.rect(79, 31, 115, 31, OAK)
    for x in (90, 102):
        c.dots([(x, 30), (x, 31)], OAK_D)
    c.rect(80, 32, 114, 34, OAK_D)
    for x in range(82, 113, 3):
        c.dots([(x, 33)], OAK)
    # the runner over the edge
    c.rect(91, 30, 103, 33, "#f6f1e3")
    c.rect(91, 31, 103, 31, "#ece4d0")
    for x in range(92, 103, 2):
        c.dots([(x, 32)], "#c8453b")
    for x in range(91, 104, 2):
        c.dots([(x, 34)], "#e3d8c0")
    # heavy turned legs and a stretcher
    for x in (81, 111):
        c.rect(x, 35, x + 2, 38, OAK)
        c.rect(x - 1, 36, x + 3, 36, OAK_L)
        c.rect(x + 2, 35, x + 2, 38, OAK_D)
    c.rect(84, 37, 110, 37, OAK_D)
    # a glazed jug and a beer
    c.rect(81, 24, 83, 24, "#8a4a2a")
    c.rect(80, 25, 84, 29, "#b9653a")
    c.rect(80, 27, 84, 27, "#f1e2b8")
    c.dots([(81, 27), (83, 27)], "#3f6aa8")
    c.dots([(85, 25), (85, 26), (85, 27)], "#8a4a2a")
    c.dots([(80, 25)], "#d98a52")
    c.rect(87, 25, 89, 29, "#e3a83a")
    c.rect(87, 24, 89, 24, "#fbf7ee"); c.dots([(87, 25)], "#fbf7ee")
    c.dots([(88, 26), (88, 27)], "#f2c46a")
    c.dots([(90, 26), (90, 27), (90, 28)], "#d6e4e8")


THEME = {"title": "Prague burgher house", "wall": "prague_burgher", "floor": "prague_planks",
         "bed": "prague_carved", "desk": "prague_desk", "table": "prague_table"}

WALLS = {"prague_burgher": ("Burgher-house room", prague_burgher, PRAGUE_BANDS)}
FLOORS = {"prague_planks": ("Wide planks", prague_planks, PLANK_BANDS)}
BEDS = {"prague_carved": ("Carved oak bed", prague_carved,
                          {"sleeper": [6, 19], "quilt": [5, 31, 30, 36], "hit": [2, 18, 32, 22]})}
DESKS = {"prague_desk": ("Oak writing table", prague_desk, {})}
TABLES = {"prague_table": ("Oak table", prague_table, {"seat": [84, 17], "food": [104, 22],
                                                       "front": [79, 30, 115, 38], "hit": [79, 20, 37, 19]})}
CLOCKS = {"prague_burgher": dict(shape="round", rim="#2f4a7a", face="#f6eedb", ticks="#c9a24a", rays="#c9a24a")}
