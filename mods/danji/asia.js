// The roofs and lobbies of the Korean apartment (kapt), the Japanese apartment and the old Japanese
// house (minka). Each crown returns { el, height, overlap }: overlap px of it stand in front of the
// town. Each lobby returns { back, front, tree } for building.lobby() to stack around the walls, and
// spots: where props.js's front-door things may stand, clear of the door and the tree.
import { div } from "gpui-kit";
import { SNOW, FIELD_ROOF } from "./scene.js";
import { rect, box, art, digits, digitsWidth } from "./pixel.js";
import { LOBBY_H } from "./styles.js";
import { walls, band, bodyTexture, glow } from "./shell.js";

const gearTime = (ctx) => (ctx.time === "night" ? "night" : "day");

// A flat roof: the machine room under a water tank and the TV antenna (art/kapt-roof-*.svg) on the
// parapet, and the building number "101" big on the crown (lit after dark).
export function crownKapt(ctx) {
  const { u, p } = ctx;
  const GEAR = 22, PARAPET = 3, FACE = 14, h = GEAR + PARAPET + FACE;
  const gx = Math.floor(ctx.cells) - 46 - 6;
  const label = "101", scale = 2;
  const nx = ctx.WL + Math.round((ctx.IW - digitsWidth(label, scale)) / 2);
  const el = div().relative().w(ctx.W).h(h * u).flex_none()
    .when(ctx.winter, (e) => e.child(rect(u, 0, GEAR - 1, ctx.cells, 1, SNOW)))
    .child(box(u, gx, 0, 46, GEAR).child(art(`art/kapt-roof-${gearTime(ctx)}.svg`).w(46 * u).h(GEAR * u)))
    .when(ctx.winter, (e) => e.child(box(u, gx, 0, 46, GEAR).child(art("art/kapt-roof-snow.svg").w(46 * u).h(GEAR * u))))
    .child(rect(u, 0, GEAR, ctx.cells, 1, p.coping))
    .child(rect(u, 0, GEAR + 1, ctx.cells, PARAPET - 1, p.wall))
    .child(band(ctx, GEAR + PARAPET, FACE, p.wall))
    .children(walls(ctx, GEAR + 1, h - GEAR - 1))
    .children(digits(u, nx, GEAR + PARAPET + 2, label, scale, p.number))
    .child(band(ctx, h - 1, 1, p.wallLine));
  return { el, height: h * u, overlap: GEAR * u };
}

// A parapet with a fence, the stair house with its blue water tank and an antenna (art/apartment-roof-*.svg).
export function crownApartment(ctx) {
  const { u, p } = ctx;
  const GEAR = 18, FENCE = 5, PARAPET = 4, FACE = 4, h = GEAR + PARAPET + FACE;
  // The whole roof stands under the street (nothing of it in front of the town band), on a deck of
  // its own: no car ever drives over the stair house, the fence or the roof.
  const out = [rect(u, 0, 0, ctx.cells, GEAR, p.slab), rect(u, 0, 0, ctx.cells, 1, p.slabShadow)];
  if (ctx.winter) out.push(rect(u, 0, GEAR - 1, ctx.cells, 1, SNOW));
  out.push(box(u, 6, 0, 36, GEAR).child(art(`art/apartment-roof-${gearTime(ctx)}.svg`).w(36 * u).h(GEAR * u)));
  if (ctx.winter) out.push(box(u, 6, 0, 36, GEAR).child(art("art/apartment-roof-snow.svg").w(36 * u).h(GEAR * u)));
  // The fence along the parapet, in front of the stair house.
  out.push(rect(u, 0, GEAR - FENCE, ctx.cells, 1, p.frame));
  for (let x = 1; x < ctx.cells - 1; x += 6) out.push(rect(u, x, GEAR - FENCE, 1, FENCE, p.frame));
  out.push(rect(u, 0, GEAR, ctx.cells, 1, p.coping), rect(u, 0, GEAR + 1, ctx.cells, PARAPET - 1, p.wall));
  out.push(band(ctx, GEAR + PARAPET, FACE, p.wall), ...bodyTexture(ctx, GEAR + PARAPET, FACE));
  out.push(...walls(ctx, GEAR + 1, h - GEAR - 1), band(ctx, h - 1, 1, p.wallLine));
  return { el: div().relative().w(ctx.W).h(h * u).flex_none().children(out), height: h * u, overlap: 0 };
}

// A hipped tile roof seen from its long side: a ridge with raised ends, tile courses widening down to
// the eaves, and the plastered face under them.
export function crownMinka(ctx) {
  const { u, p } = ctx;
  const TOP = 5, ROWS = 16, EAVE = TOP + ROWS, FACE = 5, h = EAVE + 1 + FACE;
  const cells = ctx.cells, n = Math.floor(cells);
  const slope = 0.9;
  const inset = (y) => Math.round((EAVE - 1 - y) * slope); // cells in from each side at tile row y
  const out = [];
  for (let y = TOP; y < EAVE; y++) {
    const l = inset(y);
    out.push(rect(u, l, y, cells - 2 * l, 1, (y - TOP) % 3 === 2 ? p.tileLine : p.tile));
  }
  // The rounded tiles' seams run down the slope.
  for (let x = 3; x < n - 3; x += 4) {
    const far = Math.min(x, n - 1 - x);
    let y0 = TOP;
    while (y0 < EAVE && inset(y0) > far) y0++;
    if (y0 < EAVE - 1) out.push(rect(u, x, y0, 1, EAVE - y0, p.tileDark).opacity(0.55));
  }
  // The ridge and its end tiles.
  const r0 = inset(TOP) + 1;
  out.push(rect(u, r0, 2, cells - 2 * r0, 3, p.ridge), rect(u, r0, 2, cells - 2 * r0, 1, p.ridgeTop));
  out.push(rect(u, r0 - 2, 0, 4, 5, p.ridge), rect(u, cells - r0 - 2, 0, 4, 5, p.ridge));
  out.push(rect(u, r0 - 1, 1, 2, 1, p.ridgeTop), rect(u, cells - r0 - 1, 1, 2, 1, p.ridgeTop));
  // The eave's edge, its shadow, the plastered face with its beams.
  out.push(rect(u, 0, EAVE, cells, 1, p.tileDark));
  out.push(band(ctx, EAVE + 1, FACE, p.wall), band(ctx, EAVE + 1, 1, p.slabShadow), band(ctx, h - 2, 2, p.wood));
  out.push(...walls(ctx, EAVE + 1, FACE));
  if (ctx.winter) {
    // A blanket on the upper courses with a ragged lower edge, the ridge's top and the eave's lip.
    out.push(rect(u, r0, 1, cells - 2 * r0, 1, SNOW), rect(u, r0 - 2, 0, 4, 1, SNOW), rect(u, cells - r0 - 2, 0, 4, 1, SNOW));
    for (let y = TOP; y < TOP + 3; y++) out.push(rect(u, inset(y), y, cells - 2 * inset(y), 1, SNOW));
    for (let x = inset(TOP + 3); x < n - inset(TOP + 3); x += 3) {
      const d = (x * 7) % 5 === 0 ? 2 : (x * 3) % 4 === 0 ? 1 : 0;
      if (d) out.push(rect(u, x, TOP + 3, 2, d, SNOW));
    }
    out.push(rect(u, 0, EAVE - 1, cells, 1, SNOW).opacity(0.85));
  }
  return { el: div().relative().w(ctx.W).h(h * u).flex_none().children(out), height: h * u, overlap: FIELD_ROOF * u };
}

// Glass doors under a canopy on two slim posts, lobby windows either side, wall lamps, a granite base.
// The doors open onto a raised concrete landing, reached by a long ramp with a steel handrail on the
// left that turns back once, and a short flight of steps on the right.
export function lobbyKapt(ctx) {
  const { u, p } = ctx, night = ctx.time === "night";
  const x0 = ctx.WL, IW = ctx.IW, cx = x0 + Math.round(IW / 2);
  const back = [band(ctx, 0, LOBBY_H, p.wall), band(ctx, 30, 4, p.granite)];
  for (let gx = x0 + 4; gx < x0 + IW; gx += 8) back.push(rect(u, gx, 30, 1, 4, p.graniteLine));
  const win = (x, w) => {
    const out = [rect(u, x, 12, w, 16, p.frame), rect(u, x + 1, 13, w - 2, 14, night ? p.doorGlass : p.glass)];
    for (let mx = x + 10; mx < x + w - 2; mx += 10) out.push(rect(u, mx, 13, 1, 14, p.frame));
    if (night) out.push(rect(u, x + 3, 21, 4, 6, p.plant), rect(u, x + 2, 19, 6, 3, p.plant).rounded(u));
    else out.push(rect(u, x + 2, 14, 2, 5, p.doorShine));
    return out;
  };
  const lw = cx - 21 - (x0 + 5), rw = x0 + IW - 5 - (cx + 21);
  if (lw >= 8) back.push(...win(x0 + 5, lw));
  if (rw >= 8) back.push(...win(cx + 21, rw));
  back.push(rect(u, cx - 13, 9, 26, 25, p.door));
  back.push(rect(u, cx - 12, 10, 11, 24, p.doorGlass), rect(u, cx + 1, 10, 11, 24, p.doorGlass));
  back.push(rect(u, cx - 11, 11, 2, 7, p.doorShine), rect(u, cx + 2, 11, 2, 7, p.doorShine));
  back.push(rect(u, cx - 3, 19, 1, 6, p.handle), rect(u, cx + 2, 19, 1, 6, p.handle));
  for (const lx of [cx - 16, cx + 14]) {
    if (night) back.push(glow(u, lx - 3, 10, 8, 9, p.lamp, 0.35));
    back.push(rect(u, lx, 13, 2, 3, p.lamp));
  }
  // The landing stands 3 cells over the ground strip's top (LOBBY_H); its concrete runs on down to
  // the line things stand on (GL). Seen a little from above, every slab shows its top as a strip D
  // cells tall per depth band: the landing and the ramp's turn are two bands deep. Heights are
  // snapped to whole pixels.
  const GL = LOBBY_H + 1, LAND = LOBBY_H - 3, RAIL = 7, D = 1.5;
  const snap = (y) => Math.round(y * u) / u;
  const right = Math.floor(ctx.cells) - 1;
  const front = [rect(u, cx - 18, 5, 36, 1, p.canopy), rect(u, cx - 18, 6, 36, 2, p.canopyEdge),
    rect(u, cx - 17, 8, 34, 1, night ? p.lamp : p.canopyUnder),
    rect(u, cx - 17, 9, 1, LAND - 9, p.frame), rect(u, cx + 16, 9, 1, LAND - 9, p.frame)];
  if (night) front.push(glow(u, cx - 14, 8, 28, 6, p.lamp, 0.25));
  if (ctx.winter) front.push(rect(u, cx - 18, 4, 36, 1, SNOW));
  const snow = [];
  // A slab from x = a to b whose front edge is at top(x), with its top face `deep` cells over the
  // edge, a light lip along the edge and the given front face down to the ground.
  // Columns at the same height are drawn as one piece, so a flat slab has no seams.
  const slab = (a, b, top, deep, face) => {
    for (let x = a; x < b;) {
      const y = snap(top(x + 0.5));
      let w = 1;
      while (x + w < b && snap(top(x + w + 0.5)) === y) w++;
      const t = snap(y - deep);
      front.push(rect(u, x, t, w, y - t, p.concreteDeck), rect(u, x, y, w, GL - y, face), rect(u, x, y, w, 0.5, p.concreteTop));
      snow.push(rect(u, x, t - 0.5, w, y - t + 0.5, SNOW));
      x += w;
    }
  };
  // A stainless handrail RAIL cells over the line base(x) from x = a to b, on posts at the given cells.
  const rail = (a, b, base, posts) => {
    for (let x = a; x < b;) {
      const y = snap(base(x + 0.5) - RAIL);
      let w = 1;
      while (x + w < b && snap(base(x + w + 0.5) - RAIL) === y) w++;
      front.push(rect(u, x, y, w, 1, p.steel), rect(u, x, y + 1, w, 0.5, p.steelShade));
      snow.push(rect(u, x, y - 0.5, w, 0.5, SNOW));
      x += w;
    }
    for (const px of posts) {
      const foot = snap(base(px + 0.5)), y = snap(base(px + 0.5) - RAIL);
      front.push(rect(u, px, y + 1, 1, foot - y - 1, p.steelShade));
    }
  };
  const flat = (y) => () => y;
  const slope = (a, b, yA, yB) => (x) => yA + ((yB - yA) * Math.min(Math.max(x - a, 0), b - a)) / (b - a);
  // The landing before the doors, two bands deep, its front face with a shadow line.
  const la = cx - 17, lb = Math.min(cx + 17, right);
  slab(la, lb, flat(LAND), 2 * D, p.concrete);
  front.push(rect(u, la, LAND + 1, lb - la, 0.5, p.concreteLine));
  // Three steps down on the right, each 2 cells wide.
  for (let i = 0; i < 3; i++) {
    const sx = cx + 17 + i * 2;
    if (sx + 2 > right) break;
    slab(sx, sx + 2, flat(LAND + (i + 1) * 0.8), 2 * D, p.concrete);
  }
  // The ramp on the left climbs to the landing in a switchback: the lower run in front rises from
  // the ground by the landing out to a turning landing at the far left, and the upper run behind it
  // (one band further back, its face in shade) rises back to the landing. A narrow block gets one
  // straight run instead, shorter and steeper, and none at all when there is no room for it.
  const re = la, rs = Math.max(cx - 37, 2), L = re - rs, TURN = 4;
  let treeX = cx - 19;
  if (L >= 16) {
    const mid = LOBBY_H - 1.5, t = rs + TURN;
    const lower = slope(t, re, mid, LOBBY_H), upper = slope(t, re, mid, LAND);
    const behind = (x) => upper(x) - D; // the upper run's front edge, one band back
    slab(rs, re, behind, D, p.concreteShade);
    // The upper run's rail along its back edge, on along the back of the landing to the door.
    rail(rs, re, (x) => behind(x) - D, [t + 2, t + Math.round((re - t) / 2), re - 1]);
    rail(re, cx - 14, flat(LAND - 2 * D), [cx - 15]);
    slab(rs, re, lower, D, p.concrete);
    front.push(rect(u, rs, snap(mid), 0.5, GL - snap(mid), p.concreteLine));
    // The lower run's rail along its front edge, and the rail around the turn joining the two.
    rail(rs, re - 1, lower, [rs, t + 4, t + Math.round((re - t) / 2) + 3, re - 2]);
    front.push(rect(u, rs, snap(mid - 2 * D - RAIL), 1, 2 * D + 1, p.steel));
    snow.push(rect(u, rs, snap(mid - 2 * D - RAIL) - 0.5, 1, 0.5, SNOW));
    treeX = rs - 2;
  } else if (L >= 8) {
    const straight = slope(rs, re, LOBBY_H, LAND);
    slab(rs, re, straight, 2 * D, p.concrete);
    rail(rs + 1, re, straight, [rs + 1, rs + Math.round(L / 2), re - 1]);
    rail(re, cx - 14, flat(LAND), [cx - 15]);
    treeX = rs - 2;
  }
  if (ctx.winter) front.push(...snow);
  // The recycling station stands right of the steps, in front of the lobby window.
  return { back, front, tree: treeX >= 6 ? { side: "left", x: treeX } : null, spots: { recycling: { x: cx + 24, dir: 1 } } };
}

// A foyer with a wall of mailboxes and an auto door under a small eave, on a brick base.
export function lobbyApartment(ctx) {
  const { u, p } = ctx, night = ctx.time === "night";
  const x0 = ctx.WL, IW = ctx.IW, cx = x0 + Math.round(IW / 2);
  const back = [band(ctx, 0, LOBBY_H, p.wall), ...bodyTexture(ctx, 0, 30), band(ctx, 30, 4, p.brick)];
  for (let gx = x0 + 2; gx < x0 + IW; gx += 5) back.push(rect(u, gx, 30 + (gx % 2), 1, 2, p.brickLine));
  back.push(band(ctx, 32, 1, p.brickLine));
  back.push(rect(u, cx - 21, 8, 42, 26, p.frame), rect(u, cx - 20, 9, 40, 25, p.foyer));
  const mx = cx - 18, my = 12;
  back.push(rect(u, mx, my, 14, 16, p.mailboxLine), rect(u, mx, my + 16, 14, 6, p.metal));
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 3; c++) {
      const bx = mx + c * 5, by = my + r * 4;
      back.push(rect(u, bx, by, 4, 3, p.mailbox), rect(u, bx + 1, by + 1, 2, 1, p.mailboxLine));
    }
  back.push(rect(u, cx, 10, 19, 24, p.metal));
  back.push(rect(u, cx + 1, 11, 8, 23, p.autoGlass), rect(u, cx + 10, 11, 8, 23, p.autoGlass));
  back.push(rect(u, cx + 1, 21, 17, 1, p.autoBand), rect(u, cx + 7, 8, 5, 2, p.sensor));
  if (!night) back.push(rect(u, cx + 2, 12, 2, 6, "#d3ebf2"), rect(u, cx + 11, 12, 2, 6, "#d3ebf2"));
  const front = [rect(u, cx - 23, 5, 46, 2, p.eave), rect(u, cx - 23, 7, 46, 1, p.eaveEdge), rect(u, cx - 1, 8, 3, 1, p.lamp)];
  if (night) front.push(glow(u, cx - 10, 7, 21, 8, p.lamp, 0.3));
  if (ctx.winter) front.push(rect(u, cx - 23, 4, 46, 1, SNOW));
  // Vending machines in a row left of the foyer; bikes past the tree, clear of its crown and its
  // winter mound.
  return { back, front, tree: { side: "right", x: cx + 24 },
    spots: { machines: { x: cx - 24, dir: -1 }, bikes: { x: cx + 46, dir: 1 } } };
}

// A sliding door with a plain noren under a small tiled eave, lattice windows, the stone lantern.
export function lobbyMinka(ctx) {
  const { u, p } = ctx;
  const x0 = ctx.WL, IW = ctx.IW, cx = x0 + Math.round(IW / 2);
  const back = [band(ctx, 0, LOBBY_H, p.wall), band(ctx, 0, 2, p.wood), band(ctx, 27, 7, p.koshi)];
  for (let gx = x0 + 2; gx < x0 + IW; gx += 3) back.push(rect(u, gx, 28, 1, 6, p.wood));
  const koshi = (x, w) => {
    const out = [rect(u, x - 1, 9, w + 2, 17, p.wood), rect(u, x, 10, w, 15, p.koshiBack)];
    for (let bx = x + 1; bx < x + w; bx += 2) out.push(rect(u, bx, 10, 1, 15, p.koshi));
    out.push(rect(u, x, 17, w, 1, p.koshi));
    return out;
  };
  const lw = cx - 18 - (x0 + 5), rw = x0 + IW - 6 - (cx + 26);
  if (lw >= 6) back.push(...koshi(x0 + 5, lw));
  if (rw >= 6) back.push(...koshi(cx + 26, rw));
  back.push(rect(u, cx - 12, 8, 24, 26, p.doorWood));
  for (const dx of [cx - 11, cx + 1]) {
    back.push(rect(u, dx, 9, 10, 17, p.doorPaper), rect(u, dx, 27, 10, 7, p.woodLight));
    for (let ly = 12; ly < 26; ly += 3) back.push(rect(u, dx, ly, 10, 1, p.doorWood));
    back.push(rect(u, dx + 5, 9, 1, 17, p.doorWood));
  }
  const front = [rect(u, cx - 16, 4, 32, 1, p.tileDark), rect(u, cx - 16, 5, 32, 2, p.tile), rect(u, cx - 16, 7, 32, 1, p.tileDark),
    rect(u, cx - 13, 8, 26, 1, p.wood)];
  for (const nx of [cx - 12, cx - 4, cx + 4]) front.push(rect(u, nx, 9, 8, 10, p.noren), rect(u, nx, 18, 8, 1, p.norenHem));
  const lt = ctx.time === "night" ? "night" : "day";
  front.push(box(u, cx + 15, LOBBY_H - 15, 10, 16).child(art(`art/lantern-${lt}.svg`).w(10 * u).h(16 * u)));
  if (ctx.winter) {
    front.push(rect(u, cx - 16, 3, 32, 1, SNOW));
    front.push(box(u, cx + 15, LOBBY_H - 15, 10, 16).child(art("art/lantern-snow.svg").w(10 * u).h(16 * u)));
  } else {
    front.push(rect(u, cx - 4, LOBBY_H + 2, 8, 2, p.stone).rounded(u), rect(u, cx - 3, LOBBY_H + 2, 6, 1, p.stoneTop).rounded(u / 2));
  }
  return { back, front, tree: { side: "left", x: cx - 18 } };
}
