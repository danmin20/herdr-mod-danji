"""Hong Kong: a tong lau flat. Mint-green tiles under a pale painted wall, a steel window with a grille
onto dense towers, neon signs and a laundry pole; a tear-off calendar and a red fai chun over the
desk, a red altar shelf with its lamps and incense over the table; a terrazzo floor; a green metal
bunk bed with a bamboo mat and a peony quilt; a glass-topped desk with a red stool and a thermos; a
cha chaan teng table with milk tea under a green enamel shade."""
from .base import WOOD, WOOD_DARK, WOOD_LIGHT, GREEN, GREEN_DARK
from .walls import bands, blob, frame, clear_of_clock

KEY = "tonglau"

PAINT, PAINT_D = "#e6eadb", "#d4dac6"
TILE, TILE_L, GROUT = "#7fbfa0", "#a3d6bc", "#d8ebe0"
STEEL, STEEL_D = "#6fa88e", "#4e8068"
RED, RED_D, GOLD = "#c8302c", "#8e1e1c", "#e8b94a"


def darker(col):
    return "#%02x%02x%02x" % tuple(int(int(col[i:i + 2], 16) * 0.72) for i in (1, 3, 5))


def tonglau_flat(c):
    """A tong lau flat: a pale painted wall over mint-green tiles, a steel-framed window with a grille
    onto packed towers, neon signs and a bamboo laundry pole; a tear-off calendar and a red fai chun
    over the desk; a red altar shelf with its lamps and incense over the table."""
    bands(c, TONGLAU_BANDS)
    # damp stains in the paint, faint
    for y in range(3, 17):
        for x in range(2, 114):
            if (x * 11 + y * 7) % 37 == 0 and clear_of_clock(x, y):
                c.dots([(x, y)], PAINT_D)
    # the tiles: vertical grout every 3 columns (the rows are bands)
    for x in range(2, 114, 3):
        c.rect(x, 19, x, 30, GROUT)
    # the window (above the top bunk): a green-painted steel frame, dusk over the packed towers
    c.rect(2, 2, 33, 15, STEEL_D)
    c.rect(3, 3, 32, 14, "#f4b48a")
    c.rect(3, 3, 32, 4, "#9a8fc0")
    c.rect(3, 5, 32, 5, "#d99aa8")
    for x0, x1, top, col in ((3, 7, 5, "#cfc6b8"), (8, 11, 7, "#a8b8b0"), (12, 17, 4, "#e2d6c0"),
                             (18, 22, 6, "#b9a8a0"), (23, 27, 4, "#c8d0d8"), (28, 32, 6, "#d6c2a8")):
        c.rect(x0, top, x1, 14, col)
        for wy in range(top + 1, 15, 2):
            for wx in range(x0 + 1, x1 + 1, 2):
                c.dots([(wx, wy)], "#ffe08a" if (wx * 5 + wy * 3) % 7 < 2 else darker(col))
    # neon: a red vertical sign with yellow bars, a cyan one with a pink border, a pink stripe
    c.rect(9, 6, 11, 14, RED); c.rect(9, 6, 11, 6, "#ff7a6a")
    for y in (8, 10, 12):
        c.rect(10, y, 10, y, "#ffe45a")
    c.rect(23, 8, 29, 10, "#ff5fae")
    c.rect(24, 9, 28, 9, "#5fe8ff")
    c.rect(14, 10, 16, 14, "#2a2238"); c.rect(15, 11, 15, 13, "#ff5fae")
    # a bamboo laundry pole with clothes
    c.rect(3, 6, 32, 6, "#c9b070")
    for x0, col in ((4, "#5b7fc7"), (20, "#f2f2ee"), (30, "#e5484d")):
        c.rect(x0, 7, x0 + 1, 8, col)
    # the frame: a mullion, a few grille bars, the sill
    c.rect(17, 3, 18, 14, STEEL); c.rect(18, 3, 18, 14, STEEL_D)
    for x in (7, 12, 23, 28):
        c.rect(x, 3, x, 14, "#7f9a8c")
    c.rect(1, 15, 34, 15, "#bfc8b8"); c.rect(1, 16, 34, 16, "#9aa494")
    # a tear-off daily calendar
    c.dots([(43, 4)], "#7a7f88")
    c.rect(39, 5, 47, 16, "#ffffff")
    c.rect(39, 5, 47, 7, RED)
    c.rect(41, 6, 45, 6, GOLD)
    # the big date
    c.rect(41, 9, 42, 9, "#2b2d36"); c.rect(42, 10, 42, 13, "#2b2d36"); c.rect(41, 13, 43, 13, "#2b2d36")
    c.rect(44, 9, 46, 9, "#2b2d36"); c.rect(46, 10, 46, 10, "#2b2d36"); c.rect(44, 11, 46, 11, "#2b2d36")
    c.rect(44, 12, 44, 12, "#2b2d36"); c.rect(44, 13, 46, 13, "#2b2d36")
    c.rect(40, 15, 46, 15, "#d8d4cc")
    c.rect(39, 16, 47, 16, "#eae6de")
    # a red fai chun, a diamond with gold
    for d in range(0, 5):
        c.rect(53 - d, 6 + d, 53 + d, 6 + d, RED)
        c.rect(53 - d, 14 - d, 53 + d, 14 - d, RED)
    c.rect(53, 8, 53, 12, GOLD); c.rect(51, 10, 55, 10, GOLD); c.dots([(52, 9), (54, 11), (52, 11), (54, 9)], GOLD)
    c.dots([(53, 15), (53, 16)], GOLD)
    # the altar shelf: a red cabinet under a little roof, a gold plaque, two red lamps, an incense pot
    c.rect(80, 4, 100, 5, RED_D)
    c.rect(79, 5, 101, 5, GOLD)
    c.rect(81, 6, 99, 17, RED)
    c.rect(81, 6, 81, 17, RED_D); c.rect(99, 6, 99, 17, RED_D)
    c.rect(87, 7, 93, 13, GOLD)
    c.rect(88, 8, 92, 12, RED_D)
    for y in (8, 10, 12):
        c.rect(89, y, 91, y, GOLD)
    for x in (83, 96):
        c.rect(x, 9, x + 1, 9, "#ff9a6a")
        c.rect(x, 10, x + 1, 13, "#ff5a3a")
        c.dots([(x, 10)], "#ffd0a0")
        c.rect(x, 14, x + 1, 14, GOLD)
    c.rect(86, 15, 94, 15, "#f39a2b"); c.dots([(87, 14), (89, 14), (91, 14), (93, 14)], "#f39a2b")
    c.rect(79, 16, 101, 16, GOLD); c.rect(79, 17, 101, 17, "#a8812f")
    # incense pot on the ledge, sticks, smoke
    c.rect(88, 18, 92, 19, GOLD); c.rect(89, 20, 91, 20, "#a8812f")
    for x in (89, 90, 91):
        c.rect(x, 15 if x == 90 else 16, x, 17, "#8a3a2a")
    c.dots([(89, 15), (91, 15), (90, 14)], "#ff8a3a")


# ceiling 0-1, painted wall 2-16, tile cap 17-18, tiles 19-30 (grout every 3 rows), skirting 31-32
TONGLAU_BANDS = [[0, 1, "#f4f4ec"], [1, 1, "#cfd4c2"], [2, 15, PAINT], [17, 1, STEEL_D], [18, 1, "#5f9a7e"],
                 [19, 12, TILE], [21, 1, GROUT], [24, 1, GROUT], [27, 1, GROUT], [30, 1, GROUT],
                 [31, 1, "#3f6e58"], [32, 1, "#2f5444"]]


def tonglau_terrazzo(c):
    """Grey terrazzo: speckled chips of white, black and green, and a brass divider strip."""
    bands(c, TERRAZZO_BANDS)
    for y in range(34, 40):
        for x in range(1, 115):
            k = (x * 13 + y * 29) % 17
            if k == 0:
                c.dots([(x, y)], "#f4f2ea")
            elif k == 5:
                c.dots([(x, y)], "#4a4a4a")
            elif k == 9:
                c.dots([(x, y)], "#6fa88e")
            elif k == 13:
                c.dots([(x, y)], "#c8a080")
    for x in (38, 77):
        c.rect(x, 34, x, 39, "#c99a3e")


TERRAZZO_BANDS = [[33, 1, "#8f9088"], [34, 6, "#b9b8ae"]]


def tonglau_bunk(c):
    """A green-painted metal bunk bed: the top bunk's rail and a folded blanket above, a ladder at the
    foot; below, a pillow on a cool bamboo mat and a pink peony quilt."""
    MET, MET_D, MET_L = "#5f9a7e", "#3f6e58", "#86c0a4"
    # posts
    for x in (4, 31):
        c.rect(x, 16, x, 38, MET)
        c.dots([(x + 1, y) for y in range(17, 38, 3)], MET_D) if x == 4 else None
    c.dots([(4, 39), (31, 39)], MET_D)
    # the top bunk: rail, a striped mattress edge, a folded blanket
    c.rect(5, 16, 30, 16, MET_L)
    c.rect(5, 17, 30, 18, "#f0e8d6")
    c.rect(5, 18, 30, 18, "#d8ccb4")
    for x in range(6, 30, 3):
        c.dots([(x, 17)], "#7f9fc0")
    c.rect(5, 19, 30, 20, MET)
    c.rect(5, 20, 30, 20, MET_D)
    # a ladder on the foot end
    c.rect(33, 16, 33, 38, MET_D)
    for y in range(19, 37, 4):
        c.rect(31, y, 33, y, MET_D)
    # the lower bunk's head rail
    c.rect(5, 24, 30, 24, MET)
    for x in range(8, 29, 4):
        c.rect(x, 21, x, 24, MET_D)
    # pillow on a bamboo mat
    MAT, MAT_D = "#e2cc8a", "#c4a960"
    c.rect(5, 30, 30, 32, MAT)
    for x in range(6, 30, 2):
        c.rect(x, 30, x, 32, MAT_D)
    c.rect(8, 27, 27, 27, "#ffffff")
    c.rect(7, 28, 28, 29, "#ffffff")
    c.rect(7, 29, 28, 29, "#e3ddd0")
    c.rect(7, 28, 9, 29, "#f6c6d0"); c.rect(26, 28, 28, 29, "#f6c6d0")
    # the peony quilt
    Q, Q_D = "#f4a6b6", "#d9839a"
    c.rect(5, 33, 30, 36, Q)
    c.rect(5, 33, 30, 33, "#fbd0da")
    c.rect(5, 36, 30, 36, Q_D)
    for x, y in ((8, 34), (15, 35), (21, 34), (27, 35)):
        c.dots([(x, y)], "#d9304a")
        c.dots([(x - 1, y), (x + 1, y)], "#ef5a6e")
        c.dots([(x + 2, y + 1 if y < 35 else y - 1)], "#5c9a5a")
    # the bottom rail
    c.rect(4, 37, 31, 37, MET)
    c.rect(5, 37, 30, 37, MET_L)


def tonglau_desk(c):
    """A varnished desk with a glass top over a green metal frame and a drawer, a beige monitor, a red
    thermos flask, a round red plastic stool; a woven plastic mat under it."""
    # a striped woven plastic mat
    for x in range(35, 79):
        c.rect(x, 37, x, 39, "#5b7fc7" if (x // 3) % 2 else "#e9eef6")
    c.rect(35, 37, 78, 37, "#3e5c8a"); c.rect(35, 39, 78, 39, "#3e5c8a")
    # the top: glass over wood, and the green metal frame
    c.rect(37, 27, 77, 27, "#cfe9ec")
    c.rect(37, 28, 77, 28, "#b98a56")
    c.rect(37, 29, 77, 29, "#8a5a3a")
    c.rect(38, 30, 39, 37, "#4e8068"); c.rect(75, 30, 76, 37, "#4e8068")
    c.rect(40, 34, 74, 34, "#4e8068")
    # a drawer under the top
    c.rect(61, 30, 74, 32, "#a87848"); c.rect(61, 32, 74, 32, "#8a5a3a")
    c.rect(66, 31, 69, 31, "#c9c2b5")
    # monitor
    c.rect(60, 17, 73, 25, "#d8d2c0")
    c.rect(61, 18, 72, 24, "#2a2f37")
    c.rect(60, 25, 73, 25, "#bfb8a6")
    c.rect(66, 26, 67, 26, "#bfb8a6")
    # a red thermos flask with a gold band
    c.rect(75, 20, 77, 26, RED)
    c.rect(75, 19, 77, 19, "#2b2d36")
    c.rect(75, 22, 77, 22, GOLD)
    c.dots([(75, 21), (75, 24)], "#e86060")
    c.rect(74, 26, 78, 26, RED_D)
    # a little pot of a lucky bamboo
    c.rect(39, 24, 42, 26, "#e9eef6"); c.rect(39, 24, 42, 24, "#cfd8e4")
    c.rect(40, 19, 40, 23, "#7fb26a"); c.rect(41, 20, 41, 23, "#6a9a58")
    c.dots([(39, 19), (42, 20), (39, 21)], GREEN)
    # a round red plastic stool behind
    c.rect(45, 29, 54, 29, "#e5484d")
    c.rect(44, 30, 55, 30, RED)
    c.rect(48, 30, 51, 30, "#8e1e1c")
    for y in range(31, 37):
        d = (y - 31) // 2
        c.dots([(45 - d, y), (54 + d, y)], RED)
    c.rect(45, 33, 54, 33, RED)


def tonglau_chachaan(c):
    """A cha chaan teng table: a pale green formica top with a steel edge on a chromed foot, folding chair
    legs behind it, a cup of milk tea and a cutlery tin; a green enamel lampshade hangs over it."""
    # the lamp: a flex, a green enamel cone, the bulb
    c.rect(109, 0, 109, 11, "#2b2d36")
    c.rect(107, 12, 111, 12, "#3f6e58")
    c.rect(106, 13, 112, 13, "#4e8068")
    c.rect(104, 14, 114, 14, "#5f9a7e")
    c.rect(103, 15, 115, 15, "#5f9a7e")
    c.rect(103, 16, 115, 16, "#f4f4ec")
    c.rect(108, 16, 110, 17, "#fff4c2")
    # folding chair legs behind
    for x in (87, 106):
        c.rect(x, 31, x, 38, "#9aa3b5")
    c.dots([(86, 38), (107, 38)], "#6f777f")
    # the table: a formica top, its steel edge, a chromed column and foot
    c.rect(81, 29, 113, 29, "#fbf8ee")
    c.rect(80, 30, 114, 30, "#e8e2d0")
    c.rect(80, 31, 114, 31, "#c9ced3")
    c.rect(80, 32, 114, 32, "#8f979f")
    c.rect(96, 33, 98, 36, "#b7bec6"); c.rect(98, 33, 98, 36, "#8f979f")
    c.rect(91, 37, 103, 37, "#b7bec6")
    c.rect(89, 38, 105, 38, "#8f979f")
    # a thick white cup of milk tea on its saucer
    c.rect(86, 25, 89, 28, "#fbf7ee")
    c.rect(86, 25, 89, 25, "#c08a50")
    c.dots([(90, 26), (90, 27)], "#fbf7ee")
    c.rect(85, 29, 91, 29, "#e6e6e2")
    # a cutlery tin with chopsticks and spoons
    c.rect(80, 24, 83, 28, "#b7bec6"); c.rect(80, 24, 83, 24, "#dfe3e7")
    c.rect(81, 20, 81, 23, "#d9b45a"); c.rect(82, 21, 82, 23, "#d9b45a"); c.dots([(83, 21), (83, 22)], "#dfe3e7")


THEME = {"title": "Hong Kong tong lau", "wall": "tonglau_flat", "floor": "tonglau_terrazzo",
         "bed": "tonglau_bunk", "desk": "tonglau_desk", "table": "tonglau_chachaan"}

WALLS = {"tonglau_flat": ("Tong lau flat", tonglau_flat, TONGLAU_BANDS)}
FLOORS = {"tonglau_terrazzo": ("Terrazzo", tonglau_terrazzo, TERRAZZO_BANDS)}
BEDS = {"tonglau_bunk": ("Metal bunk bed", tonglau_bunk,
                         {"sleeper": [6, 19], "quilt": [5, 31, 30, 36], "hit": [2, 16, 32, 24]})}
DESKS = {"tonglau_desk": ("Glass-top desk", tonglau_desk, {})}
TABLES = {"tonglau_chachaan": ("Cha chaan teng table", tonglau_chachaan,
                               {"seat": [84, 17], "food": [104, 22], "front": [80, 30, 114, 38],
                                "hit": [79, 20, 37, 20]})}
CLOCKS = {"tonglau_flat": dict(shape="round", rim=RED, face="#fff8e6", ticks="#3f6e58")}
