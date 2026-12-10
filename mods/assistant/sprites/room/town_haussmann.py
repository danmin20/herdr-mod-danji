"""Paris: a Haussmann apartment. Cream boiserie under a dentil cornice, a tall French window with a
wrought-iron balcony rail (zinc rooftops and the Eiffel Tower outside), a Belle Epoque cat poster over
the desk, a white marble fireplace under a gilt mirror behind the table; pale oak point de Hongrie
floor, a grey-painted cane bed with a toile de Jouy quilt, an ebony bureau plat with a Thonet chair,
and a marble bistro table with a rattan cafe chair under an Art Nouveau tulip lamp."""
import math
from .walls import bands, blob, frame, drape, clear_of_clock
from .desks import screen

KEY = "haussmann"

CREAM, CREAM_HI, CREAM_LO = "#eee8dc", "#fbf8f2", "#d3c9b7"
GILT, GILT_DARK, GILT_LIGHT = "#d4a94e", "#a8812f", "#f2d488"
IRONB = "#24252b"
MARBLE, MARBLE_E, VEIN = "#f3f0ea", "#e2ddd4", "#c3bdb3"


# --- wall ---------------------------------------------------------------------------------------------

def paris_haussmann(c):
    bands(c, PARIS_BANDS)
    for x in range(2, 114, 2):
        c.dots([(x, 1)], CREAM_LO)
    # boiserie: moulded panels, a double line
    for x0, y0, x1, y1 in ((37, 5, 58, 20), (103, 5, 113, 20), (36, 23, 46, 29), (48, 23, 58, 29),
                           (76, 23, 86, 29), (103, 23, 113, 29)):
        frame(c, x0, y0, x1, y1, CREAM_HI, CREAM_LO)
        frame(c, x0 + 1, y0 + 1, x1 - 1, y1 - 1, CREAM_LO, CREAM_HI)
    # the French window: white casing, sky, the Eiffel Tower, zinc roofs, the balcony rail
    c.rect(5, 2, 30, 22, CREAM_HI)
    c.rect(30, 2, 30, 22, "#ddd6c8")
    c.rect(7, 4, 28, 21, "#cfe3f1")
    c.rect(7, 4, 28, 7, "#bcd9ee")
    c.dots([(9, 6), (10, 6), (11, 6), (10, 5), (12, 6), (20, 8), (21, 8), (19, 8)], "#ffffff")
    TOWER = "#6e5f55"
    blob(c, {5: (24, 24), 6: (24, 24), 7: (24, 24), 8: (23, 25), 9: (23, 25), 10: (22, 26), 11: (22, 26),
             12: (21, 27), 13: (21, 27)}, TOWER)
    c.dots([(24, 9), (24, 12), (24, 13)], "#cfe3f1")
    c.rect(21, 10, 27, 10, "#5a4c44")
    # zinc mansard roofs, chimney stacks with terracotta pots, cream stone fronts
    ZINC, ZINC_HI, STONE = "#8796a6", "#aab7c4", "#e9dcc2"
    c.rect(7, 12, 16, 14, ZINC); c.rect(7, 11, 15, 11, ZINC_HI)
    c.rect(9, 9, 10, 10, STONE); c.dots([(9, 8), (10, 8)], "#c8704a")
    c.rect(13, 9, 14, 10, STONE); c.dots([(13, 8)], "#c8704a")
    c.rect(11, 12, 12, 13, "#f3ead8"); c.dots([(11, 13)], "#5d6b7d")
    c.rect(19, 14, 28, 15, ZINC); c.rect(19, 13, 20, 13, ZINC_HI); c.rect(28, 13, 28, 13, ZINC_HI)
    c.rect(7, 15, 28, 21, STONE)
    for wy in (16, 19):
        for wx in range(8, 28, 3):
            c.dots([(wx, wy)], "#5d6b7d")
    # casements: the espagnolette (brass) and glazing bars
    c.rect(17, 3, 18, 21, CREAM_HI); c.rect(18, 3, 18, 21, "#ddd6c8")
    c.rect(17, 9, 17, 13, GILT)
    c.rect(7, 9, 28, 9, CREAM_HI)
    # the wrought-iron balcony rail: top and bottom rails, rings and bars between
    c.rect(4, 15, 31, 15, IRONB)
    c.rect(4, 21, 31, 21, IRONB)
    for x in range(6, 30, 4):
        c.dots([(x, 17), (x + 1, 18), (x, 19), (x - 1, 18)], IRONB)
        c.rect(x + 2, 16, x + 2, 20, IRONB)
    c.rect(4, 16, 4, 20, IRONB); c.rect(31, 16, 31, 20, IRONB)
    # dove-grey linen curtains on a brass rod
    c.rect(1, 2, 34, 2, GILT)
    c.dots([(0, 2), (35, 2)], GILT_DARK)
    drape(c, 1, 5, 3, 32, "#b9c1ca", "#a3adb8", GILT, 17)
    drape(c, 30, 34, 3, 32, "#b9c1ca", "#a3adb8", GILT, 17)
    # a Belle Epoque poster: a black cat on yellow under a red banner, in a thin black frame
    c.rect(40, 4, 56, 17, IRONB)
    c.rect(41, 5, 55, 16, "#f2c14e")
    c.rect(41, 5, 55, 7, "#c8453b")
    c.dots([(43, 6), (44, 6), (46, 6), (48, 6), (49, 6), (51, 6), (53, 6)], "#fbf1d8")
    for y in range(8, 16):
        for x in range(42, 55):
            if math.hypot(x - 48, y - 11.5) <= 3.6:
                c.g[y][x] = "#e8893a"
    CAT = "#1d1b1f"
    c.dots([(45, 8), (47, 8)], CAT)
    blob(c, {9: (45, 47), 10: (45, 47), 11: (46, 48), 12: (46, 49), 13: (46, 50), 14: (46, 50), 15: (45, 51)}, CAT)
    c.dots([(52, 15), (53, 14), (53, 13), (52, 12)], CAT)
    c.dots([(45, 9), (47, 9)], "#b7e05a")
    c.rect(41, 16, 55, 16, "#c8453b")
    # a gilt mirror with an arched top over a white marble mantel
    blob(c, {3: (86, 94), 4: (83, 97)}, GILT)
    c.rect(81, 5, 99, 17, GILT)
    c.rect(99, 5, 99, 17, GILT_DARK); c.rect(81, 17, 99, 17, GILT_DARK)
    c.dots([(90, 2), (89, 3), (91, 3)], GILT_LIGHT)
    blob(c, {5: (87, 93), 6: (84, 96)}, "#dfe8ea")
    c.rect(83, 7, 97, 15, "#dfe8ea")
    c.rect(83, 13, 97, 15, "#d2dde0")
    c.dots([(85, 9), (86, 8), (87, 7), (86, 10), (87, 9)], "#ffffff")
    c.dots([(94, 13), (95, 12)], "#f4f8f9")
    c.dots([(81, 5), (99, 5), (81, 16), (99, 16)], GILT_LIGHT)
    # candlesticks on the mantel
    for x in (80, 100):
        c.dots([(x, 11)], "#ffd27a")
        c.rect(x, 12, x, 14, "#fbf7ee")
        c.rect(x, 15, x, 17, GILT)
    c.rect(78, 18, 102, 18, MARBLE)
    c.rect(79, 19, 101, 19, "#d9d4cc")
    # the chimneypiece: marble jambs and frieze, the dark firebox, logs and embers
    c.rect(80, 20, 100, 31, MARBLE)
    c.rect(100, 20, 100, 31, "#d4cec4"); c.rect(80, 20, 80, 31, "#fbfaf7")
    c.rect(87, 21, 93, 21, "#dcd6cd"); c.dots([(90, 21)], GILT)
    c.dots([(82, 24), (83, 26), (82, 28), (98, 23), (97, 26), (98, 29), (85, 21), (95, 21)], VEIN)
    blob(c, {23: (86, 94)}, "#2a2422")
    c.rect(84, 24, 96, 31, "#2a2422")
    c.rect(86, 25, 94, 28, "#3d3532")
    c.rect(86, 29, 94, 30, "#6b4630"); c.rect(87, 29, 93, 29, "#8a5a3a")
    c.dots([(88, 28), (90, 28), (92, 28), (89, 30), (91, 30)], "#f08a24")
    c.dots([(90, 27)], "#ffd27a")


# cornice 0-3 (dentils on 1), cream wall 4-29, skirting 30-32
PARIS_BANDS = [[0, 1, CREAM_HI], [1, 1, "#e6dfd1"], [2, 1, "#cfc5b3"], [3, 1, "#f7f3ea"], [4, 26, CREAM],
               [30, 1, CREAM_HI], [31, 1, "#f6f2ea"], [32, 1, "#bdb2a0"]]


# --- floor --------------------------------------------------------------------------------------------

def paris_chevron(c):
    """Pale bleached oak in a point de Hongrie: slats meeting in Vs on a straight seam every ten cells."""
    bands(c, CHEVRON_BANDS)
    A, B, SEAM = "#cfb38c", "#bfa27b", "#9a7f5c"
    for y in range(34, 40):
        for x in range(1, 115):
            g = x % 10
            if g == 0:
                col = SEAM
            else:
                d = g if g <= 5 else 10 - g
                u = y + d
                col = SEAM if u % 4 == 0 else (A if (u // 4) % 2 == 0 else B)
            c.dots([(x, y)], col)
    c.rect(1, 33, 114, 33, "#8f7553")


CHEVRON_BANDS = [[33, 1, "#8f7553"], [34, 6, "#c7aa83"]]


# --- bed ----------------------------------------------------------------------------------------------

def paris_cane(c):
    """A Louis XVI cane bed painted dove grey, a gilt ribbon on its arched crest, white linen and a toile
    de Jouy quilt (blue sprigs on cream)."""
    PAINT, PAINT_D, PAINT_L = "#d9d4c8", "#a9a294", "#eeebe3"
    CANE, CANE_D = "#e3cc9a", "#c2a56c"
    # posts with finials
    for x in (4, 31):
        c.rect(x, 19, x, 38, PAINT_D)
        c.dots([(x, 18)], PAINT_L)
    # headboard: an arched painted frame round a cane panel
    blob(c, {18: (13, 22), 19: (9, 26)}, PAINT)
    c.rect(5, 20, 30, 30, PAINT)
    c.rect(5, 20, 5, 30, PAINT_D); c.rect(30, 20, 30, 30, PAINT_D)
    blob(c, {20: (11, 24)}, CANE)
    c.rect(7, 21, 28, 26, CANE)
    for y in range(20, 27):
        for x in range(7, 29):
            if c.get(x, y) == CANE and (x + y) % 3 == 0:
                c.dots([(x, y)], CANE_D)
    c.dots([(16, 17), (19, 17), (17, 18), (18, 18)], GILT)
    c.dots([(15, 18), (20, 18)], GILT_DARK)
    # pillow and sheet
    c.rect(8, 27, 27, 27, "#ffffff")
    c.rect(7, 28, 28, 29, "#ffffff")
    c.rect(7, 29, 28, 29, "#e3ddd0")
    c.dots([(7, 28), (28, 28)], "#ece7dc")
    c.rect(6, 30, 29, 30, "#f4f1e6")
    c.rect(5, 31, 30, 31, "#fbf7ee")
    c.rect(5, 32, 30, 32, "#e9e2d2")
    # toile de Jouy quilt
    TOILE_BG, TOILE = "#f6efe0", "#4a6aa6"
    c.rect(5, 33, 30, 36, TOILE_BG)
    for x in range(7, 30, 6):
        c.dots([(x, 34), (x + 1, 33), (x - 1, 35), (x + 1, 35)], TOILE)
    for x in range(10, 30, 6):
        c.dots([(x, 35)], "#8ea4cc")
    c.rect(5, 36, 30, 36, "#c9d3e6")
    # footboard and turned legs
    c.rect(4, 37, 31, 37, PAINT)
    c.rect(4, 37, 31, 37, PAINT); c.rect(6, 37, 29, 37, PAINT_L)
    c.dots([(4, 39), (31, 39)], GILT_DARK)


# --- desk ---------------------------------------------------------------------------------------------

def paris_bureau(c):
    """An ebonised bureau plat: a green leather top in a gilt edge, cabriole legs with gilt sabots, a
    black monitor, a bouillotte lamp with a dark tole shade, a stack of books, a Thonet bentwood chair
    with a cane seat and a soft rose Aubusson rug."""
    EB, EB_L, EB_D = "#2e2622", "#4a3c34", "#1d1714"
    BENT, BENT_L = "#4a2e1e", "#6b4630"
    # Aubusson rug
    c.rect(36, 37, 77, 39, "#d8b4a4")
    c.rect(36, 37, 77, 37, "#8fa3b8"); c.rect(36, 39, 77, 39, "#8fa3b8")
    for x in range(39, 76, 5):
        c.dots([(x, 38)], "#f3e6d8"); c.dots([(x + 2, 38)], "#7f9a6e")
    # top, gilt moulding, apron with a mount, cabriole legs
    c.rect(37, 28, 77, 28, "#3f6b4f")
    c.dots([(37, 28), (77, 28)], GILT)
    c.rect(37, 29, 77, 29, GILT)
    c.rect(38, 30, 76, 31, EB)
    c.rect(38, 31, 76, 31, EB_D)
    c.rect(55, 30, 59, 30, GILT); c.dots([(57, 31)], GILT_LIGHT)
    for x, d in ((39, -1), (75, 1)):
        c.dots([(x, 32), (x, 33), (x + d, 34), (x + d, 35), (x, 36)], EB)
        c.dots([(x - d, 32)], EB_L)
        c.dots([(x, 37)], GILT)
    # books
    c.rect(38, 27, 43, 27, "#c8453b")
    c.rect(39, 26, 43, 26, "#2f4a6e")
    c.rect(38, 25, 42, 25, "#e3d3b0")
    # monitor
    screen(c, EB)
    c.rect(60, 25, 73, 25, EB_D)
    c.rect(66, 26, 67, 26, GILT)
    c.rect(63, 27, 70, 27, GILT)
    # bouillotte lamp
    c.rect(73, 27, 78, 27, GILT)
    c.rect(75, 22, 75, 26, GILT)
    c.rect(73, 19, 77, 19, "#1f2a24")
    c.rect(72, 20, 78, 21, "#1f2a24")
    c.rect(72, 21, 78, 21, GILT)
    c.rect(73, 22, 77, 22, "#fff1c4")
    # Thonet No. 14: a bentwood loop back, a round cane seat, splayed legs and a ring
    blob(c, {19: (45, 50)}, BENT)
    c.dots([(44, 20), (51, 20), (44, 27), (51, 27)], BENT)
    c.rect(43, 21, 43, 29, BENT); c.rect(52, 21, 52, 29, BENT)
    c.rect(46, 22, 49, 22, BENT_L); c.rect(46, 26, 49, 26, BENT_L)
    c.rect(45, 23, 45, 25, BENT_L); c.rect(50, 23, 50, 25, BENT_L)
    c.rect(42, 30, 53, 30, "#d9bf87")
    c.dots([(44, 30), (47, 30), (50, 30)], "#c2a56c")
    c.rect(42, 31, 53, 31, BENT)
    c.dots([(43, 32), (43, 33), (42, 34), (42, 35), (42, 36), (52, 32), (52, 33), (53, 34), (53, 35), (53, 36)],
           BENT)
    c.rect(46, 32, 46, 36, BENT); c.rect(49, 32, 49, 36, BENT)
    c.rect(43, 34, 52, 34, BENT_L)


# --- table --------------------------------------------------------------------------------------------

def paris_bistro(c):
    """A round marble bistro table with a brass rim on a cast-iron foot, a rattan cafe chair (navy and cream
    weave) in front of it, a cafe creme and a croissant; an Art Nouveau tulip lamp of amber glass hangs
    over it."""
    # tulip lamp
    c.rect(109, 0, 109, 9, GILT_DARK)
    c.rect(108, 10, 110, 10, GILT)
    AMBER, AMBER_D = "#e9a94a", "#c9822e"
    blob(c, {11: (107, 111), 12: (106, 112), 13: (106, 112), 14: (105, 113), 15: (105, 113), 16: (106, 112)}, AMBER)
    c.rect(109, 11, 109, 16, AMBER_D)
    c.dots([(106, 12), (112, 12)], AMBER_D)
    c.dots([(108, 13), (110, 14)], "#ffd98a")
    c.dots([(105, 15), (113, 15), (106, 16), (112, 16)], "#7a9a5a")
    c.rect(107, 17, 111, 17, "#fff1c4")
    # cast-iron tripod foot
    c.rect(97, 33, 97, 37, IRONB)
    c.rect(86, 38, 108, 38, IRONB)
    c.dots([(85, 37), (109, 37)], IRONB)
    # top: marble, a veined edge, the brass rim
    c.rect(82, 30, 112, 30, MARBLE)
    c.rect(81, 31, 113, 31, MARBLE_E)
    c.dots([(85, 31), (86, 30), (94, 31), (101, 30), (102, 31), (110, 31)], VEIN)
    c.rect(81, 32, 113, 32, GILT)
    c.dots([(81, 32), (113, 32)], GILT_DARK)
    # rattan cafe chair seen from behind: a rattan frame round a navy and cream weave
    RAT, RAT_D = "#c9a26a", "#8a6a3e"
    c.rect(85, 33, 106, 33, RAT)
    c.rect(84, 34, 84, 37, RAT); c.rect(107, 34, 107, 37, RAT)
    for y in range(34, 37):
        for x in range(85, 107):
            c.dots([(x, y)], "#2f4a6e" if (x // 2 + y) % 2 else "#f3ead6")
    c.rect(84, 37, 107, 37, RAT)
    for x in range(86, 107, 3):
        c.dots([(x, 33), (x, 37)], RAT_D)
    for x in (85, 106):
        c.rect(x, 38, x, 39, RAT)
        c.dots([(x, 38)], RAT_D)
    # cafe creme on a saucer, a croissant
    c.rect(81, 29, 86, 29, "#fbf7ee")
    c.rect(82, 26, 84, 28, "#fbf7ee")
    c.rect(82, 26, 84, 26, "#8a5a3a")
    c.rect(82, 28, 84, 28, "#2f4a6e")
    c.dots([(85, 27)], "#fbf7ee")
    c.rect(89, 28, 92, 28, "#d9963f")
    c.rect(88, 29, 93, 29, "#c27a2c")
    c.dots([(90, 28)], "#f0c070")
    c.dots([(88, 29), (93, 29)], "#a8601f")


THEME = {"title": "Paris apartment", "wall": "paris_haussmann", "floor": "paris_chevron", "bed": "paris_cane",
         "desk": "paris_bureau", "table": "paris_bistro"}

WALLS = {"paris_haussmann": ("Haussmann apartment", paris_haussmann, PARIS_BANDS)}
FLOORS = {"paris_chevron": ("Point de Hongrie", paris_chevron, CHEVRON_BANDS)}
BEDS = {"paris_cane": ("Cane bed", paris_cane, {"sleeper": [6, 19], "quilt": [5, 31, 30, 36], "hit": [2, 17, 32, 23]})}
DESKS = {"paris_bureau": ("Bureau plat", paris_bureau, {})}
TABLES = {"paris_bistro": ("Bistro table", paris_bistro, {"seat": [84, 17], "food": [104, 22],
                                                          "front": [81, 30, 113, 39], "hit": [80, 20, 35, 20]})}
CLOCKS = {"paris_haussmann": dict(shape="round", rim="#24252b", face="#fbf6ea", ticks="#b8892e")}
