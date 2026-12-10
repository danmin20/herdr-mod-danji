// Small things that stand before the building's front door: vending machines and parked town bikes
// (Tokyo) and a recycling station (Seoul). Each view is drawn in cells of u px inside a fixed box and
// stands on the box's bottom row; the top rows are kept for winter snow. After dark they take the
// building's night look (a machine's front stays lit), at sunset its warm tint. frontDoor() places a
// town's things where its lobby leaves room.
import { div } from "gpui-kit";
import { SNOW } from "./scene.js";
import { mix } from "./pixel.js";
import { LOBBY_H } from "./styles.js";

// What the building's outside leans toward after dark and at sunset (as styles.js's look()).
const NIGHT = "#1f2740", DUSK = "#ffae72";
function tone(c, time, t = 0.5) {
  if (time === "night") return mix(c, NIGHT, t);
  if (time === "sunset") return mix(c, DUSK, 0.14);
  return c;
}

// Rows of characters as rectangles, one per run along a row, in pal's colors ("." is empty).
// Edges are rounded to whole px so neighbours never gap. flip mirrors the picture.
function paint(rows, pal, u, flip = false) {
  const w = rows[0].length;
  const px = (v) => Math.round(v * u);
  const out = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      const ch = row[x];
      let end = x + 1;
      while (end < row.length && row[end] === ch) end++;
      if (ch !== "." && pal[ch]) {
        const a = flip ? w - end : x, b = flip ? w - x : end;
        out.push(div().absolute().left(px(a)).top(px(y)).w(px(b) - px(a)).h(px(y + 1) - px(y)).bg(pal[ch]));
      }
      x = end;
    }
  });
  return out;
}

const cells = (u, x, y, w, h) => div().absolute().left(Math.round(x * u)).top(Math.round(y * u))
  .w(Math.round(w * u)).h(Math.round(h * u));

// ---------------------------------------------------------------- vending machines

// Front views. L top, B body, D base, G glass, a-e sample cans, n buttons, m coin and note slots,
// K the take-out flap, w snow.
const VENDING = {
  // Three shelves of cans behind glass, each over its row of buttons.
  shelves: [
    ".LLLLLLLLL.",
    "BBBBBBBBBBB",
    "BGGGGGGGGGB",
    "BGaGbGcGdGB",
    "BGaGbGcGdGB",
    "BGnGnGnGnGB",
    "BGGGGGGGGGB",
    "BGcGdGaGbGB",
    "BGcGdGaGbGB",
    "BGnGnGnGnGB",
    "BGGGGGGGGGB",
    "BGbGaGdGcGB",
    "BGbGaGdGcGB",
    "BGnGnGnGnGB",
    "BBBBBBBBBBB",
    "BBBBBBBBmmB",
    "BKKKKKKBBmB",
    "BKKKKKKBBBB",
    "DDDDDDDDDDD",
  ],
  // Five cans to a shelf, packed tight.
  packed: [
    ".LLLLLLLLL.",
    "BBBBBBBBBBB",
    "BaGbGcGdGeB",
    "BaGbGcGdGeB",
    "BnnnnnnnnnB",
    "BdGeGaGbGcB",
    "BdGeGaGbGcB",
    "BnnnnnnnnnB",
    "BbGcGdGeGaB",
    "BbGcGdGeGaB",
    "BnnnnnnnnnB",
    "BBBBBBBBBBB",
    "BBBBBBBBBBB",
    "BBBBBBBBmmB",
    "BKKKKKKBBmB",
    "BKKKKKKBBBB",
    "BBBBBBBBBBB",
    "BBBBBBBBBBB",
    "DDDDDDDDDDD",
  ],
};
const VENDING_SNOW = ["..wwww.ww..", "wwwwwwwwwww"];
const CAN_COLORS = ["#d8473c", "#3d7cc9", "#f2c94c", "#4fae6a", "#f08a3c", "#f4f1e8", "#8a5a3c", "#e86a9a"];
export const VENDING_BOX = { w: 11, h: 21 };

/** A vending machine (11x19 cells under two rows kept for snow). look: "shelves" | "packed";
 *  seed picks its cans. After dark its front is lit and throws light around it and on the ground. */
export function vendingView(u, { time = "day", winter = false, color = "#d8473c", look = "shelves", seed = 0 } = {}) {
  const night = time === "night";
  const body = VENDING[look] ?? VENDING.shelves;
  const top = VENDING_BOX.h - body.length;
  const B = tone(color, time, 0.45);
  const pal = {
    L: mix(B, "#ffffff", night ? 0.1 : 0.35), B, D: tone("#41454e", time),
    G: night ? "#fff8e2" : "#dfeaf0", n: night ? "#fff1c0" : "#e2dccd",
    m: tone("#a3a9b2", time), K: night ? "#15171d" : "#2a2c33", w: SNOW,
  };
  // Five different cans: every third color of the list, from the machine's own start.
  ["a", "b", "c", "d", "e"].forEach((k, i) => {
    const c = CAN_COLORS[(seed + i * 3) % CAN_COLORS.length];
    pal[k] = night ? mix(c, "#fff6dc", 0.15) : time === "sunset" ? mix(c, DUSK, 0.1) : c;
  });
  const kids = [];
  if (night) kids.push(cells(u, -1, top + 1, VENDING_BOX.w + 2, 14).bg("#fff3c818"));
  kids.push(cells(u, 0, top, VENDING_BOX.w, body.length).children(paint(body, pal, u)));
  if (winter) kids.push(cells(u, 0, top - 2, VENDING_BOX.w, 2).children(paint(VENDING_SNOW, pal, u)));
  if (night) kids.push(cells(u, -1, VENDING_BOX.h, VENDING_BOX.w + 2, 2).bg("#ffeeb42a"));
  return div().relative().flex_none().w(Math.round(VENDING_BOX.w * u)).h(Math.round(VENDING_BOX.h * u)).children(kids);
}

// ---------------------------------------------------------------- bikes

// A Japanese town bike from the side, facing right: a step-through frame, a basket on the front and
// a rack over the back wheel. s saddle, h handlebar and hubs, f frame, o tyre, c crank, p pedal,
// k basket, r rack, w snow.
const BIKE = [
  "...ss.......hh..",
  "....f......f.kkk",
  ".rrrf......f.kkk",
  "..ooof....fooo..",
  ".o...of..fo.f.o.",
  "o.....offo..f..o",
  "o..hffoc.o..h..o",
  "o.....o.po.....o",
  ".o...o....o...o.",
  "..ooo......ooo..",
];
const BIKE_SNOW = ["...ww.......ww.."];
export const BIKE_BOX = { w: 16, h: 11 };

/** A parked bicycle (16x10 cells under a row kept for snow), its frame in `color`; flip faces it left. */
export function bikeView(u, { time = "day", winter = false, color = "#7fbf9a", flip = false } = {}) {
  const pal = {
    s: tone("#2b2b2f", time), h: tone("#555a64", time), f: tone(color, time, 0.45), o: tone("#25262c", time, 0.3),
    c: tone("#7b808a", time), p: tone("#3a3d46", time), k: tone("#b8b0a2", time), r: tone("#9aa0a8", time), w: SNOW,
  };
  const kids = [cells(u, 0, 1, BIKE_BOX.w, BIKE.length).children(paint(BIKE, pal, u, flip))];
  if (winter) kids.push(cells(u, 0, 0, BIKE_BOX.w, 1).children(paint(BIKE_SNOW, pal, u, flip)));
  return div().relative().flex_none().w(Math.round(BIKE_BOX.w * u)).h(Math.round(BIKE_BOX.h * u)).children(kids);
}

// ---------------------------------------------------------------- recycling station

// A Seoul complex's recycling corner (분리수거장), kept flat and plain: a low green screen with a
// darker cap behind three bins on a concrete pad, and a tied stack of flattened cardboard beside it.
// A cap, P screen, D pad.
const SCREEN_W = 25;
const SCREEN = [
  "AAAAAAAAAAAAAAAAAAAAAAAAA",
  "PPPPPPPPPPPPPPPPPPPPPPPPP",
  "PPPPPPPPPPPPPPPPPPPPPPPPP",
  "PPPPPPPPPPPPPPPPPPPPPPPPP",
  "PPPPPPPPPPPPPPPPPPPPPPPPP",
  "PPPPPPPPPPPPPPPPPPPPPPPPP",
  "PPPPPPPPPPPPPPPPPPPPPPPPP",
  "PPPPPPPPPPPPPPPPPPPPPPPPP",
  "PPPPPPPPPPPPPPPPPPPPPPPPP",
  "PPPPPPPPPPPPPPPPPPPPPPPPP",
  "PPPPPPPPPPPPPPPPPPPPPPPPP",
  "PPPPPPPPPPPPPPPPPPPPPPPPP",
  "PPPPPPPPPPPPPPPPPPPPPPPPP",
  "DDDDDDDDDDDDDDDDDDDDDDDDD",
];
const SCREEN_SNOW = ["..wwwwww...wwwwwwwww.www.", "wwwwwwwwwwwwwwwwwwwwwwwww"];
// The bins, each a solid block under a lighter lid with one white sign of what goes in: a plastic
// bottle, a can, a stack of paper. L lid, B body, W sign.
const BINS = [
  ["#3d6fc0", [
    "LLLLLLL",
    "BBBBBBB",
    "BBBWBBB",
    "BBBWBBB",
    "BBWWWBB",
    "BBWWWBB",
    "BBWWWBB",
    "BBWWWBB",
    "BBBBBBB",
  ]],
  ["#9aa2ab", [
    "LLLLLLL",
    "BBBBBBB",
    "BBBBBBB",
    "BBWWWBB",
    "BBWWWBB",
    "BBWWWBB",
    "BBWWWBB",
    "BBBBBBB",
    "BBBBBBB",
  ]],
  ["#a8743f", [
    "LLLLLLL",
    "BBBBBBB",
    "BBBBBBB",
    "BWWWWWB",
    "BBBBBBB",
    "BWWWWWB",
    "BBBBBBB",
    "BBBBBBB",
    "BBBBBBB",
  ]],
];
// Flattened cardboard, stacked and tied with a white band: C c layers, j band.
const CARDBOARD = [
  "CCjCCC",
  "ccjccc",
  "jjjjjj",
  "ccjccc",
  "CCjCCC",
  "ccjccc",
];
export const RECYCLING_BOX = { w: SCREEN_W + 7, h: 16 };

/** A recycling corner (32x14 cells under two rows kept for snow): three bins before a low green
 *  screen, and tied cardboard beside it. */
export function recyclingView(u, { time = "day", winter = false } = {}) {
  const H = RECYCLING_BOX.h, top = 2, cx = SCREEN_W + 1, cy = H - CARDBOARD.length;
  const pal = {
    A: tone("#4a7a5e", time), P: tone("#6a9c7d", time), D: tone("#b9b4a8", time), w: SNOW,
    C: tone("#c49a62", time), c: tone("#a57d4c", time), j: tone("#efe9dc", time),
  };
  const kids = [cells(u, 0, top, SCREEN_W, SCREEN.length).children(paint(SCREEN, pal, u))];
  BINS.forEach(([c, rows], i) => {
    const bp = { L: tone(mix(c, "#ffffff", 0.3), time), B: tone(c, time), W: tone("#f4f1e8", time) };
    kids.push(cells(u, 1 + i * 8, H - 1 - rows.length, 7, rows.length).children(paint(rows, bp, u)));
  });
  kids.push(cells(u, cx, cy, 6, CARDBOARD.length).children(paint(CARDBOARD, pal, u)));
  if (winter) {
    kids.push(cells(u, 0, 0, SCREEN_W, 2).children(paint(SCREEN_SNOW, pal, u)),
      cells(u, cx, cy - 1, 6, 1).bg(SNOW));
    BINS.forEach((_, i) => kids.push(cells(u, 1 + i * 8, H - 2 - BINS[i][1].length, 7, 1).bg(SNOW)));
  }
  return div().relative().flex_none().w(Math.round(RECYCLING_BOX.w * u)).h(Math.round(H * u)).children(kids);
}

// ---------------------------------------------------------------- at the front door

// What each town keeps before its front door: vending machines ([body color, look], in order out
// from the door), parked bikes' frame colors, or the recycling station. Other towns keep nothing.
const FRONT = {
  tokyo: {
    machines: [["#d8473c", "shelves"], ["#f2f2ee", "packed"], ["#3d7cc9", "shelves"]],
    bikes: ["#7fbf9a", "#e8ecf0"],
  },
  seoul: { recycling: true },
};

// The things the town keeps before its front door, at the spots its lobby leaves free (lobby
// cells). A spot { x, dir } starts at x and runs away from the door: dir 1 to the right, -1 to the
// left. Things that would leave the block are left out; bikes close up (down to a half overlap)
// rather than drop out.
export function frontDoor(ctx, spots) {
  const want = FRONT[ctx.town?.key];
  if (!want || !spots) return [];
  const { u, time, winter } = ctx;
  const ground = LOBBY_H + 1;                 // they stand on the lobby's ground line
  const limit = Math.floor(ctx.cells) - 1;
  const place = (el, x, box) => el.absolute().left(Math.round(x * u)).top(Math.round((ground - box.h) * u));
  // The left edge of the i-th thing w wide, `step` apart, out from the spot.
  const xAt = (spot, i, w, step) => (spot.dir < 0 ? spot.x - w - i * step : spot.x + i * step);
  const fits = (x, w) => x >= 1 && x + w <= limit;
  const out = [];
  if (want.machines && spots.machines) {
    want.machines.forEach(([color, look], i) => {
      const x = xAt(spots.machines, i, VENDING_BOX.w, VENDING_BOX.w);
      if (fits(x, VENDING_BOX.w)) out.push(place(vendingView(u, { time, winter, color, look, seed: i * 5 + 1 }), x, VENDING_BOX));
    });
  }
  if (want.bikes && spots.bikes) {
    const s = spots.bikes, n = want.bikes.length, w = BIKE_BOX.w;
    let step = w + 2;
    while (n > 1 && step > w / 2 + 1 && !fits(xAt(s, n - 1, w, step), w)) step--;
    const xs = want.bikes.map((_, i) => xAt(s, i, w, step)).filter((x) => fits(x, w));
    if (xs.length) {
      // A low rail the bikes stand against, behind them.
      const a = Math.min(...xs) + 1, b = Math.max(...xs) + w - 1, rail = tone("#9aa3ad", time);
      out.push(cells(u, a, ground - 6, b - a, 1).bg(rail), cells(u, a, ground - 6, 1, 6).bg(rail), cells(u, b - 1, ground - 6, 1, 6).bg(rail));
      if (winter) out.push(cells(u, a, ground - 7, b - a, 1).bg(SNOW));
    }
    xs.forEach((x, i) => out.push(place(bikeView(u, { time, winter, color: want.bikes[i], flip: s.dir > 0 }), x, BIKE_BOX)));
  }
  if (want.recycling && spots.recycling) {
    const x = xAt(spots.recycling, 0, RECYCLING_BOX.w, 0);
    if (fits(x, RECYCLING_BOX.w)) out.push(place(recyclingView(u, { time, winter }), x, RECYCLING_BOX));
  }
  return out;
}
