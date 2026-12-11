// The Korean countryside building (and Jeju's), a hanok: its crown (a giwa tile roof seen from its long side, the
// eaves sweeping up at both ends, the rafters under them, a wooden beam over the plastered face), its
// street front beside the cut-away rooms (a hanji lattice window per floor between wooden posts, lit
// warm after dark when someone is up) and its lobby (a wooden gate with a taegeuk under its own small
// roof, a stone step with a pair of rubber shoes, lattice windows over a dressed stone base, the
// jangdokdae's row of onggi pots and a dog house with a white jindo).
import { div } from "gpui-kit";
import { SNOW, FIELD_ROOF } from "./scene.js";
import { rect, shape, flat, mix } from "./pixel.js";
import { LOBBY_H } from "./styles.js";
import { walls, band, glow, facadeX } from "./shell.js";

const night = (ctx) => ctx.time === "night";
const HANJI_LIT = "#f9dc9a";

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

// A hanji lattice window (ttisal: thin bars close together, banded at the top, middle and bottom)
// at (x, y), w x h cells with its wooden frame. lit: the paper glows after dark.
function lattice(ctx, x, y, w, h, lit) {
  const { u, p } = ctx;
  const paper = night(ctx) && lit ? HANJI_LIT : p.hanji;
  const out = [rect(u, x, y, w, h, p.wood), rect(u, x + 1, y + 1, w - 2, h - 2, paper)];
  for (let bx = x + 2; bx < x + w - 1; bx += 2) out.push(rect(u, bx, y + 1, 0.5, h - 2, p.lattice));
  const mid = y + Math.round(h / 2) - 1;
  for (const by of [y + 2, y + 3, mid, mid + 1, y + h - 4, y + h - 3]) out.push(rect(u, x + 1, by, w - 2, 0.5, p.lattice));
  if (w > 14) out.push(rect(u, x + Math.round(w / 2) - 0.5, y + 1, 1, h - 2, p.wood));
  if (night(ctx) && lit) out.push(glow(u, x - 1, y - 1, w + 2, h + 2, HANJI_LIT, 0.1));
  if (ctx.winter) out.push(rect(u, x, y - 0.5, w, 0.5, SNOW));
  return out;
}

// Jeju's window: a small rough wooden frame with a salchang of upright slats, dark between them (warm
// light between them after dark), a plank sill and a little straw awning over it.
function salchang(ctx, x, y, w, h, lit) {
  const { u, p } = ctx;
  const W = Math.min(w, 12), H = Math.min(h, 11);
  const ax = x + Math.round((w - W) / 2), ay = y + Math.max(0, Math.round((h - H) / 2) - 1);
  const gap = night(ctx) && lit ? HANJI_LIT : "#2a221c";
  const out = [rect(u, ax, ay, W, H, p.wood), rect(u, ax + 1, ay + 1, W - 2, H - 2, gap)];
  for (let sx = ax + 1.5; sx < ax + W - 1.5; sx += 2) out.push(rect(u, sx, ay + 1, 1, H - 2, p.woodLight));
  out.push(rect(u, ax + 1, ay + Math.round(H / 2), W - 2, 0.5, p.wood));
  out.push(rect(u, ax - 1, ay + H, W + 2, 1, p.slab));
  // the awning: a strip of thatch over the window, ragged at its edge
  out.push(rect(u, ax - 2, ay - 2, W + 4, 2, p.thatch), rect(u, ax - 2, ay - 2, W + 4, 0.5, p.thatchLight), rect(u, ax - 2, ay - 0.5, W + 4, 0.5, p.thatchShade));
  if (night(ctx) && lit) out.push(glow(u, ax - 1, ay - 1, W + 2, H + 2, HANJI_LIT, 0.12));
  if (ctx.winter) out.push(rect(u, ax - 2, ay - 2.5, W + 4, 0.5, SNOW));
  return out;
}
const win = (ctx, ...a) => (ctx.town?.key === "jeju" ? salchang : lattice)(ctx, ...a);

// The street front beside a floor h cells tall whose room spans L..L + roomCells: a lattice window
// between the facade's posts, over a low plastered panel.
export function facadeHanok(ctx, h, { lit, L, roomCells }) {
  const x0 = facadeX(ctx);
  return win(ctx, x0 + 2, L + 2, 12, roomCells - 6, lit);
}

// ---------------------------------------------------------------------------------------------

// The crown: the ridge with raised end tiles, the tile rows (sukgiwa) down to the eaves, which sweep
// up toward both ends; under them the rafters' undersides and their light ends, the wooden beam and a
// band of plastered face between the posts. Only the top of the ridge stands in front of the fields
// strip, under the farm lane (FIELD_ROOF); the open corners under the swept-up eaves show the fields carried on.
export function crownHanok(ctx) {
  if (ctx.town?.key === "jeju") return crownChoga(ctx);
  const { u, p, cells } = ctx;
  const n = Math.floor(cells);
  const RIDGE = 2, ROOF = RIDGE + 3, EAVE = 20, LIFT = 6, SLOPE = 0.9;
  const BEAM = EAVE + 2, FACE = BEAM + 2, h = FACE + 5;
  const half = cells / 2;
  // Per column: how far the eave sweeps up, the roof's top (the hips) and its bottom (the eave).
  const lift = (x) => {
    const d = Math.min(x + 0.5, cells - x - 0.5);
    return Math.round(LIFT * Math.pow(Math.max(0, 1 - d / Math.min(half, 48)), 2.2));
  };
  const out = [];
  let r0 = n;
  for (let x = 0; x < n; x++) {
    const d = Math.min(x, n - 1 - x);
    const bottom = EAVE - lift(x);
    const top = Math.max(ROOF, bottom - 2 - Math.floor(d / SLOPE));
    if (top === ROOF) r0 = Math.min(r0, x);
    // The rafters' undersides, seen under the swept-up eave.
    if (bottom < EAVE) out.push(rect(u, x, bottom + 1, 1, EAVE + 1 - bottom, p.rafter));
    // The tile rows: a dark seam, a tile, a lit tile, every three cells.
    const tone = x % 3 === 0 ? p.tileLine : x % 3 === 1 ? p.tile : p.tileLight;
    out.push(rect(u, x, top, 1, bottom - top, tone));
    // The end tiles along the eave.
    out.push(rect(u, x, bottom, 1, 1, x % 3 === 1 ? p.tileLight : p.tileDark));
    if (ctx.winter) {
      // A blanket on the upper rows with a ragged lower edge, and a line along the end tiles.
      const ragged = (x * 7) % 5 === 0 ? 2 : (x * 3) % 4 === 0 ? 1 : 0;
      out.push(rect(u, x, top - 0.5, 1, Math.min(5 + ragged, bottom - top) + 0.5, SNOW));
      if (bottom - top > 8 && x % 3 !== 0) out.push(rect(u, x, top + 9, 1, 0.5, SNOW));
      out.push(rect(u, x, bottom - 0.5, 1, 0.5, SNOW));
    }
  }
  // The ridge: three rows of stacked tiles, raised at the ends with the end tiles (mangwa).
  const ra = r0 + 1, rb = n - r0 - 1;
  out.push(rect(u, ra, RIDGE, rb - ra, 3, p.ridge), rect(u, ra, RIDGE, rb - ra, 1, p.ridgeTop));
  for (let x = ra + 2; x < rb - 2; x += 4) out.push(rect(u, x, RIDGE + 1.5, 2, 0.5, p.ridgeTop));
  for (const ex of [ra - 1, rb - 3]) out.push(rect(u, ex, 0, 4, 5, p.ridge), rect(u, ex + 1, 0, 2, 1, p.ridgeTop), rect(u, ex + 1, 1.5, 2, 2, p.tileLight));
  if (ctx.winter) out.push(rect(u, ra, RIDGE - 1, rb - ra, 1, SNOW), rect(u, ra - 1, 0, 4, 0.5, SNOW), rect(u, rb - 3, 0, 4, 0.5, SNOW));
  // Under the eave: the rafter ends in a row, the beam, the plastered face between the posts.
  out.push(rect(u, 0, EAVE + 1, cells, 1, p.rafter));
  for (let x = 0.5; x < cells - 1; x += 2) out.push(rect(u, x, EAVE + 1, 1, 1, p.rafterEnd));
  out.push(rect(u, 0, BEAM, cells, FACE - BEAM, p.wood), rect(u, 0, BEAM, cells, 0.5, p.slabShadow));
  out.push(band(ctx, FACE, h - FACE, p.wall), ...walls(ctx, FACE, h - FACE), band(ctx, h - 1, 1, p.wood));
  out.push(shape(u, facadeX(ctx) + 2, FACE + 1, 12, 2, p.woodLight).opacity(0.5));
  return { el: div().relative().w(ctx.W).h(h * u).flex_none().children(flat(out)), height: h * u, overlap: FIELD_ROOF * u };
}

// Jeju's choga: a fat, low thatched roof, rounded like a loaf: lit straw on its crown darkening down to
// a thick rolled eave that bulges out over the wall, with a deep shadow under it. A net of straw rope
// (saekki) is tied over it against the wind: ropes following the curve every 4 rows and running down it
// every 10 cells, knotted where they cross. Fine streaks of combed straw. The beam and the plastered face
// under it as the hanok's, the same height.
function crownChoga(ctx) {
  const { u, p, cells } = ctx;
  const n = Math.floor(cells);
  const TOP = 5, EAVE = 21, CURVE = Math.min(cells * 0.32, 44);
  const BEAM = EAVE + 3, FACE = BEAM + 2, h = FACE + 5;
  const hash = (a, b) => (((a * 73856093) ^ (b * 19349663)) >>> 0) % 997 / 997;
  const out = [];
  const tops = [];
  for (let x = 0; x < n; x++) {
    const d = Math.min(x + 0.5, cells - x - 0.5);
    const t = Math.min(1, d / CURVE);
    tops.push(Math.round(2 * (EAVE - (EAVE - TOP) * Math.pow(1 - Math.pow(1 - t, 2.2), 0.6))) / 2);
  }
  // the shadow the rolled eave throws on the wall
  out.push(rect(u, 0, EAVE + 1, cells, 2, p.slabShadow), rect(u, 0, EAVE + 2.5, cells, 0.5, p.wood));
  for (let x = 0; x < n; x++) {
    const top = tops[x], H = EAVE - top + 1;
    // shading by depth: lit crown, straw, darker straw, the rolled eave
    // (whole spans, a hair wider than the column, so no seams show between the cells)
    const y1 = top + Math.max(1, Math.round(H * 0.2)), y2 = top + Math.round(H * 0.6);
    out.push(rect(u, x, top, 1.1, EAVE + 1 - top, p.thatchDark), rect(u, x, top, 1.1, Math.max(0, y2 - top), p.thatch),
      rect(u, x, top, 1.1, y1 - top, p.thatchLight), rect(u, x, EAVE - 1, 1.1, 2, p.thatchShade));
    // mottled straw: short light and dark flecks, grey old straw
    for (let y = Math.ceil(top) + 1; y < EAVE - 2; y += 2) {
      const r = hash(x, y);
      if (r < 0.1) out.push(rect(u, x, y, 1, 0.5, p.thatchLight));
      else if (r < 0.16) out.push(rect(u, x, y, 1, 0.5, p.thatchDark));
    }
    // combed straw: a fine streak down each column, of random length
    out.push(shape(u, x + 0.5, top + 1 + Math.floor(hash(x, 11) * 3), 0.5, 3 + Math.floor(hash(x, 12) * (H - 6)), hash(x, 13) < 0.5 ? p.thatchLight : p.thatchDark).opacity(0.6));
    // the rolled eave's lip: a highlight along its top, bulging half a cell below the line
    out.push(rect(u, x, EAVE - 1.5, 1, 0.5, p.thatchDark), rect(u, x, EAVE + 1, 1, hash(x, 5) < 0.4 ? 0.5 : 0.25, p.thatchShade));
    // the rope net
    for (let k = 3; top + k < EAVE - 1.5; k += 4) {
      out.push(rect(u, x, top + k, 1.1, 0.5, p.rope));
      if (x % 10 === 5) out.push(rect(u, x - 0.25, top + k - 0.25, 1, 1, p.ropeKnot));
    }
    if (x % 10 === 5) out.push(rect(u, x, top + 0.5, 0.5, EAVE - top - 1.5, p.rope));
    if (ctx.winter) {
      const ragged = (x * 7) % 5 === 0 ? 2 : (x * 3) % 4 === 0 ? 1 : 0;
      out.push(rect(u, x, top - 0.5, 1, Math.min(3 + ragged, EAVE - top) + 0.5, SNOW));
    }
  }
  // the crest: a rounded roll of bundled straw along the top
  const a = tops.findIndex((t) => t <= TOP), b = n - a;
  if (a >= 0 && b > a) {
    out.push(shape(u, a - 1, TOP - 1.5, b - a + 2, 2, p.thatchDark).rounded(u), shape(u, a, TOP - 1.5, b - a, 0.75, p.thatchLight).rounded(u * 0.4));
    for (let x = a + 5; x < b - 2; x += 10) out.push(rect(u, x, TOP - 1.5, 0.5, 2, p.rope));
    if (ctx.winter) out.push(shape(u, a - 1, TOP - 2, b - a + 2, 1, SNOW).rounded(u * 0.5));
  }
  // under the eave: the beam, the plastered face between the posts
  out.push(rect(u, 0, BEAM, cells, FACE - BEAM, p.wood), rect(u, 0, BEAM, cells, 0.5, p.slabShadow));
  out.push(band(ctx, FACE, h - FACE, p.wall), ...walls(ctx, FACE, h - FACE), band(ctx, h - 1, 1, p.wood));
  return { el: div().relative().w(ctx.W).h(h * u).flex_none().children(flat(out)), height: h * u, overlap: FIELD_ROOF * u };
}

// ---------------------------------------------------------------------------------------------

// An onggi pot (a big earthenware crock) w wide and h tall standing on y (its bottom edge) at x.
function onggi(ctx, x, y, w, h) {
  const { u, p } = ctx, top = y - h;
  const out = [rect(u, x + 1, top, w - 2, 1, p.onggiLid), rect(u, x + 1.5, top + 1, w - 3, 0.5, p.onggiDark),
    rect(u, x + 0.5, top + 1.5, w - 1, 1, p.onggi), rect(u, x, top + 2.5, w, h - 4.5, p.onggi),
    rect(u, x + 0.5, y - 2, w - 1, 1.5, p.onggi), rect(u, x + 1, y - 0.5, w - 2, 0.5, p.onggiDark),
    rect(u, x + 1, top + 2.5, 1, Math.max(1, h - 5), p.onggiHi), rect(u, x + w - 1, top + 2.5, 0.5, h - 4.5, p.onggiDark)];
  if (ctx.winter) out.push(rect(u, x + 1, top - 0.5, w - 2, 0.5, SNOW));
  return out;
}

// Jeju (the town keeps the hanok): a batdam of loose round basalt stones before the house, and the
// jeongnang at the gate: two stone posts with three wooden bars across. Their colors, darkened after dark.
const JEJU = {
  dryStone: "#55545b", stoneHi: "#68676e", stonePit: "#35343a",
  post: "#7e7d84", postHi: "#9c9ba1", postHole: "#2c2b31", pole: "#8b6a45", poleHi: "#a8865e",
};
const jejuColors = (ctx) => (night(ctx)
  ? Object.fromEntries(Object.entries(JEJU).map(([k, c]) => [k, mix(c, "#1f2740", 0.45)]))
  : JEJU);

// The batdam from a to b, its top course standing on y: three staggered courses of rounded stones.
function batdam(ctx, a, b, y) {
  const { u } = ctx, p = jejuColors(ctx), out = [];
  const rows = [[y - 2.5, 0], [y - 5, 2], [y - 7.5, 1]];
  rows.forEach(([ry, off], r) => {
    for (let sx = a - off, i = 0; sx < b; i++) {
      const w = 3 + ((i * 7 + r * 3 + Math.floor(a)) % 3);
      const x0 = Math.max(a, sx), x1 = Math.min(b, sx + w);
      if (x1 - x0 >= 1.5) {
        const lift = (i + r) % 3 === 0 ? 0.5 : 0;
        out.push(shape(u, x0, ry - lift, x1 - x0, 2.5 + lift, p.dryStone).rounded(u),
          rect(u, x0 + 0.5, ry - lift + 0.5, Math.max(0.5, x1 - x0 - 1.5), 0.5, p.stoneHi));
        if (i % 2 === 0) out.push(rect(u, x0 + 1, ry + 1.5, 0.5, 0.5, p.stonePit));
        if (ctx.winter && r === 2) out.push(shape(u, x0, ry - lift - 0.5, x1 - x0, 1, SNOW).rounded(u * 0.5));
      }
      sx += w + 0.5;
    }
  });
  return out;
}

// The jeongnang between gl and gr, standing on y: a stone post (jeongjuseok) at each end with three
// holes, and three wooden bars laid across them.
function jeongnang(ctx, gl, gr, y) {
  const { u } = ctx, p = jejuColors(ctx), out = [];
  for (const px of [gl - 3, gr]) {
    out.push(shape(u, px, y - 13, 3, 13, p.post).rounded(u * 0.6), shape(u, px + 0.5, y - 12.5, 1, 11, p.postHi).opacity(0.7));
    for (const hy of [y - 11, y - 8, y - 5]) out.push(rect(u, px + 1, hy, 1, 1, p.postHole));
    if (ctx.winter) out.push(shape(u, px, y - 13.5, 3, 1, SNOW).rounded(u * 0.5));
  }
  for (const hy of [y - 11, y - 8, y - 5]) {
    out.push(rect(u, gl - 2, hy + 0.1, gr - gl + 4, 0.9, p.pole), rect(u, gl - 2, hy + 0.1, gr - gl + 4, 0.3, p.poleHi));
    if (ctx.winter) out.push(rect(u, gl - 1.5, hy - 0.3, gr - gl + 3, 0.4, SNOW));
  }
  return out;
}

// Jeju's front door: a plain weathered plank door in a rough frame, its planks uneven with gaps,
// a wooden bar latch across it and a straw rope loop for a handle (light through the gaps after dark).
function plankDoor(ctx, cx) {
  const { u, p } = ctx;
  const dl = cx - 7, dr = cx + 7, top = 10;
  const gap = night(ctx) ? HANJI_LIT : p.doorDark;
  const out = [rect(u, dl - 1.5, top - 1.5, dr - dl + 3, LOBBY_H - top + 1.5, p.wood), rect(u, dl, top, dr - dl, LOBBY_H - top - 1, gap)];
  const widths = [3, 2.5, 3.5, 2.5, 2.5];
  let x = dl;
  widths.forEach((w, i) => {
    const t = top + (i % 2 ? 0.5 : 0);
    out.push(rect(u, x, t, w - 0.5, LOBBY_H - 1 - t, i % 2 ? p.doorPlank : p.doorWood), shape(u, x, t, 0.5, LOBBY_H - 1 - t, p.woodLight).opacity(0.5));
    x += w;
  });
  out.push(rect(u, dl - 0.5, top + 9, dr - dl + 1, 1.5, p.woodLight), rect(u, dl - 0.5, top + 10, dr - dl + 1, 0.5, p.doorDark));
  out.push(shape(u, dr - 3.5, top + 12, 1.5, 2.5, p.rope).rounded(u * 0.6), rect(u, dr - 3, top + 12.5, 0.5, 1.5, gap));
  if (night(ctx)) out.push(glow(u, dl - 2, top - 2, dr - dl + 4, LOBBY_H - top, HANJI_LIT, 0.08));
  return out;
}

// The pungchae over Jeju's door: a straw mat awning propped out on two poles against sun and rain.
function pungchae(ctx, cx) {
  const { u, p } = ctx;
  const a = cx - 13, b = cx + 13, out = [];
  // the poles
  for (const px of [a + 1, b - 2]) out.push(rect(u, px, 5, 1, LOBBY_H - 6, p.wood), rect(u, px, 5, 0.5, LOBBY_H - 6, p.woodLight));
  // the mat: rows of straw sloping out, thicker at the outer edge, a ragged fringe
  out.push(rect(u, a, 1.5, b - a, 1.5, p.thatchLight), rect(u, a - 0.5, 3, b - a + 1, 2, p.thatch), rect(u, a - 1, 5, b - a + 2, 1.5, p.thatchDark));
  for (let x = a; x < b; x += 2) out.push(shape(u, x + 0.5, 1.5, 0.5, 4.5, p.thatchShade).opacity(0.45));
  for (let x = a - 1; x < b + 1; x++) out.push(rect(u, x, 6.5, 1, (x * 7) % 3 === 0 ? 1 : 0.5, p.thatchShade));
  out.push(rect(u, a, 3.5, b - a, 0.5, p.rope));
  if (ctx.winter) out.push(shape(u, a, 1, b - a, 1, SNOW).rounded(u * 0.5));
  return out;
}

// The lobby: wooden posts and a beam, lattice windows either side over a dressed stone base, the
// gate in the middle under its own little tiled roof, the stone step before it; the jangdokdae with
// its pots on the right and the dog house past it; the season's tree on the left.
export function lobbyHanok(ctx) {
  const { u, p } = ctx, dark = night(ctx);
  const x0 = ctx.WL, fx = facadeX(ctx), cx = x0 + Math.round((fx - x0) / 2);
  const BASE = 28;
  const back = [band(ctx, 0, LOBBY_H, p.wall), band(ctx, 0, 2, p.wood)];
  // Lattice windows either side of the gate (lit after dark).
  const lw = cx - 16 - (x0 + 4), rw = fx - 3 - (cx + 16);
  if (lw >= 8) back.push(...win(ctx, x0 + 4, 8, lw, 17, true));
  if (rw >= 8) back.push(...win(ctx, cx + 16, 8, rw, 17, true));
  // The dressed stone base across the whole front, its courses staggered.
  const base = (a, b) => {
    const out = [rect(u, a, BASE, b - a, LOBBY_H - BASE, p.stone), rect(u, a, BASE, b - a, 1, p.stoneTop),
      rect(u, a, BASE + 3, b - a, 0.5, p.stoneLine)];
    for (let gx = a + 3; gx < b; gx += 7) out.push(rect(u, gx, BASE + 1, 0.5, 2, p.stoneLine), rect(u, gx + 3.5, BASE + 3.5, 0.5, LOBBY_H - BASE - 3.5, p.stoneLine));
    return out;
  };
  back.push(...base(x0, fx));
  const jeju = ctx.town?.key === "jeju";
  if (jeju) back.push(...plankDoor(ctx, cx));
  else {
    // The gate: posts, a lintel, two plank leaves with rows of studs, ring pulls and the taegeuk.
    const gl = cx - 11, gr = cx + 11;
    back.push(rect(u, gl, 6, gr - gl, 28, p.doorDark), rect(u, gl, 6, 2, 28, p.wood), rect(u, gr - 2, 6, 2, 28, p.wood), rect(u, gl, 6, gr - gl, 2, p.wood));
    for (const [a, b] of [[gl + 2, cx - 0.25], [cx + 0.25, gr - 2]]) {
      back.push(rect(u, a, 8, b - a, 25, p.doorWood));
      for (let px = a + 2.5; px < b - 0.5; px += 3) back.push(rect(u, px, 8, 0.5, 25, p.doorPlank));
      for (const sy of [10, 21, 30]) {
        back.push(rect(u, a, sy, b - a, 0.5, p.doorDark));
        for (let sx = a + 1; sx < b - 0.5; sx += 2.5) back.push(rect(u, sx, sy - 0.5, 0.5, 0.5, p.stud));
      }
    }
    back.push(...pix(u, cx - 2, 12, [".RR.", "RRRB", "RBBB", ".BB."], { R: p.taeRed, B: p.taeBlue }));
    back.push(rect(u, cx - 2.5, 19, 1, 1, p.stud), rect(u, cx + 1.5, 19, 1, 1, p.stud), shape(u, cx - 2.5, 20, 1, 1.5, p.doorDark).opacity(0.5),
      shape(u, cx + 1.5, 20, 1, 1.5, p.doorDark).opacity(0.5));
    back.push(rect(u, gl - 1, 33, gr - gl + 2, 1, p.stoneTop));
  }
  // Over the walls: the stone base and a lattice window on the street front.
  const wallsOver = [...base(0, x0), ...base(fx, ctx.cells), ...win(ctx, fx + 2, 8, 12, 17, true)];
  // The gate's own roof: a short ridge, tile rows, eaves swept up at both ends, rafters under them.
  const front = [];
  if (jeju) front.push(...pungchae(ctx, cx));
  else {
    const ga = cx - 15, gb = cx + 15;
    for (let x = ga; x < gb; x++) {
      const d = Math.min(x - ga, gb - 1 - x);
      const bottom = 6 - (d === 0 ? 2 : d === 1 ? 1 : 0), top = Math.max(2, bottom - 1 - d);
      front.push(rect(u, x, top, 1, bottom - top, (x - ga) % 3 === 0 ? p.tileLine : (x - ga) % 3 === 1 ? p.tile : p.tileLight),
        rect(u, x, bottom, 1, 1, p.tileDark));
      if (ctx.winter) front.push(rect(u, x, top - 0.5, 1, 1, SNOW));
    }
    front.push(rect(u, cx - 10, 0, 20, 2, p.ridge), rect(u, cx - 10, 0, 20, 0.5, p.ridgeTop), rect(u, cx - 11, 0, 2, 2.5, p.ridge), rect(u, cx + 9, 0, 2, 2.5, p.ridge));
    front.push(rect(u, ga + 2, 7, gb - ga - 4, 1, p.rafter));
    for (let x = ga + 2.5; x < gb - 2; x += 2) front.push(rect(u, x, 7, 1, 1, p.rafterEnd));
    if (ctx.winter) front.push(rect(u, cx - 10, 0, 20, 0.5, SNOW));
    if (dark) front.push(glow(u, cx - 4, 7, 8, 6, HANJI_LIT, 0.2), rect(u, cx - 1, 8, 2, 2.5, HANJI_LIT));
  }
  // The stone step before the gate, a pair of white rubber shoes on it (bare in winter: snow).
  front.push(rect(u, cx - 8, LOBBY_H - 1, 16, 3, p.stone), rect(u, cx - 8, LOBBY_H - 1, 16, 1, p.stoneTop), rect(u, cx - 8, LOBBY_H + 1.5, 16, 0.5, p.stoneLine));
  if (ctx.winter) front.push(rect(u, cx - 8, LOBBY_H - 1.5, 16, 1, SNOW));
  else front.push(...pix(u, cx + 2, LOBBY_H - 2, ["WW.WW", "SS.SS"], { W: p.shoe, S: p.shoeShade }));
  // The jangdokdae: a low stone platform with a row of onggi pots, big and small.
  const ja = cx + 15, limit = Math.floor(ctx.cells) - 2;
  const jb = Math.min(ja + 32, limit);
  if (jb - ja >= 12) {
    front.push(rect(u, ja, LOBBY_H - 2, jb - ja, 3, p.stone), rect(u, ja, LOBBY_H - 2, jb - ja, 1, p.stoneTop), rect(u, ja, LOBBY_H + 0.5, jb - ja, 0.5, p.stoneLine));
    if (ctx.winter) front.push(rect(u, ja, LOBBY_H - 2.5, jb - ja, 0.5, SNOW));
    let px = ja + 1;
    for (const [w, h] of [[7, 9], [5, 6], [6, 8], [4, 4], [6, 7]]) {
      if (px + w > jb - 1) break;
      front.push(...onggi(ctx, px, LOBBY_H - 2, w, h));
      px += w + 0.5;
    }
    // The dog house past it, and a white jindo sitting by it, if they fit.
    const kx = jb + 2;
    if (kx + 10 <= limit) {
      const ky = LOBBY_H + 1 - 9;
      front.push(...pix(u, kx, ky, [
        "....RR....",
        "...RRRR...",
        "..RRRRRR..",
        ".RRRRRRRR.",
        "RRRRRRRRRR",
        ".WWWWWWWW.",
        ".WWDDDDWW.",
        ".WWDDDDWW.",
        ".WWDDDDWW.",
      ], { R: p.kennelRoof, W: p.kennel, D: p.doorDark }));
      if (ctx.winter) front.push(rect(u, kx + 3, ky - 0.5, 4, 1, SNOW), rect(u, kx + 1, ky + 3, 2, 1, SNOW), rect(u, kx + 7, ky + 3, 2, 1, SNOW));
      if (kx + 19 <= limit) {
        front.push(...pix(u, kx + 11, LOBBY_H + 1 - 7, [
          ".W.W....",
          ".WWW....",
          "kWeW...W",
          ".WWWW.WW",
          "..WWWWW.",
          "..WSWWS.",
          "..W.W.W.",
        ], { W: p.dog, S: p.dogShade, k: p.dogInk, e: p.dogInk }));
      }
    }
  }
  if (ctx.town?.key === "jeju") {
    // In Jeju: a batdam along the front (behind the step and the pots) and the jeongnang at the gate.
    const G = LOBBY_H + 1, jl = cx - 10, jr = cx + 10;
    front.unshift(...batdam(ctx, 0, jl - 3, G), ...batdam(ctx, jr + 3, ctx.cells, G));
    front.push(...jeongnang(ctx, jl, jr, G));
  }
  return { back, wallsOver, front, tree: cx - 14 >= 20 ? { side: "left", x: cx - 14 } : null, spots: {} };
}
