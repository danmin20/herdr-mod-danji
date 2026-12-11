// The Old Town Prague burgher house: its crown (a steep terracotta roof of beaver-tail tiles with
// little dormers and chimneys, and in the middle a curvy Baroque gable: two tiers with scrolls, a
// segmental pediment with an urn on top and an oval window), its street front beside the cut-away
// rooms (a tall casement window in a white stucco surround under a pediment, triangular and curved by
// turns, red geraniums in a window box on some floors, lit warm after dark when someone is up) and its
// lobby (an arcade of round arches, the vaulted passage behind them: the heavy wooden house door under
// the house sign, a trdelnik bakery with its hanging sign, a cafe table, a Bohemian glass shop; a gas
// street lamp before the piers, the cobbles are shell.js's).
import { div } from "gpui-kit";
import { SNOW } from "./scene.js";
import { rect, shape, flat, mix, hash } from "./pixel.js";
import { LOBBY_H, LIT_GLASS, DARK_GLASS } from "./styles.js";
import { walls, band, glow, facadeX } from "./shell.js";

const night = (ctx) => ctx.time === "night";
const EDGE = mix(SNOW, "#8aa0b8", 0.3);

// Pixel art from rows of characters (each a color in `key`; "." is left empty) at (x, y), merging
// runs along a row. sx: the cell size of one character (1 by default).
function pix(u, x, y, rows, key, sx = 1) {
  const out = [];
  rows.forEach((row, r) => {
    for (let c = 0; c < row.length;) {
      const ch = row[c];
      if (ch === "." || !key[ch]) { c++; continue; }
      let e = c;
      while (e < row.length && row[e] === ch) e++;
      out.push(rect(u, x + c * sx, y + r * sx, (e - c) * sx, sx, key[ch]));
      c = e;
    }
  });
  return out;
}

// Window glass by the time of day and whether someone is up behind it.
const glassOf = (ctx, lit) => (night(ctx) ? (lit ? LIT_GLASS : DARK_GLASS) : ctx.p.glass);

// A casement window at x, y (its stucco surround's top left), w x h cells in all: the white
// surround, the glass with a T of mullions (a transom a third down), a little shine by day.
function casement(ctx, x, y, w, h, lit) {
  const { u, p } = ctx;
  const gx = x + 1, gy = y + 1, gw = w - 2, gh = h - 2, ty = gy + Math.round(gh / 3);
  const out = [rect(u, x, y, w, h, p.stucco), rect(u, x + w - 0.5, y, 0.5, h, p.stuccoShade),
    rect(u, gx, gy, gw, gh, p.frame), rect(u, gx + 0.5, gy + 0.5, gw - 1, gh - 1, glassOf(ctx, lit)),
    rect(u, gx + gw / 2 - 0.25, gy, 0.5, gh, p.frame), rect(u, gx, ty, gw, 0.5, p.frame)];
  if (!night(ctx)) out.push(rect(u, gx + 1, ty + 1, 0.5, 3, p.glassShine), rect(u, gx + gw / 2 + 1, gy + 1, 0.5, 2, p.glassShine));
  else if (lit) out.push(glow(u, x - 2, y - 2, w + 4, h + 4, LIT_GLASS, 0.12));
  return out;
}

// The street front beside a floor h cells tall whose room spans L..L + roomCells: a tall window in
// its stucco surround, under a pediment (triangular on one floor, curved on the next), on a sill
// with a little apron under it; some floors keep a box of geraniums on the sill.
export function facadeBurgher(ctx, h, { index, lit, L, roomCells }) {
  const { u, p } = ctx;
  const x = facadeX(ctx) + 2, w = 11, top = L, bottom = L + roomCells - 3;
  const out = casement(ctx, x, top, w, bottom - top, lit);
  // The pediment over it, standing on a thin cornice.
  out.push(rect(u, x - 1, top - 1, w + 2, 1, p.stucco), rect(u, x - 1, top - 0.5, w + 2, 0.5, p.stuccoShade));
  if (index % 2 === 0) {
    for (let k = 0; k < 3; k++) out.push(rect(u, x - 0.5 + k * 2, top - 2 - k, w + 1 - k * 4, 1, p.stucco));
    if (ctx.winter) for (let k = 0; k < 3; k++) out.push(rect(u, x - 0.5 + k * 2, top - 2.5 - k, 2, 0.5, SNOW), rect(u, x + w - 1.5 - k * 2, top - 2.5 - k, 2, 0.5, SNOW));
  } else {
    out.push(rect(u, x, top - 2, w, 1, p.stucco), rect(u, x + 1.5, top - 3, w - 3, 1, p.stucco), rect(u, x + 3.5, top - 3.5, w - 7, 0.5, p.stucco));
    if (ctx.winter) out.push(rect(u, x, top - 2.5, 1.5, 0.5, SNOW), rect(u, x + w - 1.5, top - 2.5, 1.5, 0.5, SNOW), rect(u, x + 1.5, top - 4, w - 3, 0.5, SNOW));
  }
  // The sill and the apron under it.
  out.push(rect(u, x - 1, bottom, w + 2, 1, p.stucco), rect(u, x - 1, bottom + 1, w + 2, 0.5, p.stuccoShade),
    shape(u, x + 2, bottom + 1.5, w - 4, 1, p.stucco).opacity(0.85));
  // A window box of geraniums on two floors of three (none in winter).
  if (hash(`burgher${index}`) % 3 !== 0 && !ctx.winter) {
    out.push(rect(u, x, bottom - 1.5, w, 1.5, p.box), rect(u, x, bottom - 1.5, w, 0.5, mix(p.box, "#ffffff", 0.2)));
    for (let k = 0; k < 5; k++) {
      const fx = x + 0.5 + k * 2.1;
      out.push(rect(u, fx, bottom - 2.5, 1.5, 1, p.leaf), rect(u, fx + 0.25, bottom - 3.5 + (k % 2) * 0.5, 1, 1, p.geranium));
    }
  }
  if (ctx.winter) out.push(rect(u, x - 1, bottom - 0.5, w + 2, 0.5, SNOW));
  return out;
}

// ---------------------------------------------------------------------------------------------

// A gabled dormer at x (its left), its sill on y: a little tiled roof, a stucco front, a window.
function dormer(ctx, x, y) {
  const { u, p } = ctx;
  const out = [rect(u, x + 1, y - 8, 8, 8, p.stucco), rect(u, x + 2.5, y - 6.5, 5, 5.5, p.frame),
    rect(u, x + 3, y - 6, 4, 4.5, night(ctx) ? LIT_GLASS : p.glass), rect(u, x + 4.75, y - 6, 0.5, 4.5, p.frame),
    rect(u, x + 1.5, y - 1, 7, 1, p.stuccoShade)];
  if (night(ctx)) out.push(glow(u, x, y - 9, 10, 10, LIT_GLASS, 0.14));
  // Its roof: a little gable of tiles.
  for (let k = 0; k < 5; k++) out.push(rect(u, x + k, y - 9 - k, 10 - 2 * k, 1, k % 2 ? p.roof : p.roofHi));
  out.push(rect(u, x, y - 9, 10, 0.5, p.roofDark));
  if (ctx.winter) for (let k = 0; k < 5; k++) out.push(rect(u, x + k, y - 9.5 - k, 10 - 2 * k, 0.5, SNOW));
  return out;
}

// The scroll (volute) down one side of a gable tier: from (a, y0) its outer edge curves out to
// (b, y1), dir 1 to the right, -1 to the left (a and b measured out from cx), ending in a curl.
function volute(ctx, cx, dir, a, b, y0, y1) {
  const { u, p } = ctx;
  const out = [], X = (d) => (dir > 0 ? cx + d : cx - d);
  // From x0 (measured out) w cells further out, as a left edge.
  const span = (x0, w) => (dir > 0 ? X(x0) : X(x0 + w));
  let prev = a;
  for (let y = y0; y < y1; y += 0.5) {
    // An S: hugging the tier at the top, swinging out, dropping straight onto the curl at the foot.
    const t = Math.min(1, (y + 0.5 - y0) / (y1 - y0 - 2));
    const e = Math.round((a + (b - a) * t * t * (3 - 2 * t)) * 2) / 2;
    out.push(rect(u, span(a, e - a), y, e - a, 0.5, p.wall));
    // The scroll's white edge: down its outer side and across where it reaches out; a thin
    // moulding running inside it.
    out.push(rect(u, span(e - 1, 1), y, 1, 0.5, p.stucco));
    if (e > prev) out.push(rect(u, span(prev - 0.5, e - prev + 0.5), y, e - prev + 0.5, 0.5, p.stucco));
    if (e - 2.5 > a + 1.5) out.push(rect(u, span(e - 2.5, 0.5), y, 0.5, 0.5, p.stuccoShade));
    if (ctx.winter && e > prev) out.push(rect(u, span(prev - 0.5, e - prev + 0.5), y - 0.5, e - prev + 0.5, 0.5, SNOW));
    prev = e;
  }
  // A small curl at the top against the tier, the big one at the foot: white rings round an eye.
  out.push(shape(u, span(a - 1, 3), y0 - 1, 3, 3, p.stucco).rounded(1.5 * u), rect(u, span(a, 1), y0, 1, 1, p.stuccoShade));
  out.push(shape(u, span(b - 4.5, 4.5), y1 - 4.5, 4.5, 4.5, p.stucco).rounded(2.25 * u), shape(u, span(b - 3.25, 2), y1 - 3.25, 2, 2, p.wall).rounded(u),
    rect(u, span(b - 2.75, 1), y1 - 2.75, 1, 1, p.stuccoShade));
  if (ctx.winter) out.push(rect(u, span(b - 4, 3.5), y1 - 5, 3.5, 0.5, SNOW), rect(u, span(a - 1, 3), y0 - 1.5, 3, 0.5, SNOW));
  return out;
}

// The crown: a steep terracotta roof of beaver-tail tiles, hipped at both ends, with a dormer and a
// chimney either side; in the middle the Baroque gable: a lower tier with pilasters and two small
// windows, scrolls down its sides; a cornice; an upper tier with an oval window and smaller scrolls;
// a curved pediment with an urn on top. Under the eave a white cornice and the plastered face. The
// gable, the chimneys and the ridge stand in front of the street strip.
export function crownBurgher(ctx) {
  const { u, p, cells } = ctx;
  const n = Math.floor(cells);
  const RT = 15, EAVE = 36, MID = 21, TOPT = 8, h = EAVE + 2 + 4;
  const cx = Math.round(cells / 2);
  const out = [];
  // The roof plane, the hips sloping out to the eave, the tile courses with staggered joints.
  const hipW = 16;
  for (let y = RT, k = 0; y < EAVE; y += 2, k++) {
    const inset = Math.max(0, Math.round(hipW * (1 - (y - RT) / (EAVE - RT))));
    const a = inset, b = n - inset;
    out.push(rect(u, a, y, b - a, 2, p.roof), shape(u, a, y, b - a, 0.5, p.roofHi).opacity(0.45), rect(u, a, y + 1.5, b - a, 0.5, p.roofLine));
    for (let x = a + (k % 2) * 1.25; x < b - 1; x += 2.5) {
      out.push(shape(u, x, y + 0.5, 0.5, 1, p.roofLine).opacity(0.8));
      if (hash(`t${x}:${y}`) % 9 === 0) out.push(shape(u, x + 0.5, y, 2, 1.5, p.roofDark).opacity(0.3));
    }
    // The hip's edge: ridge tiles down the slope.
    if (inset > 0) out.push(rect(u, a, y, 1.5, 2, p.ridge), rect(u, b - 1.5, y, 1.5, 2, p.ridge));
  }
  // The ridge along the top.
  out.push(rect(u, hipW, RT - 1, n - 2 * hipW, 1.5, p.ridge), rect(u, hipW, RT - 1, n - 2 * hipW, 0.5, p.roofHi));
  for (let x = hipW + 1; x < n - hipW - 1; x += 3) out.push(rect(u, x, RT - 1.5, 2, 0.5, p.ridge));
  if (ctx.winter) {
    // A blanket over the upper courses with a ragged lower edge, snow along the hips' ridges and on
    // two courses lower down.
    const SB = RT + 6;
    for (let y = RT, k = 0; y < EAVE; y += 2, k++) {
      const inset = Math.max(0, Math.round(hipW * (1 - (y - RT) / (EAVE - RT))));
      const a = inset, b = n - inset;
      if (y < SB) out.push(rect(u, a, y - (y === RT ? 2 : 0), b - a, y === RT ? 4 : 2, SNOW));
      // A faint blue edge, so the snowy roof stays apart from the snowy street behind it.
      if (y === RT) out.push(rect(u, a, RT - 2.5, b - a, 0.5, EDGE));
      if (inset > 0) out.push(rect(u, a - 0.5, y, 0.5, 2, EDGE), rect(u, b, y, 0.5, 2, EDGE));
      else if (inset > 0) out.push(rect(u, a, y, 2, 1.5, SNOW), rect(u, b - 2, y, 2, 1.5, SNOW));
      if (y === RT + 10 || y === RT + 16) for (let x = a + 2; x < b - 3; x += 6) out.push(rect(u, x, y - 0.5, 5, 0.75, SNOW));
    }
    for (let x = hipW * 0.7; x < n - hipW * 0.7 - 3; x += 4) {
      const d = hash(`snow${Math.round(x)}`) % 3;
      if (d) out.push(rect(u, x, SB, 3, d, SNOW));
    }
  }
  // Chimneys (plastered, a white cap band) and dormers either side of the gable, where they fit.
  for (const x of [cx - 72, cx + 66]) {
    if (x < hipW || x + 6 > n - hipW) continue;
    out.push(rect(u, x, 4, 6, RT - 2, p.wall), rect(u, x + 4.5, 4, 1.5, RT - 2, p.wallLine),
      rect(u, x - 1, 3, 8, 1.5, p.stucco), rect(u, x - 0.5, 4.5, 7, 0.5, p.stuccoShade), rect(u, x + 1, 2, 4, 1, p.stuccoShade));
    if (ctx.winter) out.push(rect(u, x - 1, 2.5, 8, 0.75, SNOW), rect(u, x + 1, 1.5, 4, 0.5, SNOW));
  }
  for (const x of [cx - 58, cx + 48]) if (x >= 2 + hipW * 0.5 && x + 10 <= n - 2 - hipW * 0.5) out.push(...dormer(ctx, x, EAVE - 2));

  // The gable. The lower tier: its body, scrolls down both sides, white pilasters, two windows.
  const LH = 30, UH = 16;
  out.push(rect(u, cx - LH, MID, 2 * LH, EAVE - MID, p.wall));
  out.push(...volute(ctx, cx, -1, LH, LH + 12, MID + 1, EAVE), ...volute(ctx, cx, 1, LH, LH + 12, MID + 1, EAVE));
  for (const [px, pw] of [[cx - LH, 2], [cx + LH - 2, 2], [cx - 14, 1.5], [cx + 12.5, 1.5]]) out.push(rect(u, px, MID + 1, pw, EAVE - MID - 1, p.stucco));
  for (const wx of [cx - 25.5, cx + 18.5]) {
    out.push(...casement(ctx, wx, MID + 3, 7, 10, true), rect(u, wx - 1, MID + 2, 9, 1, p.stucco), rect(u, wx - 1, MID + 13, 9, 1, p.stucco));
    if (ctx.winter) out.push(rect(u, wx - 1, MID + 1.5, 9, 0.5, SNOW), rect(u, wx - 1, MID + 12.5, 9, 0.5, SNOW));
  }
  // A cartouche between them: a white shield with a gold star, garlands either side.
  out.push(shape(u, cx - 5, MID + 3, 10, 9, p.stucco).rounded(3 * u), shape(u, cx - 4, MID + 4, 8, 7, p.wallLine).rounded(2.5 * u),
    rect(u, cx - 1, MID + 5, 2, 5, p.gold), rect(u, cx - 2.5, MID + 6.5, 5, 2, p.gold), rect(u, cx - 0.5, MID + 7, 1, 1, p.goldHi));
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) out.push(rect(u, s < 0 ? cx - 6 - k * 1.5 - 1.5 : cx + 6 + k * 1.5, MID + 4 + [0, 1, 1, 0][k], 1.5, 1, p.stucco));
  // The cornice between the tiers.
  out.push(rect(u, cx - LH - 2, MID - 1, 2 * LH + 4, 1.5, p.stucco), rect(u, cx - LH - 1, MID + 0.5, 2 * LH + 2, 0.5, p.stuccoShade));
  if (ctx.winter) out.push(rect(u, cx - LH - 2, MID - 1.5, 2 * LH + 4, 0.75, SNOW));
  // The upper tier: its body, smaller scrolls, pilasters, the oval window.
  out.push(rect(u, cx - UH, TOPT, 2 * UH, MID - TOPT, p.wall));
  out.push(...volute(ctx, cx, -1, UH, UH + 10, TOPT + 2, MID - 1), ...volute(ctx, cx, 1, UH, UH + 10, TOPT + 2, MID - 1));
  out.push(rect(u, cx - UH, TOPT, 1.5, MID - TOPT - 1, p.stucco), rect(u, cx + UH - 1.5, TOPT, 1.5, MID - TOPT - 1, p.stucco));
  const ov = night(ctx) ? LIT_GLASS : p.glass;
  out.push(shape(u, cx - 6, TOPT + 1, 12, 10, p.stucco).rounded(5 * u), shape(u, cx - 5, TOPT + 2, 10, 8, p.frame).rounded(4 * u),
    shape(u, cx - 4.5, TOPT + 2.5, 9, 7, ov).rounded(3.5 * u), rect(u, cx - 0.25, TOPT + 2.5, 0.5, 7, p.frame), rect(u, cx - 4.5, TOPT + 5.75, 9, 0.5, p.frame),
    rect(u, cx - 1, TOPT + 0.5, 2, 1.5, p.stucco), rect(u, cx - 1, TOPT + 10, 2, 1.5, p.stucco));
  if (!night(ctx)) out.push(rect(u, cx - 3, TOPT + 3.5, 1, 1.5, p.glassShine));
  else out.push(glow(u, cx - 8, TOPT - 1, 16, 14, LIT_GLASS, 0.16));
  // The curved pediment over it (white steps around a plastered tympanum) and the urn on top.
  const arc = [[TOPT - 1, 18], [TOPT - 2, 16], [TOPT - 3, 13], [TOPT - 4, 9], [TOPT - 4.5, 5]];
  arc.forEach(([dy, hw], k) => {
    const inner = arc[k + 1]?.[1] ?? 0;
    if (k === 0) { out.push(rect(u, cx - hw, dy, 2 * hw, 1.5, p.stucco), rect(u, cx - hw + 1, dy + 1.5, 2 * hw - 2, 0.5, p.stuccoShade)); return; }
    out.push(rect(u, cx - hw, dy, 2 * hw, 1, p.wall));
    out.push(rect(u, cx - hw, dy, Math.max(1.5, hw - inner), 1, p.stucco), rect(u, cx + hw - Math.max(1.5, hw - inner), dy, Math.max(1.5, hw - inner), 1, p.stucco));
    if (k === arc.length - 1) out.push(rect(u, cx - hw, dy, 2 * hw, 0.75, p.stucco));
  });
  out.push(rect(u, cx - 2, 2, 4, 1, p.stucco), rect(u, cx - 1, 1.5, 2, 0.5, p.stuccoShade), shape(u, cx - 1.5, 0, 3, 1.5, p.stucco).rounded(0.75 * u));
  if (ctx.winter) {
    // Snow on each step of the pediment's curve, and a cap on the urn.
    arc.forEach(([dy, hw], k) => {
      const inner = arc[k + 1]?.[1] ?? 0;
      out.push(rect(u, cx - hw, dy - 0.5, hw - inner, 0.5, SNOW), rect(u, cx + inner, dy - 0.5, hw - inner, 0.5, SNOW));
    });
    out.push(rect(u, cx - 1.5, -0.25, 3, 0.5, SNOW));
  }
  // Under the eave: the white cornice with its dentils, the plastered face between the walls.
  out.push(rect(u, 0, EAVE, cells, 2, p.stucco), rect(u, 0, EAVE + 1.5, cells, 0.5, p.stuccoShade));
  for (let x = 0.5; x < cells; x += 2) out.push(rect(u, x, EAVE + 2, 1, 0.75, p.stuccoShade));
  out.push(band(ctx, EAVE + 2, h - EAVE - 2, p.wall), ...walls(ctx, EAVE + 2, h - EAVE - 2));
  out.push(rect(u, 0, EAVE + 2, cells, 0.5, p.slabShadow));
  return { el: div().relative().w(ctx.W).h(h * u).flex_none().children(flat(out)), height: h * u, overlap: 14 * u };
}

// ---------------------------------------------------------------------------------------------

// A trdelnik: a hollow roll of dough baked on a spit, sugared, w long, lying at (x, y).
function trdelnik(ctx, x, y, w) {
  const { u, p } = ctx;
  const out = [rect(u, x, y, w, 2, p.dough), rect(u, x, y + 1.5, w, 0.5, p.doughDark), rect(u, x + 0.5, y, w - 1, 0.5, p.sugar)];
  for (let k = x + 1; k < x + w - 0.5; k += 1.5) out.push(shape(u, k, y + 0.5, 0.5, 1, p.doughDark).opacity(0.7));
  out.push(rect(u, x + w - 0.5, y + 0.5, 0.5, 1, p.doughDark));
  return out;
}

// A sign hanging from an iron bracket out of a pier at x (the pier's edge), dir 1 to the right:
// a green board with a picture: "bread" (a trdelnik) or "cafe" (a steaming cup).
function hangingSign(ctx, x, y, dir, what) {
  const { u, p } = ctx;
  const bx = dir > 0 ? x : x - 9;
  const out = [rect(u, bx, y, 9, 0.5, p.iron), rect(u, dir > 0 ? x : x - 1, y - 1, 1, 2, p.iron),
    rect(u, bx + 1.5, y + 0.5, 0.5, 1, p.iron), rect(u, bx + 7, y + 0.5, 0.5, 1, p.iron),
    rect(u, bx + 1, y + 1.5, 7, 6, p.gold), rect(u, bx + 1.5, y + 2, 6, 5, p.emblem)];
  if (what === "bread") out.push(...trdelnik(ctx, bx + 2, y + 3.5, 5));
  else out.push(rect(u, bx + 3, y + 4, 3, 2.5, p.sugar), rect(u, bx + 6, y + 4.5, 1, 1, p.sugar), rect(u, bx + 2.5, y + 6.5, 4, 0.5, p.sugar),
    shape(u, bx + 3.5, y + 2.5, 0.5, 1, p.sugar).opacity(0.7), shape(u, bx + 5, y + 2.5, 0.5, 1, p.sugar).opacity(0.7));
  if (ctx.winter) out.push(rect(u, bx + 1, y + 1, 7, 0.5, SNOW));
  return out;
}

// The lobby: a white string course, then an arcade of round arches on stucco piers across the whole
// front. Behind the arches the vaulted passage: its far wall holds the house door (under the house
// sign, the arch's keystone), the trdelnik bakery, a cafe and a Bohemian glass shop. A gas lamp
// stands before a pier, the season tree before the end arch.
export function lobbyBurgher(ctx) {
  const { u, p, cells } = ctx, dark = night(ctx);
  const back = [band(ctx, 0, LOBBY_H, p.wall)];
  const over = [];
  const P = 5, SP = 17;
  const count = Math.max(3, Math.round((cells - P) / (22 + P)));
  const aw = Math.floor(((cells - P * (count + 1)) / count) * 2) / 2;
  const P2 = (cells - aw * count) / (count + 1);
  const mid = Math.floor(count / 2);
  const roles = (i) => (i === mid ? "door" : i === mid - 1 ? "bakery" : i === mid + 1 ? "cafe" : "glass");
  const vault = dark ? "#4a3b30" : p.vault, rear = dark ? "#8a6a48" : p.passage, floorC = dark ? "#5a4a3c" : p.passageFloor;
  // The piers' face: the wall with a string course along the top and plinths at the foot.
  over.push(rect(u, 0, 0, cells, 1.5, p.stucco), rect(u, 0, 1.5, cells, 0.5, p.stuccoShade));
  for (let i = 0; i < count; i++) {
    const a = P2 + i * (aw + P2), b = a + aw, c = (a + b) / 2, r = aw / 2;
    // The opening: a round arch over straight jambs; the vault inside, the far wall under a smaller arch.
    for (let x = Math.floor(a); x < b; x++) {
      const w = Math.min(1, b - x), d = x + w / 2 - c;
      const top = Math.round((SP - Math.sqrt(Math.max(0, r * r - d * d))) * 2) / 2;
      over.push(rect(u, x, top, w, LOBBY_H - top, vault), rect(u, x, top - 1, w, 1, p.stucco));
      const r2 = r - 2.5;
      if (Math.abs(d) < r2) {
        const t2 = Math.round((SP + 2 - Math.sqrt(r2 * r2 - d * d)) * 2) / 2;
        over.push(rect(u, x, t2, w, LOBBY_H - t2, rear));
      }
    }
    over.push(rect(u, a + 2.5, SP + 2, 0.5, LOBBY_H - SP - 4, mix(vault, "#000000", 0.1)), rect(u, b - 3, SP + 2, 0.5, LOBBY_H - SP - 4, mix(vault, "#000000", 0.1)));
    over.push(rect(u, a, LOBBY_H - 2, aw, 2, floorC), rect(u, a, LOBBY_H - 2, aw, 0.5, mix(floorC, "#ffffff", 0.15)));
    // The imposts on the piers either side.
    over.push(rect(u, a - 1, SP, 1.5, 1, p.stucco), rect(u, b - 0.5, SP, 1.5, 1, p.stucco));
    const role = roles(i);
    if (role === "door") {
      // The house door: a stone frame, a fanlight with a radial grille, two heavy plank leaves with
      // studs and a ring knocker; a lantern hangs in the vault over it.
      const dw = 12, dx = c - dw / 2, dy = 16;
      over.push(shape(u, dx - 1, dy - 5, dw + 2, LOBBY_H - 2 - dy + 5, p.stone).rounded(0), shape(u, dx - 1, dy - 6, dw + 2, 1.5, p.stone).rounded(u * 2));
      over.push(shape(u, dx, dy - 5, dw, 5, dark ? LIT_GLASS : p.glass).rounded(0));
      for (let k = 0; k < 5; k++) over.push(rect(u, dx + 1 + k * 2.5, dy - 5, 0.5, 5, p.iron));
      over.push(rect(u, dx, dy - 0.5, dw, 0.5, p.iron));
      over.push(rect(u, dx, dy, dw, LOBBY_H - 2 - dy, p.door), rect(u, c - 0.25, dy, 0.5, LOBBY_H - 2 - dy, p.doorDark));
      for (let px = dx + 2; px < dx + dw - 0.5; px += 2) if (Math.abs(px - c) > 0.5) over.push(rect(u, px, dy, 0.5, LOBBY_H - 2 - dy, p.doorPanel));
      for (const sy of [dy + 2, dy + 8, dy + 13]) for (let sx = dx + 1; sx < dx + dw - 0.5; sx += 2.5) over.push(rect(u, sx, sy, 0.5, 0.5, p.brass));
      over.push(shape(u, c - 2.5, dy + 6, 1.5, 1.5, p.brass).rounded(0.75 * u), shape(u, c + 1, dy + 6, 1.5, 1.5, p.brass).rounded(0.75 * u));
      // The lantern hanging in the vault.
      const ly = SP - r + 1.5;
      over.push(rect(u, c - 0.25, ly, 0.5, 2, p.iron), rect(u, c - 1.5, ly + 2, 3, 0.75, p.iron), rect(u, c - 1, ly + 2.75, 2, 2, dark ? "#ffe08a" : p.lampGlass),
        rect(u, c - 1.5, ly + 4.75, 3, 0.5, p.iron));
      if (dark) over.push(glow(u, c - 5, ly - 1, 10, 10, "#ffd27a", 0.22));
      // The house sign at the arch's keystone: a gold-framed green cartouche with a golden key.
      over.push(...pix(u, c - 4.5, SP - r - 4.5, [
        "...GGG...",
        ".GGEEEGG.",
        "GEEEEEEEG",
        "GEkkEEEEG",
        "GkEkkkkkG",
        "GEkkEkEkG",
        "GEEEEEEEG",
        ".GGEEEGG.",
        "...GGG...",
      ], { G: p.gold, E: p.emblem, k: p.goldHi }));
    } else if (role === "bakery") {
      // The bakery: a shop window of trdelniky on shelves over a wooden stall, a spit turning over
      // coals by the door, the hanging sign out of the pier.
      const sw = Math.min(16, aw - 7), sx = c - sw / 2, sy = 14;
      over.push(rect(u, sx - 1, sy - 1, sw + 2, 14, p.frame), rect(u, sx, sy, sw, 12, dark ? LIT_GLASS : p.shop));
      for (const ry of [sy + 4, sy + 8]) over.push(rect(u, sx, ry + 2, sw, 0.5, p.frame));
      for (let ry = sy + 1.5; ry < sy + 12; ry += 4) for (let tx = sx + 1; tx + 5 <= sx + sw; tx += 6) over.push(...trdelnik(ctx, tx, ry, 5));
      over.push(rect(u, sx - 1, LOBBY_H - 6, sw + 2, 4, p.doorPanel), rect(u, sx - 1, LOBBY_H - 6, sw + 2, 0.75, p.dough));
      if (dark) over.push(glow(u, sx - 2, sy - 2, sw + 4, 16, LIT_GLASS, 0.1));
    } else if (role === "cafe") {
      // The cafe: a lit window with a curtain, a round table with two chairs out under the arch.
      const sw = Math.min(14, aw - 8), sx = c - sw / 2, sy = 13;
      over.push(rect(u, sx - 1, sy - 1, sw + 2, 13, p.frame), rect(u, sx, sy, sw, 11, dark ? LIT_GLASS : p.glass),
        rect(u, sx, sy, sw, 2.5, p.emblem), rect(u, sx, sy + 2.5, sw, 0.5, mix(p.emblem, "#000000", 0.2)),
        rect(u, sx + sw / 2 - 0.25, sy + 3, 0.5, 8, p.frame));
      if (dark) over.push(glow(u, sx - 2, sy - 2, sw + 4, 15, LIT_GLASS, 0.1));
      const tx = c - 2;
      over.push(rect(u, tx - 1, LOBBY_H - 8, 6, 0.75, p.iron), rect(u, tx + 1.75, LOBBY_H - 7.25, 0.5, 5.25, p.iron), rect(u, tx + 0.5, LOBBY_H - 2.5, 3, 0.5, p.iron),
        rect(u, tx, LOBBY_H - 9.5, 1.5, 1.5, p.sugar), rect(u, tx + 2.5, LOBBY_H - 9, 1, 1, p.geranium));
      for (const [chx, back] of [[tx - 5, -1], [tx + 7, 1]]) {
        over.push(rect(u, chx, LOBBY_H - 6, 3, 0.75, p.iron), rect(u, chx + (back < 0 ? 0 : 2.5), LOBBY_H - 10, 0.5, 8, p.iron),
          rect(u, chx + (back < 0 ? 2.5 : 0), LOBBY_H - 6, 0.5, 4, p.iron));
      }
    } else {
      // A Bohemian glass shop: cut-glass vases and goblets in ruby, cobalt and green on glass shelves.
      const sw = Math.min(14, aw - 8), sx = c - sw / 2, sy = 14;
      over.push(rect(u, sx - 1, sy - 1, sw + 2, 14, p.frame), rect(u, sx, sy, sw, 12, dark ? mix(LIT_GLASS, "#fff6e0", 0.3) : p.shop));
      const tones = [p.ruby, p.cobalt, p.bottle, p.amber];
      // Goblets on a glass shelf, big cut vases on the sill below.
      over.push(rect(u, sx, sy + 5, sw, 0.5, p.glassShine));
      for (let k = 0, gx = sx + 1; gx + 2 <= sx + sw; k++, gx += 3) {
        const t = tones[(k + i) % tones.length];
        over.push(rect(u, gx, sy + 1.5, 2, 2, t), rect(u, gx + 0.75, sy + 3.5, 0.5, 1, t), rect(u, gx + 0.25, sy + 4.5, 1.5, 0.5, t));
      }
      for (let k = 0, vx = sx + 1; vx + 3 <= sx + sw; k++, vx += 4.5) {
        const t = tones[(k + i + 2) % tones.length], vh = k % 2 ? 5 : 6.5, vy = sy + 12 - vh;
        over.push(rect(u, vx + 0.5, vy, 2, 1, t), rect(u, vx, vy + 1, 3, vh - 1, t), shape(u, vx + 0.5, vy + 1.5, 0.5, vh - 2.5, "#ffffff").opacity(0.6),
          rect(u, vx + 2, vy + 2, 0.5, vh - 3, mix(t, "#000000", 0.3)));
      }
      if (dark) over.push(glow(u, sx - 2, sy - 2, sw + 4, 16, LIT_GLASS, 0.1));
    }
  }
  // The bakery's and the cafe's signs, hung from the piers on their outer sides.
  const front = [];
  if (mid >= 1) front.push(...hangingSign(ctx, P2 + (mid - 1) * (aw + P2), SP - 5, 1, "bread"));
  if (mid + 1 < count) front.push(...hangingSign(ctx, P2 + (mid + 2) * (aw + P2) - P2, SP - 5, -1, "cafe"));
  // The gas lamp before the pier left of the door: a fluted iron post, a crossbar, a four-sided lantern.
  const lx = P2 + mid * (aw + P2) - P2 / 2;
  front.push(rect(u, lx - 1.5, LOBBY_H - 3, 3, 4, p.iron), rect(u, lx - 1, LOBBY_H - 4, 2, 1, p.ironHi),
    rect(u, lx - 0.5, 10, 1, LOBBY_H - 14, p.iron), rect(u, lx - 0.5, 10, 0.5, LOBBY_H - 14, p.ironHi),
    rect(u, lx - 2, 12, 4, 0.5, p.iron), rect(u, lx - 1.5, 8.5, 3, 1.5, p.iron),
    rect(u, lx - 2, 4, 4, 4.5, p.iron), rect(u, lx - 1.5, 4.5, 3, 3.5, dark ? "#ffe08a" : p.lampGlass),
    rect(u, lx - 2.5, 3, 5, 1, p.iron), rect(u, lx - 1, 2, 2, 1, p.iron), rect(u, lx - 0.25, 1, 0.5, 1, p.iron));
  if (dark) front.push(glow(u, lx - 5, 1, 10, 10, "#ffd27a", 0.2), glow(u, lx - 6, LOBBY_H - 2, 12, 4, "#ffd27a", 0.2));
  if (ctx.winter) front.push(rect(u, lx - 2.5, 2.5, 5, 0.5, SNOW), rect(u, lx - 2, 11.5, 4, 0.5, SNOW));
  // The season tree before a glass-shop arch at the left end (or, when that arch is the bakery, the
  // last arch on the right), so the door, the gas lamp and the bakery stay clear.
  const endC = (i) => P2 + i * (aw + P2) + aw / 2;
  const tree = roles(0) === "glass" ? { side: "left", x: endC(0) + 13 } : { side: "right", x: endC(count - 1) - 13 };
  return { back, wallsOver: over, front, tree, spots: {} };
}
