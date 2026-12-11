// The Las Vegas building, a Strip hotel-casino tower: its crown (a stepped gold top, a CASINO
// marquee ringed with bulbs, a HOTEL blade sign down the right), its street front beside the cut-away
// rooms (gold mirror glass, a scatter of lit windows after dark) and its lobby (glass doors under a
// porte-cochere with chaser bulbs, a red carpet between brass stanchions, a palm either side).
// After dark the bulbs and the neon come on.
import { div } from "gpui-kit";
import { SNOW } from "./scene.js";
import { rect, shape, flat, box, art, hash } from "./pixel.js";
import { LOBBY_H, LIT_GLASS } from "./styles.js";
import { walls, band, glow, facadeX } from "./shell.js";

const night = (ctx) => ctx.time === "night";

// A small pixel font for the signs: rows of "1" (lit) and "0".
const LETTERS = {
  H: ["101", "101", "111", "101", "101"],
  O: ["111", "101", "101", "101", "111"],
  T: ["111", "010", "010", "010", "010"],
  E: ["111", "100", "110", "100", "111"],
  L: ["100", "100", "100", "100", "111"],
  C: ["111", "100", "100", "100", "111"],
  A: ["111", "101", "111", "101", "101"],
  S: ["111", "100", "111", "001", "111"],
  I: ["111", "010", "010", "010", "111"],
  N: ["1001", "1101", "1011", "1001", "1001"],
};
const letterW = (ch) => (LETTERS[ch]?.[0].length ?? 3);
// The width in cells of a word at a scale, one scaled cell between letters.
const wordW = (word, s) => [...word].reduce((n, ch) => n + letterW(ch) * s, 0) + (word.length - 1) * s;

// One letter at (x, y), each of its cells s x s.
function letter(u, x, y, ch, s, color) {
  const out = [];
  (LETTERS[ch] ?? []).forEach((row, r) => {
    for (let c = 0; c < row.length;) {
      if (row[c] !== "1") { c++; continue; }
      let e = c;
      while (e < row.length && row[e] === "1") e++;
      out.push(rect(u, x + c * s, y + r * s, (e - c) * s, s, color));
      c = e;
    }
  });
  return out;
}

// A row of bulbs from x to x + w at y, every `step` cells; after dark every other one is brighter.
function bulbs(ctx, x, y, w, step = 2) {
  const { u, p } = ctx, out = [];
  for (let i = 0, bx = x; bx < x + w - 0.5; i++, bx += step) {
    out.push(shape(u, bx, y, 1, 1, night(ctx) && i % 2 ? p.goldHi : p.bulb).rounded(u / 2));
  }
  return out;
}
// Bulbs down a column.
function bulbsDown(ctx, x, y, h, step = 2) {
  const { u, p } = ctx, out = [];
  for (let i = 0, by = y; by < y + h - 0.5; i++, by += step) out.push(shape(u, x, by, 1, 1, night(ctx) && i % 2 ? p.goldHi : p.bulb).rounded(u / 2));
  return out;
}

// Gold mirror glass from y, h tall, across the facade section: gold pilasters at both edges, mullions,
// a spandrel band every `floor` cells; by day a diagonal sheen, after dark some windows lit
// (picked by seed, so a floor keeps its pattern).
function mirrorWall(ctx, y, h, seed, lit) {
  const { u, p } = ctx, x0 = facadeX(ctx);
  const out = [rect(u, x0, y, 16, h, p.mirror)];
  const cols = [x0 + 1.5, x0 + 5, x0 + 8.5, x0 + 12];
  if (night(ctx)) {
    for (let r = 0, ry = y + 1; ry < y + h - 2; r++, ry += 5) {
      cols.forEach((cx, c) => {
        if ((hash(`${seed}:${r}:${c}`) % 5 < (lit ? 3 : 1))) out.push(rect(u, cx, ry, 2.5, 3.5, LIT_GLASS));
      });
    }
  } else {
    for (let d = 0; d < h; d += 9) out.push(rect(u, x0 + 2, y + d + 2, 3, 1, p.mirrorHi), shape(u, x0 + 4, y + d + 3, 3, 1, p.mirrorHi).opacity(0.6));
  }
  for (const mx of [x0 + 4.5, x0 + 8, x0 + 11.5]) out.push(rect(u, mx, y, 0.5, h, p.mirrorLine));
  for (let ry = y + 5.5; ry < y + h; ry += 5) out.push(rect(u, x0 + 1, ry - 0.5, 14, 0.5, p.mirrorLine));
  out.push(rect(u, x0, y, 1, h, p.gold), rect(u, x0 + 15, y, 1, h, p.gold), rect(u, x0 + 0.5, y, 0.5, h, p.goldHi));
  return out;
}

// The street front beside a floor h cells tall.
export function facadeHotel(ctx, h, { index, lit }) {
  return mirrorWall(ctx, 0, h, index, lit);
}

// ---------------------------------------------------------------------------------------------

// The crown: the HOTEL blade sign stands on the right with a star on top (only its top 4 cells stand
// in front of the town band, so the road stays in view), a stepped gold top over the parapet, the
// CASINO marquee on the face.
export function crownHotel(ctx) {
  const { u, p, cells } = ctx, dark = night(ctx);
  const TOP = 6, CAP = TOP + 4, h = 36;
  const x0 = facadeX(ctx), cx = Math.round(ctx.WL + (x0 - ctx.WL) / 2);
  const out = [];
  // Stepped gold tiers in the middle, then the parapet's gold cap across the top.
  for (const [w, y] of [[44, TOP - 4], [60, TOP - 2]]) {
    out.push(rect(u, cx - w / 2, y, w, 2, p.gold), rect(u, cx - w / 2, y, w, 0.5, p.goldHi));
    if (ctx.winter) out.push(rect(u, cx - w / 2, y - 0.5, w, 0.5, SNOW));
  }
  out.push(rect(u, 0, TOP, cells, CAP - TOP, p.gold), rect(u, 0, TOP, cells, 1, p.goldHi), rect(u, 0, CAP - 1, cells, 1, p.goldDark));
  if (ctx.winter) out.push(rect(u, 0, TOP - 0.5, cells, 0.5, SNOW));
  out.push(...bulbs(ctx, 1, TOP + 1.5, cells - 2, 3));
  if (dark) out.push(shape(u, 0, TOP, cells, CAP - TOP, p.goldHi).opacity(0.12));
  // The face: wall, side walls, the mirror glass at the facade.
  out.push(band(ctx, CAP, h - CAP, p.wall), ...walls(ctx, CAP, h - CAP), ...mirrorWall(ctx, CAP, h - CAP, "crown", true));
  out.push(rect(u, 0, CAP, cells, 0.5, p.slabShadow));
  // The CASINO marquee: a red panel in a gold frame ringed with bulbs, the word in cream.
  const word = "CASINO", s = 2, ww = wordW(word, s);
  const mw = Math.min(x0 - ctx.WL - 6, ww + 14), mx = cx - mw / 2, my = CAP + 4, mh = 5 * s + 8;
  out.push(rect(u, mx - 1, my - 1, mw + 2, mh + 2, p.gold), rect(u, mx, my, mw, mh, p.sign), rect(u, mx, my + mh - 1, mw, 1, p.signDark));
  out.push(...bulbs(ctx, mx + 1, my + 1, mw - 2), ...bulbs(ctx, mx + 1, my + mh - 2, mw - 2));
  if (ww <= mw - 4) {
    let lx = cx - ww / 2;
    for (const ch of word) { out.push(...letter(u, lx, my + 4, ch, s, p.signInk)); lx += (letterW(ch) + 1) * s; }
  }
  if (dark) out.push(glow(u, mx - 4, my - 3, mw + 8, mh + 6, p.sign, 0.25));
  if (ctx.winter) out.push(rect(u, mx - 1, my - 1.5, mw + 2, 0.5, SNOW));
  // The HOTEL blade sign on the facade: a star finial, a red blade in gold with bulbs down both edges
  // and the letters stacked in the middle; a bracket to the wall at the bottom.
  const bx = x0 + 3, bw = 10, by = 2, bh = h - 4;
  out.push(rect(u, bx + 4, 0, 2, 2, p.goldHi), rect(u, bx + 3, 0.5, 4, 1, p.goldHi), rect(u, bx + 4.5, -0.5, 1, 3, p.goldHi));
  out.push(rect(u, bx - 1, by, bw + 2, bh, p.gold), rect(u, bx, by + 1, bw, bh - 2, p.sign), rect(u, bx + bw - 1.5, by + 1, 1.5, bh - 2, p.signDark));
  out.push(...bulbsDown(ctx, bx + 0.5, by + 2, bh - 4), ...bulbsDown(ctx, bx + bw - 1.5, by + 2, bh - 4));
  const lh = 5, gap = 1, total = 5 * lh + 4 * gap;
  let ly = by + Math.round((bh - total) / 2);
  for (const ch of "HOTEL") { out.push(...letter(u, bx + (bw - letterW(ch)) / 2, ly, ch, 1, p.signInk)); ly += lh + gap; }
  if (dark) out.push(glow(u, bx - 3, by - 1, bw + 6, bh + 2, p.sign, 0.25));
  if (ctx.winter) out.push(rect(u, bx - 1, by - 0.5, bw + 2, 0.5, SNOW));
  return { el: div().relative().w(ctx.W).h(h * u).flex_none().children(flat(out)), height: h * u, overlap: 4 * u };
}

// ---------------------------------------------------------------------------------------------

// The lobby: lobby windows, glass doors under a porte-cochere with chaser bulbs on gold columns, a red
// carpet to the curb between brass stanchions with a velvet rope, a palm on each side in its gravel
// bed, an agave and a barrel cactus at the left one's foot; the season tree stands past the right palm
// (or past the left one when the right side has no room).
export function lobbyHotel(ctx) {
  const { u, p } = ctx, dark = night(ctx);
  const x0 = ctx.WL, fx = facadeX(ctx), cx = x0 + Math.round((fx - x0) / 2);
  const back = [band(ctx, 0, LOBBY_H, p.wall), band(ctx, 30, 4, p.trimShade), band(ctx, 30, 0.5, p.slabShadow)];
  const glassC = dark ? LIT_GLASS : p.glass;
  // Lobby windows either side of the doors.
  for (const [a, b] of [[x0 + 2, cx - 24], [cx + 24, fx - 2]]) {
    if (b - a < 6) continue;
    back.push(rect(u, a, 12, b - a, 18, p.frame), rect(u, a + 1, 13, b - a - 2, 16, glassC));
    for (let mx = a + 6; mx < b - 2; mx += 6) back.push(rect(u, mx, 13, 0.5, 16, p.frame));
    if (!dark) back.push(rect(u, a + 2, 14, 1, 5, p.glassShine));
  }
  // The glass doors: four leaves with brass push bars.
  back.push(rect(u, cx - 15, 12, 30, 22, p.door));
  for (let i = 0; i < 4; i++) {
    const dx = cx - 14 + i * 7;
    back.push(rect(u, dx, 13, 6, 21, glassC), rect(u, dx + (i % 2 ? 0.5 : 4.5), 21, 1, 4, p.brass));
    if (!dark) back.push(rect(u, dx + 1, 14, 1, 5, p.glassShine));
  }
  const wallsOver = mirrorWall(ctx, 0, 30, "lobby", true).concat([rect(u, fx, 30, 16, 4, p.trimShade)]);
  // The porte-cochere: a deep gold fascia with a row of bulbs, its lit soffit, two gold columns.
  const front = [rect(u, cx - 23, 5, 46, 1, p.goldHi), rect(u, cx - 23, 6, 46, 4, p.gold), rect(u, cx - 23, 10, 46, 1, p.goldDark),
    rect(u, cx - 22, 11, 44, 1, dark ? p.lamp : p.trimShade),
    ...bulbs(ctx, cx - 22, 7.5, 44),
    rect(u, cx - 21, 12, 2, 22, p.gold), rect(u, cx + 19, 12, 2, 22, p.gold),
    rect(u, cx - 20.5, 12, 0.5, 22, p.goldHi), rect(u, cx + 19.5, 12, 0.5, 22, p.goldHi)];
  if (dark) front.push(glow(u, cx - 22, 9, 44, 8, p.lamp, 0.3), glow(u, cx - 24, 4, 48, 8, p.goldHi, 0.15));
  if (ctx.winter) front.push(rect(u, cx - 23, 4.5, 46, 0.5, SNOW));
  // The red carpet down to the curb, its gold edges; brass stanchions with a velvet rope either side.
  front.push(rect(u, cx - 6, LOBBY_H - 1, 12, 6, p.carpet), rect(u, cx - 6, LOBBY_H - 1, 0.5, 6, p.carpetEdge), rect(u, cx + 5.5, LOBBY_H - 1, 0.5, 6, p.carpetEdge));
  for (const sx of [cx - 10, cx + 9]) {
    front.push(rect(u, sx, LOBBY_H - 5, 1, 5, p.brass), rect(u, sx - 0.5, LOBBY_H - 6, 2, 1, p.goldHi), rect(u, sx - 1, LOBBY_H, 3, 0.5, p.brass));
  }
  for (const [a, b] of [[cx - 14, cx - 10], [cx + 10, cx + 14]]) front.push(rect(u, a, LOBBY_H - 4.5, b - a, 0.5, p.carpet), rect(u, (a + b) / 2 - 0.5, LOBBY_H - 4, 1, 0.5, p.carpet));
  for (const sx of [cx - 14, cx + 13]) front.push(rect(u, sx, LOBBY_H - 5, 1, 5, p.brass), rect(u, sx - 0.5, LOBBY_H - 6, 2, 1, p.goldHi));
  // A palm on each side, outside the columns, each in a small gravel bed (art/palm-*.svg).
  const t = dark ? "night" : "day", over = [];
  [cx - 24 - 28 + 4, cx + 21].forEach((px, i) => {
    if (px < 0 || px + 28 > ctx.cells) return;
    front.push(rect(u, px + 8, LOBBY_H - 0.5, 12, 1, p.gravel), rect(u, px + 8, LOBBY_H - 0.5, 12, 0.5, p.gravelDot));
    over.push(box(u, px, LOBBY_H + 1 - 42, 28, 42).child(art(`art/palm-${t}.svg`).w(28 * u).h(42 * u)));
    // At the left palm's foot, the agave, a rock and the barrel cactus (art/desert-bed-*.svg).
    if (i === 0 && px + 2 + 24 <= cx - 21) over.push(box(u, px + 2, LOBBY_H - 10, 24, 11).child(art(`art/desert-bed-${t}.svg`).w(24 * u).h(11 * u)));
  });
  // The season tree past the right palm, its crown tucked a little behind the palm's fronds; else past
  // the left palm, clear of its desert bed.
  let tree = null;
  if (cx + 43 + 24 <= ctx.cells) tree = { side: "right", x: cx + 43 };
  else if (cx - 48 + 2 >= 22) tree = { side: "left", x: cx - 48 + 2 };
  return { back, wallsOver, front, over, tree, spots: {} };
}
