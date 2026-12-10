// The parts every style shares: the side walls, bands across the body of the building, wall joints,
// the lintel over a room, the ledge under it, the name plate, lamp glows, the ground strip and the
// season's tree. ctx is styles.context(); positions are cells.
import { div } from "gpui-kit";
import { SNOW, treeView } from "./scene.js";
import { rect, mix } from "./pixel.js";
import { LOBBY_H, GROUND_H } from "./styles.js";

// Joint lines (tiles, stone or brick courses) over an area, if the style has them.
export function texture(ctx, x, y, w, h) {
  if (ctx.key === "jeju") return basalt(ctx, x, y, w, h);
  // The tin house's corrugated iron: fine vertical ribs, on one grid across the whole building.
  if (ctx.key === "tinhouse") {
    const out = [];
    for (let rx = Math.ceil(x / 1.5) * 1.5 + 0.5; rx < x + w - 0.25; rx += 1.5) out.push(rect(ctx.u, rx, y, 0.5, h, ctx.p.wallLine));
    return out;
  }
  const n = ctx.style.texture;
  if (!n) return [];
  const out = [];
  for (let ty = y + n - 0.5; ty < y + h; ty += n) out.push(rect(ctx.u, x, ty, w, 0.5, ctx.p.wallLine));
  return out;
}

// Jeju's basalt: courses 3 cells tall of dark porous stones 3 to 6 cells wide, staggered, each with a
// lit top edge set a little high or low (so the courses look uneven), a dark crevice beside it and a pit.
function basalt(ctx, x, y, w, h) {
  const { u, p } = ctx, out = [];
  for (let r = 0, ty = y; ty < y + h - 1; r++, ty += 3) {
    out.push(rect(u, x, ty, w, 0.5, p.wallLine));
    for (let i = 0, sx = x - (sceneHash(r, Math.floor(x)) % 4); sx < x + w; i++) {
      const k = sceneHash(i + Math.floor(x), r);
      const sw = 3 + (k % 4), a = Math.max(x, sx), b = Math.min(x + w, sx + sw), dy = (k >> 3) % 2 ? 0.5 : 0;
      if (sx >= x) out.push(rect(u, sx, ty, 0.5, Math.min(3, y + h - ty), p.wallLine));
      if (b - a > 1.5) out.push(rect(u, a + 0.5, ty + 0.5 + dy, b - a - 1, 0.5, p.stoneHi));
      if ((k >> 5) % 2 && sx + 1.5 < x + w && sx + 1 >= x) out.push(rect(u, sx + 1 + ((k >> 6) % 2), ty + 1.5 + dy, 0.5, 0.5, p.stonePit));
      sx += sw;
    }
  }
  return out;
}

// The side walls from y to y + h: the left wall's bands at x 0, the right wall's at the far edge.
export function walls(ctx, y, h) {
  const { u, p, style } = ctx;
  const out = [];
  let x = 0;
  for (const [w, c] of style.walls.left) { out.push(rect(u, x, y, w, h, p[c])); x += w; }
  x = ctx.cells - ctx.WR;
  for (const [w, c] of style.walls.right) { out.push(rect(u, x, y, w, h, p[c])); x += w; }
  out.push(...texture(ctx, 0, y, ctx.WL, h), ...texture(ctx, ctx.cells - ctx.WR, y, ctx.WR, h));
  return out;
}

// A band across the body of the building (between the walls), from y to y + h.
export const band = (ctx, y, h, color) => rect(ctx.u, ctx.WL, y, ctx.IW, h, color);
// The wall's joints across the body.
export const bodyTexture = (ctx, y, h) => texture(ctx, ctx.WL, y, ctx.IW, h);
// Where the facade section starts (the wide wall that keeps the street front), in cells.
export const facadeX = (ctx) => (ctx.style.facade === "left" ? 0 : ctx.cells - ctx.WR);

// The lintel over a room (it holds the name plate) and its style's trim.
export function lintel(ctx, y) {
  const { p, key } = ctx, h = ctx.lintel;
  const out = [band(ctx, y, h, p.wall), ...bodyTexture(ctx, y, h)];
  if (key === "minka" || key === "hanok") out.push(band(ctx, y + h - 2, 2, p.wood), band(ctx, y, 1, p.wood));
  else if (key === "jeju") out.push(band(ctx, y + h - 1.5, 1.5, p.wood), band(ctx, y + h - 1.5, 0.5, p.woodLight));
  else if (key === "brownstone") out.push(band(ctx, y + h - 2, 2, p.stone), band(ctx, y + h - 0.5, 0.5, p.stoneDark));
  else if (key === "haussmann") out.push(band(ctx, y + h - 1.5, 1, p.stone), band(ctx, y + h - 0.5, 0.5, p.stoneDark));
  else if (key === "hotel") out.push(band(ctx, y + h - 1.5, 1.5, p.gold), band(ctx, y + h - 0.5, 0.5, p.goldDark));
  else if (key === "tonglau") out.push(band(ctx, y + h - 1.5, 1.5, p.trim), band(ctx, y + h - 0.5, 0.5, p.trimShade));
  else if (key === "burgher") out.push(band(ctx, y + h - 1.5, 1.5, p.stucco), band(ctx, y + h - 0.5, 0.5, p.stuccoShade));
  else out.push(band(ctx, y + h - 1, 1, p.wallLine));
  return out;
}

// The ledge under a room: its top edge (snow in winter) and its face.
export function ledge(ctx, y, h = 3) {
  const { p } = ctx;
  const snow = ctx.winter && ctx.key !== "tonglau"; // no snow in Hong Kong
  return [band(ctx, y, h, p.slab), band(ctx, y, 1, snow ? SNOW : p.slabTop), band(ctx, y + h - 0.5, 0.5, p.slabShadow)];
}

// The name plate: UI text on a small sign. on: the shown space's plate, lit in the style's color.
export function plate(ctx, { id, text, sub, on, tip, maxW }) {
  const { p } = ctx;
  return div().id(id).flex().flex_row().items_center().h(15).px(5).gap(4).max_w(maxW).overflow_hidden()
    .bg(on ? p.plateOn : p.plate).border(1).border_color(on ? p.plateOn : p.ink).rounded(2)
    .text_size(10.5).font_semibold().text_color(on ? p.plateOnInk : p.ink)
    .when(Boolean(tip), (el) => el.tooltip(tip))
    .child(div().flex_shrink_1().min_w(0).truncate().child(text))
    .when(Boolean(sub), (el) => el.child(div().flex_none().font_normal().opacity(0.7).child(sub)));
}

// A soft round glow (lamps after dark).
export const glow = (u, x, y, w, h, color, alpha) => rect(u, x, y, w, h, color).rounded(Math.min(w, h) * u / 2).opacity(alpha);

// The ground strip at y: paving with joints (gravel for the old house, a packed-earth yard for the
// hanok), white in winter.
export function ground(ctx, y) {
  const { u, p, cells } = ctx;
  if (ctx.winter && ctx.key !== "tonglau" && ctx.key !== "cycladic") return [rect(u, 0, y, cells, GROUND_H, SNOW), rect(u, 0, y + GROUND_H - 1, cells, 1, mix(SNOW, "#8aa0b8", 0.18))];
  const out = [rect(u, 0, y, cells, GROUND_H, p.ground), rect(u, 0, y, cells, 1, p.groundEdge)];
  if (ctx.key === "minka" || ctx.key === "hanok" || ctx.key === "jeju") {
    for (let gx = 1; gx < cells; gx += 5) out.push(rect(u, gx, y + 2 + (gx % 3), 1, 1, p.gravelDot));
    return out;
  }
  if (ctx.key === "cycladic") {
    // Santorini's lanes: gray flagstones outlined in whitewash, staggered course by course.
    out.push(rect(u, 0, y + 3, cells, 0.5, p.groundLine), rect(u, 0, y + 5.5, cells, 0.5, p.groundLine));
    for (let gx = 0; gx < cells; gx += 7) out.push(rect(u, gx, y + 1, 0.5, 2, p.groundLine), rect(u, gx + 3.5, y + 3.5, 0.5, 2, p.groundLine));
    return out;
  }
  if (ctx.key === "burgher") {
    // Prague cobbles: rows of small square setts, staggered, each with a lit top edge.
    for (let r = 0; r < 3; r++)
      for (let gx = (r % 2) * 1.5 - 1; gx < cells; gx += 3) {
        out.push(rect(u, gx + 0.25, y + 1 + r * 1.75, 2.5, 1.5, p.cobble), rect(u, gx + 0.5, y + 1 + r * 1.75, 2, 0.5, p.cobbleHi));
      }
    return out;
  }
  // Pavers: KR and JP small, the New York sidewalk in big slabs, London's flagstones staggered.
  const step = ctx.key === "brownstone" ? 10 : ctx.key === "terrace" ? 7 : ctx.key === "hotel" ? 8 : 6;
  const rows = ctx.key === "brownstone" ? 1 : 2;
  for (let r = 0; r < rows; r++)
    for (let gx = r * Math.round(step / 2); gx < cells; gx += step) out.push(rect(u, gx, y + 1 + r * 2, 0.5, rows === 1 ? 4 : 2, p.groundLine));
  if (rows === 2) out.push(rect(u, 0, y + 3, cells, 0.5, p.groundLine));
  out.push(rect(u, 0, y + 5, cells, 1, p.groundLine));
  return out;
}

// What lies under the town band's street strip, for the area a roof leaves open below the band (a
// hipped roof's corners): the street carried on downward, so the corners never show the sky color
// behind the building. These colors follow scene.js's street strip (its ground, and the fields town's
// lower paddies with their bunds); keep them in step if that changes. y, h: cells within the crown.
const SCENE_NIGHT = "#161c38";
const PADDIES = { spring: ["#9bd0c6", "#74bf63"], summer: ["#3f8e3b", "#5aa94b"], autumn: ["#d8a838", "#efc95c"], winter: [SNOW, "#d8d2c4"] };
function sceneHash(a, b = 0) {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}
export function underStreet(ctx, y, h) {
  const { u, time, winter, town } = ctx, night = time === "night";
  if (h <= 0) return [];
  const wc = Math.ceil(ctx.cells);
  const dim = (c, t) => (night ? mix(c, SCENE_NIGHT, t) : c);
  const ground = winter ? (night ? "#c3cde0" : SNOW) : (town?.ground?.[time] ?? (night ? "#3a4436" : "#8a9a6a"));
  const out = [rect(u, 0, y, wc, h, ground)];
  if (town?.street === "fields") {
    // The lower paddies go on: their base, a row every other cell, the bunds across.
    const [base, row] = (PADDIES[ctx.season] ?? PADDIES.summer).map((c) => dim(c, winter ? 0.3 : 0.45));
    const bund = winter ? (night ? "#b0bacd" : "#e1e8f0") : ground;
    out.push(rect(u, 0, y, wc, h, base));
    for (let ry = 0; ry < h; ry += 2) out.push(rect(u, 0, y + ry, wc, 1, row));
    for (let x = (sceneHash(5) % 9) + 4; x < wc; x += 20 + (sceneHash(x, 5) % 9)) out.push(rect(u, x, y, 1, h, bund));
  }
  if (time === "sunset") out.push(rect(u, 0, y, wc, h, "#ff8a3c1c"));
  return out;
}

// The season's tree standing on the ground line: its right edge at x (side "left" of the door) or its
// left edge at x (side "right").
export function tree(ctx, { side, x }) {
  const { u } = ctx, H = 60;
  const holder = side === "left"
    ? div().absolute().left(0).w(x * u).flex().flex_row().items_end().justify_end()
    : div().absolute().left(x * u).w(ctx.W - x * u).flex().flex_row().items_end().justify_start();
  return holder.top((LOBBY_H + 1 - H) * u).h(H * u).child(treeView(ctx.season, u, 2, ctx.time === "night" ? "night" : "day"));
}
