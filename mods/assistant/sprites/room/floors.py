"""The office's floors: rows 33-39 under the skirting. Each floor gives `bands` (its rows as [first
row, rows, color], plank lines included) that office.js runs on past both sides of the picture, and
draws the picture itself (the bands plus any joints or pattern)."""


def oak(c):
    """Light oak planks: two plank lines across, joints staggered."""
    for y, h, color in OAK_BANDS:
        c.rect(0, y, 115, y + h - 1, color)
    for x, y0, y1 in ((18, 33, 34), (50, 33, 34), (84, 33, 34), (34, 36, 37), (68, 36, 37), (102, 36, 37),
                      (10, 39, 39), (58, 39, 39), (94, 39, 39)):
        c.rect(x, y0, x, y1, "#b3895d")


OAK_BANDS = [[33, 7, "#c49a6c"], [35, 1, "#b3895d"], [38, 1, "#b3895d"]]



def bands(c, rows):
    for y, h, color in rows:
        c.rect(0, y, 115, y + h - 1, color)


def walnut(c):
    """Dark walnut planks with a soft sheen along each board and staggered joints."""
    bands(c, WALNUT_BANDS)
    for x, y0, y1 in ((22, 33, 34), (60, 33, 34), (96, 33, 34), (8, 36, 37), (42, 36, 37), (80, 36, 37),
                      (30, 39, 39), (70, 39, 39), (108, 39, 39)):
        c.rect(x, y0, x, y1, "#4f3324")
    for x0, y, n in ((6, 33, 5), (70, 33, 6), (50, 36, 4), (90, 36, 5), (14, 39, 4), (84, 39, 4)):
        c.rect(x0, y, x0 + n, y, "#86604a")


WALNUT_BANDS = [[33, 7, "#6e4a35"], [35, 1, "#4f3324"], [38, 1, "#4f3324"]]


def tatami(c):
    """Straw tatami mats, a woven texture with dark cloth borders where the mats meet."""
    bands(c, TATAMI_BANDS)
    for x, y0, y1 in ((38, 33, 35), (88, 33, 35), (14, 37, 39), (64, 37, 39), (106, 37, 39)):
        c.rect(x, y0, x + 1, y1, "#4d5b44")
    for x in range(3, 113, 6):
        c.dots([(x, 34), (x + 3, 38)], "#bcae72")


TATAMI_BANDS = [[33, 1, "#d3c690"], [34, 1, "#c7ba80"], [35, 1, "#d3c690"], [36, 1, "#4d5b44"],
                [37, 1, "#d3c690"], [38, 1, "#c7ba80"], [39, 1, "#d3c690"]]


def ondol(c):
    """Glossy yellow-brown jangpan over the ondol: long printed planks, staggered joints and a shine."""
    bands(c, ONDOL_BANDS)
    for x, y0, y1 in ((20, 33, 35), (58, 33, 35), (94, 33, 35), (8, 37, 39), (40, 37, 39), (76, 37, 39),
                      (108, 37, 39)):
        c.rect(x, y0, x, y1, "#c08a45")
    for x0, y, n in ((4, 34, 6), (30, 34, 9), (66, 34, 7), (100, 34, 5), (16, 38, 8), (48, 38, 10), (84, 38, 7)):
        c.rect(x0, y, x0 + n, y, "#efcb8a")
    for x0, y, n in ((26, 35, 4), (70, 35, 5), (54, 39, 3), (90, 39, 4)):
        c.rect(x0, y, x0 + n, y, "#d29b52")


ONDOL_BANDS = [[33, 7, "#dfac62"], [33, 1, "#c99550"], [36, 1, "#c08a45"]]


def parquet(c):
    """Honey oak parquet laid in a herringbone: short slats meeting in zigzags, a soft sheen."""
    bands(c, PARQUET_BANDS)
    A, B, SEAM = "#c99460", "#b9824f", "#9c6a3c"
    for y in range(33, 40):
        for x in range(1, 115):
            k = (x // 4) % 2
            u = (x + y) % 4 if k == 0 else (x - y) % 4
            col = A if k == 0 else B
            if u == 0:
                col = SEAM
            c.dots([(x, y)], col)
    c.rect(1, 33, 114, 33, "#a8743f")


PARQUET_BANDS = [[33, 1, "#a8743f"], [34, 6, "#c08b57"]]


def carpet(c):
    """A casino-style hotel carpet: deep red with gold and burgundy medallions in a repeat."""
    bands(c, CARPET_BANDS)
    GOLD, GOLD_D, DARK = "#c99a3e", "#8f6a2a", "#4d1019"
    for cx in range(6, 112, 10):
        cy = 36
        c.dots([(cx, cy - 2), (cx - 2, cy), (cx + 2, cy), (cx, cy + 2)], GOLD)
        c.dots([(cx - 1, cy - 1), (cx + 1, cy - 1), (cx - 1, cy + 1), (cx + 1, cy + 1)], GOLD_D)
        c.dots([(cx, cy)], "#e0b85e")
        for dx in (5,):
            if cx + dx < 114:
                c.dots([(cx + dx, 34), (cx + dx, 38), (cx + dx - 1, 36), (cx + dx + 1, 36)], DARK)
                c.dots([(cx + dx, 36)], GOLD_D)
    c.rect(1, 33, 114, 33, "#54121b")


CARPET_BANDS = [[33, 1, "#54121b"], [34, 6, "#6e1a25"]]

VARIANTS = {
    "oak": ("Oak", oak, OAK_BANDS),
    "walnut": ("Walnut", walnut, WALNUT_BANDS),
    "tatami": ("Tatami", tatami, TATAMI_BANDS),
    "ondol": ("Ondol jangpan", ondol, ONDOL_BANDS),
    "parquet": ("Parquet", parquet, PARQUET_BANDS),
    "carpet": ("Hotel carpet", carpet, CARPET_BANDS),
}
