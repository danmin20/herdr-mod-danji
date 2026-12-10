// The New York brownstone and the Victorian terraced house: their roofs, lobbies, and the street front
// each keeps beside the cut-away rooms (the facade section: a tall window under a stone lintel with
// the fire escape for the brownstone, a white bay window for the terrace).
import { div } from "gpui-kit";
import { SNOW } from "./scene.js";
import { rect, mix } from "./pixel.js";
import { LOBBY_H, LIT_GLASS, DARK_GLASS } from "./styles.js";
import { walls, band, bodyTexture, texture, glow, facadeX } from "./shell.js";

// Window glass by the time of day and whether the room behind it is lit.
function glassOf(ctx, lit) {
  if (ctx.time !== "night") return { glass: ctx.p.glass, side: ctx.p.glassSide ?? ctx.p.glass, shine: true };
  return lit ? { glass: LIT_GLASS, side: mix(LIT_GLASS, "#8a5a2a", 0.25), shine: false }
    : { glass: DARK_GLASS, side: mix(DARK_GLASS, "#000000", 0.25), shine: false };
}

// A brownstone's tall two-over-two window at x (the stone lintel's left, 13 wide) from y: lintel with
// a keystone, glass h tall, the sill.
function tallWindow(ctx, x, y, h, lit) {
  const { u, p } = ctx, g = glassOf(ctx, lit);
  const out = [rect(u, x, y, 13, 2, p.stone), rect(u, x + 6, y - 1, 1, 3, p.keystone),
    rect(u, x + 1, y + 2, 11, h + 2, p.frame), rect(u, x + 2, y + 3, 9, h, g.glass),
    rect(u, x + 6, y + 3, 1, h, p.frame), rect(u, x + 2, y + 3 + Math.round(h / 2), 9, 1, p.frame),
    rect(u, x, y + h + 4, 13, 1, p.stone), rect(u, x, y + h + 5, 13, 0.5, p.stoneDark)];
  if (g.shine) out.push(rect(u, x + 3, y + 4, 1, 4, p.glassShine), rect(u, x + 8, y + 4, 1, 3, p.glassShine));
  if (ctx.winter) out.push(rect(u, x, y - 1, 6, 1, SNOW), rect(u, x + 7, y - 1, 6, 1, SNOW), rect(u, x, y + h + 3, 13, 1, SNOW));
  return out;
}

// A terrace's bay window at x (its cornice's left, 16 wide) from y, h tall in all: a lead cap and a
// white cornice, three panes (the side ones turned away, so darker), a white panelled base.
function bayWindow(ctx, x, y, h, lit) {
  const { u, p } = ctx, g = glassOf(ctx, lit);
  const gh = h - 9, mid = y + 4 + Math.round(gh / 2);
  const out = [rect(u, x, y, 16, 1, p.bayRoof), rect(u, x, y + 1, 16, 2, p.trim), rect(u, x, y + 2.5, 16, 0.5, p.trimShade),
    rect(u, x + 1, y + 3, 14, h - 3, p.trim),
    rect(u, x + 2, y + 4, 2, gh, g.side), rect(u, x + 5, y + 4, 6, gh, g.glass), rect(u, x + 12, y + 4, 2, gh, g.side),
    rect(u, x + 2, mid, 12, 1, p.trim), rect(u, x + 1, y + 3, 1, h - 3, p.trimShade),
    rect(u, x + 2, y + h - 4, 12, 3, p.trim), rect(u, x + 2, y + h - 4, 12, 0.5, p.trimShade), rect(u, x + 7, y + h - 4, 2, 3, p.trimShade).opacity(0.5)];
  if (g.shine) out.push(rect(u, x + 6, y + 5, 1, 3, p.glassShine));
  if (ctx.winter) out.push(rect(u, x, y - 1, 16, 1, SNOW));
  return out;
}

// The street front beside a floor h cells tall whose room spans L..L + roomCells. index: the floor's
// place from the top (0 = the top floor), for the fire escape's zigzag; lit: the room is lit.
export function facadeStorey(ctx, h, { index, lit, L, roomCells }) {
  const { u, p } = ctx, x0 = facadeX(ctx);
  if (ctx.key === "brownstone") {
    const out = tallWindow(ctx, x0 + 2, L - 1, roomCells - 8, lit);
    // The fire escape: a landing at the ledge with its railing, and the stair down from the landing
    // above, zigzagging (left to right on one floor, right to left on the next).
    const y = L + roomCells;
    out.push(rect(u, x0, y, 18, 1, p.iron), rect(u, x0, y - 6, 18, 0.5, p.iron));
    for (let x = x0; x < x0 + 18; x += 2) out.push(rect(u, x, y - 6, 0.5, 6, p.iron));
    out.push(rect(u, x0 + 17.5, y - 6, 0.5, 6, p.iron));
    if (index > 0) {
      const [xa, xb] = index % 2 ? [x0 + 13, x0 + 2] : [x0 + 2, x0 + 13];
      for (let i = 1; i < y; i += 2) {
        const x = xa + ((xb - xa) * i) / y;
        out.push(rect(u, x, i, 3, 0.5, p.iron), rect(u, x + (xb > xa ? 0 : 2.5), i, 0.5, 2, p.iron));
      }
    }
    if (ctx.winter) out.push(rect(u, x0, y - 0.5, 18, 0.5, SNOW));
    return out;
  }
  if (ctx.key === "terrace") return bayWindow(ctx, x0 + 1, 2, L + roomCells - 2, lit);
  return [];
}

// ---------------------------------------------------------------------------------------------

// A flat roof behind a deep bracketed cornice; chimneys, a vent pipe and a wooden water tower on
// legs stand on it.
export function crownBrownstone(ctx) {
  const { u, p, cells } = ctx;
  const TOP = 16, h = TOP + 13;
  const out = [];
  // The water tower: a cone roof, the tank with its hoops, the legs and their braces.
  const tx = Math.round(cells - 46);
  out.push(rect(u, tx + 5, 0, 2, 1, p.tankRoof), rect(u, tx + 3, 1, 6, 1, p.tankRoof), rect(u, tx + 1, 2, 10, 1, p.tankRoof),
    rect(u, tx, 3, 12, 1, p.tankRoof));
  out.push(rect(u, tx + 1, 4, 10, 8, p.tank), rect(u, tx + 1, 4, 2, 8, p.tankHi));
  for (let y = 6; y < 12; y += 2.5) out.push(rect(u, tx + 1, y, 10, 0.5, p.iron));
  out.push(rect(u, tx + 1, 12, 1, TOP - 12, p.iron), rect(u, tx + 10, 12, 1, TOP - 12, p.iron), rect(u, tx + 5.5, 12, 1, TOP - 12, p.iron),
    rect(u, tx + 1, 12, 10, 0.5, p.iron), rect(u, tx + 1, 14, 10, 0.5, p.iron));
  // Chimneys and a vent pipe.
  for (const [cx0, cy, cw] of [[10, 5, 7], [Math.round(cells - 22), 8, 6]]) {
    out.push(rect(u, cx0, cy, cw, TOP - cy, p.chimney), ...texture(ctx, cx0, cy + 1, cw, TOP - cy - 1), rect(u, cx0 - 1, cy - 1, cw + 2, 1.5, p.chimneyCap));
  }
  out.push(rect(u, 30, 10, 1, TOP - 10, p.pipe), rect(u, 29, 9, 3, 1, p.pipe));
  // The face under the cornice, then the cornice: a lip, the crown moulding, dentils, a frieze with
  // scroll brackets.
  out.push(band(ctx, TOP, h - TOP, p.wall), ...bodyTexture(ctx, TOP + 8, h - TOP - 8), ...walls(ctx, TOP, h - TOP));
  out.push(rect(u, 0, TOP, cells, 1, p.corniceTop), rect(u, 0, TOP + 1, cells, 2, p.cornice), rect(u, 0, TOP + 3, cells, 0.5, p.corniceTop));
  out.push(rect(u, 0, TOP + 3.5, cells, 1.5, p.cornice));
  for (let x = 0.5; x < cells; x += 2) out.push(rect(u, x, TOP + 3.5, 1, 1, p.corniceTop));
  out.push(rect(u, 0, TOP + 5, cells, 3, p.frieze), rect(u, 0, TOP + 8, cells, 0.5, p.slabShadow));
  for (let x = 3; x < cells - 3; x += 10) {
    out.push(rect(u, x, TOP + 5, 3, 1, p.cornice), rect(u, x + 0.5, TOP + 6, 2, 2, p.cornice), rect(u, x + 1, TOP + 8, 1, 1, p.cornice));
  }
  out.push(rect(u, 0, h - 1, cells, 1, p.wallLine));
  if (ctx.winter) {
    out.push(rect(u, 0, TOP - 1, cells, 1, SNOW), rect(u, tx, 2, 12, 1, SNOW), rect(u, tx + 3, 0.5, 6, 0.5, SNOW), rect(u, 29, 8.5, 3, 0.5, SNOW));
    for (const [cx0, cy, cw] of [[10, 5, 7], [Math.round(cells - 22), 8, 6]]) out.push(rect(u, cx0 - 1, cy - 1.5, cw + 2, 0.5, SNOW));
  }
  return { el: div().relative().w(ctx.W).h(h * u).flex_none().children(out), height: h * u, overlap: TOP * u };
}

// A slate roof with terracotta ridge tiles and a dormer, between chimney stacks with clay pots; a
// white gutter board, brick under it. Only the chimney pots stand in front of the town band, so the
// road and its traffic stay in view; the roof itself starts just under the street.
export function crownTerrace(ctx) {
  const { u, p, cells } = ctx;
  const TOP = 5, ROOF = 11, FACE = 5, R = TOP + ROOF, h = R + 1 + FACE;
  const out = [rect(u, 0, TOP + 1, cells, ROOF - 1, p.slate)];
  // Slate courses, their joints staggered course by course.
  for (let y = TOP + 2.5, k = 0; y < R; y += 2, k++) {
    out.push(rect(u, 0, y, cells, 0.5, p.slateLine));
    for (let x = (k % 2) * 3 + 1; x < cells; x += 6) out.push(rect(u, x, y + 0.5, 0.5, 1.5, p.slateLine));
  }
  // The ridge tiles with their crests.
  out.push(rect(u, 0, TOP, cells, 1.5, p.ridge));
  for (let x = 2; x < cells; x += 5) out.push(rect(u, x, TOP - 1, 1, 1, p.ridge));
  if (ctx.winter) {
    out.push(rect(u, 0, TOP - 0.5, cells, 4, SNOW));
    for (let x = 1; x < cells - 1; x += 3) {
      const d = (Math.floor(x) * 7) % 5 === 0 ? 2 : (Math.floor(x) * 3) % 4 === 0 ? 1 : 0;
      if (d) out.push(rect(u, x, TOP + 3.5, 2, d, SNOW));
    }
    out.push(rect(u, 0, R - 1, cells, 1, SNOW).opacity(0.85));
  }
  // A dormer in the middle: lead cheeks and cap, a white sash.
  const dx = Math.round(ctx.WL + ctx.IW / 2 - 7);
  out.push(rect(u, dx, TOP + 2, 14, 1, p.bayRoof), rect(u, dx + 1, TOP + 3, 12, ROOF - 3, p.bayRoof),
    rect(u, dx + 2, TOP + 4, 10, ROOF - 5, p.trim), rect(u, dx + 3, TOP + 5, 8, ROOF - 7, ctx.time === "night" ? LIT_GLASS : p.glass),
    rect(u, dx + 6.75, TOP + 5, 0.5, ROOF - 7, p.trim), rect(u, dx + 3, TOP + 4 + Math.round((ROOF - 5) / 2), 8, 0.5, p.trim));
  if (ctx.winter) out.push(rect(u, dx, TOP + 1, 14, 1, SNOW));
  // Chimney stacks at both ends: brick, a white cap band, three pots each.
  for (const x of [2, Math.round(cells - 15)]) {
    out.push(rect(u, x, 4.5, 13, R - 4.5, p.chimney), ...texture(ctx, x, 5, 13, R - 5), rect(u, x - 1, 3, 15, 1.5, p.chimneyCap));
    for (let i = 0; i < 3; i++) {
      const px = x + 1.5 + i * 4;
      out.push(rect(u, px, 0.5, 2, 2.5, p.pot), rect(u, px - 0.5, 0, 3, 0.75, p.potRim));
      if (ctx.winter) out.push(rect(u, px - 0.5, 0, 3, 0.5, SNOW));
    }
    if (ctx.winter) out.push(rect(u, x - 1, 2.5, 15, 0.5, SNOW));
  }
  out.push(rect(u, 0, R, cells, 1, p.trim), rect(u, 0, R + 1, cells, 0.5, p.slabShadow));
  out.push(band(ctx, R + 1, FACE, p.wall), ...bodyTexture(ctx, R + 1, FACE), ...walls(ctx, R + 1, FACE));
  out.push(rect(u, 0, R + 1, cells, 0.5, p.slabShadow));
  return { el: div().relative().w(ctx.W).h(h * u).flex_none().children(out), height: h * u, overlap: (TOP - 1) * u };
}

// A red K6 telephone kiosk standing on the ground line with its left at x: a domed roof with the
// crown on its pediment, the TELEPHONE strip (lit after dark), a glazed door of small panes (glowing
// warm at night) with its handle, a plinth. Snow caps the dome in winter.
const PHONE_RED = "#c62a22", PHONE_DARK = "#8a1712", PHONE_HI = "#e2553f", PHONE_CROWN = "#f0c24a",
  PHONE_SIGN = "#efeadb", PHONE_SIGN_LIT = "#fff4cf", PHONE_TEXT = "#2b2622", PHONE_PANE = "#a9c3d2",
  PHONE_PANE_HI = "#d6e6ee", PHONE_PANE_LIT = "#ffd88a", PHONE_HANDLE = "#2b2622";
const PHONE_W = 8, PHONE_H = 20;
function phoneBox(ctx, x) {
  const { u } = ctx, night = ctx.time === "night";
  const tone = (c) => (night ? mix(c, "#1f2740", 0.35) : ctx.time === "sunset" ? mix(c, "#ffae72", 0.14) : c);
  const red = tone(PHONE_RED), dark = tone(PHONE_DARK), hi = tone(PHONE_HI);
  const y = LOBBY_H + 1 - PHONE_H, out = [];
  if (night) out.push(glow(u, x - 2, y + 4, PHONE_W + 4, PHONE_H - 6, PHONE_PANE_LIT, 0.2));
  // The dome and its pediment with the crown, the cornice's shadow.
  out.push(rect(u, x + 2, y, 4, 1, red), rect(u, x + 1, y + 1, 6, 1, red), rect(u, x, y + 2, PHONE_W, 1.5, red),
    rect(u, x + 6, y + 1, 1, 1, dark), rect(u, x + 7, y + 2, 1, 1.5, dark), rect(u, x + 2, y + 0.5, 1, 0.5, hi),
    rect(u, x + 3.5, y + 2, 1, 1, tone(PHONE_CROWN)), rect(u, x - 0.5, y + 3.5, PHONE_W + 1, 1, dark));
  // The TELEPHONE strip: a light band with dark letters.
  out.push(rect(u, x, y + 4.5, PHONE_W, 1.5, red), rect(u, x + 0.5, y + 4.75, PHONE_W - 1, 1, night ? PHONE_SIGN_LIT : tone(PHONE_SIGN)));
  for (let i = 0; i < 6; i++) out.push(rect(u, x + 1 + i, y + 5, 0.5, 0.5, PHONE_TEXT));
  // The body: the frame, three columns of small panes in six rows, the handle, the right side in shade.
  out.push(rect(u, x, y + 6, PHONE_W, PHONE_H - 8, red), rect(u, x, y + 6, 0.5, PHONE_H - 8, hi), rect(u, x + 7, y + 6, 1, PHONE_H - 6, dark));
  const pane = night ? PHONE_PANE_LIT : tone(PHONE_PANE);
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 3; c++) out.push(rect(u, x + 1 + c * 2, y + 6.5 + r * 2, 1.5, 1.5, pane));
  }
  if (!night) out.push(rect(u, x + 1, y + 6.5, 0.5, 1.5, tone(PHONE_PANE_HI)), rect(u, x + 3, y + 8.5, 0.5, 1.5, tone(PHONE_PANE_HI)));
  out.push(rect(u, x + 6.5, y + 11, 0.5, 2.5, PHONE_HANDLE));
  // The plinth.
  out.push(rect(u, x - 0.5, y + PHONE_H - 2, PHONE_W + 1, 2, red), rect(u, x + 6.5, y + PHONE_H - 2, 1.5, 2, dark),
    rect(u, x - 0.5, y + PHONE_H - 2, PHONE_W + 1, 0.5, dark));
  if (ctx.winter) out.push(rect(u, x + 2, y - 1.5, 4, 1, SNOW), rect(u, x + 1.5, y - 0.75, 5, 1.25, SNOW), rect(u, x + 0.5, y + 0.25, 1.5, 1, SNOW), rect(u, x + 6, y + 0.25, 1.5, 1, SNOW),
    rect(u, x - 0.5, y + 3, 1.5, 0.5, SNOW), rect(u, x + 7, y + 3, 1.5, 0.5, SNOW));
  return out;
}

// ---------------------------------------------------------------------------------------------

// The parlor floor up a stoop: a wooden double door with a transom in a stone surround, iron railings
// down both sides, parlor and garden windows, the fire escape's drop ladder on the right.
export function lobbyBrownstone(ctx) {
  const { u, p } = ctx, night = ctx.time === "night";
  const x0 = ctx.WL, IW = ctx.IW, cx = x0 + Math.round(IW / 2), fx = facadeX(ctx);
  const back = [band(ctx, 0, LOBBY_H, p.wall), ...bodyTexture(ctx, 0, 30), band(ctx, 30, 4, p.stoneDark), band(ctx, 30, 0.5, p.stone)];
  // Parlor windows, and garden-level windows with grilles under them.
  for (const wx of [cx - 29, cx - 46, cx + 17]) if (wx >= x0 + 1 && wx + 13 <= fx) back.push(...tallWindow(ctx, wx, 4, 16, true));
  const garden = (x) => {
    const out = [rect(u, x, 26, 11, 6, p.frame), rect(u, x + 1, 27, 9, 4, night ? LIT_GLASS : p.glass)];
    for (let gx = x + 1; gx < x + 11; gx += 2) out.push(rect(u, gx, 26, 0.5, 6, p.iron));
    return out;
  };
  if (cx - 29 >= x0 + 1) back.push(...garden(cx - 28));
  if (cx + 30 <= fx) back.push(...garden(cx + 18));
  // The street front's own parlor window and the fire escape's drop ladder (drawn over the wall).
  const wallsOver = [...tallWindow(ctx, fx + 2, 4, 16, true), ...garden(fx + 3)];
  for (const lx of [fx + 12, fx + 15]) wallsOver.push(rect(u, lx, 0, 0.5, 14, p.iron));
  for (let ry = 1; ry < 14; ry += 2) wallsOver.push(rect(u, fx + 12, ry, 3.5, 0.5, p.iron));
  // The door: stone surround with a pediment, transom, double wooden door, sconces.
  back.push(rect(u, cx - 10, 1, 20, 2, p.stone), rect(u, cx - 9, 0, 18, 1, p.stoneDark), rect(u, cx - 8, 3, 16, 21, p.stone));
  back.push(rect(u, cx - 6, 4, 12, 4, p.frame), rect(u, cx - 5, 5, 10, 2, night ? p.transom : p.glass));
  back.push(rect(u, cx - 6, 8, 12, 16, p.door), rect(u, cx - 0.25, 8, 0.5, 16, p.doorDark));
  for (const [px, py, ph] of [[cx - 5, 9, 6], [cx + 1, 9, 6], [cx - 5, 16, 7], [cx + 1, 16, 7]]) back.push(rect(u, px, py, 4, ph, p.doorPanel));
  back.push(rect(u, cx - 1.5, 15.5, 1, 1, p.brass), rect(u, cx + 0.5, 15.5, 1, 1, p.brass));
  for (const lx of [cx - 10, cx + 9]) {
    if (night) back.push(glow(u, lx - 3, 6, 7, 8, p.lamp, 0.35));
    back.push(rect(u, lx, 9, 1, 2, p.lamp));
  }
  // The stoop, widening down to the sidewalk, and its railings stepping down with it.
  const front = [];
  for (let k = 0; k < 5; k++) {
    const y = 24 + 2 * k;
    front.push(rect(u, cx - 7 - k, y, 14 + 2 * k, 1, ctx.winter ? SNOW : p.stepTop), rect(u, cx - 7 - k, y + 1, 14 + 2 * k, 1, p.step));
  }
  for (let k = 0; k < 6; k++) {
    for (const s of [-1, 1]) {
      const x = s < 0 ? cx - 9 - k : cx + 8.5 + k;
      front.push(rect(u, x, 19 + 2 * k, 1, 1, p.iron), rect(u, x + (s < 0 ? 0.25 : 0.25), 20 + 2 * k, 0.5, 4, p.iron));
    }
  }
  front.push(rect(u, cx - 15, 29, 1.5, 5, p.iron), rect(u, cx - 15.5, 28, 2.5, 1, p.ironHi));
  front.push(rect(u, cx + 13.5, 29, 1.5, 5, p.iron), rect(u, cx + 13, 28, 2.5, 1, p.ironHi));
  if (ctx.winter) front.push(rect(u, cx - 10, 0, 20, 1, SNOW).top(-0.5 * u), rect(u, cx - 15.5, 27.5, 2.5, 0.5, SNOW), rect(u, cx + 13, 27.5, 2.5, 0.5, SNOW));
  return { back, wallsOver, front, over: [], tree: { side: "right", x: cx + 32 } };
}

// A glossy navy door with a fanlight under a white portico, a sash window, the ground floor's bay
// window on the left, and iron railings with a small gate along the front.
export function lobbyTerrace(ctx) {
  const { u, p, cells } = ctx, night = ctx.time === "night";
  const x0 = ctx.WL, IW = ctx.IW, cx = x0 + Math.round(IW / 2), fx = facadeX(ctx);
  const back = [band(ctx, 0, LOBBY_H, p.wall), ...bodyTexture(ctx, 0, 30), band(ctx, 30, 4, p.trimShade)];
  const wallsOver = [...bayWindow(ctx, fx + 1, 3, 27, true), rect(u, fx, 30, 18, 4, p.trimShade)];
  // Sash windows with white surrounds right of the door.
  for (const sx of [cx + 15, cx + 33]) {
    if (sx + 13 > x0 + IW) continue;
    const g = glassOf(ctx, true);
    back.push(rect(u, sx - 1, 6, 13, 20, p.trim), rect(u, sx + 1, 8, 9, 16, g.glass), rect(u, sx + 5, 8, 1, 16, p.trim),
      rect(u, sx + 1, 15, 9, 1, p.trim), rect(u, sx - 2, 26, 15, 1, p.trim), rect(u, sx - 2, 26.5, 15, 0.5, p.trimShade));
    if (g.shine) back.push(rect(u, sx + 2, 9, 1, 3, p.glassShine));
    if (ctx.winter) back.push(rect(u, sx - 2, 25, 15, 1, SNOW), rect(u, sx - 1, 5, 13, 1, SNOW));
  }
  // The door case, fanlight and door, the white step.
  back.push(rect(u, cx - 6, 8, 12, 26, p.trim), rect(u, cx - 5, 9, 10, 3, night ? p.fan : p.glass),
    rect(u, cx - 0.25, 9, 0.5, 3, p.trim), rect(u, cx - 5, 11.5, 10, 0.5, p.trim));
  back.push(rect(u, cx - 5, 12, 10, 21, p.door));
  for (const [px, py, ph] of [[cx - 4, 13, 8], [cx + 0.5, 13, 8], [cx - 4, 22, 10], [cx + 0.5, 22, 10]]) back.push(rect(u, px, py, 3.5, ph, p.doorPanel));
  back.push(rect(u, cx + 3.75, 13, 0.5, 19, p.doorShine), rect(u, cx - 3.25, 13, 0.5, 6, p.doorShine).opacity(0.6));
  back.push(rect(u, cx - 0.5, 16, 1, 1.5, p.brass), rect(u, cx - 1.5, 20.5, 3, 0.5, p.brass), rect(u, cx + 2.5, 24, 1, 1, p.brass));
  back.push(rect(u, cx - 7, 33, 14, 1, p.step), rect(u, cx - 7, 33.5, 14, 0.5, p.stepShadow));
  // The portico: two columns under an entablature, a lantern hanging under it.
  const front = [rect(u, cx - 10, 8, 2, 26, p.trim), rect(u, cx + 8, 8, 2, 26, p.trim),
    rect(u, cx - 8.5, 8, 0.5, 26, p.trimShade), rect(u, cx + 9.5, 8, 0.5, 26, p.trimShade),
    rect(u, cx - 11, 7, 4, 1, p.trim), rect(u, cx + 7, 7, 4, 1, p.trim),
    rect(u, cx - 12, 3, 24, 4, p.trim), rect(u, cx - 12, 6.5, 24, 0.5, p.trimShade), rect(u, cx - 13, 2, 26, 1, p.trim),
    rect(u, cx - 0.25, 7, 0.5, 1, p.iron), rect(u, cx - 1, 8, 2, 2, p.lamp)];
  if (night) front.push(glow(u, cx - 5, 5, 10, 9, p.lamp, 0.35));
  if (ctx.winter) front.push(rect(u, cx - 13, 1, 26, 1, SNOW));
  // Railings on a low plinth along the front, with a small gate before the door.
  const R = LOBBY_H, over = [];
  for (const [a, b] of [[0, cx - 8], [cx + 8, cells]]) {
    over.push(rect(u, a, R - 1, b - a, 1, p.trimShade), rect(u, a, R - 5, b - a, 0.5, p.iron));
    for (let x = a + 1; x < b - 0.5; x += 3) over.push(rect(u, x, R - 5, 0.5, 4, p.iron), rect(u, x - 0.25, R - 6, 1, 1, p.iron));
  }
  over.push(rect(u, cx - 8, R - 8, 1.5, 8, p.iron), rect(u, cx + 6.5, R - 8, 1.5, 8, p.iron),
    rect(u, cx - 8.25, R - 9, 2, 1, p.iron), rect(u, cx + 6.25, R - 9, 2, 1, p.iron), rect(u, cx - 6.5, R - 6, 13, 0.5, p.iron));
  for (let x = cx - 5.5; x < cx + 6; x += 2) over.push(rect(u, x, R - 6, 0.5, 5.5, p.iron));
  if (ctx.winter) over.push(rect(u, cx - 8.25, R - 9.5, 2, 0.5, SNOW), rect(u, cx + 6.25, R - 9.5, 2, 0.5, SNOW));
  // A red telephone box on the pavement right of the portico, before the railings.
  const bx = cx + 17;
  if (bx + PHONE_W + 1 <= cells) over.push(...phoneBox(ctx, bx));
  return { back, wallsOver, front, over, tree: { side: "left", x: cx - 14 } };
}
