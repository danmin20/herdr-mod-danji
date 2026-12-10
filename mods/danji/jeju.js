// The Jeju stone house (chogajip): its crown (a low, rounded thatched roof of pale straw held down by
// a net of ropes tied in a grid, over walls of dark porous basalt), its street front beside the
// cut-away rooms (a small wooden-framed window in the stone per floor, lit warm after dark when
// someone is up) and its lobby (a plank door between small windows, a low batdam of loose round
// stones with the jeongnang gate in it: two stone posts with three wooden bars across, a pair of dol
// hareubang by the gate, a water jar and a tangerine tree heavy with fruit). The stone courses on the
// walls are shell.js's texture().
import { div } from "gpui-kit";
import { SNOW, FIELD_ROOF } from "./scene.js";
import { rect } from "./pixel.js";
import { LOBBY_H } from "./styles.js";
import { walls, band, bodyTexture, glow, facadeX } from "./shell.js";

const night = (ctx) => ctx.time === "night";
const WIN_LIT = "#f6d48e";
const SNOW_SHADE = "#b9c8d8";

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

// A small window set in the stone at (x, y), w x h cells: a flat stone over it, a wooden frame, paper
// panes behind a cross of bars, a stone sill. lit: it glows after dark.
function stoneWindow(ctx, x, y, w, h, lit) {
  const { u, p } = ctx;
  const on = night(ctx) && lit;
  const out = [rect(u, x - 1, y - 2, w + 2, 2, p.slab), rect(u, x - 1, y - 2, w + 2, 0.5, p.slabTop),
    rect(u, x, y, w, h, p.wood), rect(u, x + 1, y + 1, w - 2, h - 2, on ? WIN_LIT : p.hanji)];
  const mx = x + Math.round(w / 2) - 0.5, my = y + Math.round(h / 2) - 0.5;
  out.push(rect(u, mx, y + 1, 1, h - 2, p.wood), rect(u, x + 1, my, w - 2, 1, p.wood));
  for (let bx = x + 2.5; bx < x + w - 1; bx += 2) if (Math.abs(bx - mx) > 1) out.push(rect(u, bx, y + 1, 0.5, h - 2, p.lattice).opacity(0.55));
  out.push(rect(u, x + 1, y + 1, w - 2, 0.5, p.woodLight).opacity(0.6));
  out.push(rect(u, x - 1, y + h, w + 2, 1, p.slabTop), rect(u, x - 1, y + h + 1, w + 2, 0.5, p.slabShadow));
  if (on) out.push(glow(u, x - 2, y - 1, w + 4, h + 3, WIN_LIT, 0.12));
  if (ctx.winter) out.push(rect(u, x - 1, y - 2.5, w + 2, 0.5, SNOW), rect(u, x - 1, y + h - 0.5, w + 2, 0.5, SNOW));
  return out;
}

// The street front beside a floor whose room spans L..L + roomCells: a small window in the stone.
export function facadeJeju(ctx, h, { lit, L, roomCells }) {
  const x0 = facadeX(ctx);
  return stoneWindow(ctx, x0 + 3, L + 4, 10, Math.min(13, roomCells - 10), lit);
}

// ---------------------------------------------------------------------------------------------

// The crown: a low loaf of thatch (choga) rounded down at both ends, browning toward the eave, held by a
// net of ropes (rows that follow the roof's curve, tied to cords running down every few cells and to
// a rope along the eave); under it the eave's shadow and a band of basalt. Only the thatch's crest
// stands in front of the town's street strip.
export function crownJeju(ctx) {
  const { u, p, cells } = ctx;
  const n = Math.ceil(cells);
  const TOP = 1, EAVE = 24, ROW = 4, CORD = 6, FACE = EAVE + 3, h = FACE + 5;
  const half = cells / 2;
  const topOf = (x) => {
    const d = Math.min(1, Math.abs(x + 0.5 - half) / (half + 1));
    return Math.round(EAVE - 1 - (EAVE - 1 - TOP) * Math.pow(1 - Math.pow(d, 2.2), 0.6));
  };
  const tops = Array.from({ length: n + 1 }, (_, x) => topOf(x));
  const out = [];
  // Runs of columns with the same top share their rects: the straw, the crest's light, the quilted
  // rows between the ropes (lit just under each rope), the ropes; each run's rope steps down or up to
  // its neighbour's at its last column.
  for (let a = 0; a < n;) {
    const top = tops[a];
    let b = a + 1;
    while (b < n && tops[b] === top) b++;
    const w = b - a, hh = EAVE - top;
    out.push(rect(u, a, top, w, hh, p.thatch), rect(u, a, top, w, 1, p.thatchLight));
    // Rounder low down: the straw browns toward the eave.
    if (hh > 8) out.push(rect(u, a, EAVE - 7, w, 6, p.thatchDark).opacity(0.25));
    if (hh > 4) out.push(rect(u, a, EAVE - 4, w, 3, p.thatchDark).opacity(0.35));
    const next = tops[b] ?? top, dn = next - top;
    for (let ry = top + ROW; ry < EAVE - 1.5; ry += ROW) {
      out.push(rect(u, a, ry, w, 0.5, p.rope), rect(u, a, ry + 0.5, w, 0.5, p.thatchLight).opacity(0.6));
      if (dn !== 0 && b < n) {
        const ya = Math.max(top + 1, Math.min(ry, ry + dn)), yb = Math.min(EAVE - 1, Math.max(ry, ry + dn) + 0.5);
        if (yb > ya) out.push(rect(u, b - 1, ya, 1, yb - ya, p.rope));
      }
    }
    if (ctx.winter) for (let ry = top + ROW; ry < EAVE - 3; ry += ROW) out.push(rect(u, a, ry - 0.5, w, 0.5, SNOW).opacity(0.9));
    a = b;
  }
  // The cords running down over the roof every few cells, tied off at the eave.
  for (let x = 3; x < n; x += CORD) {
    const top = tops[x];
    if (EAVE - top > 2) out.push(rect(u, x, top + 0.5, 0.5, EAVE - top - 0.5, p.rope).opacity(0.85));
  }
  // Winter: a thick blanket over the crest with a ragged, shadowed lower edge.
  if (ctx.winter) {
    for (let x = 0; x < n; x++) {
      const top = tops[x], deep = Math.min(EAVE - top - 2, 6 + Math.round(Math.sin(x * 0.55) + Math.sin(x * 0.23)) * 0.5);
      if (deep <= 0) continue;
      out.push(rect(u, x, top - 1, 1, 0.5, SNOW_SHADE), rect(u, x, top - 0.5, 1, deep + 0.5, SNOW), rect(u, x, top + deep, 1, 0.5, SNOW_SHADE));
    }
  }
  // The rolled straw at the eave with its ragged ends, the rope along it tied to every cord, snow.
  out.push(rect(u, 0, EAVE - 1, cells, 1.5, p.thatchDark), rect(u, 0, EAVE - 1.5, cells, 0.5, p.rope));
  for (let x = 0; x < n; x += 2) if ((x * 7) % 3 !== 1) out.push(rect(u, x, EAVE + 0.5, 1, (x * 5) % 3 === 0 ? 1 : 0.5, p.thatchDark));
  for (let x = 3; x < n; x += CORD) out.push(rect(u, x - 0.25, EAVE - 2, 1, 1, p.ropeKnot));
  if (ctx.winter) for (let x = 1; x < n; x += 7) out.push(rect(u, x, EAVE + 0.5, 0.5, 1 + (x % 3) * 0.5, "#dfeaf3"));
  // Under the eave: its shadow on the stone, then the basalt face.
  out.push(rect(u, 0, EAVE + 1, cells, FACE - EAVE - 1, p.wallLine), rect(u, 0, EAVE + 1, cells, 0.5, p.thatchShade));
  out.push(band(ctx, FACE, h - FACE, p.wall), ...bodyTexture(ctx, FACE, h - FACE), ...walls(ctx, FACE, h - FACE));
  const overlap = ctx.town?.street === "fields" ? FIELD_ROOF : TOP + 5;
  return { el: div().relative().w(ctx.W).h(h * u).flex_none().children(out), height: h * u, overlap: overlap * u };
}

// ---------------------------------------------------------------------------------------------

// A dol hareubang (a stone grandfather: a mushroom hat, bulging eyes, a big nose, hands on his belly)
// on a low plinth, its bottom edge on y, at x (9 wide; flip: mirrored, his higher hand on the other side).
function hareubang(ctx, x, y, flip) {
  const { u, p } = ctx;
  const rows = [
    "...HHH...",
    "..HHHHH..",
    ".HHHHHHH.",
    "hhhhhhhhh",
    ".FFFFFFF.",
    ".FEEFEEF.",
    ".FEKFEKF.",
    ".FFFNFFF.",
    ".FFNNNFF.",
    ".FFFFFFF.",
    ".FFMMMFF.",
    "..FFFFF..",
    ".BBBBBBB.",
    "BAAAAABBB",
    "BBBBAAAAB",
    "BBBBBBBBB",
    "BBBBBBBBB",
    ".BBBBBBB.",
  ].map((r) => (flip ? [...r].reverse().join("") : r));
  const top = y - 2 - rows.length;
  const out = pix(u, x, top, rows, { H: p.statueHi, h: p.statueDark, F: p.statue, E: p.statueHi, K: p.wallLine, N: p.statueDark, M: p.wallLine,
    B: p.statue, A: p.statueHi });
  // Pits in the porous stone, then the plinth.
  for (const [dx, dy] of [[2, 9], [6, 12], [3, 15], [7, 16], [1, 13], [5, 4]]) out.push(rect(u, x + (flip ? 8 - dx : dx), top + dy, 0.5, 0.5, p.stonePit));
  out.push(rect(u, x - 1, y - 2, 11, 2, p.slab), rect(u, x - 1, y - 2, 11, 0.5, p.slabTop));
  if (ctx.winter) out.push(rect(u, x + 2, top - 0.5, 5, 1, SNOW), rect(u, x, top + 3 - 0.5, 9, 0.5, SNOW));
  return out;
}

// The batdam: a low wall of loose round stones from a to b, its bottom on y, gaps showing between.
function batdam(ctx, a, b, y) {
  const { u, p } = ctx, out = [];
  const rows = [[y - 2.5, 0], [y - 5, 2], [y - 7.5, 1]];
  rows.forEach(([ry, off], r) => {
    for (let sx = a - off, i = 0; sx < b; i++) {
      const w = 3 + ((i * 7 + r * 3 + Math.floor(a)) % 3);
      const x0 = Math.max(a, sx), x1 = Math.min(b, sx + w);
      if (x1 - x0 >= 1.5) {
        const lift = (i + r) % 3 === 0 ? 0.5 : 0;
        out.push(rect(u, x0, ry - lift, x1 - x0, 2.5 + lift, p.dryStone).rounded(u),
          rect(u, x0 + 0.5, ry - lift + 0.5, Math.max(0.5, x1 - x0 - 1.5), 0.5, p.stoneHi));
        if (i % 2 === 0) out.push(rect(u, x0 + 1, ry + 1.5, 0.5, 0.5, p.stonePit));
        if (ctx.winter && r === 2) out.push(rect(u, x0, ry - lift - 0.5, x1 - x0, 1, SNOW).rounded(u * 0.5));
      }
      sx += w + 0.5;
    }
  });
  return out;
}

// A tangerine tree (gamgyul) standing on y with its trunk at x: a round dark-green crown hung with
// orange fruit (white blossom in spring, small green fruit in summer, ripe in autumn and winter).
function tangerine(ctx, x, y) {
  const { u, p } = ctx, season = ctx.season;
  const out = [rect(u, x - 1, y - 9, 2, 9, p.trunk), rect(u, x - 3, y - 8, 2, 1, p.trunk), rect(u, x + 1, y - 7, 3, 1, p.trunk)];
  const cy = y - 20;
  for (const [dx, dy, w, h, c] of [[-10, 3, 20, 11, p.leafDark], [-8, 0, 16, 9, p.leaf], [-11, 5, 9, 7, p.leaf], [2, 4, 9, 8, p.leaf],
    [-6, 1, 7, 4, p.leafHi], [1, 2, 5, 3, p.leafHi], [-9, 6, 4, 3, p.leafHi]]) {
    out.push(rect(u, x + dx, cy + dy, w, h, c).rounded(Math.min(w, h) * u / 2));
  }
  const spots = [[-7, 4], [-3, 7], [1, 5], [5, 8], [-9, 9], [3, 11], [-5, 11], [7, 5], [-1, 2], [0, 9]];
  const fruit = season === "spring" ? p.blossom : season === "summer" ? p.fruitGreen : p.fruit;
  for (const [dx, dy] of spots) {
    if (season === "spring") out.push(rect(u, x + dx, cy + dy, 1, 1, fruit));
    else out.push(rect(u, x + dx, cy + dy, 1.5, 1.5, fruit).rounded(u * 0.75), rect(u, x + dx + 0.25, cy + dy + 0.25, 0.5, 0.5, p.fruitHi).opacity(season === "summer" ? 0 : 1));
  }
  if (ctx.winter) out.push(rect(u, x - 7, cy - 0.5, 14, 1.5, SNOW).rounded(u * 0.75), rect(u, x - 10.5, cy + 3, 6, 1, SNOW).rounded(u * 0.5), rect(u, x + 3, cy + 3.5, 7, 1, SNOW).rounded(u * 0.5));
  return out;
}

// A Jeju water jar (heobeok): a round-bellied earthen jar with a narrow neck, its bottom on y.
function jar(ctx, x, y) {
  const { u, p } = ctx;
  const out = pix(u, x, y - 7, [
    "..LL..",
    "..JJ..",
    ".JJJJ.",
    "JJJJJJ",
    "JHJJJJ",
    "JHJJJD",
    ".JJJD.",
  ], { L: p.jarDark, J: p.jar, H: p.jarHi, D: p.jarDark });
  if (ctx.winter) out.push(rect(u, x + 2, y - 7.5, 2, 0.5, SNOW));
  return out;
}

// The lobby: the basalt front with a plank door between two small windows; in front the batdam with
// the jeongnang gate before the door, a dol hareubang either side of it, a water jar and the
// tangerine tree on the left (in place of the season's tree).
export function lobbyJeju(ctx) {
  const { u, p } = ctx, dark = night(ctx);
  const x0 = ctx.WL, fx = facadeX(ctx), cx = x0 + Math.round((fx - x0) / 2);
  const back = [band(ctx, 0, LOBBY_H, p.wall), ...bodyTexture(ctx, 0, LOBBY_H)];
  // The house front: earthen plaster between wooden posts under a beam, over a course of stone.
  const pa = Math.max(x0 + 3, cx - 48), pb = Math.min(fx - 3, cx + 48), PB = LOBBY_H - 5;
  back.push(rect(u, pa, 2, pb - pa, PB - 2, p.plaster), rect(u, pa, PB - 1, pb - pa, 1, p.plasterShade));
  back.push(rect(u, pa - 2, 0.5, pb - pa + 4, 2, p.wood), rect(u, pa - 2, 0.5, pb - pa + 4, 0.5, p.woodLight));
  for (const px of [pa - 2, pb]) back.push(rect(u, px, 2.5, 2, PB - 2.5, p.wood), rect(u, px + 0.5, 2.5, 0.5, PB - 2.5, p.woodLight));
  back.push(rect(u, pa - 2, PB, pb - pa + 4, 1, p.slabTop));
  // Small windows either side of the door (lit after dark).
  if (cx - 40 >= x0 + 2) back.push(...stoneWindow(ctx, cx - 40, 10, 12, 11, true));
  if (cx + 40 <= fx - 2) back.push(...stoneWindow(ctx, cx + 28, 10, 12, 11, true));
  // The door: a wooden frame, two plank leaves, iron rings, a flat stone over it and a stone step.
  const dl = cx - 8, dr = cx + 8;
  back.push(rect(u, dl - 1, 8, dr - dl + 2, 2, p.slab), rect(u, dl - 1, 8, dr - dl + 2, 0.5, p.slabTop));
  back.push(rect(u, dl, 10, dr - dl, LOBBY_H - 10, p.wood), rect(u, dl + 1.5, 11.5, dr - dl - 3, LOBBY_H - 11.5, p.doorDark));
  for (const [a, b] of [[dl + 1.5, cx - 0.25], [cx + 0.25, dr - 1.5]]) {
    back.push(rect(u, a, 11.5, b - a, LOBBY_H - 11.5, p.doorWood));
    for (let px = a + 2; px < b - 0.5; px += 2) back.push(rect(u, px, 11.5, 0.5, LOBBY_H - 11.5, p.doorPlank));
    for (const sy of [14, 26]) back.push(rect(u, a, sy, b - a, 1, p.doorPlank));
  }
  back.push(rect(u, cx - 2, 19, 1, 1.5, p.ring), rect(u, cx + 1, 19, 1, 1.5, p.ring));
  // A little straw awning (pungchae) over the door, on two thin poles.
  back.push(rect(u, cx - 12, 4, 24, 3.5, p.thatch), rect(u, cx - 12, 4, 24, 0.5, p.thatchLight), rect(u, cx - 12, 6, 24, 0.5, p.rope),
    rect(u, cx - 12.5, 7.5, 25, 1, p.thatchDark), rect(u, cx - 11, 8.5, 1, 1, p.thatchDark), rect(u, cx + 10, 8.5, 1, 1, p.thatchDark));
  for (let x = cx - 10; x < cx + 12; x += 4) back.push(rect(u, x, 4.5, 0.5, 3, p.rope));
  if (ctx.winter) back.push(rect(u, cx - 12, 3.5, 24, 1.5, SNOW));
  if (dark) back.push(glow(u, cx - 6, 7, 12, 8, WIN_LIT, 0.18));
  // The facade's window on the street-front wall.
  const wallsOver = [...stoneWindow(ctx, fx + 3, 10, 10, 11, true)];
  const G = LOBBY_H + 1; // the ground line things stand on
  const front = [];
  // The batdam either side of the gate, the gate posts (jeongjuseok) and the three bars (jeongnang).
  const gl = cx - 13, gr = cx + 13;
  front.push(...batdam(ctx, 0, gl, G), ...batdam(ctx, gr, ctx.cells, G));
  for (const px of [gl - 1, gr - 2]) {
    front.push(rect(u, px, G - 13, 3, 13, p.statue).rounded(u * 0.6), rect(u, px + 0.5, G - 12.5, 1, 11, p.stoneHi).opacity(0.7));
    for (const hy of [G - 11, G - 8, G - 5]) front.push(rect(u, px + 1, hy, 1, 1, p.wallLine));
    if (ctx.winter) front.push(rect(u, px, G - 13.5, 3, 1, SNOW).rounded(u * 0.5));
  }
  for (const hy of [G - 11, G - 8, G - 5]) {
    front.push(rect(u, gl + 0.5, hy + 0.1, gr - gl - 1.5, 0.9, p.pole), rect(u, gl + 0.5, hy + 0.1, gr - gl - 1.5, 0.3, p.poleHi));
    if (ctx.winter) front.push(rect(u, gl + 1, hy - 0.3, gr - gl - 3, 0.4, SNOW));
  }
  // The stone step inside the gate.
  front.push(rect(u, cx - 7, G - 1.5, 14, 1.5, p.slab), rect(u, cx - 7, G - 1.5, 14, 0.5, ctx.winter ? SNOW : p.slabTop));
  // A dol hareubang either side of the gate, facing the street.
  if (gl - 12 >= x0 + 20) front.push(...hareubang(ctx, gl - 12, G, true));
  if (gr + 12 <= Math.floor(ctx.cells) - 2) front.push(...hareubang(ctx, gr + 3, G, false));
  // A water jar by the batdam, past the right hareubang.
  if (gr + 22 <= Math.floor(ctx.cells) - 3) front.push(...jar(ctx, gr + 15, G - 1));
  // The tangerine tree on the left, in front of the wall.
  const tx = Math.max(12, Math.min(x0 + 12, gl - 26));
  if (tx + 12 <= gl - 12) front.push(...tangerine(ctx, tx, G));
  return { back, wallsOver, front, tree: null, spots: {} };
}
