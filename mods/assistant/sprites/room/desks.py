"""The office's desks (draw within x 34-79, y 16-39). The secretary stands at (36, 19) in front of the
desk (its sprite is 24x18), so a chair, if any, goes around x 42-53 behind it. Every desk has a
monitor whose screen is exactly x 61-72 by y 18-24 (office.js lights it there: draw it dark), on a
desk top around row 28. Anything on the floor under it (a rug) is the desk's too."""
from .base import WOOD, WOOD_DARK, WOOD_LIGHT



def office(c):
    """A white office desk with a drawer unit, the monitor, a mug and a memo pad, a blue office chair,
    a red rug under it."""
    CHAIR, CHAIR_LIGHT = "#3e5c8a", "#5b7fc7"
    c.rect(35, 37, 78, 39, "#b85c4a")
    c.rect(35, 37, 78, 37, "#efe3cf"); c.rect(35, 39, 78, 39, "#efe3cf")
    for x in range(37, 78, 3):
        c.dots([(x, 38)], "#efe3cf")
    c.rect(38, 28, 76, 28, "#ece7dd")
    c.rect(38, 29, 76, 29, "#c9c2b5")
    c.rect(39, 30, 40, 37, "#8a8f98")
    c.rect(74, 30, 75, 37, "#8a8f98")
    c.rect(62, 30, 72, 35, "#d8d2c6")
    c.rect(62, 32, 72, 32, "#c9c2b5")
    c.rect(66, 31, 67, 31, "#8a8f98"); c.rect(66, 34, 67, 34, "#8a8f98")
    c.rect(60, 17, 73, 25, "#3a3f47")
    c.rect(61, 18, 72, 24, "#2a2f37")
    c.rect(66, 26, 67, 26, "#3a3f47")
    c.rect(63, 27, 70, 27, "#3a3f47")
    c.rect(74, 25, 75, 27, "#f4f1e8")
    c.dots([(76, 26)], "#f4f1e8")
    c.rect(74, 25, 75, 25, "#6b4a2e")
    c.rect(39, 27, 42, 27, "#f4f1e6")
    c.rect(44, 22, 51, 22, CHAIR)
    c.rect(43, 23, 52, 27, CHAIR)
    c.rect(44, 23, 51, 26, CHAIR_LIGHT)
    c.rect(44, 27, 51, 27, CHAIR)
    c.rect(42, 30, 53, 31, CHAIR)
    c.rect(42, 30, 53, 30, CHAIR_LIGHT)
    c.rect(47, 28, 48, 29, "#3a3f47")
    c.rect(47, 32, 48, 34, "#3a3f47")
    c.rect(43, 35, 52, 35, "#3a3f47")
    c.dots([(43, 36), (47, 36), (48, 36), (52, 36)], "#2a2f37")



def screen(c, bezel, x0=60, y0=17, x1=73, y1=25):
    """The monitor's bezel and its dark screen, exactly x 61-72 by y 18-24 (office.js lights it)."""
    c.rect(x0, y0, x1, y1, bezel)
    c.rect(61, 18, 72, 24, "#2a2f37")


def wooden(c):
    """A warm wooden desk with a shelf of books under it, a cream monitor, a green desk lamp, a wooden
    spindle chair and a sage rug."""
    LAMP, LAMP_DARK, GLOW = "#6f9a6a", "#557a52", "#fff1c4"
    c.rect(36, 37, 77, 39, "#9fb58f")
    c.rect(36, 37, 77, 37, "#f1ead8"); c.rect(36, 39, 77, 39, "#f1ead8")
    c.rect(36, 37, 36, 39, "#f1ead8"); c.rect(77, 37, 77, 39, "#f1ead8")
    for x in range(39, 75, 4):
        c.dots([(x, 38), (x + 1, 38)], "#c5d4b5")
    # top, apron, legs
    c.rect(37, 28, 77, 28, WOOD_LIGHT)
    c.rect(37, 29, 77, 29, WOOD)
    c.rect(38, 30, 76, 30, WOOD_DARK)
    c.rect(38, 31, 39, 37, WOOD); c.rect(39, 31, 39, 37, WOOD_DARK)
    c.rect(75, 31, 76, 37, WOOD); c.rect(76, 31, 76, 37, WOOD_DARK)
    # shelf of books under the top
    c.rect(61, 31, 74, 35, "#7a5236")
    c.rect(61, 36, 74, 36, WOOD_DARK)
    books = [("#5b7fc7", 32), ("#e0b65a", 31), ("#c95a4a", 33), ("#6f9a6a", 32), ("#f2a7b8", 31),
             ("#8f7bc0", 32), ("#efe3cf", 33)]
    for i, (col, top) in enumerate(books):
        c.rect(62 + i, top, 62 + i, 35, col)
    c.rect(70, 34, 73, 35, "#e0b65a"); c.rect(70, 33, 73, 33, "#5b7fc7")
    # monitor
    screen(c, "#efe8da")
    c.rect(60, 25, 73, 25, "#d8cfbd")
    c.rect(66, 26, 67, 26, "#d8cfbd")
    c.rect(64, 27, 69, 27, WOOD_DARK)
    # desk lamp
    c.rect(74, 27, 77, 27, LAMP_DARK)
    c.rect(76, 23, 76, 26, LAMP_DARK)
    c.rect(74, 20, 78, 21, LAMP)
    c.rect(75, 19, 77, 19, LAMP)
    c.rect(74, 21, 78, 21, LAMP_DARK)
    c.rect(75, 22, 77, 22, GLOW)
    # spindle chair behind
    c.rect(43, 21, 52, 22, WOOD)
    c.rect(43, 21, 52, 21, WOOD_LIGHT)
    for x in (43, 46, 49, 52):
        c.rect(x, 23, x, 29, WOOD_DARK)
    c.rect(42, 30, 53, 30, WOOD_LIGHT)
    c.rect(42, 31, 53, 31, WOOD)
    c.rect(43, 32, 43, 36, WOOD_DARK); c.rect(52, 32, 52, 36, WOOD_DARK)
    c.rect(44, 34, 51, 34, WOOD_DARK)


def writing(c):
    """An antique writing desk: mahogany with a gilt edge and turned legs, a little cabinet of
    pigeonholes, a slim monitor framed in dark wood, a green banker's lamp, an inkwell and quill, a
    blue upholstered chair with a gilt frame and a Persian rug."""
    MAH, MAH_DARK, MAH_LIGHT, GILT = "#7a3b26", "#5a2a1b", "#9a5034", "#d4a94e"
    # Persian rug
    c.rect(36, 37, 77, 39, "#8e2f2c")
    c.rect(36, 37, 77, 37, "#2f4a6e"); c.rect(36, 39, 77, 39, "#2f4a6e")
    for x in range(38, 76, 4):
        c.dots([(x, 38)], "#e3c27a"); c.dots([(x + 2, 38)], "#2f4a6e")
    c.dots([(35, 37), (35, 39), (78, 37), (78, 39)], "#efe3cf")
    # top with a gilt edge, apron with a drawer, turned legs
    c.rect(37, 28, 77, 28, MAH_LIGHT)
    c.rect(37, 29, 77, 29, GILT)
    c.rect(38, 30, 76, 31, MAH)
    c.rect(38, 31, 76, 31, MAH_DARK)
    c.rect(54, 30, 60, 30, MAH_LIGHT); c.dots([(57, 30)], GILT)
    for x in (39, 74):
        c.rect(x, 32, x + 1, 36, MAH)
        c.rect(x - 1, 33, x + 2, 33, MAH_LIGHT); c.rect(x - 1, 35, x + 2, 35, MAH_DARK)
        c.dots([(x, 36), (x + 1, 36)], GILT)
    # little cabinet of pigeonholes, an inkwell and quill
    c.rect(37, 22, 44, 27, MAH)
    c.rect(37, 22, 44, 22, MAH_LIGHT)
    c.rect(38, 23, 40, 24, MAH_DARK); c.rect(42, 23, 43, 24, MAH_DARK)
    c.rect(38, 26, 43, 26, MAH_DARK)
    c.dots([(39, 24), (42, 23)], "#fbf7ee")
    c.rect(56, 26, 57, 27, "#2b2d36"); c.dots([(56, 26)], "#4d5d6b")
    c.dots([(58, 25), (59, 24), (59, 23), (60, 22)], "#fbf7ee")
    # monitor in a dark wood frame on a brass foot
    screen(c, "#4a2a1c")
    c.rect(60, 25, 73, 25, MAH_DARK)
    c.rect(66, 26, 67, 26, GILT)
    c.rect(63, 27, 70, 27, GILT)
    # banker's lamp: a green glass shade on a brass stem
    c.rect(73, 27, 78, 27, GILT)
    c.rect(75, 23, 75, 26, GILT)
    c.rect(72, 21, 78, 21, "#2f7a52")
    c.rect(73, 20, 77, 20, "#3f9a68")
    c.rect(72, 22, 78, 22, "#24603f")
    c.dots([(74, 20)], "#8fd3a8")
    c.rect(73, 23, 77, 23, "#fff1c4")
    # an upholstered chair: gilt frame, a blue oval back and seat
    blob = {20: (45, 50), 21: (44, 51), 22: (43, 52), 23: (43, 52), 24: (43, 52), 25: (43, 52), 26: (44, 51),
            27: (45, 50)}
    for y, (a, b) in blob.items():
        c.rect(a, y, b, y, GILT)
    for y, (a, b) in blob.items():
        if 21 <= y <= 26:
            c.rect(a + 1, y, b - 1, y, "#9fb8d6")
    c.dots([(46, 22), (48, 22), (47, 23)], "#bfd2e8")
    c.rect(47, 28, 48, 29, GILT)
    c.rect(42, 30, 53, 30, "#9fb8d6"); c.rect(42, 31, 53, 31, "#7f9cc0")
    c.rect(42, 32, 53, 32, GILT)
    c.rect(43, 33, 43, 36, GILT); c.rect(52, 33, 52, 36, GILT)
    c.dots([(42, 34), (53, 34)], GILT)


def hotel(c):
    """A hotel writing desk: glossy espresso wood with a shine, a black monitor, a gold lamp with a cream
    drum shade, a notepad and pen, a tufted burgundy leather chair with gold studs."""
    WOODD, WOODM, SHINE, GOLD = "#3a2219", "#54321f", "#8a5a3e", "#d4a94e"
    # top, front panel with a drawer, legs
    c.rect(37, 28, 77, 28, "#6a4231")
    c.rect(37, 29, 77, 29, WOODD)
    c.rect(38, 30, 76, 32, WOODM)
    c.rect(38, 32, 76, 32, WOODD)
    c.rect(41, 30, 50, 30, SHINE); c.rect(66, 31, 70, 31, SHINE)
    c.rect(55, 31, 59, 31, GOLD)
    c.rect(38, 33, 40, 37, WOODD); c.rect(74, 33, 76, 37, WOODD)
    c.dots([(39, 33), (75, 33)], SHINE)
    c.dots([(38, 38), (40, 38), (74, 38), (76, 38)], GOLD)
    c.rect(38, 38, 40, 38, GOLD); c.rect(74, 38, 76, 38, GOLD)
    # notepad and pen
    c.rect(38, 27, 42, 27, "#fbf7ee"); c.dots([(43, 27)], GOLD)
    # monitor
    screen(c, "#16171b")
    c.rect(61, 25, 72, 25, "#24262d")
    c.rect(66, 26, 67, 26, "#24262d")
    c.rect(63, 27, 70, 27, "#3a3d47")
    # gold lamp with a cream drum shade
    c.rect(73, 27, 78, 27, GOLD)
    c.rect(75, 22, 76, 26, GOLD)
    c.dots([(74, 24), (77, 24)], GOLD)
    c.rect(73, 17, 78, 21, "#f4ead2")
    c.rect(73, 17, 78, 17, "#fff6dc")
    c.rect(73, 21, 78, 21, "#dccfae")
    c.rect(74, 22, 77, 22, "#fff1c4")
    # tufted leather chair
    BURG, BURG_LIGHT, BURG_DARK = "#6e1a25", "#8e2a36", "#4d1019"
    c.rect(44, 20, 51, 20, BURG)
    c.rect(43, 21, 52, 28, BURG)
    c.rect(44, 21, 51, 27, BURG_LIGHT)
    for y in (22, 25):
        c.dots([(45, y), (48, y), (50, y)], BURG_DARK)
    c.dots([(43, 21), (43, 24), (43, 27), (52, 21), (52, 24), (52, 27)], GOLD)
    c.rect(42, 29, 53, 31, BURG)
    c.rect(42, 29, 53, 29, BURG_LIGHT)
    c.dots([(42, 31), (45, 31), (48, 31), (51, 31), (53, 31)], GOLD)
    c.rect(47, 32, 48, 34, "#24262d")
    c.rect(43, 35, 52, 35, "#24262d")
    c.dots([(43, 36), (47, 36), (48, 36), (52, 36)], GOLD)


VARIANTS = {
    "office": ("Office desk", office, {}),
    "wooden": ("Wooden desk", wooden, {}),
    "writing": ("Writing desk", writing, {}),
    "hotel": ("Hotel desk", hotel, {}),
}
