// The Paris building, a Haussmann apartment block: its crown (a grey-blue zinc mansard with arched
// dormers and little oeil-de-boeuf windows, cream stone chimney stacks with clay pots, a wrought-iron
// balcony running along the stone cornice), its street front beside the cut-away rooms (a tall French
// window in a stone surround under a little hood, grey shutters folded back, a balconette or the
// continuous balcony of the "noble" floors) and its lobby (a rusticated ground floor with the great
// green porte cochere under its arch, a cafe with a striped awning and its terrace of marble tables
// and rattan bistro chairs, a bicycle with a baguette in its basket, a Morris column).
import { div } from "gpui-kit";
import { SNOW } from "./scene.js";
import { rect, shape, flat, mix, hash } from "./pixel.js";
import { LOBBY_H, LIT_GLASS, DARK_GLASS } from "./styles.js";
import { walls, band, bodyTexture, texture, glow, facadeX } from "./shell.js";

const night = (ctx) => ctx.time === "night";

// Pixel art from rows of characters (each a color in `key`; "." is left empty) at (x, y), merging
// runs along a row.
function pix(u, x, y, rows, key) {
  const out = [];
  rows.forEach((row, r) => {
    for (let c = 0; c < row.length;) {
      const ch = row[c];
      if (ch === "." || !key[ch]) { c++; continue; }
      let e = c;
      while (e < row.length && row[e] === ch) e++;
      out.push(rect(u, x + c, y + r, e - c, 1, key[ch]));
      c = e;
    }
  });
  return out;
}

// A thin line from (x1, y1) to (x2, y2), drawn as small squares t cells big (wheels' spokes, frames).
function line(u, x1, y1, x2, y2, color, t = 0.75) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) * 2));
  const out = [];
  for (let i = 0; i <= n; i++) out.push(rect(u, x1 + ((x2 - x1) * i) / n - t / 2, y1 + ((y2 - y1) * i) / n - t / 2, t, t, color));
  return out;
}

// A small 3x5 pixel font for the cafe's sign.
const LETTERS = {
  C: ["111", "100", "100", "100", "111"],
  A: ["111", "101", "111", "101", "101"],
  F: ["111", "100", "110", "100", "100"],
  E: ["111", "100", "110", "100", "111"],
};
const word = (u, x, y, text, color) => [...text].flatMap((ch, i) => pix(u, x + i * 4, y, LETTERS[ch].map((r) => r.replace(/1/g, "X").replace(/0/g, ".")), { X: color }));

// Window glass by the time of day and whether the room behind it is lit.
const glassOf = (ctx, lit) => (night(ctx) ? (lit ? LIT_GLASS : DARK_GLASS) : ctx.p.glass);

// A wrought-iron railing from x, w wide, its top rail at y, h tall: a top rail, a bottom bar, and
// between them bays of curly ovals between upright bars.
function railing(ctx, x, y, w, h = 5) {
  const { u, p } = ctx;
  const out = [rect(u, x, y, w, 1, p.iron), rect(u, x, y, w, 0.5, p.ironHi), rect(u, x, y + h - 0.5, w, 0.5, p.iron)];
  for (let bx = x; bx < x + w - 0.5; bx += 4) {
    out.push(rect(u, bx, y, 0.5, h, p.iron));
    if (bx + 3.5 > x + w) continue;
    out.push(rect(u, bx + 1.5, y + 1.5, 1, 0.5, p.iron), rect(u, bx + 1.5, y + h - 1.5, 1, 0.5, p.iron),
      rect(u, bx + 1, y + 2, 0.5, h - 3.5, p.iron), rect(u, bx + 2.5, y + 2, 0.5, h - 3.5, p.iron),
      rect(u, bx + 1.75, y + h / 2 - 0.25, 0.5, 0.5, p.iron));
  }
  out.push(rect(u, x + w - 0.5, y, 0.5, h, p.iron));
  if (ctx.winter) out.push(rect(u, x, y - 0.5, w, 0.5, SNOW));
  return out;
}

// A tall French window at x (the surround's left, 12 wide) from y down to `bottom` (its sill): a
// little hood over a stone surround, a white frame, two casements of small panes, grey shutters
// folded back either side. lit: the room is lit after dark.
function frenchWindow(ctx, x, y, bottom, lit) {
  const { u, p } = ctx, h = bottom - y, g = glassOf(ctx, lit);
  const out = [
    // The shutters (persiennes) folded back, with their slats.
    rect(u, x - 2, y + 1, 2, h - 1, p.shutter), rect(u, x + 12, y + 1, 2, h - 1, p.shutter),
    // The hood: a cornice on two small consoles.
    rect(u, x - 1, y - 3, 14, 1, p.stone), rect(u, x - 0.5, y - 2, 13, 0.5, p.stoneDark),
    rect(u, x, y - 1.5, 1, 1.5, p.stone), rect(u, x + 11, y - 1.5, 1, 1.5, p.stone),
    // The stone surround, the frame and the glass.
    rect(u, x, y, 12, h, p.stone), rect(u, x + 1, y + 1, 10, h - 1, p.trim), rect(u, x + 2, y + 2, 8, h - 2, g),
    rect(u, x + 5.75, y + 2, 0.5, h - 2, p.trim), rect(u, x + 2, y + 5, 8, 0.75, p.trim),
  ];
  for (let sy = y + 2; sy < bottom - 0.5; sy += 1.5) out.push(rect(u, x - 2, sy, 2, 0.5, p.shutterLine), rect(u, x + 12, sy, 2, 0.5, p.shutterLine));
  for (let py = y + 9; py < bottom - 3; py += 4.5) out.push(rect(u, x + 2, py, 8, 0.5, p.trim));
  if (!night(ctx)) out.push(rect(u, x + 3, y + 6.5, 1, 4, p.glassShine), rect(u, x + 7, y + 7, 1, 3, p.glassShine));
  else if (lit) out.push(glow(u, x - 2, y - 1, 16, h + 2, LIT_GLASS, 0.12));
  if (ctx.winter) out.push(rect(u, x - 1, y - 3.5, 14, 0.5, SNOW));
  return out;
}

// The street front beside a floor h cells tall whose room spans L..L + roomCells: a French window;
// every third floor from the second the continuous balcony along the whole front on its stone slab
// with consoles under it, otherwise a balconette before the window.
export function facadeHaussmann(ctx, h, { index, lit, L, roomCells }) {
  const { u, p, cells } = ctx, x0 = facadeX(ctx), y = L + roomCells;
  const out = frenchWindow(ctx, x0 + 3, L - 0.5, y, lit);
  if (index % 3 === 1) {
    out.push(rect(u, 0, y, cells, 1.5, p.stone), rect(u, 0, y + 1.5, cells, 0.5, p.stoneDark));
    for (let cx = 2; cx < cells - 2; cx += 12) out.push(rect(u, cx, y + 2, 2, 1, p.stone), rect(u, cx + 0.5, y + 3, 1, 1, p.stoneDark));
    out.push(...railing(ctx, 0, y - 5, cells, 5));
    if (ctx.winter) out.push(shape(u, 0, y - 0.5, cells, 0.5, SNOW).opacity(0.9));
  } else {
    out.push(rect(u, x0 + 2, y, 14, 1, p.stone), ...railing(ctx, x0 + 3, y - 4.5, 12, 4.5));
    // Geraniums in a box behind the railing on some floors (not in winter).
    if (!ctx.winter && index % 2 === 0) {
      out.push(rect(u, x0 + 4, y - 3.5, 10, 2, p.planter));
      for (let fx = x0 + 4.5; fx < x0 + 13.5; fx += 2) out.push(rect(u, fx, y - 5, 1.5, 1.5, p.leaf), rect(u, fx + 0.5, y - 5.75, 1, 1, p.geranium));
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------

// An arched dormer 11 wide at (x, y) (its hood's top), 16 tall: a zinc hood over a stone arch with a
// keystone, a white-framed window of small panes, a stone sill.
function dormer(ctx, x, y, lit) {
  const { u, p } = ctx;
  const g = glassOf(ctx, lit);
  const out = pix(u, x, y, [
    "...ZZZZZ...",
    ".ZZZZZZZZZ.",
    "ZZZSSKSSZZZ",
    ".SSSWWWSSS.",
    ".SSWGGGWSS.",
    ".SWGGWGGWS.",
    ".SWGGWGGWS.",
    ".SWWWWWWWS.",
    ".SWGGWGGWS.",
    ".SWGGWGGWS.",
    ".SWWWWWWWS.",
    ".SWGGWGGWS.",
    ".SWGGWGGWS.",
    "SSSSSSSSSSS",
    "DDDDDDDDDDD",
  ], { Z: p.zincDark, S: p.stone, K: p.stoneDark, W: p.trim, G: g, D: p.stoneDark });
  if (!night(ctx)) out.push(rect(u, x + 3, y + 5, 1, 2, p.glassShine));
  else if (lit) out.push(glow(u, x - 1, y + 2, 13, 13, LIT_GLASS, 0.18));
  if (ctx.winter) out.push(rect(u, x + 1, y - 0.5, 9, 1, SNOW), rect(u, x, y + 1.5, 2, 0.5, SNOW), rect(u, x + 9, y + 1.5, 2, 0.5, SNOW), rect(u, x, y + 12.5, 11, 0.5, SNOW));
  return out;
}

// A little round oeil-de-boeuf 7 wide at (x, y) under its zinc hood.
function oeil(ctx, x, y, lit) {
  const { u, p } = ctx;
  const out = pix(u, x, y, [
    "..ZZZ..",
    ".ZSSSZ.",
    ".SGGGS.",
    "SGGWGGS",
    "SGWWWGS",
    "SGGWGGS",
    ".SGGGS.",
    "..SSS..",
  ], { Z: p.zincDark, S: p.stone, W: p.trim, G: glassOf(ctx, lit) });
  if (ctx.winter) out.push(rect(u, x + 1.5, y - 0.5, 4, 0.5, SNOW));
  return out;
}

// The crown: chimney stacks with clay pots over the zinc terrasson, the steep brisis below it with its
// standing seams, its ends tucked in; dormers in a row (one over the street front), little round
// windows between them; the gutter, the balcony on the stone cornice with its modillions, the frieze.
// The chimneys and the terrasson stand in front of the town band's street strip.
export function crownHaussmann(ctx) {
  const { u, p, cells } = ctx;
  const n = Math.ceil(cells);
  const TERR = 7, BRIS = 10, EAVE = 30, CORN = EAVE + 1, FACE = CORN + 5, h = FACE + 4;
  const out = [];
  // The roof, column by column: its ends tuck in a little (a hipped mansard).
  for (let x = 0; x < n; x++) {
    const d = Math.min(x, n - 1 - x), w = Math.min(1, cells - x);
    const top = TERR + Math.max(0, 3 - d) * 4;
    if (top < BRIS) out.push(rect(u, x, top, w, BRIS - top, p.zincHi));
    const bt = Math.max(top, BRIS);
    out.push(rect(u, x, bt, w, EAVE - bt, x % 3 === 0 ? p.zincLine : p.zinc));
    if (x % 3 === 1) out.push(shape(u, x, bt, w * 0.5, EAVE - bt, p.zincHi).opacity(0.35));
    if (ctx.winter) {
      // Snow lies on the flatter terrasson; on the steep brisis only a ragged rim and a few streaks.
      const ragged = (x * 7) % 5 === 0 ? 2 : (x * 3) % 4 === 0 ? 1 : 0;
      out.push(rect(u, x, top - 0.5, w, (top < BRIS ? BRIS - top : 1) + 0.5 + ragged, SNOW));
      if ((x * 5) % 7 === 0) out.push(shape(u, x, EAVE - 4, w, 1, SNOW).opacity(0.75));
    }
  }
  out.push(rect(u, 3, BRIS - 0.5, cells - 6, 0.5, p.zincDark));
  // Chimney stacks of cream stone: a cap band and a row of clay pots on each.
  const stacks = [[7, 10], [Math.round(cells - 19), 10]];
  if (cells > 120) stacks.push([Math.round(cells * 0.5 - 4), 8]);
  for (const [sx, sw] of stacks) {
    out.push(rect(u, sx, 3.5, sw, BRIS + 1 - 3.5, p.wall), ...texture(ctx, sx, 4, sw, BRIS - 3), rect(u, sx + sw - 1.5, 3.5, 1.5, BRIS - 2.5, p.wallLine),
      rect(u, sx - 1, 2.5, sw + 2, 1.5, p.slabTop), rect(u, sx - 1, 3.5, sw + 2, 0.5, p.slabShadow));
    for (let px = sx + 0.5; px + 2 <= sx + sw; px += 3) {
      out.push(rect(u, px, 0.5, 2, 2, p.pot), rect(u, px - 0.25, 0, 2.5, 0.75, p.potRim), rect(u, px + 1.25, 0.75, 0.75, 1.75, mix(p.pot, "#000000", 0.18)));
      if (ctx.winter) out.push(rect(u, px - 0.25, -0.25, 2.5, 0.5, SNOW));
    }
    if (ctx.winter) out.push(rect(u, sx - 1, 2, sw + 2, 0.75, SNOW));
  }
  // Dormers over the rooms' width and one over the street front; round windows between them. After
  // dark some of the maids' rooms up here are lit.
  const fx = facadeX(ctx), dy = BRIS + 4;
  const xs = [];
  for (let c = ctx.WL + 10; c + 6 < fx - 2; c += 28) xs.push(c);
  xs.push(fx + 9);
  xs.forEach((c, i) => {
    out.push(...dormer(ctx, c - 5.5, dy, hash(`d${i}`) % 3 !== 0));
    const next = xs[i + 1];
    if (next && next - c >= 18) out.push(...oeil(ctx, Math.round((c + next) / 2) - 3.5, dy - 1, hash(`o${i}`) % 2 === 0));
  });
  // The zinc gutter, then the stone cornice: a lip, a moulding, modillions in a row, its shadow.
  out.push(rect(u, 0, EAVE, cells, 1, p.zincDark), rect(u, 0, EAVE, cells, 0.5, p.zincHi));
  out.push(rect(u, 0, CORN, cells, 1, p.slabTop), rect(u, 0, CORN + 1, cells, 1.5, p.stone), rect(u, 0, CORN + 2.5, cells, 0.5, p.stoneDark));
  for (let x = 1; x < cells - 1; x += 3) out.push(rect(u, x, CORN + 3, 1.5, 1.5, p.stone), rect(u, x + 1, CORN + 3, 0.5, 1.5, p.stoneDark));
  if (ctx.winter) out.push(rect(u, 0, CORN - 0.5, cells, 1, SNOW));
  // The balcony on the cornice, all along the front.
  out.push(...railing(ctx, 0, CORN - 5, cells, 5));
  // The face under the cornice: the frieze with the side walls.
  out.push(band(ctx, CORN + 3, h - CORN - 3, p.wall), ...walls(ctx, CORN + 3, h - CORN - 3));
  for (let x = 1; x < cells - 1; x += 3) out.push(rect(u, x, CORN + 3, 1.5, 1.5, p.stone), rect(u, x + 1, CORN + 3, 0.5, 1.5, p.stoneDark));
  out.push(shape(u, 0, CORN + 4.5, cells, 0.5, p.slabShadow).opacity(0.6), rect(u, 0, h - 1, cells, 1, p.wallLine));
  return { el: div().relative().w(ctx.W).h(h * u).flex_none().children(flat(out)), height: h * u, overlap: (TERR + 1) * u };
}

// ---------------------------------------------------------------------------------------------

// Rusticated stone (deep grooves every 3 cells, staggered joints) over x..x + w, from y, h tall.
function rustic(ctx, x, w, y, h) {
  const { u, p } = ctx, out = [];
  for (let k = 0, gy = y + 3; gy < y + h; gy += 3, k++) {
    out.push(rect(u, x, gy - 0.5, w, 0.5, p.groove), rect(u, x, gy, w, 0.5, p.stone));
    for (let jx = x + (k % 2) * 4 + 2; jx < x + w - 1; jx += 8) out.push(shape(u, jx, gy - 3, 0.5, 2.5, p.groove).opacity(0.6));
  }
  return out;
}

// A bistro chair 4 wide standing on g (the ground line) at x, its back on the left (dir 1) or the
// right (dir -1): a rattan back and seat on bent black legs.
function chair(ctx, x, g, dir) {
  const { u, p } = ctx;
  const rows = ["R...", "W...", "R...", "W...", "RRRR", "k..k", "k..k", "k..k"];
  return pix(u, x, g - 8, dir > 0 ? rows : rows.map((r) => [...r].reverse().join("")), { R: p.rattan, W: p.rattanDark, k: p.iron });
}

// A round marble cafe table 6 wide on g at x, a cup (or snow) on it, its chairs either side.
function terraceSet(ctx, x, g, seed) {
  const { u, p } = ctx;
  const out = [...chair(ctx, x, g, 1), ...chair(ctx, x + 11, g, -1),
    rect(u, x + 4, g - 6, 7, 1, p.marble), rect(u, x + 4, g - 5, 7, 0.5, p.marbleShade),
    rect(u, x + 7, g - 4.5, 1, 4, p.iron), rect(u, x + 5.5, g - 0.5, 4, 0.5, p.iron)];
  if (ctx.winter) out.push(rect(u, x + 4, g - 6.5, 7, 0.5, SNOW));
  else out.push(rect(u, x + 5 + (seed % 2) * 3, g - 7, 1.5, 1, p.cup), rect(u, x + 5 + (seed % 2) * 3, g - 6.25, 1.5, 0.25, p.marbleShade));
  return out;
}

// A vintage bicycle 17 wide on g at x: two spoked wheels, a mint frame, a saddle, a wicker basket on
// the front with a baguette sticking out.
function bicycle(ctx, x, g) {
  const { u, p } = ctx, r = 3.5, wy = g - r - 0.25;
  const out = [];
  for (const wx of [x + 3.5, x + 13.5]) {
    out.push(shape(u, wx - r, wy - r, 2 * r, 2 * r, p.tyre).rounded(r * u), shape(u, wx - r + 0.75, wy - r + 0.75, 2 * r - 1.5, 2 * r - 1.5, p.wheelIn).rounded((r - 0.75) * u));
    out.push(...line(u, wx - 2.4, wy, wx + 2.4, wy, p.spoke, 0.35), ...line(u, wx, wy - 2.4, wx, wy + 2.4, p.spoke, 0.35), rect(u, wx - 0.5, wy - 0.5, 1, 1, p.ironHi));
  }
  const rear = [x + 3.5, wy], front = [x + 13.5, wy], crank = [x + 7.5, wy], seat = [x + 6, g - 9.5], head = [x + 12, g - 9];
  out.push(...line(u, ...rear, ...crank, p.bike), ...line(u, ...rear, ...seat, p.bike), ...line(u, ...crank, ...seat, p.bike),
    ...line(u, ...crank, ...head, p.bike), ...line(u, seat[0] + 0.5, seat[1] + 0.5, ...head, p.bike), ...line(u, ...head, ...front, p.bike));
  out.push(rect(u, x + 4.5, g - 11, 3.5, 1, p.saddle), rect(u, x + 11.5, g - 11.5, 1, 2.5, p.iron), rect(u, x + 10, g - 12, 3.5, 0.75, p.iron),
    shape(u, x + 6.75, wy - 1, 1.5, 1.5, p.ironHi).rounded(0.75 * u));
  // The basket and the baguette.
  out.push(shape(u, x + 15.5, g - 14.5, 1.25, 5, p.bread).rounded(0.5 * u), rect(u, x + 15.75, g - 14, 0.5, 0.5, p.breadLine), rect(u, x + 15.75, g - 12.5, 0.5, 0.5, p.breadLine),
    rect(u, x + 13, g - 11, 4.5, 3, p.basket), rect(u, x + 13, g - 11, 4.5, 0.5, p.basketDark), rect(u, x + 13, g - 9.5, 4.5, 0.5, p.basketDark));
  if (ctx.winter) out.push(rect(u, x + 4.5, g - 11.5, 3.5, 0.5, SNOW), rect(u, x + 13, g - 11.5, 4.5, 0.5, SNOW));
  return out;
}

// A Morris column 8 wide on g at x: a stepped base, the green drum papered with posters, a frieze, a
// small dome with a finial.
function morris(ctx, x, g) {
  const { u, p } = ctx;
  const out = [rect(u, x - 0.5, g - 2, 9, 2, p.morris), rect(u, x - 0.5, g - 2, 9, 0.5, p.morrisHi),
    rect(u, x + 0.5, g - 21, 7, 19, p.morris),
    rect(u, x + 1, g - 19, 3, 5, p.poster1), rect(u, x + 4.5, g - 19.5, 2.5, 6, p.poster4), rect(u, x + 1, g - 13, 2.5, 6, p.poster3),
    rect(u, x + 4, g - 12.5, 3, 4.5, p.poster2), rect(u, x + 1, g - 6.5, 6, 3, p.poster4),
    rect(u, x + 1.5, g - 17.5, 1.5, 0.5, p.ink), shape(u, x + 5, g - 18, 1.5, 2, p.poster2).opacity(0.7), shape(u, x + 1.5, g - 11, 1.5, 2, p.poster4).opacity(0.6),
    rect(u, x + 6.5, g - 21, 1, 19, mix(p.morris, "#000000", 0.25)),
    rect(u, x - 0.5, g - 23, 9, 2, p.morris), rect(u, x - 0.5, g - 23, 9, 0.5, p.morrisHi),
    shape(u, x + 0.5, g - 25, 7, 2, p.morris).rounded(1 * u), shape(u, x + 1.5, g - 26.5, 5, 2, p.morris).rounded(1.5 * u),
    rect(u, x + 3.5, g - 28, 1, 1.5, p.morris), rect(u, x + 3.25, g - 28.5, 1.5, 0.75, p.brass)];
  if (ctx.winter) out.push(shape(u, x + 1.5, g - 27, 5, 1, SNOW).rounded(0.5 * u), rect(u, x - 0.5, g - 23.5, 9, 0.5, SNOW));
  return out;
}

// The lobby: a rusticated stone ground floor on a dark plinth. The porte cochere stands right of the
// middle under its arch: two tall green leaves with raised panels, a brass knob in the middle, an iron
// fanlight; brass lanterns either side, stone wheel guards at its foot. The cafe takes the left: a
// wine-red shopfront with its gilt sign, the striped awning over its windows, two marble tables on the
// pavement. A bicycle leans by the door; the street front keeps an arched window and a Morris column.
export function lobbyHaussmann(ctx) {
  const { u, p, cells } = ctx, dark = night(ctx);
  const x0 = ctx.WL, fx = facadeX(ctx), G = LOBBY_H + 1;
  const cx = Math.round(x0 + (fx - x0) * 0.66);
  const back = [band(ctx, 0, LOBBY_H, p.wall), ...rustic(ctx, x0, ctx.IW, 1, 30), band(ctx, 0, 1.5, p.stone), band(ctx, 1.5, 0.5, p.stoneDark),
    band(ctx, 31, 3, p.plinth), band(ctx, 31, 0.5, p.stone)];
  const wallsOver = [...rustic(ctx, 0, x0, 1, 30), ...rustic(ctx, fx, cells - fx, 1, 30), rect(u, 0, 31, x0, 3, p.plinth), rect(u, fx, 31, cells - fx, 3, p.plinth),
    rect(u, 0, 0, x0, 1.5, p.stone), rect(u, fx, 0, cells - fx, 1.5, p.stone)];
  // The street front's arched window, lit warm after dark.
  {
    const wx = fx + 3, g = dark ? LIT_GLASS : p.glass;
    wallsOver.push(...pix(u, wx, 5, ["...SSSSSS...", ".SSSSSSSSSS.", "SSSTTTTTTSSS", "SSTGGGGGGTSS"], { S: p.stone, T: p.trim, G: g }),
      rect(u, wx, 9, 12, 21, p.stone), rect(u, wx + 1, 9, 10, 21, p.trim), rect(u, wx + 2, 9, 8, 19, g),
      rect(u, wx + 5.75, 8, 0.5, 20, p.trim), rect(u, wx + 2, 14, 8, 0.5, p.trim), rect(u, wx + 2, 20, 8, 0.5, p.trim),
      rect(u, wx - 0.5, 29.5, 13, 1, p.stone));
    if (!dark) wallsOver.push(rect(u, wx + 3, 10, 1, 4, p.glassShine));
    else wallsOver.push(glow(u, wx - 2, 4, 16, 28, LIT_GLASS, 0.12));
  }
  // The porte cochere: a stone arch (with a keystone) around the opening, the fanlight with its iron
  // rays, the transom, the leaves with raised panels and a brass knob, a kick plate.
  const R = 9, yS = 12, gl = cx - R, gr = cx + R;
  const arch = (r, y0, color) => {
    const out = [];
    for (let y = y0; y < yS; y += 0.5) {
      const dy = yS - (y + 0.25), half = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy)) * 2) / 2;
      if (half > 0) out.push(rect(u, cx - half, y, 2 * half, 0.5, color));
    }
    return out;
  };
  back.push(...arch(R + 2, yS - R - 2, p.stone), rect(u, gl - 2, yS, 2 * R + 4, LOBBY_H - yS, p.stone));
  back.push(...arch(R, yS - R, dark ? LIT_GLASS : p.fanGlass), rect(u, gl, yS, 2 * R, LOBBY_H - yS, p.doorDark));
  for (const a of [20, 50, 90, 130, 160]) {
    const t = (a * Math.PI) / 180;
    back.push(...line(u, cx, yS, cx + Math.cos(t) * (R - 0.5), yS - Math.sin(t) * (R - 0.5), p.iron, 0.5));
  }
  back.push(shape(u, cx - 2, yS - 2, 4, 2, p.iron).rounded(2 * u), rect(u, cx - 1.5, yS - R - 2.5, 3, 3, p.stone), shape(u, cx - 1, yS - R - 2.5, 2, 3, p.stoneDark).opacity(0.5));
  for (const jx of [gl - 2, gr]) for (let jy = yS + 3; jy < LOBBY_H - 1; jy += 4) back.push(rect(u, jx, jy, 2, 0.5, p.stoneDark));
  if (dark) back.push(glow(u, cx - R, yS - R, 2 * R, R + 1, LIT_GLASS, 0.25));
  back.push(rect(u, gl, yS, 2 * R, 1.5, p.door), rect(u, gl, yS + 1.5, 2 * R, 0.5, p.doorDark));
  for (const [a, b] of [[gl + 0.5, cx - 0.25], [cx + 0.25, gr - 0.5]]) {
    const w = b - a;
    back.push(rect(u, a, yS + 2, w, LOBBY_H - yS - 2, p.door));
    for (const [py, ph] of [[yS + 3, 9], [yS + 13, 5]]) {
      back.push(rect(u, a + 1.5, py, w - 3, ph, p.doorPanel), rect(u, a + 1.5, py, w - 3, 0.5, p.doorShine), rect(u, a + 1.5, py + ph - 0.5, w - 3, 0.5, p.doorDark));
    }
    back.push(shape(u, a + 0.5, LOBBY_H - 3, w - 1, 2, p.brass).opacity(0.8));
  }
  back.push(rect(u, cx - 0.25, yS + 2, 0.5, LOBBY_H - yS - 2, p.doorDark), shape(u, cx - 1, yS + 10.5, 2, 2, p.brass).rounded(u), rect(u, cx - 0.5, yS + 11, 0.75, 0.75, p.brassHi));
  // The lanterns either side of the door.
  for (const lx of [gl - 6, gr + 4]) {
    // A curled bracket from the wall, the lantern hanging under it: a little roof, four panes.
    const toR = lx > cx;
    back.push(...pix(u, lx - 0.5, 8, toR ? ["kkkkk", "k.k..", "..k.."] : ["kkkkk", "..k.k", "..k.."], { k: p.iron }));
    back.push(...pix(u, lx - 0.5, 11, ["..k..", ".kkk.", "kkkkk", ".LkL.", ".LkL.", ".kkk.", "..k.."], { k: p.iron, L: dark ? p.lamp : p.lampGlass }));
    if (dark) back.push(glow(u, lx - 4, 9, 10, 11, p.lamp, 0.35));
  }
  // The wheel guards at the door's foot.
  const front = [];
  for (const wx of [gl - 1.5, gr - 0.5]) front.push(shape(u, wx, LOBBY_H - 3, 2, 3, p.stone).rounded(u), rect(u, wx + 1.25, LOBBY_H - 2.5, 0.75, 2.5, p.stoneDark));
  if (ctx.winter) front.push(rect(u, gl - 3, LOBBY_H - 0.5, 2 * R + 6, 1, SNOW));

  // The cafe on the left: shopfront, sign, windows behind the awning, the awning, the terrace.
  const ca = x0 + 2, cb = gl - 9, cw = cb - ca;
  if (cw >= 26) {
    const g = dark ? LIT_GLASS : p.cafeGlass;
    back.push(rect(u, ca, 3, cw, 28, p.cafe), rect(u, ca, 3, cw, 0.5, p.cafeGold), rect(u, ca, 9.5, cw, 0.5, p.cafeGold),
      rect(u, ca + 1, 4, cw - 2, 5.5, p.cafeDark));
    const tw = 15;
    back.push(...word(u, ca + (cw - tw) / 2, 4.25, "CAFE", p.cafeGold), rect(u, ca + (cw - tw) / 2 + 13, 3.5, 1, 0.5, p.cafeGold));
    // The windows and the glazed door in the middle, panelled below.
    back.push(rect(u, ca + 1, 14, cw - 2, 13, g));
    const dx = Math.round(ca + cw / 2 - 3);
    for (let mx = ca + 1; mx < ca + cw - 1; mx += 8) if (mx < dx - 1 || mx > dx + 6) back.push(rect(u, mx, 14, 0.75, 13, p.cafe));
    back.push(rect(u, dx - 0.5, 13.5, 7, 17.5, p.cafe), rect(u, dx + 0.5, 14.5, 5, 10, g), rect(u, dx + 0.5, 25.5, 5, 4.5, p.cafeDark), rect(u, dx + 4, 20, 0.75, 2, p.cafeGold));
    back.push(rect(u, ca + 1, 27, cw - 2, 0.5, p.cafeGold), rect(u, ca + 1, 27.5, cw - 2, 3.5, p.cafeDark));
    for (let px = ca + 2; px < ca + cw - 4; px += 5) if (px < dx - 4 || px > dx + 6) back.push(rect(u, px, 28.25, 3.5, 2, p.cafe));
    if (dark) back.push(glow(u, ca, 12, cw, 18, LIT_GLASS, 0.25));
    else back.push(rect(u, ca + 2, 15, 1, 4, p.glassShine), rect(u, ca + cw - 4, 15, 1, 3, p.glassShine));
    // The awning: its roller box, stripes sloping out toward us, a scalloped valance.
    const aa = ca - 1, ab = cb + 1;
    front.push(rect(u, aa, 10, ab - aa, 1, p.cafeDark));
    for (let x = aa, k = 0; x < ab; x += 2, k++) {
      const w = Math.min(2, ab - x), c = k % 2 ? p.awningCream : p.awning;
      front.push(rect(u, x, 11, w, 4, c), rect(u, x + 0.25, 15, w - 0.5, 1, c), rect(u, x + 0.5, 16, w - 1, 0.5, c));
    }
    front.push(shape(u, aa, 11, ab - aa, 1.5, p.awningShade).opacity(0.25), shape(u, aa, 14.75, ab - aa, 0.25, p.awningShade).opacity(0.6));
    if (dark) for (let x = aa + 1; x < ab - 0.5; x += 3) front.push(shape(u, x, 16.75, 0.75, 0.75, p.bulb).rounded(0.4 * u), glow(u, x - 1, 15.75, 2.75, 2.75, p.bulb, 0.3));
    if (ctx.winter) front.push(rect(u, aa, 10.25, ab - aa, 1.25, SNOW));
    // The terrace: marble tables with rattan chairs along the pavement.
    for (let k = 0, tx = ca + 1; tx + 15 <= cb && k < 3; tx += 17, k++) {
      if (tx + 15 > dx - 1 && tx < dx + 7) { tx = dx + 7 - 17; continue; }
      front.push(...terraceSet(ctx, tx, G, k));
    }
  }
  // A bicycle leaning by the door, and the Morris column out on the corner of the street front.
  if (gr + 4 + 17 <= fx - 1) front.push(...bicycle(ctx, gr + 4, G));
  const over = [];
  if (fx + 6 + 9 <= cells - 1) over.push(...morris(ctx, fx + 6, G));
  // A plane tree by the curb past the bicycle, its trunk clear of the door's arch.
  const treeX = fx - 1, tree = treeX - 13 >= gr + 4 ? { side: "left", x: treeX } : null;
  return { back, wallsOver, front, over, tree, spots: {} };
}
