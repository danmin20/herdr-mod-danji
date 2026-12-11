// The Hong Kong building, a dense tong lau residential block: its crown (a rooftop billboard on a
// steel frame, the stair house with its water tanks, TV antennas with a red warning light, a rooftop
// cage hut with foam-box gardens behind a green-painted railing, a cat on the parapet), its street
// front beside the cut-away rooms (mint tiles with rows of small aluminium windows, metal grilles,
// boxy AC units, a bamboo laundry pole hung with clothes; lit warm or cool-white after dark) and its
// lobby (a cha chaan teng under a striped awning with a vertical neon sign, a metal-gated residential
// entrance with its stair, a little shop behind a rolling shutter, a red mailbox). No snow in winter.
import { div } from "gpui-kit";
import { rect, shape, flat, hash, digits, digitsWidth } from "./pixel.js";
import { LOBBY_H, LIT_GLASS, DARK_GLASS } from "./styles.js";
import { walls, band, bodyTexture, glow, facadeX } from "./shell.js";

const night = (ctx) => ctx.time === "night";
// Lit flats: mostly warm, some under a cool fluorescent tube.
const LIT_COOL = "#dff3ea", LIT_WARM2 = "#f8e2a6";

// Pixel art from rows of characters (each a color in `key`; "." is left empty) at (x, y), cells s big.
function pix(u, x, y, rows, key, s = 1) {
  const out = [];
  rows.forEach((row, r) => {
    for (let c = 0; c < row.length;) {
      const ch = row[c];
      if (ch === "." || !key[ch]) { c++; continue; }
      let e = c;
      while (e < row.length && row[e] === ch) e++;
      out.push(rect(u, x + c * s, y + r * s, (e - c) * s, s, key[ch]));
      c = e;
    }
  });
  return out;
}

// Sign characters, 5 x 5: a few real ones (大 中 王 日 士) and some that only look the part.
const GLYPHS = {
  da: ["..1..", "11111", "..1..", ".1.1.", "1...1"],
  zhong: ["..1..", "11111", "1.1.1", "11111", "..1.."],
  wang: ["11111", "..1..", ".111.", "..1..", "11111"],
  ri: ["11111", "1...1", "11111", "1...1", "11111"],
  shi: ["..1..", "11111", "..1..", "..1..", ".111."],
  bing: ["1.111", "..1..", "1.111", ".1.1.", "1.1.1"],
  ting: ["11111", "1.1..", "1.111", "1.1.1", "1.111"],
  ji: ["11111", "1.1.1", "11111", "..1..", "11111"],
};
const glyph = (u, x, y, name, color, s = 1) => pix(u, x, y, GLYPHS[name], { 1: color }, s);
// A word of glyphs across (dir "x") or down (dir "y"), one cell apart (times s).
function word(u, x, y, names, color, dir = "x", s = 1) {
  return names.flatMap((n, i) => glyph(u, dir === "x" ? x + i * 6 * s : x, dir === "y" ? y + i * 6 * s : y, n, color, s));
}
const wordW = (n, s = 1) => n * 6 * s - s;

// A well-mixed number from a seed string (the plain hash keeps neighbouring seeds' low digits alike).
function mixHash(seed) {
  let h = hash(seed);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

// A stepped line of w-wide cells from (x1, y1) to (x2, y2) (braces, antenna stays).
function line(u, x1, y1, x2, y2, color, w = 0.5) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) / w));
  const out = [];
  for (let i = 0; i <= n; i++) out.push(rect(u, x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n, w, w, color));
  return out;
}

// ---------------------------------------------------------------------------------------------

// One small flat window at (x, y), 6 x 7 cells: an aluminium frame with a mullion, by day the sky's
// shine (or a drawn pink curtain), after dark lit warm or cool-white, or dark. seed picks its look;
// on: the flat behind it is likely up.
function flatWindow(ctx, x, y, seed, on) {
  const { u, p } = ctx, h = mixHash(seed);
  const out = [rect(u, x, y, 6, 7, p.frame)];
  if (night(ctx)) {
    const litN = h % 10 < (on ? 8 : 5);
    const c = !litN ? DARK_GLASS : h % 3 === 0 ? LIT_COOL : h % 3 === 1 ? LIT_GLASS : LIT_WARM2;
    out.push(rect(u, x + 0.5, y + 0.5, 5, 6, c));
    if (litN) out.push(glow(u, x - 1, y - 1, 8, 9, c, 0.12));
  } else {
    out.push(rect(u, x + 0.5, y + 0.5, 5, 6, p.glass));
    if (h % 4 === 0) out.push(rect(u, x + 0.5, y + 0.5, 2.5, 6, p.curtain), rect(u, x + 2.5, y + 0.5, 0.5, 6, p.curtainLine));
    else out.push(rect(u, x + 1, y + 1, 1, 2.5, p.glassShine));
  }
  out.push(rect(u, x + 3, y + 0.5, 0.5, 6, p.frame), rect(u, x - 0.5, y + 7, 7, 0.5, p.slabTop));
  // A metal cage grille standing out over some windows, with a pot plant on its tray.
  if (h % 3 === 0) {
    out.push(rect(u, x - 0.5, y + 1, 7, 0.5, p.grille), rect(u, x - 1, y + 6.5, 8, 1, p.grille), rect(u, x - 1, y + 6.5, 8, 0.5, p.grilleHi));
    for (let bx = x; bx < x + 6.5; bx += 1.5) out.push(rect(u, bx, y + 1, 0.5, 5.5, p.grille));
    out.push(rect(u, x + 4, y + 5, 1.5, 1.5, p.pot), shape(u, x + 3.5, y + 3.5, 2.5, 1.5, p.leaf).rounded(u * 0.6));
  } else if (h % 4 === 1 || h % 4 === 2) {
    // A boxy AC unit hanging under the window on its brackets, with the drip stain under it.
    out.push(rect(u, x, y + 8, 5.5, 3.5, p.ac), rect(u, x, y + 11, 5.5, 0.5, p.acShade), rect(u, x + 0.5, y + 8.5, 3, 2.5, p.acGrille));
    for (let gy = y + 9; gy < y + 11; gy += 0.75) out.push(rect(u, x + 0.5, gy, 3, 0.25, p.acShade));
    out.push(rect(u, x + 4, y + 9, 1, 0.5, p.acShade), rect(u, x + 0.5, y + 11.5, 0.5, 1, p.grille), rect(u, x + 4.5, y + 11.5, 0.5, 1, p.grille));
    out.push(shape(u, x + 2, y + 12, 1, 1.5, p.wallLine).opacity(0.6));
  }
  return out;
}

// A bamboo laundry pole across the facade at y (from x to x + w), hung with clothes picked by seed.
function laundry(ctx, x, y, w, seed) {
  const { u, p } = ctx;
  const out = [rect(u, x, y, w, 0.75, p.pole)];
  for (let k = x + 2; k < x + w; k += 3.5) out.push(rect(u, k, y, 0.5, 0.75, p.poleKnot));
  const cloth = [p.cloth1, p.cloth2, p.cloth3, p.cloth4, p.cloth5];
  let cx = x + 1;
  for (let i = 0; cx < x + w - 4; i++) {
    const c = cloth[mixHash(`${seed}:${i}`) % cloth.length], kind = mixHash(`${seed}:k${i}`) % 4;
    if (kind === 0) { // a shirt
      out.push(...pix(u, cx, y + 0.75, ["sssss", "sssss", ".sss.", ".sss.", ".sss."], { s: c }));
      cx += 5.5;
    } else if (kind === 1) { // trousers
      out.push(...pix(u, cx, y + 0.75, ["ttt", "ttt", "t.t", "t.t", "t.t", "t.t"], { t: c }));
      cx += 4;
    } else if (kind === 2) { // a towel
      out.push(rect(u, cx, y + 0.75, 3, 4.5, c), rect(u, cx, y + 4.75, 3, 0.5, p.clothHem));
      cx += 4;
    } else { // socks
      out.push(rect(u, cx, y + 0.75, 1, 2.5, c), rect(u, cx + 1.5, y + 0.75, 1, 2.5, c));
      cx += 3;
    }
  }
  return out;
}

// The street front beside a floor h cells tall: two columns of small windows every 14 cells, a
// drainpipe, and on every floor a laundry pole across one row.
function tiledFront(ctx, y0, h, seed, on, withLaundry = true) {
  const { u, p } = ctx, x0 = facadeX(ctx);
  const out = [];
  const rows = [];
  for (let y = y0 + 2; y + 11 <= y0 + h; y += 14) rows.push(y);
  rows.forEach((y, r) => {
    out.push(...flatWindow(ctx, x0 + 2.5, y, `${seed}:${r}:a`, on), ...flatWindow(ctx, x0 + 10, y, `${seed}:${r}:b`, on));
  });
  out.push(rect(u, x0 + 17, y0, 0.75, h, p.pipe), rect(u, x0 + 17.25, y0, 0.25, h, p.pipeHi));
  if (withLaundry && rows.length) {
    const r = mixHash(`${seed}:row`) % rows.length;
    out.push(...laundry(ctx, x0 + 1.5, rows[r] + 1.5, 15, seed));
  }
  return out;
}

export function facadeTonglau(ctx, h, { index, lit }) {
  return tiledFront(ctx, 0, h, `f${index}`, lit);
}

// ---------------------------------------------------------------------------------------------

// The rooftop billboard: a panel on a steel lattice frame with a catwalk and lamps on arms over it.
// By day a faded red board with cream characters; after dark a neon outline and glowing characters.
function billboard(ctx, bx, bw, GEAR) {
  const { u, p } = ctx, dark = night(ctx);
  const top = 2, ph = 10, cat = top + ph;
  const out = [];
  // The frame: legs, cross braces, the catwalk.
  const legs = [bx + 2, bx + Math.round(bw / 2) - 0.5, bx + bw - 3];
  for (const lx of legs) out.push(rect(u, lx, cat, 1, GEAR - cat, p.steel));
  for (let i = 0; i < legs.length - 1; i++) {
    const a = legs[i] + 1, b = legs[i + 1];
    out.push(...line(u, a, cat + 1, b - 0.5, GEAR - 1, p.steelDark), ...line(u, a, GEAR - 1, b - 0.5, cat + 1, p.steelDark));
  }
  out.push(rect(u, bx - 1, cat, bw + 2, 1, p.steel), rect(u, bx - 1, cat + 1, bw + 2, 0.5, p.steelDark));
  for (let x = bx - 1; x < bx + bw + 1; x += 2) out.push(rect(u, x, cat - 2, 0.5, 2, p.steelDark));
  out.push(rect(u, bx - 1, cat - 2, bw + 2, 0.5, p.steelDark));
  // The panel.
  out.push(rect(u, bx, top, bw, ph, dark ? p.boardNight : p.board), rect(u, bx, top + ph - 1, bw, 1, dark ? p.boardNight : p.boardDark));
  const names = ["da", "zhong", "ji", "ri"];
  const n = Math.max(1, Math.min(names.length, Math.floor((bw - 8) / 6)));
  const ww = wordW(n);
  const wx = bx + 3, wy = top + 2;
  if (dark) {
    out.push(glow(u, bx - 3, top - 2, bw + 6, ph + 5, p.neonPink, 0.22));
    out.push(rect(u, bx + 0.5, top + 0.5, bw - 1, 0.5, p.neonPink), rect(u, bx + 0.5, top + ph - 1.5, bw - 1, 0.5, p.neonPink),
      rect(u, bx + 0.5, top + 0.5, 0.5, ph - 1.5, p.neonPink), rect(u, bx + bw - 1, top + 0.5, 0.5, ph - 1.5, p.neonPink));
    out.push(...word(u, wx, wy, names.slice(0, n), p.neonCyan));
    // A bowl of noodles in neon beside the characters.
    if (wx + ww + 10 < bx + bw) out.push(...pix(u, wx + ww + 3, wy, ["..y.y.", ".y.y..", "......", "pppppp", ".pppp.", "..pp.."], { y: p.neonYellow, p: p.neonPink }));
  } else {
    out.push(...word(u, wx, wy, names.slice(0, n), p.boardInk));
    if (wx + ww + 10 < bx + bw) out.push(...pix(u, wx + ww + 3, wy, ["..w.w.", ".w.w..", "......", "yyyyyy", ".yyyy.", "..yy.."], { w: p.boardInk, y: p.neonYellow }));
    // Weathering: a pale streak where the paint has gone.
    out.push(shape(u, bx + bw - 6, top + 1, 3, ph - 2, p.boardInk).opacity(0.12));
  }
  // Lamps on arms over the top edge, shining down on the panel after dark.
  for (const lx of [bx + 4, bx + Math.round(bw / 2), bx + bw - 6]) {
    out.push(rect(u, lx, 0, 0.5, top, p.steelDark), rect(u, lx - 0.5, 0, 2, 1, p.steel));
    if (dark) out.push(glow(u, lx - 2, top, 5, 4, p.lampGlow, 0.25));
  }
  return out;
}

// The stair house with two water tanks on its roof.
function stairHouse(ctx, sx, GEAR) {
  const { u, p } = ctx, dark = night(ctx);
  const top = 10, w = 18;
  const out = [rect(u, sx, top, w, GEAR - top, p.stair), rect(u, sx + w - 3, top, 3, GEAR - top, p.stairShade),
    rect(u, sx - 1, top - 1, w + 2, 1, p.coping), rect(u, sx - 1, top, w + 2, 0.5, p.stairShade)];
  out.push(rect(u, sx + 3, 15, 6, GEAR - 15, p.door), rect(u, sx + 7.5, 19, 0.75, 1, p.steelHi));
  out.push(rect(u, sx + 11, 14, 3, 3, dark ? LIT_COOL : p.glass), rect(u, sx + 11, 14, 3, 0.5, p.frame));
  if (dark) out.push(glow(u, sx + 9.5, 12.5, 6, 6, LIT_COOL, 0.15));
  // The tanks: pale blue drums with bands, a lid, the overflow pipe down the side.
  for (const tx of [sx + 1, sx + 9]) {
    out.push(rect(u, tx, 3, 7, top - 4, p.tank), rect(u, tx + 5, 3, 2, top - 4, p.tankShade), shape(u, tx, 2, 7, 1.5, p.tankTop).rounded(u * 0.75),
      rect(u, tx + 2.5, 1.5, 2, 1, p.tankShade), rect(u, tx, 5, 7, 0.5, p.tankShade), rect(u, tx, 7.5, 7, 0.5, p.tankShade),
      shape(u, tx + 1, 3.5, 1, 4, p.tankTop).opacity(0.7), rect(u, tx - 0.5, top - 1, 8, 0.5, p.steelDark));
  }
  out.push(rect(u, sx + w - 1.5, 6, 0.75, GEAR - 6, p.pipe));
  return out;
}

// TV antennas (a tall mast with its stays and a red warning light, a shorter one) and a small dish.
function antennas(ctx, ax, GEAR) {
  const { u, p } = ctx, dark = night(ctx);
  const out = [rect(u, ax, 1, 0.5, GEAR - 1, p.steelDark)];
  for (const [w, y] of [[7, 3], [5.5, 5], [4, 7]]) out.push(rect(u, ax - w / 2 + 0.25, y, w, 0.5, p.steelDark));
  out.push(...line(u, ax, 9, ax - 5, GEAR - 0.5, p.steel, 0.25), ...line(u, ax + 0.25, 9, ax + 5, GEAR - 0.5, p.steel, 0.25));
  out.push(shape(u, ax - 0.25, 0, 1, 1, dark ? p.warnLit : p.warn).rounded(u / 2));
  if (dark) out.push(glow(u, ax - 2, -1.5, 4.5, 4, p.warnLit, 0.35));
  const bx = ax + 7;
  out.push(rect(u, bx, 9, 0.5, GEAR - 9, p.steelDark));
  for (const [w, y] of [[4, 9], [3, 10.5]]) out.push(rect(u, bx - w / 2 + 0.25, y, w, 0.5, p.steelDark));
  out.push(rect(u, bx + 2, 15, 0.5, GEAR - 15, p.steelDark), shape(u, bx + 1, 13, 3.5, 3.5, p.dish).rounded(u * 1.75),
    shape(u, bx + 2.5, 14.25, 1, 1, p.dishShade).rounded(u / 2));
  return out;
}

// The rooftop cage hut: a corrugated roof over mesh walls, a hanging bulb inside, foam-box gardens
// before it.
function cageHut(ctx, hx, hw, GEAR) {
  const { u, p } = ctx, dark = night(ctx);
  const top = 11;
  const out = [rect(u, hx, top, hw, GEAR - top, dark ? p.hutInLit : p.hutIn)];
  if (dark) out.push(glow(u, hx - 2, top - 1, hw + 4, GEAR - top + 3, p.lampGlow, 0.18));
  out.push(rect(u, hx + Math.round(hw / 2), top, 0.25, 3, p.steelDark), shape(u, hx + Math.round(hw / 2) - 0.5, top + 3, 1.25, 1, dark ? p.lampGlow : p.bulbOff).rounded(u / 2));
  // A birdcage hanging inside and a chair.
  out.push(...pix(u, hx + 3, top + 2, [".bbb.", "b.b.b", "b.y.b", "b.b.b", "bbbbb"], { b: p.grille, y: p.neonYellow }, 0.75));
  out.push(rect(u, hx + hw - 7, GEAR - 5, 4, 0.75, p.chair), rect(u, hx + hw - 7, GEAR - 5, 0.75, 5, p.chair), rect(u, hx + hw - 3.75, GEAR - 5, 0.75, 5, p.chair), rect(u, hx + hw - 7, GEAR - 8, 0.75, 3, p.chair));
  // The mesh.
  for (let mx = hx; mx <= hx + hw; mx += 1.5) out.push(rect(u, mx, top, 0.25, GEAR - top, p.mesh));
  for (let my = top + 1; my < GEAR; my += 1.5) out.push(rect(u, hx, my, hw, 0.25, p.mesh));
  out.push(rect(u, hx, top, 0.75, GEAR - top, p.steel), rect(u, hx + hw - 0.75, top, 0.75, GEAR - top, p.steel));
  // The corrugated roof, overhanging, its ripples.
  out.push(rect(u, hx - 2, top - 2, hw + 4, 2, p.corr), rect(u, hx - 2, top - 0.5, hw + 4, 0.5, p.corrLine));
  for (let rx = hx - 1.5; rx < hx + hw + 2; rx += 1.5) out.push(rect(u, rx, top - 2, 0.5, 1.5, p.corrLine));
  out.push(rect(u, hx + 2, top - 3, 3, 1, p.corrLine), rect(u, hx + hw - 6, top - 2.5, 2, 0.5, p.rust)); // a weight, a rust patch
  return out;
}

// White foam boxes with greens growing in them (rooftop gardens), standing on the parapet line.
function foamBoxes(ctx, x, n, y) {
  const { u, p } = ctx, out = [];
  for (let i = 0; i < n; i++) {
    const bx = x + i * 5;
    out.push(rect(u, bx, y - 3, 4.5, 3, p.foam), rect(u, bx, y - 3, 4.5, 0.5, p.foamShade));
    out.push(...pix(u, bx, y - 5.5, i % 2 ? [".g.g..", "gGgGg.", ".GgGg."] : ["..g...", ".gGg.g", "gGgGgG"], { g: p.leaf, G: p.leafDark }, 0.75));
  }
  return out;
}

// The crown: the rooftop gear (billboard, stair house and tanks, antennas, the cage hut) standing on
// the roof behind the railing, then the parapet's coping and the tiled face with the street front.
export function crownTonglau(ctx) {
  const { u, p, cells } = ctx;
  const GEAR = 24, PARAPET = 3, FACE = 6, h = GEAR + 1 + PARAPET + FACE;
  const n = Math.floor(cells);
  const out = [];
  const bw = Math.min(46, Math.round(cells * 0.3));
  out.push(...billboard(ctx, 4, bw, GEAR));
  const sx = Math.max(4 + bw + 4, Math.round(cells * 0.42));
  out.push(...stairHouse(ctx, sx, GEAR));
  const ax = sx + 25;
  const hw = 22, hx = n - hw - 5;
  if (ax + 12 < hx - 2) out.push(...antennas(ctx, ax, GEAR));
  out.push(...cageHut(ctx, hx, hw, GEAR));
  out.push(...foamBoxes(ctx, hx - 16, 3, GEAR));
  // The railing along the parapet, painted green.
  out.push(rect(u, 0, GEAR - 5, cells, 0.75, p.fence), rect(u, 0, GEAR - 2.5, cells, 0.5, p.fence));
  for (let x = 1; x < cells - 0.5; x += 4) out.push(rect(u, x, GEAR - 5, 0.75, 5, p.fence), rect(u, x, GEAR - 5, 0.25, 5, p.fenceHi));
  // The parapet and the face.
  out.push(rect(u, 0, GEAR, cells, 1, p.coping), rect(u, 0, GEAR + 1, cells, PARAPET, p.wall), rect(u, 0, GEAR + 1, cells, 0.5, p.slabShadow));
  out.push(band(ctx, GEAR + 1 + PARAPET, FACE, p.wall), ...bodyTexture(ctx, GEAR + 1, h - GEAR - 1), ...walls(ctx, GEAR + 1, h - GEAR - 1));
  out.push(rect(u, 0, GEAR + 1 + PARAPET, cells, 1.5, p.trim), rect(u, 0, GEAR + 2.5 + PARAPET, cells, 0.5, p.trimShade));
  out.push(band(ctx, h - 1, 1, p.wallLine));
  // A cat on the coping, by the foam boxes.
  const kx = hx - 22;
  if (kx > ax + 8) out.push(...pix(u, kx, GEAR - 4, ["k...k...", "kkkk....", "kekk...k", ".kkkk..k", ".kkkkkk.", ".k.k.k.."], { k: p.cat, e: p.catEye }, 0.75));
  // Light frost on the tanks' lids and the coping is all the Hong Kong winter gets.
  if (ctx.winter) out.push(shape(u, 0, GEAR, cells, 0.5, p.frost).opacity(0.6));
  return { el: div().relative().w(ctx.W).h(h * u).flex_none().children(flat(out)), height: h * u, overlap: GEAR * u };
}

// ---------------------------------------------------------------------------------------------

// The cha chaan teng from a to b: a fascia board with its name, a striped awning with a scalloped
// edge, the glass front with the menu slips on the back wall, a table with stools and a milk tea, a
// glass door; the vertical neon sign is the lobby's front layer.
function chaChaanTeng(ctx, a, b) {
  const { u, p } = ctx, dark = night(ctx);
  const out = [rect(u, a, 2, b - a, 6, p.fascia), rect(u, a, 2, b - a, 0.5, p.fasciaInk), rect(u, a, 7.5, b - a, 0.5, p.fasciaInk)];
  const names = ["bing", "shi", "ting"], tx = a + 11, ww = wordW(3);
  if (tx + ww < b - 2) out.push(...word(u, tx, 2.5, names, p.fasciaInk));
  if (dark) out.push(glow(u, tx - 2, 1, ww + 4, 8, p.fasciaInk, 0.18));
  // The glass front and the room behind it.
  const gb = b - 10;
  out.push(rect(u, a, 12, b - a, 22, p.shopFrame), rect(u, a + 1, 13, gb - a - 1, 17, p.cafeIn));
  for (let mx = a + 2; mx < gb - 2; mx += 3) out.push(rect(u, mx, 14, 2, 3, (mx - a) % 2 ? p.menu : p.menuY), rect(u, mx + 0.5, 15, 1, 0.25, p.ink), rect(u, mx + 0.5, 16, 1, 0.25, p.ink));
  out.push(rect(u, a + 1, 18, gb - a - 1, 0.5, p.cafeLine), rect(u, a + 1, 24, gb - a - 1, 6, p.cafeTile));
  for (let tx2 = a + 2; tx2 < gb; tx2 += 2) out.push(shape(u, tx2, 24, 1, 1, p.cafeLine).opacity(0.5));
  // A booth table, two stools, a cup of milk tea, a fan on the ceiling.
  const t = a + Math.round((gb - a) / 2) - 4;
  out.push(rect(u, t, 22, 8, 1, p.tableTop), rect(u, t + 3.5, 23, 1, 5, p.steelDark), rect(u, t + 2, 28, 4, 0.5, p.steelDark));
  out.push(rect(u, t + 5.5, 20.5, 1.5, 1.5, p.cup), rect(u, t + 5.5, 20.5, 1.5, 0.5, p.tea));
  for (const sx of [t - 4, t + 10]) out.push(rect(u, sx, 25, 3, 1, p.stool), rect(u, sx + 1, 26, 1, 3, p.steelDark));
  out.push(rect(u, t + 3.5, 13, 0.5, 5, p.steelDark), rect(u, t + 1, 18, 6, 0.5, p.steelDark));
  if (dark) out.push(glow(u, a + 1, 13, gb - a - 1, 17, p.lampGlow, 0.2));
  else out.push(shape(u, a + 2, 13.5, 1, 6, p.glassShine).opacity(0.8), shape(u, a + 1, 13, gb - a - 1, 17, p.glass).opacity(0.18));
  out.push(rect(u, a + 1, 30, gb - a - 1, 4, p.granite), rect(u, a + 1, 30, gb - a - 1, 0.5, p.graniteLine));
  // The glass door.
  out.push(rect(u, gb + 1, 13, 8, 21, dark ? p.cafeIn : p.glass), rect(u, gb + 1.5, 21, 1, 4, p.steelHi), rect(u, gb, 13, 1, 21, p.shopFrame));
  // The awning.
  for (let x = a - 1, i = 0; x < b + 1; x += 2, i++) {
    out.push(rect(u, x, 8.5, Math.min(2, b + 1 - x), 3, i % 2 ? p.awningStripe : p.awning));
    out.push(rect(u, x + 0.5, 11.5, 1, 0.75, i % 2 ? p.awningStripe : p.awning));
  }
  out.push(rect(u, a - 1, 8.5, b - a + 2, 0.5, p.awningDark));
  return out;
}

// A vertical neon sign standing out from the wall at x, three characters down it: by day red
// characters on cream, after dark a tube of `color` round the edge and the characters in `ink`.
function neonBlade(ctx, x, y, names, color, ink) {
  const { u, p } = ctx, dark = night(ctx);
  const w = 8, h = 21;
  const out = [rect(u, x + 3.5, y - 1, 1, 1, p.steelDark), rect(u, x + 3.5, y + h, 1, 1, p.steelDark)];
  if (dark) out.push(glow(u, x - 5, y - 4, w + 10, h + 8, color, 0.22), glow(u, x - 2, y - 1, w + 4, h + 2, color, 0.3));
  out.push(rect(u, x, y, w, h, dark ? p.boardNight : p.bladeFace));
  const edge = dark ? color : p.board;
  out.push(rect(u, x + 0.5, y + 0.5, w - 1, 0.5, edge), rect(u, x + 0.5, y + h - 1, w - 1, 0.5, edge),
    rect(u, x + 0.5, y + 0.5, 0.5, h - 1, edge), rect(u, x + w - 1, y + 0.5, 0.5, h - 1, edge));
  out.push(...word(u, x + 1.5, y + 2, names, dark ? ink : p.board, "y"));
  return out;
}

// The residential entrance from g to g + 18: the building number over it, the stair behind a
// collapsible metal gate, a fluorescent tube that's on after dark.
function gateway(ctx, g) {
  const { u, p } = ctx, dark = night(ctx);
  const out = [rect(u, g, 9, 18, 25, p.shopFrame), rect(u, g + 1, 10, 16, 24, dark ? p.stairInLit : p.stairIn)];
  // The stair going up to the right, then letterboxes on the wall.
  for (let i = 0; i < 6; i++) out.push(rect(u, g + 5 + i * 2, 32 - i * 2, 12 - i * 2, 2, p.stairStep), rect(u, g + 5 + i * 2, 32 - i * 2, 12 - i * 2, 0.5, p.stairEdge));
  for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) out.push(rect(u, g + 2 + c * 2.5, 16 + r * 2.5, 2, 2, p.letterbox), rect(u, g + 2.5 + c * 2.5, 16.5 + r * 2.5, 1, 0.25, p.ink));
  out.push(rect(u, g + 3, 11, 8, 0.75, dark ? "#ffffff" : p.tubeOff));
  if (dark) out.push(glow(u, g, 9, 18, 10, LIT_COOL, 0.3));
  // The gate: bars, rails and the scissor lattice.
  for (let x = g + 1; x < g + 17.5; x += 2) out.push(rect(u, x, 10, 0.5, 24, p.gate));
  for (const y of [10, 21.5, 33]) out.push(rect(u, g + 1, y, 16, 0.75, p.gate));
  for (let x = g + 1; x < g + 16; x += 2) {
    out.push(...line(u, x + 0.5, 11, x + 2, 16, p.gateHi, 0.5), ...line(u, x + 2, 16, x + 0.5, 21, p.gateHi, 0.5));
    out.push(...line(u, x + 0.5, 22.5, x + 2, 27.5, p.gateHi, 0.5), ...line(u, x + 2, 27.5, x + 0.5, 32.5, p.gateHi, 0.5));
  }
  // The number plate over the door.
  const label = "88", dw = digitsWidth(label, 1);
  out.push(rect(u, g + 9 - dw / 2 - 2, 2.5, dw + 4, 6, p.plate), rect(u, g + 9 - dw / 2 - 2, 8, dw + 4, 0.5, p.trimShade),
    ...digits(u, g + 9 - dw / 2, 3, label, 1, p.plateOn));
  return out;
}

// The little shop from s to e: its fascia, by day the shutter rolled up over shelves of goods, after
// dark the shutter down.
function shutterShop(ctx, s, e) {
  const { u, p } = ctx, dark = night(ctx);
  const out = [rect(u, s, 2, e - s, 6, p.shopBoard), rect(u, s, 7.5, e - s, 0.5, p.shopBoardDark)];
  const names = ["ri", "zhong"], ww = wordW(2), tx = s + Math.round((e - s - ww) / 2);
  out.push(...word(u, tx, 2.5, names, dark ? p.neonCyan : p.board));
  if (dark) out.push(glow(u, tx - 4, 0, ww + 8, 10, p.neonCyan, 0.3));
  out.push(rect(u, s, 9, e - s, 25, p.shopFrame));
  if (dark) {
    out.push(rect(u, s + 1, 10, e - s - 2, 24, p.shutter));
    for (let y = 10.75; y < 34; y += 1) out.push(rect(u, s + 1, y, e - s - 2, 0.25, p.shutterLine));
    out.push(rect(u, s + 1, 32.5, e - s - 2, 1, p.shutterDark), rect(u, s + (e - s) / 2 - 1.5, 31.5, 3, 0.75, p.shutterDark));
    out.push(shape(u, s + 4, 18, 5, 4, p.poster).opacity(0.7), shape(u, s + 4.5, 19, 4, 0.5, p.board).opacity(0.7));
  } else {
    out.push(rect(u, s + 1, 10, e - s - 2, 24, p.shopIn), rect(u, s + 1, 10, e - s - 2, 2, p.shutter), rect(u, s + 1, 11.5, e - s - 2, 0.5, p.shutterDark));
    const goods = [p.goods1, p.goods2, p.goods3, p.goods4];
    for (const [y, hh] of [[14, 3], [19, 3], [24, 3]]) {
      out.push(rect(u, s + 2, y + hh, e - s - 4, 0.75, p.shelf));
      for (let x = s + 2.5, i = 0; x < e - 3; x += 2.5, i++) out.push(rect(u, x, y + (i % 2 ? 0.5 : 0), 2, hh - (i % 2 ? 0.5 : 0), goods[hash(`${s}:${y}:${i}`) % goods.length]));
    }
    out.push(rect(u, s + 1, 29, e - s - 2, 5, p.counter), rect(u, s + 1, 29, e - s - 2, 0.75, p.counterTop));
  }
  return out;
}

// A red mailbox standing on the ground line at x.
function mailbox(ctx, x) {
  const { u, p } = ctx;
  return pix(u, x, LOBBY_H + 1 - 10, [
    ".tttt.",
    "tmmmmt",
    "mmmmmm",
    "mssssm",
    "mmmmmm",
    "mmmmmm",
    "mmwwmm",
    "mmmmmm",
    ".dddd.",
    "dddddd",
  ], { t: p.mailboxTop, m: p.mailbox, s: p.mailboxSlot, w: p.plate, d: p.mailboxDark });
}

// Crates of oranges and greens out on the pavement before the shop (by day).
function crates(ctx, x) {
  const { u, p } = ctx, out = [];
  for (const [cx, c] of [[x, p.goods1], [x + 6, p.leaf]]) {
    out.push(rect(u, cx, LOBBY_H - 3, 5, 4, p.crate), rect(u, cx, LOBBY_H - 1.5, 5, 0.5, p.crateLine));
    for (let i = 0; i < 4; i++) out.push(shape(u, cx + 0.25 + i * 1.2, LOBBY_H - 4 + (i % 2) * 0.4, 1.2, 1.2, c).rounded(u * 0.6));
  }
  return out;
}

// The lobby: the cha chaan teng on the left, the gated entrance, the shutter shop; the tiled street
// front over the right wall; the neon blade, the mailbox and the crates in front. No tree.
export function lobbyTonglau(ctx) {
  const { u, p } = ctx;
  const x0 = ctx.WL, fx = facadeX(ctx);
  const back = [band(ctx, 0, LOBBY_H, p.wall), ...bodyTexture(ctx, 0, LOBBY_H), band(ctx, 0, 1.5, p.trim), band(ctx, 1.5, 0.5, p.trimShade)];
  const a = x0 + 2;
  const room = fx - 2 - a;
  const cw = Math.max(30, Math.min(48, room - 18 - 3 - 20 - 3));
  const b = a + cw;
  back.push(...chaChaanTeng(ctx, a, b));
  const g = b + 3;
  back.push(...gateway(ctx, g));
  const s = g + 21, e = fx - 2;
  const shop = e - s >= 16;
  if (shop) back.push(...shutterShop(ctx, s, e));
  // Over the right wall: the street front's windows over a granite base.
  const wallsOver = [...tiledFront(ctx, 0, 30, "lobby", true, false), rect(u, fx, 30, ctx.cells - fx, 4, p.granite), rect(u, fx, 30, ctx.cells - fx, 0.5, p.graniteLine),
    rect(u, 0, 30, x0, 4, p.granite), rect(u, 0, 30, x0, 0.5, p.graniteLine)];
  const front = [...neonBlade(ctx, a + 1, 1, ["da", "wang", "ji"], p.neonRed, p.neonYellow), ...neonBlade(ctx, fx + 5, 3, ["zhong", "ri", "shi"], p.neonPink, p.neonCyan)];
  // A street tree at the shop's far end, clear of the gate and both neon blades; the crates move up
  // beside the mailbox to make room for it.
  const treeX = e - 25, tree = shop && treeX - s >= 20 ? { side: "right", x: treeX } : null;
  if (shop) {
    front.push(...mailbox(ctx, s + 1));
    if (!night(ctx) && e - s >= 30) front.push(...crates(ctx, tree ? s + 9 : e - 13));
  } else front.push(...mailbox(ctx, g + 19));
  return { back, wallsOver, front, tree, spots: {} };
}
