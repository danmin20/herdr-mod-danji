// The Cycladic building, a whitewashed house stacked up a Santorini cliff: its crown (a flat roof
// behind a soft white parapet, a blue dome on its drum, a bell gable with a bronze bell in its arch,
// a little stair house with a blue door, two blue chairs on the terrace and bougainvillea spilling
// over the parapet), its street front beside the cut-away rooms (a window between open blue shutters
// with a pot of geraniums on the sill, lit warm after dark when someone is up) and its lobby (a blue
// door with a fanlight in a white arch, white-edged stone steps, terracotta pots of geraniums, an
// arched niche, magenta bougainvillea climbing the wall over the door and a ginger cat asleep on the
// step). No real snow on Santorini: winter leaves it as it is.
import { div } from "gpui-kit";
import { rect, shape, flat } from "./pixel.js";
import { LOBBY_H, LIT_GLASS, DARK_GLASS } from "./styles.js";
import { walls, band, glow, facadeX } from "./shell.js";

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

// An arch w wide and h tall at (x, y): a round top over straight sides.
function arch(u, x, y, w, h, color) {
  const r = w / 2;
  return [shape(u, x, y, w, w, color).rounded(r * u), rect(u, x, y + r, w, h - r, color)];
}

// A window w x h at (x, y) between open blue shutters (3 cells each, outside it): a white reveal,
// a blue frame with a cross bar, panes that show the sky by day and glow warm after dark when lit.
function shutterWindow(ctx, x, y, w, h, lit) {
  const { u, p } = ctx, dark = night(ctx);
  const glass = dark ? (lit ? LIT_GLASS : DARK_GLASS) : p.glass;
  const out = [];
  for (const sx of [x - 3.5, x + w + 0.5]) {
    out.push(rect(u, sx, y, 3, h, p.blue), rect(u, sx, y, 3, 0.5, p.blueLight), rect(u, sx + 2.5, y, 0.5, h, p.blueDark));
    for (let ly = y + 1.5; ly < y + h - 1; ly += 1.5) out.push(shape(u, sx + 0.5, ly, 2, 0.5, p.blueDark).opacity(0.7));
  }
  out.push(rect(u, x - 0.5, y - 0.5, w + 1, h + 1, p.wallShade), rect(u, x, y, w, h, p.blue), rect(u, x + 1, y + 1, w - 2, h - 2, glass));
  out.push(rect(u, x + w / 2 - 0.5, y + 1, 1, h - 2, p.blue), rect(u, x + 1, y + Math.round(h * 0.4), w - 2, 1, p.blue));
  if (!dark) out.push(rect(u, x + 1.5, y + 1.5, 1, 3, p.glassShine), rect(u, x + w / 2 + 1, y + 1.5, 1, 2, p.glassShine));
  if (dark && lit) out.push(glow(u, x - 4, y - 3, w + 8, h + 6, LIT_GLASS, 0.14));
  // The sill: a white ledge with a soft shadow.
  out.push(rect(u, x - 1.5, y + h, w + 3, 1, p.slabTop), rect(u, x - 1.5, y + h + 1, w + 3, 0.5, p.slabShadow));
  return out;
}

// A terracotta pot w wide standing on y (its bottom edge) at x, with geraniums (or green) above it.
function pot(ctx, x, y, w, flowers = true) {
  const { u, p } = ctx, h = Math.max(3, Math.round(w * 0.8));
  const top = y - h;
  const out = [rect(u, x - 0.5, top, w + 1, 1, p.potRim), rect(u, x, top + 1, w, h - 1, p.pot), rect(u, x + 0.5, y - 0.5, w - 1, 0.5, p.potDark),
    rect(u, x + 0.5, top + 1, 0.5, h - 2, p.potHi)];
  // The leaves, a mound over the rim; the blooms on top.
  out.push(shape(u, x - 0.5, top - 2, w + 1, 2, p.leaf).rounded(u), shape(u, x + 0.5, top - 3, w - 1, 1.5, p.leafLight).rounded(u * 0.75));
  if (flowers) {
    for (let i = 0, fx = x; fx < x + w; i++, fx += 2) {
      out.push(shape(u, fx, top - 3.5 - (i % 2), 1.5, 1.5, i % 3 === 1 ? p.geraniumHi : p.geranium).rounded(u * 0.5));
    }
  }
  return out;
}

// The street front beside a floor h cells tall whose room spans L..L + roomCells: a window between
// open blue shutters, a pot of geraniums on its sill every other floor.
export function facadeCycladic(ctx, h, { index, lit, L, roomCells }) {
  const x0 = facadeX(ctx);
  const wy = L + 1, wh = Math.max(8, roomCells - 9);
  const out = shutterWindow(ctx, x0 + 4.5, wy, 7, wh, lit);
  if (index % 2 === 0) out.push(...pot(ctx, x0 + 6.5, wy + wh, 3));
  return out;
}

// ---------------------------------------------------------------------------------------------

// Bougainvillea: magenta clusters and green leaves over an area w x h at (x, y), sparser toward the
// edges (seeded by position, so it never shifts).
function bougainvillea(ctx, x, y, w, h, density = 0.6) {
  const { u, p } = ctx, out = [];
  const tone = [p.bougain, p.bougainHi, p.bougainDark];
  for (let gy = 0; gy < h; gy += 1.5) {
    for (let gx = 0; gx < w; gx += 1.5) {
      const n = ((Math.floor(x + gx) * 73856093) ^ (Math.floor(y + gy) * 19349663)) >>> 0;
      const edge = Math.min(gx, w - gx, gy * 2, (h - gy) * 2) / 4;
      if ((n % 100) / 100 > density * Math.min(1, edge + 0.35)) continue;
      const c = n % 7 === 0 ? p.leaf : tone[n % 3];
      out.push(shape(u, x + gx, y + gy, 1.5 + (n % 2) * 0.5, 1.5, c).rounded(u * 0.5));
    }
  }
  return out;
}

// The crown: the house steps up the cliff. A white parapet with soft rounded ends runs round the roof
// terrace; on the left an upper house stacks on it (a whitewashed cube with a blue door, a shuttered
// window and a sculpted chimney), reached by an outdoor stair with whitewashed treads; on the terrace
// two blue chairs at a little table, the blue dome on its drum with a cross, and over the street front
// the bell gable with a bell in its arch (the road shows through the arch). Bougainvillea spills over
// the upper house's corner and the parapet.
export function crownCycladic(ctx) {
  const { u, p, cells } = ctx, dark = night(ctx);
  const P = 22, PAR = 3, h = P + PAR + 6;
  const out = [];
  const x0 = facadeX(ctx);

  // The upper house: a white cube with soft corners and a parapet lip, its shaded side, a blue door
  // under an arch, a shuttered window, a small lamp; a white chimney on its roof.
  const bx = ctx.WL + 1, bw = Math.max(30, Math.round((x0 - ctx.WL) * 0.4)), bt = P - 12, br = bx + bw;
  out.push(shape(u, bx + bw - 10.5, bt - 5.5, 8, 2.5, p.outline).rounded(u), shape(u, bx + bw - 9.5, bt - 4, 6, 5, p.outline).rounded(u * 1.5));
  out.push(shape(u, bx + bw - 9, bt - 4, 5, 5, p.wall).rounded(u * 1.5), shape(u, bx + bw - 10, bt - 5, 7, 1.5, p.wall).rounded(u * 0.75),
    rect(u, bx + bw - 8.5, bt - 3.5, 1, 1.5, p.wallShade), rect(u, bx + bw - 6, bt - 3.5, 1, 1.5, p.wallShade));
  out.push(shape(u, bx - 0.5, bt - 0.5, bw + 1, P - bt + 1.5, p.outline).rounded(u * 2));
  out.push(shape(u, bx, bt, bw, P - bt + 1, p.wall).rounded(u * 1.5), rect(u, bx, bt + 2, bw, P - bt - 1, p.wall),
    rect(u, br - 2, bt + 1, 2, P - bt, p.wallEdge), rect(u, bx + 1, bt, bw - 2, 0.5, p.slabTop), rect(u, bx, bt + 2, bw, 0.5, p.wallLine));
  const door = bx + Math.round(bw * 0.62);
  out.push(...arch(u, door - 0.5, bt + 3.5, 6, P - bt - 3.5, p.wallShade), ...arch(u, door, bt + 4, 5, P - bt - 4, p.blue),
    rect(u, door + 2.25, bt + 7, 0.5, P - bt - 7, p.blueDark), rect(u, door + 3.5, bt + 9, 0.5, 0.5, p.brass));
  out.push(...shutterWindow(ctx, bx + 8, bt + 4, 5, 5, true));
  out.push(shape(u, door + 6.5, bt + 4, 1.5, 1.5, dark ? p.lamp : p.wallShade).rounded(u * 0.75));
  if (dark) out.push(glow(u, door + 2, bt + 1, 10, 8, p.lamp, 0.3));
  out.push(...bougainvillea(ctx, bx - 1, bt - 1, 9, 10, 0.85));

  // The outdoor stair up the upper house's side: whitewashed treads with white edges and a low wall.
  const steps = 5, sw = 2;
  for (let i = 0; i < steps; i++) {
    const sx = br + (steps - 1 - i) * sw, sy = P - (i + 1) * 2 + 1;
    out.push(rect(u, sx, sy - 0.5, sw + 0.5, P - sy + 0.5, p.outline));
  }
  for (let i = 0; i < steps; i++) {
    const sx = br + (steps - 1 - i) * sw, sy = P - (i + 1) * 2 + 1;
    out.push(rect(u, sx, sy, sw, P - sy, p.wall), rect(u, sx, sy, sw, 0.5, p.slabTop), rect(u, sx, sy + 0.5, sw, 0.5, p.wallShade));
  }
  out.push(rect(u, br, P - steps * 2 + 1, 0.5, steps * 2 - 1, p.wallEdge));

  // The dome on its drum: a white drum with three arched windows, a cornice, the blue dome, a cross.
  const R = 11, dw = R * 2, dcx = Math.round((br + steps * sw + x0) / 2) + 2;
  const drumY = P - 6, domeY = drumY - R;
  out.push(rect(u, dcx - R + 0.5, drumY, dw - 1, 6, p.outline));
  out.push(rect(u, dcx - R + 1, drumY, dw - 2, 6, p.wall), rect(u, dcx + R - 3, drumY, 2, 6, p.wallEdge));
  for (const wx of [dcx - 7, dcx - 1, dcx + 5]) out.push(...arch(u, wx, drumY + 1.5, 2, 3.5, dark ? LIT_GLASS : p.blueDark));
  if (dark) out.push(glow(u, dcx - R, drumY - 1, dw, 8, LIT_GLASS, 0.18));
  for (let r = 0; r < R; r++) {
    const dy = R - r - 0.5, hw = Math.round(Math.sqrt(R * R - dy * dy) * 2) / 2;
    out.push(rect(u, dcx - hw, domeY + r, hw * 2, 1, p.blue));
    // A light on its upper left, a shade down its right.
    if (r > 0 && r < R - 1) out.push(shape(u, dcx - hw + 1.5, domeY + r, Math.max(0.5, Math.round(hw * 0.3)), 1, p.blueLight).opacity(0.85),
      rect(u, dcx + hw - Math.max(1, Math.round(hw * 0.3)), domeY + r, Math.max(1, Math.round(hw * 0.3)), 1, p.blueDark));
  }
  out.push(rect(u, dcx - R - 0.5, drumY - 0.5, dw + 1, 1, p.slabTop), rect(u, dcx - R - 0.5, drumY + 0.5, dw + 1, 0.5, p.slabShadow));
  out.push(rect(u, dcx - 0.5, domeY - 5, 1, 5, p.cross), rect(u, dcx - 2, domeY - 3.5, 4, 1, p.cross));

  // Two blue chairs and a little white table between the stair and the dome.
  const ca = br + steps * sw + 1, cb = dcx - R - 1, tx = Math.round((ca + cb) / 2);
  if (cb - ca >= 14) {
    out.push(rect(u, tx - 2, P - 4, 4, 0.5, p.slabTop), rect(u, tx - 0.25, P - 3.5, 0.5, 3.5, p.wallLine));
    for (const [cx, back] of [[tx - 6, 0], [tx + 3.5, 2]]) out.push(rect(u, cx + back, P - 6, 0.5, 6, p.blue), rect(u, cx, P - 3, 2.5, 0.5, p.blue),
      rect(u, cx + 2 - back, P - 3, 0.5, 3, p.blue), rect(u, cx + back, P - 6, 0.5, 0.5, p.blueLight));
  }

  // The bell gable over the street front: two piers and a round-topped crown around an open arch
  // (the road shows through it), a bronze bell hanging in it, a cross on top.
  const gw = 14, gx = Math.round(x0 + (ctx.WR - gw) / 2) - 1, gTop = P - 14, oa = gx + 4, ow = 6;
  out.push(shape(u, gx + 1.5, gTop - 3.5, gw - 3, 6, p.outline).rounded(u * 3), shape(u, gx - 0.5, gTop - 0.5, gw + 1, 3, p.outline).rounded(u * 1.2),
    rect(u, gx - 0.5, gTop + 2, oa - gx + 1, P - gTop - 2, p.outline), rect(u, oa + ow - 0.5, gTop + 2, gx + gw - oa - ow + 1, P - gTop - 2, p.outline));
  out.push(shape(u, gx + 2, gTop - 3, gw - 4, 5, p.wall).rounded(u * 2.5), shape(u, gx, gTop, gw, 3, p.wall).rounded(u * 1));
  out.push(rect(u, gx, gTop + 2, oa - gx, P - gTop - 2, p.wall), rect(u, oa + ow, gTop + 2, gx + gw - oa - ow, P - gTop - 2, p.wall));
  out.push(rect(u, gx + gw - 1.5, gTop, 1.5, P - gTop, p.wallEdge), rect(u, gx + 3, gTop - 3, gw - 6, 0.5, p.slabTop));
  // The arch's round top: fill the corners of the opening's top so it reads round.
  out.push(rect(u, oa, gTop + 2, ow, 1, p.wall), rect(u, oa, gTop + 3, 1, 1, p.wall), rect(u, oa + ow - 1, gTop + 3, 1, 1, p.wall),
    rect(u, oa + 1, gTop + 3, ow - 2, 0.5, p.wall), rect(u, oa, gTop + 4, 0.5, 0.5, p.wall), rect(u, oa + ow - 0.5, gTop + 4, 0.5, 0.5, p.wall));
  out.push(rect(u, oa - 0.5, gTop + 10, ow + 1, 1, p.slabTop), rect(u, oa - 0.5, gTop + 11, ow + 1, 0.5, p.slabShadow));
  // The bell on its beam.
  out.push(rect(u, oa, gTop + 3.5, ow, 0.5, p.wood), rect(u, oa + 2, gTop + 4, 2, 0.5, p.bellDark),
    rect(u, oa + 1.5, gTop + 4.5, 3, 2.5, p.bell), rect(u, oa + 1, gTop + 7, 4, 1.5, p.bell), rect(u, oa + 1.5, gTop + 4.5, 0.5, 3, p.bellHi),
    rect(u, oa + 1, gTop + 8, 4, 0.5, p.bellDark), rect(u, oa + 2.75, gTop + 8.5, 0.5, 0.75, p.bellDark));
  out.push(rect(u, gx + gw / 2 - 0.5, gTop - 8, 1, 5, p.cross), rect(u, gx + gw / 2 - 2, gTop - 6.5, 4, 1, p.cross));

  // The parapet across the roof, soft-ended, with a raised rounded "ear" at each end; its shadow.
  out.push(shape(u, 0, P - 0.5, cells, 2, p.outline).rounded(u * 1.2), shape(u, cells - 6.5, P - 2, 6.5, 3, p.outline).rounded(u * 1.5));
  out.push(shape(u, 0, P, cells, PAR, p.wall).rounded(u * 1.2), rect(u, 0, P + 1.5, cells, PAR - 1.5, p.wall));
  out.push(shape(u, cells - 6, P - 1.5, 6, 3, p.wall).rounded(u * 1.5));
  out.push(rect(u, 1, P, cells - 2, 0.5, p.slabTop), rect(u, cells - 2, P - 1, 2, PAR + 1, p.wallEdge));
  // The face under it, the side walls, a soft line where the parapet meets the face.
  out.push(band(ctx, P + PAR, h - P - PAR, p.wall), ...walls(ctx, P + PAR, h - P - PAR));
  out.push(rect(u, 0, P + PAR, cells, 0.5, p.wallShade), rect(u, 0, h - 1, cells, 1, p.wallLine));
  // Two rainspouts through the parapet, and bougainvillea spilling over it below the upper house.
  for (const rx of [br + 3, x0 - 6]) out.push(rect(u, rx, P + 1.5, 2, 1, p.wallLine), rect(u, rx + 0.5, P + 2.5, 1, 0.5, p.slabShadow));
  out.push(...bougainvillea(ctx, bx + 2, P - 1, 12, 6, 0.8));
  return { el: div().relative().w(ctx.W).h(h * u).flex_none().children(flat(out)), height: h * u, overlap: (P - 2) * u };
}

// ---------------------------------------------------------------------------------------------

// The lobby: the white wall with a whitewashed plinth; in the middle a blue door with a fanlight in a
// white arch, two stone steps with white-painted edges before it; a shuttered window on the left and
// an arched niche with a little jug on the right; geraniums in terracotta pots by the steps,
// bougainvillea climbing the wall over the door, a ginger cat asleep on the top step; the season tree
// stands left of the pots.
export function lobbyCycladic(ctx) {
  const { u, p } = ctx, dark = night(ctx);
  const x0 = ctx.WL, fx = facadeX(ctx), cx = x0 + Math.round((fx - x0) / 2);
  const PL = 30;
  const plinth = (a, b) => [rect(u, a, PL, b - a, LOBBY_H - PL, p.plinth), rect(u, a, PL, b - a, 0.5, p.slabTop)];
  const back = [band(ctx, 0, LOBBY_H, p.wall), band(ctx, 0, 1, p.wallLine), ...plinth(x0, fx)];
  // The arch around the door, raised a little from the wall, then the door: a fanlight over two leaves.
  const dw = 12, dl = cx - dw / 2, dt = 9, db = LOBBY_H - 2;
  back.push(...arch(u, dl - 2.5, dt - 2.5, dw + 5, db - dt + 2.5, p.wallEdge), ...arch(u, dl - 1.5, dt - 1.5, dw + 3, db - dt + 1.5, p.wall));
  back.push(...arch(u, dl - 0.5, dt - 0.5, dw + 1, db - dt + 0.5, p.wallShade), ...arch(u, dl, dt, dw, db - dt, p.blueDark));
  const fan = dark ? LIT_GLASS : p.glass;
  back.push(shape(u, dl + 1, dt + 1, dw - 2, dw - 2, fan).rounded((dw / 2 - 1) * u), rect(u, dl + 1, dt + dw / 2, dw - 2, 1, p.blueDark));
  for (const [ax, aw] of [[cx - 0.25, 0.5]]) back.push(rect(u, ax, dt + 1, aw, dw / 2 - 1, p.blueDark));
  back.push(rect(u, dl + 2.5, dt + 2.5, 0.5, 3, p.blueDark), rect(u, dl + dw - 3, dt + 2.5, 0.5, 3, p.blueDark));
  const ly = dt + dw / 2 + 1;
  back.push(rect(u, dl + 1, ly, dw - 2, db - ly, p.blue), rect(u, cx - 0.25, ly, 0.5, db - ly, p.blueDark));
  for (const lx of [dl + 2, cx + 1]) back.push(shape(u, lx, ly + 2, dw / 2 - 3, 7, p.blueDark).opacity(0.5), shape(u, lx, ly + 11, dw / 2 - 3, 6, p.blueDark).opacity(0.5),
    shape(u, lx, ly + 2, 0.5, 7, p.blueLight).opacity(0.6), shape(u, lx, ly + 11, 0.5, 6, p.blueLight).opacity(0.6));
  back.push(shape(u, cx - 2, ly + 9.5, 1, 1, p.brass).rounded(u * 0.5), shape(u, cx + 1, ly + 9.5, 1, 1, p.brass).rounded(u * 0.5));
  if (dark) back.push(glow(u, dl - 2, dt - 2, dw + 4, dw + 2, LIT_GLASS, 0.22));
  // A shuttered window on the left, an arched niche with a jug on the right.
  const lwx = x0 + 7, lww = Math.min(9, cx - 14 - lwx);
  if (lww >= 5) back.push(...shutterWindow(ctx, lwx, 9, lww, 13, true));
  const nx = cx + dw / 2 + 7;
  if (nx + 6 < fx - 2) {
    back.push(...arch(u, nx - 0.5, 9.5, 6, 10, p.wallEdge), ...arch(u, nx, 10, 5, 9, p.niche), rect(u, nx - 0.5, 19, 6, 1, p.slabTop));
    back.push(shape(u, nx + 1.5, 15, 2, 4, p.pot).rounded(u * 0.6), rect(u, nx + 2, 14, 1, 1, p.pot), rect(u, nx + 1.75, 13.5, 1.5, 0.5, p.potRim));
    if (dark) back.push(rect(u, nx + 2.25, 11.5, 0.5, 1, p.lamp), glow(u, nx - 1, 9, 7, 7, p.lamp, 0.3));
  }
  // A wall lamp by the door.
  back.push(rect(u, dl + dw + 3, 11, 1.5, 2.5, p.blueDark), rect(u, dl + dw + 2.5, 13.5, 2.5, 2.5, dark ? p.lamp : p.glass), rect(u, dl + dw + 2.5, 16, 2.5, 0.5, p.blueDark));
  if (dark) back.push(glow(u, dl + dw - 1, 9, 10, 10, p.lamp, 0.35));
  // Over the walls: the plinth, and the street front's shuttered window.
  const wallsOver = [...plinth(0, x0), ...plinth(fx, ctx.cells), ...shutterWindow(ctx, fx + 4.5, 9, 7, 13, true)];

  // The steps before the door: a landing and a wider step below it, stone with white-painted edges.
  const front = [];
  for (const [w, y, hh] of [[dw + 8, LOBBY_H - 2, 2], [dw + 14, LOBBY_H, 2.5]]) {
    front.push(rect(u, cx - w / 2, y, w, hh, p.step), rect(u, cx - w / 2, y, w, 0.5, p.stepEdge),
      rect(u, cx - w / 2, y, 0.5, hh, p.stepEdge), rect(u, cx + w / 2 - 0.5, y, 0.5, hh, p.stepEdge), rect(u, cx - w / 2, y + hh - 0.5, w, 0.5, p.stepShade));
  }
  // The bougainvillea: a woody stem up the wall left of the door, its blooms over the arch.
  const bx = dl - 6;
  front.push(rect(u, bx, 8, 1, LOBBY_H - 8, p.vine), rect(u, bx + 1, 14, 2, 0.5, p.vine), rect(u, bx - 1, 22, 1.5, 0.5, p.vine), rect(u, bx + 0.5, 5, 6, 0.5, p.vine));
  front.push(...bougainvillea(ctx, bx - 6, 0, 14, 13, 0.9), ...bougainvillea(ctx, bx + 4, 0.5, dw + 3, 6, 0.8), ...bougainvillea(ctx, bx - 3, 12, 6, 10, 0.6));
  // Pots of geraniums: three by the left of the steps, two on the right.
  const sl = cx - (dw + 14) / 2, sr = cx + (dw + 14) / 2;
  for (const [x, w] of [[sl - 5, 4], [sl - 10, 5], [sl - 14, 3]]) if (x > x0 - 2) front.push(...pot(ctx, x, LOBBY_H + 1, w));
  for (const [x, w, f] of [[sr + 16, 5, true], [sr + 22, 3, false]]) if (x + w < fx + 12) front.push(...pot(ctx, x, LOBBY_H + 1, w, f));
  front.push(...pot(ctx, cx - dw / 2 - 3, LOBBY_H - 2, 3));
  // A ginger cat curled up asleep in the sun right of the steps, its tail wrapped round.
  front.push(...pix(u, sr + 1, LOBBY_H + 1 - 7, [
    ".o..o.........",
    "oOooOo..SS.S..",
    "OOOOOOOOOOOOO.",
    "OkkOkkOSOOSOOO",
    "wwOOOOOOOOOOOO",
    ".wwOOOSOOSOOOt",
    "..tttttttttttt",
  ], { o: p.catEar, O: p.cat, S: p.catStripe, k: p.catInk, t: p.catStripe, w: p.catWhite }));
  // The season tree left of the geranium pots, clear of the bougainvillea and the steps.
  const treeX = sl - 15;
  return { back, wallsOver, front, tree: treeX >= 22 ? { side: "left", x: treeX } : null, spots: {} };
}
