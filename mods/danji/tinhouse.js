// The Reykjavik tin house (bárujárnshús): walls clad in red corrugated iron (the fine vertical ribs are
// shell.js's texture for this style), white window frames and trim, a steep charcoal corrugated roof
// with a white gutter, a gabled dormer (kvistur) and a small plastered chimney. Its street front keeps a
// white sash window per floor (an advent candle arch in it on winter nights); its lobby a white door
// under a little porch roof up concrete steps, sash windows with lace valances, a bench with a puffin on
// it, a parked bicycle, an Icelandic horse figure and a geothermal steam vent puffing by the wall.
// Winter piles snow on the roof, the sills and the steps and hangs icicles from the gutter.
import { div } from "gpui-kit";
import { SNOW } from "./scene.js";
import { rect, shape, flat, mix } from "./pixel.js";
import { LOBBY_H, LIT_GLASS, DARK_GLASS } from "./styles.js";
import { walls, band, texture, bodyTexture, glow, facadeX } from "./shell.js";
import { bikeView, BIKE_BOX } from "./props.js";

const night = (ctx) => ctx.time === "night";
const ICE = "#cfe6f5";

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

// Window glass by the time of day and whether the room behind it is lit.
function glassOf(ctx, lit) {
  if (!night(ctx)) return { glass: ctx.p.glass, shine: true };
  return { glass: lit ? LIT_GLASS : DARK_GLASS, shine: false };
}

// A white sash window at (x, y), w x h cells with its surround: a drip cap over it, two sashes with a
// bar down each (four panes over four), the sill. lit: lit after dark; lace: a lace valance inside;
// candles: an advent candle arch on the lower sash (winter nights).
function sash(ctx, x, y, w, h, { lit = true, lace = false, candles = false } = {}) {
  const { u, p } = ctx, g = glassOf(ctx, lit);
  const gx = x + 1, gy = y + 1, gw = w - 2, gh = h - 2, mid = gy + Math.round(gh / 2) - 0.5;
  const out = [rect(u, x - 1, y - 1.5, w + 2, 1.5, p.trim), rect(u, x - 1, y - 0.5, w + 2, 0.5, p.trimShade),
    rect(u, x, y, w, h, p.trim), rect(u, gx, gy, gw, gh, g.glass)];
  if (night(ctx) && lit) out.push(glow(u, x - 2, y - 2, w + 4, h + 4, LIT_GLASS, 0.12));
  if (g.shine) out.push(rect(u, gx + 1, gy + 1, 1, Math.min(4, gh / 3), p.glassShine), rect(u, gx + gw / 2 + 1.5, mid + 1.5, 1, 2, p.glassShine));
  if (lace) {
    out.push(shape(u, gx, gy, gw, 2.5, p.lace).opacity(0.9));
    for (let lx = gx + 0.5; lx < gx + gw - 0.5; lx += 2) out.push(shape(u, lx, gy + 2.5, 1, 0.5, p.lace).opacity(0.9));
  }
  if (candles && night(ctx) && ctx.winter) {
    // The candle arch: seven little bulbs stepping up to the middle on a dark wooden bow.
    const cx = gx + gw / 2, base = gy + gh - 1;
    out.push(rect(u, cx - 4, base, 8, 0.75, "#5a3b28"));
    for (let i = -3; i <= 3; i++) {
      const by = base - 1.5 - (3 - Math.abs(i)) * 0.75;
      out.push(rect(u, cx + i * 1.1 - 0.25, by + 0.75, 0.5, base - by - 0.75, "#f4efe4"), rect(u, cx + i * 1.1 - 0.25, by, 0.5, 0.75, "#ffd25a"));
    }
  }
  // The meeting rail across the middle, a bar down each sash, the sill under the window.
  out.push(rect(u, gx, mid, gw, 1, p.trim), rect(u, gx + gw / 2 - 0.25, gy, 0.5, gh, p.trim),
    rect(u, x - 1.5, y + h, w + 3, 1, p.trim), rect(u, x - 1.5, y + h + 1, w + 3, 0.5, p.trimShade));
  if (ctx.winter) out.push(rect(u, x - 1.5, y + h - 0.5, w + 3, 0.75, SNOW), rect(u, x - 1, y - 2, w + 2, 0.75, SNOW));
  return out;
}

// The street front beside a floor h cells tall whose room spans L..L + roomCells: a white sash window
// in the ribbed red wall.
export function facadeTinHouse(ctx, h, { lit, L, roomCells }) {
  const x0 = facadeX(ctx);
  return sash(ctx, x0 + 3, L + 3, 12, roomCells - 7, { lit, candles: true });
}

// ---------------------------------------------------------------------------------------------

// The corrugated roof sheeting across x..x + w from y down h cells: the dark sheet, a lit crest and a
// shaded trough every 2 cells, a lap seam across.
function sheeting(ctx, x, y, w, h) {
  const { u, p } = ctx;
  const out = [rect(u, x, y, w, h, p.roof)];
  for (let rx = Math.ceil(x / 2) * 2; rx < x + w; rx += 2) out.push(rect(u, rx, y, 0.5, h, p.roofHi), rect(u, rx + 1.25, y, 0.5, h, p.roofDark));
  // The sky's sheen on the upper slope, the lap seam, the shade under the eave.
  const lap = y + Math.round(h * 0.55);
  out.push(shape(u, x, y, w, Math.round(h * 0.3), p.roofHi).opacity(0.22), rect(u, x, lap, w, 0.5, p.roofDark),
    shape(u, x, y + h - 2, w, 2, p.roofDark).opacity(0.35));
  return out;
}

// The crown: a steep corrugated roof seen from the eave side, its ridge cap just under the street; the
// gabled dormer stands up through the eave in the middle and the chimney (with a wisp of smoke on
// cold days and nights) on the left; the white gutter and its downpipe ends; the ribbed red face.
export function crownTinHouse(ctx) {
  const { u, p, cells } = ctx, dark = night(ctx);
  const RIDGE = 7, EAVE = RIDGE + 19, GUT = EAVE + 1.5, FACE = 6, h = GUT + FACE;
  const out = [];
  // The roof slope, its ridge cap, the white barge boards at both gable ends.
  out.push(...sheeting(ctx, 0, RIDGE + 1, cells, EAVE - RIDGE - 1));
  out.push(rect(u, 0, RIDGE - 0.5, cells, 2, p.ridge), rect(u, 0, RIDGE - 0.5, cells, 0.5, p.roofHi));
  if (ctx.winter) {
    // A thick blanket from the ridge down, its lower edge ragged, and a drift along the gutter.
    out.push(rect(u, 0, RIDGE - 1, cells, 4.5, SNOW), rect(u, 0, RIDGE + 3, cells, 0.5, mix(SNOW, "#9fb4cc", 0.25)));
    for (let x = 0; x < cells; x += 2) {
      const d = (x * 7) % 5 === 0 ? 2.5 : (x * 3) % 4 === 0 ? 1.5 : (x % 3 === 0 ? 0.5 : 0);
      if (d) out.push(rect(u, x, RIDGE + 3.5, 2, d, SNOW));
      // Snow lodged along the lap seam further down the slope.
      if ((x * 5) % 7 < 4) out.push(shape(u, x, RIDGE + 11.5, 2, 0.75 + ((x * 3) % 2) * 0.5, SNOW).opacity(0.9));
    }
    out.push(rect(u, 0, EAVE - 2.5, cells, 2.5, SNOW), rect(u, 0, EAVE - 2.5, cells, 0.5, "#ffffff"));
  }
  out.push(rect(u, 0, RIDGE, 1.5, EAVE - RIDGE, p.trim), rect(u, cells - 1.5, RIDGE, 1.5, EAVE - RIDGE, p.trim));
  // The ribbed face under the eave.
  out.push(band(ctx, GUT, FACE, p.wall), ...bodyTexture(ctx, GUT, FACE), ...walls(ctx, GUT, FACE));
  out.push(rect(u, 0, GUT, cells, 0.75, mix(p.wall, "#000000", 0.25)));
  // The white gutter along the eave, and icicles hanging from it in winter.
  out.push(rect(u, 0, EAVE, cells, 1.5, p.trim), rect(u, 0, EAVE + 1, cells, 0.5, p.trimShade));
  if (ctx.winter) {
    for (let x = 3; x < cells - 2; x += 3 + (x % 4)) out.push(shape(u, x, GUT, 0.5, 1 + ((x * 5) % 3), ICE).opacity(0.9));
  }
  // The dormer (kvistur): a gabled bay in the middle of the body, its face ribbed red, its steep roof
  // with white barge boards, a white sash window.
  const x0 = facadeX(ctx), cx = Math.round(ctx.WL + (x0 - ctx.WL) / 2);
  const HALF = 15, PEAK = RIDGE - 3, SL = 1.1;
  const roofAt = (x) => PEAK + Math.abs(x + 0.5 - cx) * SL;
  for (let x = cx - HALF; x < cx + HALF; x++) {
    const t = roofAt(x);
    out.push(rect(u, x, t + 2.5, 1, GUT - t - 2.5, p.wall));
  }
  for (let rx = cx - HALF + 0.5; rx < cx + HALF; rx += 1.5) {
    const t = Math.max(roofAt(Math.floor(rx)), roofAt(Math.floor(rx + 0.5))) + 3;
    if (t < GUT) out.push(rect(u, rx, t, 0.5, GUT - t, p.wallLine));
  }
  for (let x = cx - HALF - 1; x < cx + HALF + 1; x++) {
    const t = roofAt(x);
    out.push(rect(u, x, t, 1, 2, x % 2 === 0 ? p.roof : p.roofHi), rect(u, x, t + 2, 1, 1, p.trim));
    if (ctx.winter) out.push(rect(u, x, t - 1, 1, 1.5, SNOW));
  }
  out.push(...sash(ctx, cx - 7, PEAK + 11, 14, GUT - PEAK - 13, { lit: true, lace: true }));
  // The chimney: white plaster with a dark cap, standing on the slope left of the dormer.
  const chx = Math.round(ctx.WL + (cx - HALF - ctx.WL) / 2) - 3;
  if (chx > 2) {
    const ctop = 2;
    out.push(rect(u, chx, ctop + 1, 7, RIDGE + 6 - ctop, p.chimney), rect(u, chx + 5.5, ctop + 1, 1.5, RIDGE + 6 - ctop, p.chimneyLine),
      rect(u, chx - 0.75, ctop, 8.5, 1.25, p.chimneyCap), rect(u, chx + 2.5, ctop - 1, 2, 1, p.chimneyCap), rect(u, chx, RIDGE + 6, 7, 0.75, p.roofDark));
    if (ctx.winter) out.push(rect(u, chx - 0.75, ctop - 0.5, 8.5, 0.75, SNOW));
    // A wisp of smoke drifting right off the top (the house is warm when it's cold or dark).
    if (ctx.winter || dark) {
      const smoke = dark ? "#8a93a8" : "#eef1f5";
      out.push(shape(u, chx + 2, 0, 3, 2, smoke).rounded(u).opacity(0.55), shape(u, chx + 5, 0, 3.5, 1.5, smoke).rounded(u).opacity(0.4),
        shape(u, chx + 8.5, 0, 3, 1, smoke).rounded(u).opacity(0.25));
    }
  }
  return { el: div().relative().w(ctx.W).h(h * u).flex_none().children(flat(out)), height: h * u, overlap: RIDGE * u };
}

// ---------------------------------------------------------------------------------------------

// A puffin (lundi) 8 x 8 cells, facing right, standing on y at x.
function puffin(ctx, x, y) {
  const { u, p } = ctx;
  return pix(u, x, y - 8, [
    "..KKK...",
    ".KWWWK..",
    ".KWeWRO.",
    ".KWWWRO.",
    "KKKWWK..",
    "KKKWWK..",
    ".KKWWK..",
    "..F.F...",
  ], { K: p.puffinBlack, W: p.puffinWhite, e: p.puffinBlack, R: p.beakRed, O: p.beak, F: p.feet });
}

// An Icelandic horse 11 x 9 cells (chestnut, flaxen mane and tail), facing right, standing on y at x.
function horse(ctx, x, y) {
  const { u, p } = ctx;
  const out = pix(u, x, y - 9, [
    "........MH.",
    ".......MHHH",
    "......MHH.d",
    "MHHHHHHHH..",
    "MHHHHHHHS..",
    "T.HHSHHHS..",
    "T.H.H..H.H.",
    "..H.H..H.H.",
    "..d.d..d.d.",
  ], { M: p.mane, T: p.mane, H: p.horse, S: p.horseShade, d: p.hoof });
  if (ctx.winter) out.push(rect(u, x + 1, y - 6.5, 7, 0.5, SNOW));
  return out;
}

// The lobby: the ribbed red wall over a pale concrete plinth, a white door with a window under its
// little gabled porch roof and a lamp, concrete steps; a lace-valanced sash window either side; a
// wooden bench with a puffin on it on the left, a bicycle on the right, a steam vent by the wall.
export function lobbyTinHouse(ctx) {
  const { u, p, cells } = ctx, dark = night(ctx);
  const x0 = ctx.WL, fx = facadeX(ctx), cx = x0 + Math.round((fx - x0) / 2);
  const PLINTH = 30;
  const plinth = (a, b) => [rect(u, a, PLINTH, b - a, LOBBY_H - PLINTH, p.concrete), rect(u, a, PLINTH, b - a, 0.75, p.concreteTop),
    rect(u, a, LOBBY_H - 0.5, b - a, 0.5, p.concreteLine)];
  const back = [band(ctx, 0, LOBBY_H, p.wall), ...bodyTexture(ctx, 0, PLINTH), ...plinth(x0, fx)];
  // Sash windows either side of the door.
  const lwx = cx - 34, rwx = cx + 21;
  if (lwx >= x0 + 2) back.push(...sash(ctx, lwx, 9, 12, 16, { lace: true }));
  if (rwx + 12 <= fx - 2) back.push(...sash(ctx, rwx, 9, 12, 16, { lace: true }));
  // The door: a white surround, a white panelled door with a four-pane window, a brass knob.
  const g = glassOf(ctx, true);
  back.push(rect(u, cx - 6.5, 8, 13, PLINTH - 8, p.trim), rect(u, cx - 6.5, 8, 0.5, PLINTH - 8, p.trimShade), rect(u, cx + 6, 8, 0.5, PLINTH - 8, p.trimShade));
  back.push(rect(u, cx - 5, 9.5, 10, PLINTH - 9.5, p.door), rect(u, cx - 3.5, 11, 7, 6, p.doorPanel), rect(u, cx - 3, 11.5, 6, 5, dark ? p.doorGlass : g.glass),
    rect(u, cx - 0.25, 11.5, 0.5, 5, p.door), rect(u, cx - 3, 13.75, 6, 0.5, p.door));
  back.push(rect(u, cx - 3.5, 19, 7, 4, p.doorPanel), rect(u, cx - 3.5, 24, 7, 4.5, p.doorPanel),
    rect(u, cx - 3, 19.5, 6, 3, p.door), rect(u, cx - 3, 24.5, 6, 3.5, p.door), rect(u, cx + 3.5, 21.5, 1, 1, p.brass));
  if (dark) back.push(glow(u, cx - 4, 10, 8, 8, LIT_GLASS, 0.25));
  // The lamp right of the door.
  back.push(rect(u, cx + 8.5, 12, 2, 3, p.lamp), rect(u, cx + 8, 11.5, 3, 0.75, p.roofDark), rect(u, cx + 9.25, 15, 0.5, 1, p.roofDark));
  if (dark) back.push(glow(u, cx + 5, 8, 9, 10, "#ffe08a", 0.35));
  // The street front's own sash window and plinth (drawn over the wall); the plinth under the left wall.
  const wallsOver = [...sash(ctx, fx + 3, 9, 12, 16, { lace: true }), ...plinth(fx, cells), ...plinth(0, x0)];
  // The porch roof over the door: a little corrugated gable on white brackets.
  const front = [];
  for (let x = cx - 10; x < cx + 10; x++) {
    const t = 3 + Math.abs(x + 0.5 - cx) * 0.45;
    front.push(rect(u, x, t, 1, 1.75, x % 2 === 0 ? p.roof : p.roofHi), rect(u, x, t + 1.75, 1, 0.75, p.trim));
    if (ctx.winter) front.push(rect(u, x, t - 1.25, 1, 1.5, SNOW));
  }
  front.push(rect(u, cx - 8.5, 7, 1, 4, p.trim), rect(u, cx - 7.5, 7.5, 1, 1, p.trim), rect(u, cx + 7.5, 7, 1, 4, p.trim), rect(u, cx + 6.5, 7.5, 1, 1, p.trim));
  // Two concrete steps before the door.
  front.push(rect(u, cx - 7, PLINTH, 14, 2, p.concrete), rect(u, cx - 7, PLINTH, 14, 0.75, p.concreteTop),
    rect(u, cx - 8.5, PLINTH + 2, 17, LOBBY_H + 1 - PLINTH - 2, p.concrete), rect(u, cx - 8.5, PLINTH + 2, 17, 0.75, p.concreteTop));
  if (ctx.winter) front.push(rect(u, cx - 7, PLINTH - 0.5, 4, 0.75, SNOW), rect(u, cx + 3, PLINTH - 0.5, 4, 0.75, SNOW),
    rect(u, cx - 8.5, PLINTH + 1.5, 17, 0.75, SNOW));
  // Snow drifted against the plinth, clear of the door.
  if (ctx.winter) {
    for (const [a, b] of [[0, cx - 10], [cx + 10, cells]]) {
      for (let x = a; x < b - 1; x += 5) front.push(shape(u, x, LOBBY_H - 1.5 - ((x * 3) % 2), Math.min(5, b - x), 2.5, SNOW).rounded(u));
    }
  }
  // The bench under the left window, a puffin on it.
  const bx = lwx - 1;
  if (bx >= 6) {
    front.push(rect(u, bx, 24.5, 14, 1, p.woodTop), rect(u, bx, 26.5, 14, 1, p.wood), rect(u, bx + 1, 24.5, 1, 4.5, p.woodDark), rect(u, bx + 12, 24.5, 1, 4.5, p.woodDark),
      rect(u, bx - 0.5, 29, 15, 1.25, p.woodTop), rect(u, bx - 0.5, 30, 15, 0.5, p.woodDark),
      rect(u, bx + 1, 30.5, 1, LOBBY_H + 1 - 30.5, p.woodDark), rect(u, bx + 12, 30.5, 1, LOBBY_H + 1 - 30.5, p.woodDark));
    if (ctx.winter) front.push(rect(u, bx + 6, 28.25, 8.5, 0.75, SNOW), rect(u, bx, 24, 14, 0.5, SNOW));
    front.push(...puffin(ctx, bx + 1.5, 29));
  }
  // The geothermal steam vent: a grate in the ground by the wall and its puffs rising.
  const sx = Math.max(2, bx - 9);
  if (sx + 5 < bx) {
    const steam = dark ? "#9aa6bf" : "#ffffff";
    front.push(rect(u, sx, LOBBY_H + 0.25, 5, 1, p.grate), rect(u, sx + 1, LOBBY_H + 0.25, 0.5, 1, p.roofDark), rect(u, sx + 3, LOBBY_H + 0.25, 0.5, 1, p.roofDark));
    // Wisps, widening and fading as they rise and drift with the wind.
    if (sx - 14 >= 2) front.push(...horse(ctx, sx - 14, LOBBY_H + 1));
    for (const [px, py, pw, ph, a] of [[sx + 1, 30, 3, 4, 0.5], [sx - 0.5, 27, 5, 3, 0.42], [sx + 1, 23.5, 7, 3, 0.34],
      [sx + 3, 20, 8, 2.5, 0.25], [sx + 5, 16.5, 9, 2.5, 0.16], [sx + 8, 13, 8, 2, 0.1]]) {
      front.push(shape(u, px, py, pw, ph, steam).rounded(Math.min(pw, ph) * u / 2).opacity(ctx.winter ? a + 0.12 : a));
    }
  }
  // A bicycle leaning in front of the right window.
  const kx = rwx + 1;
  if (kx + BIKE_BOX.w <= fx + 2) {
    front.push(bikeView(u, { time: ctx.time, winter: ctx.winter, color: "#2f8f9a" }).absolute().left(Math.round(kx * u)).top(Math.round((LOBBY_H + 1 - BIKE_BOX.h) * u)));
  }
  // The tree on the far side of the right window, clear of the door and its porch.
  const treeX = rwx + 14, tree = treeX + 22 <= fx + 4 ? { side: "right", x: treeX } : null;
  return { back, wallsOver, front, tree, spots: {} };
}
