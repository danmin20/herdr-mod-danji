"""The office's tables, each with its own light over it (draw within x 78-115, y 0-39). Seen from the
front, like the bed. Each table gives:
  seat   [x, y]: where office.js puts the secretary (24x18) while it eats, behind the table
  food   [x, y]: where the 8x8 food goes (on a plate or the table top)
  front  [x0, y0, x1, y1]: the cells cut out as the table's front, drawn over the seated secretary
         (so its body below the table top is hidden: the sprite's rows from about 11 down)
  hit    [x, y, w, h]: the table's click area"""
from .base import WOOD, WOOD_DARK, WOOD_LIGHT, GREEN, GREEN_DARK

IRON, CREAM, ORANGE = "#2b2d36", "#fbf7ee", "#f08a24"


def dining(c):
    """A dining table with a white cloth and a red checked hem, a plate set, a glass of water, a vase of
    flowers; a brass pendant lamp over it."""
    c.rect(109, 0, 109, 12, "#5f6e84")
    c.rect(107, 13, 111, 13, "#e3b75a")
    c.rect(106, 14, 112, 14, "#e3b75a")
    c.rect(105, 15, 113, 15, "#e3b75a")
    c.rect(105, 16, 113, 16, "#c99a3e")
    c.rect(108, 17, 110, 17, "#fff4c2")
    c.rect(82, 36, 83, 38, WOOD_DARK)
    c.rect(111, 36, 112, 38, WOOD_DARK)
    c.rect(80, 30, 114, 31, "#fdfbf6")
    c.rect(80, 32, 114, 32, "#e4dccb")
    c.rect(80, 33, 114, 34, "#f4efe3")
    for x in range(80, 115):
        c.dots([(x, 35)], "#c8453b" if x % 2 == 0 else "#fbf7ee")
    c.rect(105, 29, 112, 29, "#dfe7f1")
    c.rect(106, 30, 111, 30, "#c3d0e2")
    c.rect(103, 29, 103, 30, "#9aa3b5"); c.rect(114, 29, 114, 30, "#9aa3b5")
    c.rect(85, 27, 86, 29, "#cfe8f5")
    c.rect(85, 28, 86, 29, "#9fd0ec")
    c.rect(81, 28, 83, 30, "#5b7fc7")
    c.dots([(82, 27)], "#5b7fc7")
    c.dots([(82, 25), (82, 26), (81, 25), (83, 24)], GREEN_DARK)
    c.dots([(81, 23), (83, 23), (82, 22), (84, 24)], "#e5484d")
    c.dots([(82, 23)], "#f2c84b")


def kotatsu(c):
    """A kotatsu: a low square table with a thick quilted futon spreading over the floor, a wooden top
    board, a bowl of mandarins; the secretary sits on the floor behind it, tucked in to the chest. A
    round paper lantern hangs over it."""
    # paper lantern (chochin)
    c.rect(109, 0, 109, 6, "#5f6e84")
    c.rect(107, 7, 111, 7, "#3a2a33")
    c.rect(106, 8, 112, 8, "#f6e2b8")
    c.rect(105, 9, 113, 14, "#f6e2b8")
    c.rect(106, 15, 112, 15, "#f6e2b8")
    c.rect(107, 9, 111, 14, "#fff3d6")
    for y in (10, 12, 14):
        c.rect(105, y, 113, y, "#e2bf86")
    c.rect(107, 11, 111, 11, "#fff9e8")
    c.rect(108, 12, 110, 12, "#c8453b")
    c.rect(107, 16, 111, 16, "#3a2a33")
    c.dots([(109, 17)], "#c8453b")
    # futon skirt, spreading onto the floor
    FUT, FUT_D, FUT_L, STITCH = "#c95c4c", "#a6463b", "#dc7a66", "#f3c3a8"
    rows = {32: (80, 113), 33: (80, 113), 34: (79, 114), 35: (79, 114), 36: (78, 115), 37: (78, 115),
            38: (78, 115), 39: (78, 115)}
    for y, (a, b) in rows.items():
        c.rect(a, y, b, y, FUT)
        c.dots([(a, y)], FUT_D)
        c.dots([(b, y)], FUT_D)
    c.rect(80, 32, 113, 32, FUT_D)
    for x in (88, 97, 106):
        c.rect(x, 35, x, 39, FUT_D)
        c.rect(x + 1, 36, x + 1, 39, FUT_L)
    c.rect(78, 39, 115, 39, "#8e3b32")
    c.rect(79, 38, 114, 38, "#f0d9b5")
    for x in range(80, 114, 2):
        c.dots([(x, 38)], "#e3c08e")
    for x in range(82, 112, 6):
        c.dots([(x + 1, 33), (x, 34), (x + 2, 34), (x + 1, 35)], STITCH)
        c.dots([(x + 1, 34)], "#f7e2c4")
    # top board
    c.rect(80, 30, 113, 30, WOOD_LIGHT)
    c.rect(79, 31, 114, 31, WOOD_DARK)
    c.dots([(80, 30), (113, 30)], WOOD)
    # mandarins in a bowl
    c.rect(80, 28, 88, 28, "#5b7fc7")
    c.rect(81, 29, 87, 29, "#3e5fa3")
    for x0, y0 in ((80, 25), (85, 25), (82, 22)):
        c.rect(x0 + 1, y0, x0 + 2, y0, ORANGE)
        c.rect(x0, y0 + 1, x0 + 3, y0 + 2, ORANGE)
        c.dots([(x0, y0 + 2), (x0 + 3, y0 + 2)], "#d46f17")
        c.dots([(x0 + 1, y0 + 1)], "#fbc27a")
    c.rect(84, 26, 84, 27, "#d46f17")
    c.dots([(84, 21)], GREEN_DARK)
    c.dots([(85, 21)], GREEN)

def cafe(c):
    """A little cafe table with a blue gingham cloth on a black iron foot, a bentwood chair's legs behind
    it, a cup of coffee; an Edison bulb hangs over it."""
    # Edison bulb
    c.rect(110, 0, 110, 12, IRON)
    c.rect(109, 13, 111, 14, "#c99a3e")
    c.rect(109, 15, 111, 15, "#f2c26a")
    c.rect(108, 16, 112, 18, "#f2c26a")
    c.rect(109, 19, 111, 19, "#e0a948")
    c.dots([(109, 16), (111, 16), (110, 17)], "#fff4c2")
    c.dots([(110, 18)], "#ffde7a")
    c.dots([(108, 17), (112, 17)], "#e0a948")
    # chair legs behind, and the table's iron foot
    c.dots([(88, 36), (87, 37), (87, 38), (106, 36), (107, 37), (107, 38)], "#6b4630")
    c.rect(96, 36, 98, 37, IRON)
    c.rect(93, 38, 101, 38, IRON)
    # cloth
    BLUE, BLUE_D = "#a9c3e6", "#6f93cc"
    c.rect(83, 30, 111, 30, "#fdfbf6")
    for y in range(31, 36):
        for x in range(82, 113):
            if (y == 35 and x in (82, 83, 111, 112)) or (y == 34 and x in (82, 112)):
                continue
            col = CREAM
            if x % 2 == 0 and y % 2 == 1:
                col = BLUE_D
            elif x % 2 == 0 or y % 2 == 1:
                col = BLUE
            c.dots([(x, y)], col)
    c.dots([(82, 30), (112, 30)], "#e4dccb")
    # coffee cup on a saucer
    c.rect(83, 26, 85, 28, CREAM)
    c.rect(83, 26, 85, 26, "#6b4630")
    c.dots([(82, 27)], CREAM)
    c.rect(82, 29, 86, 29, "#dfe7f1")


def rustic(c):
    """A farmhouse plank table with a bench in front, a loaf of bread on a board, a jug of milk; an iron
    lantern with a candle hangs over it."""
    # lantern on a chain
    for y in range(0, 10):
        c.dots([(109, y)], "#3a3a40" if y % 2 == 0 else "#6b6b74")
    c.dots([(108, 10), (110, 10)], "#3a3a40")
    c.rect(108, 11, 110, 11, "#3a3a40")
    c.rect(106, 12, 112, 12, "#3a3a40")
    c.rect(106, 13, 112, 18, "#3a3a40")
    c.rect(107, 13, 111, 18, "#ffd27a")
    c.rect(109, 13, 109, 18, "#3a3a40")
    c.rect(107, 16, 108, 18, "#ffe9a8")
    c.rect(110, 16, 111, 18, "#ffe9a8")
    c.dots([(108, 15), (110, 15)], "#f28a2e")
    c.rect(105, 19, 113, 19, "#3a3a40")
    # table: plank top, apron, trestle legs
    c.rect(80, 30, 114, 30, WOOD_LIGHT)
    c.rect(79, 31, 115, 31, WOOD)
    for x in (88, 97, 106):
        c.dots([(x, 30), (x, 31)], WOOD_DARK)
    c.rect(81, 32, 113, 32, "#6e4630")
    c.rect(81, 33, 83, 38, WOOD_DARK)
    c.rect(111, 33, 113, 38, WOOD_DARK)
    # bench in front
    c.rect(84, 33, 110, 33, WOOD_LIGHT)
    c.rect(84, 34, 110, 35, WOOD)
    c.rect(84, 35, 110, 35, WOOD_DARK)
    c.rect(87, 36, 88, 38, WOOD_DARK)
    c.rect(106, 36, 107, 38, WOOD_DARK)
    # bread on a board
    c.rect(80, 29, 87, 29, "#c99566")
    c.rect(81, 27, 86, 28, "#d39a52")
    c.rect(82, 26, 85, 26, "#e0b06a")
    c.dots([(82, 27), (84, 27), (86, 28)], "#a8743a")


def marble(c):
    """A round white marble table on a tulip foot, a little vase with a eucalyptus sprig; a frosted globe
    lamp on a brass rod hangs over it."""
    BRASS = "#c99a3e"
    c.rect(109, 0, 109, 9, BRASS)
    c.rect(108, 10, 110, 10, BRASS)
    globe = {11: (107, 111), 12: (106, 112), 13: (105, 113), 14: (105, 113), 15: (105, 113), 16: (106, 112),
             17: (107, 111)}
    for y, (a, b) in globe.items():
        c.rect(a, y, b, y, "#f4efe3")
    c.rect(107, 12, 111, 16, "#fff9e8")
    c.rect(108, 13, 110, 15, "#fffdf6")
    c.dots([(105, 15), (106, 16), (107, 17), (111, 17), (112, 16), (113, 15)], "#e4dccb")
    # top slab
    MAR, MAR_E, VEIN, UNDER, LINE = "#f7f5f1", "#e2ded8", "#b9b6bf", "#a9a4b2", "#8f8a99"
    c.rect(82, 30, 112, 30, MAR)
    c.rect(81, 31, 113, 31, MAR_E)
    c.dots([(84, 31), (85, 30), (93, 31), (94, 31), (101, 30), (102, 31), (109, 31), (110, 30)], VEIN)
    c.dots([(82, 30), (112, 30)], MAR_E)
    c.dots([(81, 31), (113, 31)], LINE)
    c.rect(82, 32, 112, 32, UNDER)
    # tulip foot
    c.rect(88, 33, 106, 33, MAR_E)
    c.rect(90, 34, 104, 34, MAR_E)
    c.rect(93, 35, 101, 35, MAR_E)
    c.rect(95, 36, 99, 36, MAR_E)
    c.rect(92, 37, 102, 37, MAR_E)
    c.rect(89, 38, 105, 38, UNDER)
    c.dots([(91, 33), (92, 34), (99, 35), (96, 37)], VEIN)
    for y, a, b in ((33, 88, 106), (34, 90, 104), (35, 93, 101), (36, 95, 99), (37, 92, 102)):
        c.dots([(a, y), (b, y)], LINE)
    c.rect(89, 38, 105, 38, LINE)
    # vase with a eucalyptus sprig
    c.rect(83, 27, 85, 29, "#e9a99b")
    c.dots([(84, 26)], "#e9a99b")
    c.dots([(84, 25), (84, 24), (83, 23), (85, 22), (84, 21)], "#6f8f7a")
    c.dots([(83, 24), (85, 23), (83, 22), (85, 25)], "#9cbfa6")


def roomservice(c):
    """A room service trolley: a white cloth to the floor over a trolley on gold wheels, a silver cloche,
    a red rose in a bud vase; a gold chandelier hangs over it."""
    GOLD, GOLD_DARK, GLOW = "#d4a94e", "#a87d2e", "#fff4c2"
    # chandelier: a rod, gold arms, candle bulbs, crystal drops
    c.rect(109, 0, 109, 8, GOLD)
    c.rect(107, 9, 111, 9, GOLD)
    c.rect(103, 12, 115, 12, GOLD); c.rect(104, 13, 114, 13, GOLD_DARK)
    c.rect(109, 10, 109, 14, GOLD)
    c.dots([(104, 11), (114, 11), (106, 10), (112, 10)], GOLD)
    for x in (104, 109, 114):
        c.rect(x, 9 if x != 109 else 7, x, 10 if x != 109 else 8, "#fbf7ee")
        c.dots([(x, 8 if x != 109 else 6)], GLOW)
    c.dots([(105, 14), (109, 15), (113, 14), (107, 14), (111, 14)], "#e8f4fb")
    c.dots([(109, 16)], "#bfe3f5")
    # trolley: cloth top and skirt, gold wheels
    CLOTH, SHADE, FOLD = "#fdfbf6", "#e4dccb", "#efe9dc"
    c.rect(81, 30, 113, 30, CLOTH)
    c.rect(80, 31, 114, 31, "#f6f1e6")
    c.rect(81, 32, 113, 36, CLOTH)
    for x in range(84, 112, 5):
        c.rect(x, 32, x, 36, FOLD)
    c.rect(81, 32, 113, 32, SHADE)
    c.rect(81, 36, 113, 36, SHADE)
    c.rect(83, 37, 111, 37, GOLD_DARK)
    for x in (84, 110):
        c.rect(x - 1, 38, x + 1, 38, GOLD); c.dots([(x, 39)], "#3a3d47")
    # silver cloche on a plate
    c.rect(80, 29, 90, 29, "#dfe7f1")
    blob = {23: (84, 86), 24: (82, 88), 25: (81, 89), 26: (81, 89), 27: (81, 89), 28: (81, 89)}
    for y, (a, b) in blob.items():
        c.rect(a, y, b, y, "#c3cad3")
    c.rect(82, 25, 84, 25, "#eef2f6"); c.dots([(82, 26)], "#eef2f6")
    c.rect(81, 28, 89, 28, "#9aa3b5")
    c.dots([(85, 22)], "#9aa3b5")
    # a rose in a bud vase
    c.rect(113, 27, 113, 29, "#cfe8f5")
    c.dots([(113, 26), (113, 25), (112, 25)], GREEN_DARK)
    c.dots([(113, 23), (112, 24), (113, 24)], "#c8453b")
    c.dots([(114, 24)], "#e5484d")


def soban(c):
    """A soban: a round low Korean table on curved legs, a pair of brass bowls on it; the secretary sits
    on the floor behind it on a cushion, the table's apron over its lap. A cheongsachorong lantern, red
    over blue silk, hangs over it."""
    # cheongsachorong
    c.rect(109, 0, 109, 5, "#5f6e84")
    c.rect(107, 6, 111, 6, "#c9a24a")
    c.rect(105, 7, 113, 7, "#c8453b")
    c.rect(104, 8, 114, 11, "#d9534a")
    c.rect(104, 12, 114, 15, "#3d5a9a")
    c.rect(105, 16, 113, 16, "#2f4880")
    for x in (106, 109, 112):
        c.rect(x, 8, x, 15, "#fff1c4")
    c.rect(105, 9, 113, 9, "#e8776c")
    c.rect(107, 17, 111, 17, "#c9a24a")
    for x in (107, 109, 111):
        c.rect(x, 18, x, 20, "#c8453b")
    # the cushion's corners peeking out on both sides, on the floor
    CUSH, CUSH_D = "#5b8a6a", "#46705a"
    for a, b in ((78, 80), (113, 115)):
        c.rect(a, 35, b, 37, CUSH)
        c.rect(a, 37, b, 37, CUSH_D)
    # the cushion behind the table (the seated secretary hides it)
    c.rect(91, 26, 104, 28, CUSH); c.rect(92, 26, 103, 26, "#76a585")
    c.dots([(97, 27), (98, 27)], "#e3c08e")
    # the round top, seen a little from above: its far rim, the top, the near edge
    TOP, TOP_L, EDGE, EDGE_D = "#b07a45", "#c99560", "#7e4f2c", "#5f3a20"
    c.rect(89, 28, 104, 28, TOP_L)
    c.rect(84, 29, 109, 29, TOP_L)
    c.rect(81, 30, 112, 30, TOP)
    c.rect(80, 31, 113, 31, EDGE)
    c.rect(81, 32, 112, 32, EDGE_D)
    c.dots([(80, 31), (113, 31)], EDGE_D)
    # the apron, with cloud-shaped cutouts
    c.rect(82, 33, 111, 34, EDGE)
    for x in (88, 96, 104):
        c.rect(x, 34, x + 2, 34, EDGE_D)
    # four curved legs (two seen in front, two behind), on a foot ring
    for x, d in ((83, -1), (109, 1)):
        c.rect(x, 35, x + 1, 36, EDGE)
        c.rect(x + d, 37, x + 1 + d, 38, EDGE)
    for x in (92, 100):
        c.rect(x, 35, x + 1, 38, EDGE_D)
    c.rect(82, 39, 111, 39, EDGE_D)
    # a brass bowl with its lid (yugi) and a little brass cup
    BRASS, BRASS_L, BRASS_D = "#d9b45a", "#f0d58a", "#a8843c"
    x0 = 80
    c.rect(x0 + 2, 24, x0 + 3, 24, BRASS_D)
    c.rect(x0 + 1, 25, x0 + 4, 25, BRASS)
    c.rect(x0, 26, x0 + 5, 26, BRASS_L)
    c.rect(x0, 27, x0 + 5, 28, BRASS)
    c.rect(x0 + 1, 29, x0 + 4, 29, BRASS_D)
    c.dots([(x0 + 1, 27)], BRASS_L)
    c.rect(87, 27, 89, 27, BRASS_L); c.rect(87, 28, 89, 28, BRASS); c.rect(88, 29, 88, 29, BRASS_D)


VARIANTS = {
    "dining": ("Dining table", dining, {"seat": [84, 17], "food": [105, 22], "front": [80, 30, 114, 38],
                                        "hit": [79, 20, 37, 20]}),
    "kotatsu": ("Kotatsu", kotatsu, {"seat": [84, 18], "food": [105, 22], "front": [78, 30, 115, 39],
                                     "hit": [78, 22, 38, 18]}),
    "cafe": ("Cafe table", cafe, {"seat": [84, 17], "food": [104, 22], "front": [79, 30, 113, 38],
                                  "hit": [79, 20, 35, 19]}),
    "rustic": ("Rustic table", rustic, {"seat": [84, 17], "food": [104, 22], "front": [79, 30, 115, 38],
                                        "hit": [79, 20, 37, 19]}),
    "marble": ("Marble table", marble, {"seat": [84, 17], "food": [104, 22], "front": [81, 30, 113, 38],
                                        "hit": [80, 20, 35, 19]}),
    "roomservice": ("Room service", roomservice, {"seat": [84, 17], "food": [102, 22], "front": [80, 30, 114, 39],
                                                  "hit": [79, 20, 36, 20]}),
    "soban": ("Soban", soban, {"seat": [84, 18], "food": [104, 22], "front": [78, 30, 115, 39],
                               "hit": [78, 20, 38, 20]}),
}
