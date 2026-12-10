"""What every room piece is drawn with: a canvas the size of the whole office (116x40 cells, the
office's own coordinates), empty (transparent) until a piece paints it."""

W, H = 116, 40

WOOD, WOOD_DARK, WOOD_LIGHT = "#a06a43", "#8a5a3a", "#b9825a"
GREEN, GREEN_DARK, POT, POT_RIM = "#5c9a5a", "#467a33", "#c0703a", "#a85f30"


class Canvas:
    def __init__(self):
        self.g = [[None] * W for _ in range(H)]

    def rect(self, x0, y0, x1, y1, c):
        """Fills x0..x1 by y0..y1 (both ends included) with c (None clears)."""
        for y in range(max(0, y0), min(H - 1, y1) + 1):
            for x in range(max(0, x0), min(W - 1, x1) + 1):
                self.g[y][x] = c

    def dots(self, pts, c):
        for x, y in pts:
            if 0 <= x < W and 0 <= y < H:
                self.g[y][x] = c

    def get(self, x, y):
        return self.g[y][x]
