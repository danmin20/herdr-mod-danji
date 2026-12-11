// The rooms: a cutaway of each floor with the style's wallpaper and floor, a window on the back wall
// showing the sky, and one furniture slot per agent: a desk with a monitor and a chair for agents at
// work (working, blocked, done), a bed for idle ones. The residents are residents.js's sprites; rows
// from SHOULDER down hide behind the desk or under the quilt. Motion is native (`loop`) only.
import { div } from "gpui-kit";
import { RESIDENT_W, RESIDENT_H, SHOULDER, KIND_OF, VARIANTS, spriteFile } from "./residents.js";
import { rect, shape, flat, box, art, mix, hash } from "./pixel.js";
import { ROW_H } from "./styles.js";

export const SLOT_W = 26, SLOT_GAP = 2;

export const STATUS_TEXT = { blocked: "Needs you", done: "Done", working: "Working", idle: "Idle" };

// Furniture colors (the same in every style), warmed at night like the rooms.
const FURNITURE = {
  desk: "#b98a5e", deskTop: "#d6aa7a", deskDark: "#8f6642", chair: "#4f5d70", chairTop: "#6a7b91", chairDark: "#353c47",
  monitor: "#2b2f36", stand: "#4a4f58", screenOff: "#3a4352", mug: "#f4f1ea", coffee: "#7a4b2a",
  bedWood: "#a06a43", bedLight: "#b9825a", bedDark: "#8a5a3a", bedFoot: "#6b4a2e",
  pillow: "#ffffff", pillowShade: "#e3ddd0", pillowCorner: "#ece7dc", under: "#f4f1e6", sheet: "#fbf7ee", sheetShade: "#e9e2d2",
};
const QUILTS = ["#8fb7e0", "#f2a7b3", "#9fd1a4", "#f3cf7a"];
const SCREEN = { working: "#7cc7f0", blocked: "#ff6b6b", done: "#8be0a4" };
const CONFETTI = ["#ff6b6b", "#ffd166", "#4ecdc4", "#a78bfa", "#7bd389"];
const NIGHT_FURNITURE = Object.fromEntries(Object.entries(FURNITURE).map(([k, c]) => [k, mix(c, "#ffc777", 0.14)]));
const furniture = (time) => (time === "night" ? NIGHT_FURNITURE : FURNITURE);

// What a resident is: its kind and look from the contract, its label for tooltips.
export function residentOf(a) {
  const kind = KIND_OF[a.program?.key] ?? KIND_OF[a.app] ?? "other";
  const variant = VARIANTS[hash(a.address) % VARIANTS.length];
  const label = a.pane_name || a.title || a.program?.name || "Agent";
  return { kind, variant, label };
}

// How many slots fit side by side in a room IW cells wide (pad: the style's room padding).
export const perRow = (IW, pad) => Math.max(1, Math.floor((IW - 2 * pad + SLOT_GAP) / (SLOT_W + SLOT_GAP)));
export const roomRows = (count, IW, pad) => Math.max(1, Math.ceil(count / perRow(IW, pad)));

// The room: ctx from building.context(); agents: this space's agents (maybe none); quiet: an empty
// floor (a made bed, nobody home); id: a prefix for element ids; onAgent(a): a resident's click;
// onAgentRight(a): its right-click.
export function room(ctx, { agents, quiet, id, onAgent, onAgentRight, laundry }) {
  const { u, p, time } = ctx;
  const IW = Math.floor(ctx.IW), pad = ctx.pad;
  const rows = quiet ? 1 : roomRows(agents.length, IW, pad);
  const H = rows * ROW_H;
  const f = furniture(time);
  const night = time === "night";
  const awake = agents.some((a) => a.status !== "idle");
  const dark = night && !awake;

  const back = [rect(u, 0, 0, ctx.IW, H, p.paper), rect(u, 0, 0, ctx.IW, 1, p.ceiling)];
  if (ctx.key === "kapt") back.push(rect(u, 0, 2, ctx.IW, 0.5, p.paperLine));
  if (ctx.key === "apartment") back.push(rect(u, 0, 3, ctx.IW, 1, p.paperLine));
  if (ctx.key === "minka") back.push(rect(u, 0, 5, ctx.IW, 2, p.beam));
  if (ctx.key === "hanok") back.push(rect(u, 0, 1, ctx.IW, 1.5, p.beam), rect(u, 0, 2.5, ctx.IW, 0.5, p.paperLine)); // a wooden beam
  if (ctx.key === "ryokan") {
    // A dark beam under the ceiling; a hanging scroll (a mountain in ink) between the light and the window.
    back.push(rect(u, 0, 1, ctx.IW, 1.5, p.beam));
    const sx = Math.round(ctx.IW / 2) + 8;
    if (sx + 8 < IW - pad - 19) {
      back.push(rect(u, sx - 0.5, 3, 7, 0.75, p.beam), rect(u, sx, 3.75, 6, 11, p.scrollMount), rect(u, sx + 1, 4.5, 4, 9, p.scroll),
        rect(u, sx + 1.5, 9, 1, 1, p.scrollInk), rect(u, sx + 2.5, 8, 1, 1, p.scrollInk), rect(u, sx + 3.5, 9.5, 1, 1, p.scrollInk),
        shape(u, sx + 1, 10.5, 4, 0.5, p.scrollInk).opacity(0.5), rect(u, sx - 0.5, 14.75, 7, 0.75, p.beam));
    }
  }
  if (ctx.key === "terrace") {
    // Soft striped paper under a white picture rail.
    for (let x = 2; x < ctx.IW; x += 4) back.push(rect(u, x, 1, 1.5, H - 1, p.paperLine));
    back.push(rect(u, 0, 3, ctx.IW, 1, p.rail));
  }
  if (ctx.key === "hotel") back.push(rect(u, 0, 3, ctx.IW, 1, p.rail)); // a gold picture rail
  if (ctx.key === "tonglau") for (let r = 0; r < rows; r++) back.push(rect(u, 0, r * ROW_H + 18, ctx.IW, 0.5, p.paperLine)); // a dado line
  if (ctx.key === "haussmann") {
    // A ceiling cornice and moulded wall panels (boiseries) on every row.
    back.push(rect(u, 0, 1, ctx.IW, 1, p.moulding), rect(u, 0, 2, ctx.IW, 0.5, p.paperLine));
    for (let r = 0; r < rows; r++) {
      for (let x = 2; x + 10 < ctx.IW; x += 13) {
        const y = r * ROW_H + (r ? 3 : 5), ph = ROW_H - (r ? 9 : 11);
        back.push(rect(u, x, y, 10, 0.5, p.paperLine), rect(u, x, y + ph - 0.5, 10, 0.5, p.moulding),
          rect(u, x, y, 0.5, ph, p.paperLine), rect(u, x + 9.5, y, 0.5, ph, p.moulding));
      }
    }
  }
  if (ctx.key === "cycladic") {
    // A whitewashed vault: the ceiling curves down at both ends; an arched niche beside the window.
    back.push(rect(u, 0, 0, ctx.IW, 6, p.vault), shape(u, 0, 1, ctx.IW, H + 8, p.paper).rounded(6 * u));
    const nx = IW - pad - 26;
    if (nx > pad + 4) back.push(shape(u, nx, 6, 5, 8, p.paperLine).rounded(2.5 * u), rect(u, nx, 9, 5, 5, p.paperLine), rect(u, nx - 0.5, 14, 6, 0.5, p.vault));
  }
  if (ctx.key === "brownstone") {
    // Wood paneling up to a chair rail under the muted green paper, on every row.
    for (let r = 0; r < rows; r++) {
      const y = r * ROW_H + 15;
      back.push(rect(u, 0, y, ctx.IW, ROW_H - 18, p.panel), rect(u, 0, y, ctx.IW, 1, p.panelTop));
      for (let x = 3; x < ctx.IW; x += 7) back.push(shape(u, x, y + 2, 5, ROW_H - 22, p.panelLine).opacity(0.45));
    }
  }
  if (ctx.key === "burgher") {
    // A painted beamed ceiling over a stencilled frieze; the green tiled stove in the left corner.
    back.push(rect(u, 0, 0, ctx.IW, 2, p.ceiling));
    for (let x = 1; x < ctx.IW; x += 6) back.push(rect(u, x, 0, 2.5, 2.5, p.beam), rect(u, x + 0.5, 0.5, 1.5, 0.5, p.paint));
    back.push(rect(u, 0, 3.5, ctx.IW, 0.5, p.paperLine));
    for (let x = 2; x < ctx.IW; x += 4) back.push(shape(u, x, 4.5, 1, 1, x % 8 === 2 ? p.paint : p.paint2).opacity(0.55));
    const sy = ROW_H - 3;
    back.push(rect(u, 1, sy - 19, 7, 1, p.stoveTop), rect(u, 1.5, sy - 18, 6, 15, p.stove), rect(u, 1, sy - 3, 7, 1.5, p.stoveTop),
      rect(u, 2, sy - 1.5, 1, 1.5, p.beam), rect(u, 6, sy - 1.5, 1, 1.5, p.beam), rect(u, 2, sy - 20, 5, 1, p.stoveTop));
    for (let ty = sy - 15; ty < sy - 3; ty += 3) back.push(rect(u, 1.5, ty, 6, 0.5, p.stoveLine));
    for (const tx of [3.5, 5.5]) back.push(rect(u, tx, sy - 18, 0.5, 15, p.stoveLine));
    back.push(shape(u, 2, sy - 17.5, 1, 13, p.stoveHi).opacity(0.7), rect(u, 3.5, sy - 9, 2, 2, p.stoveLine));
  }
  back.push(...windowOnWall(ctx, IW - pad - 17, 4));
  if (ctx.key === "tinhouse") {
    // A candle on the sill, lit (and glowing after dark).
    const cx = IW - pad - 17 + 2.5;
    if (night) back.push(shape(u, cx - 2.5, 10.5, 6, 6, "#ffd27a").rounded(3 * u).opacity(0.3));
    back.push(rect(u, cx, 13.5, 1.25, 2.5, "#fbf7ee"), rect(u, cx + 0.375, 12.5, 0.5, 1, "#ffb347"), rect(u, cx - 0.5, 15.5, 2.25, 0.5, "#c9c2b4"));
  }
  // The ceiling light (lit at night in rooms where someone is up).
  const lx = Math.round(ctx.IW / 2) - 4;
  if (night && !dark) back.push(shape(u, lx - 10, 0, 28, 12, "#ffd27a").rounded(6 * u).opacity(0.22));
  back.push(rect(u, lx, 1, 8, 1, p.lampShade));
  for (let r = 0; r < rows; r++) back.push(...floorStrip(ctx, r * ROW_H + ROW_H - 3));

  const things = [], effects = [];
  const n = perRow(IW, pad);
  if (quiet) {
    things.push(...bed(u, pad, 0, f, QUILTS[hash(id) % QUILTS.length]));
  } else {
    agents.forEach((a, i) => {
      const sx = pad + (i % n) * (SLOT_W + SLOT_GAP), sy = Math.floor(i / n) * ROW_H;
      const r = residentOf(a);
      const who = resident(ctx, a, r, `${id}-${i}`, onAgent, onAgentRight);
      if (a.status === "idle") {
        things.push(...bed(u, sx, sy, f, QUILTS[hash(a.address) % QUILTS.length], who));
        effects.push(...snore(u, sx, sy, `${id}-${i}`));
      } else {
        things.push(...desk(u, sx, sy, f, a.status, who));
        if (a.status === "blocked") effects.push(bubble(u, sx, sy));
        if (a.status === "done") effects.push(...confetti(u, sx, sy));
      }
    });
  }

  const front = frontOf(ctx, H, laundry && !night && !quiet);
  const shade = dark ? [shape(u, 0, 0, ctx.IW, H, "#0a0f22").opacity(0.58),
    shape(u, 3, H - 8, 6, 6, "#ffcf7a").rounded(3 * u).opacity(0.28), shape(u, 5, H - 6, 2, 2, "#ffd98a").rounded(u)] : [];
  return div().relative().w(ctx.IW * u).h(H * u)
    .children(flat([...back, ...things, ...shade, ...front, ...effects]));
}

export const roomCells = (ctx, count, quiet) => (quiet ? 1 : roomRows(count, Math.floor(ctx.IW), ctx.pad)) * ROW_H;

// The floor along the bottom of a row: its front edge, boards (tatami in the old house, oiled
// jangpan paper over the ondol in the hanok, browned by the fire at one end), baseboard.
function floorStrip(ctx, y) {
  const { u, p } = ctx;
  const out = [rect(u, 0, y - 1, ctx.IW, 1, p.base), rect(u, 0, y, ctx.IW, 3, p.floor), rect(u, 0, y, ctx.IW, 1, p.floorTop)];
  if (ctx.key === "minka" || ctx.key === "ryokan") {
    for (let x = 14; x < ctx.IW; x += 18) out.push(rect(u, x, y, 1, 3, p.tatamiEdge));
  } else if (ctx.key === "hanok") {
    out.push(rect(u, 0, y, 7, 3, mix(p.floor, "#8a5520", 0.22)));
    for (let x = 7; x < ctx.IW; x += 7) out.push(rect(u, x, y, 0.5, 3, p.floorLine));
    out.push(shape(u, 0, y + 1.5, ctx.IW, 0.5, p.floorLine).opacity(0.6));
  } else if (ctx.key === "tonglau") {
    // Small mint-and-cream tiles in a checker.
    for (let x = 0; x < ctx.IW; x += 2) out.push(rect(u, x, y + ((x / 2) % 2 ? 1.5 : 0), 2, 1.5, p.tileB));
    out.push(rect(u, 0, y, ctx.IW, 0.5, p.floorTop));
  } else if (ctx.key === "haussmann") {
    // Herringbone parquet: short blocks in two tones, staggered row over row.
    for (let x = 0; x < ctx.IW; x += 2) {
      const k = Math.round(x / 2) % 2;
      out.push(rect(u, x, y + 1, 2, 1, k ? p.floorAlt : p.floor), rect(u, x + 1, y + 2, 2, 1, k ? p.floor : p.floorAlt),
        shape(u, x, y + 1, 0.5, 1, p.floorLine).opacity(0.6));
    }
  } else if (ctx.key === "cycladic") {
    // Blue and white tiles, checkered.
    for (let x = 0, i = 0; x < ctx.IW; x += 2, i++) out.push(rect(u, x, y + 1 + (i % 2), 2, 1, i % 4 < 2 ? p.tile : p.tileLight));
  } else if (ctx.key === "hotel") {
    // Casino carpet: gold dots in a diamond lattice.
    for (let x = 1; x < ctx.IW; x += 4) out.push(rect(u, x, y + 1, 0.5, 0.5, p.carpetDot), rect(u, x + 2, y + 2, 0.5, 0.5, p.carpetDot));
  } else {
    for (let x = 5; x < ctx.IW; x += 9) out.push(rect(u, x + ((y / ROW_H) % 2) * 4, y + 1, 0.5, 2, p.floorLine));
  }
  return out;
}

// The window on the back wall, 17 x 12 cells at (x, y), with the town's sky in it (in the hanok, a
// closed hanji lattice window instead; Jeju's choga keeps the plain window onto the sky). While it
// snows in the town (scene.js snowingIn), its snow sky with flakes going by.
function windowOnWall(ctx, x, y) {
  const { u, p, time } = ctx;
  if (ctx.key === "hanok" && ctx.town?.key !== "jeju") {
    const out = [rect(u, x, y, 17, 12, p.winFrame), rect(u, x + 1, y + 1, 15, 10, p.hanjiIn)];
    for (let bx = x + 2.5; bx < x + 16; bx += 2) out.push(rect(u, bx, y + 1, 0.5, 10, p.latticeIn));
    for (const by of [y + 2, y + 3, y + 5.5, y + 6.5, y + 9, y + 10]) out.push(rect(u, x + 1, by - 0.25, 15, 0.5, p.latticeIn));
    out.push(rect(u, x + 8, y + 1, 1, 10, p.winFrame), rect(u, x - 1, y + 12, 19, 1, p.sill));
    return out;
  }
  const snowy = ctx.winter && ctx.town?.snow === true;
  const sky = (snowy && ctx.town?.snowSky?.[time]) || ctx.town?.sky?.[time] || ctx.town?.sky?.day || ["#8cc4ec", "#d4ecfa"];
  const [top, bottom] = sky;
  if (ctx.key === "ryokan") {
    // Snow-viewing shoji: paper panes over a strip of glass at the bottom, the view (and any snow) under them.
    const out = [rect(u, x, y, 17, 12, p.winFrame), rect(u, x + 1, y + 7, 15, 4, mix(top, bottom, 0.6)), rect(u, x + 1, y + 1, 15, 6, p.shojiIn)];
    for (let bx = x + 3; bx < x + 16; bx += 2.5) out.push(rect(u, bx, y + 1, 0.5, 6, p.latticeIn));
    out.push(rect(u, x + 1, y + 3.75, 15, 0.5, p.latticeIn), rect(u, x + 1, y + 6.5, 15, 0.75, p.winFrame), rect(u, x + 8, y + 7, 1, 4, p.winFrame));
    if (snowy) for (const [fx, fy] of [[3, 8], [6, 9.5], [11, 8.5], [14, 10]]) out.push(shape(u, x + fx, y + fy, 1, 1, "#ffffff").opacity(0.85));
    if (ctx.winter) out.push(shape(u, x + 1, y + 10, 15, 1, "#ffffff").opacity(0.75));
    out.push(rect(u, x - 1, y + 12, 19, 1, p.sill));
    return out;
  }
  const frame = ctx.key === "minka" ? p.beam : p.winFrame ?? "#ffffff";
  const out = [rect(u, x, y, 17, 12, ctx.key === "minka" ? p.beam : p.winFrame ?? mix(p.paperLine, "#7f8a96", 0.4)),
    rect(u, x + 1, y + 1, 15, 3, top), rect(u, x + 1, y + 4, 15, 4, mix(top, bottom, 0.5)), rect(u, x + 1, y + 8, 15, 3, bottom)];
  if (snowy) {
    for (const [fx, fy] of [[3, 2], [7, 4], [12, 2], [5, 7], [10, 6], [14, 8], [2, 9], [8, 9]]) out.push(shape(u, x + fx, y + fy, 1, 1, "#ffffff").opacity(0.85));
  } else if (time === "night") out.push(rect(u, x + 4, y + 2, 1, 1, "#f4f1d0"), rect(u, x + 12, y + 3, 1, 1, "#dfe6ff"), rect(u, x + 9, y + 6, 1, 1, "#f4f1d0"));
  else out.push(shape(u, x + 3, y + 6, 5, 1, "#ffffff").opacity(0.75), shape(u, x + 4, y + 5, 2, 1, "#ffffff").opacity(0.75));
  if (ctx.key === "minka") {
    for (const gx of [x + 6, x + 11]) out.push(rect(u, gx, y + 1, 1, 10, frame));
    out.push(rect(u, x + 1, y + 6, 15, 1, frame));
  } else if (ctx.key === "haussmann") {
    // French casements: the meeting stiles down the middle and small panes.
    out.push(rect(u, x + 8, y + 1, 1, 10, frame), rect(u, x + 1, y + 4, 15, 0.5, frame), rect(u, x + 1, y + 7.5, 15, 0.5, frame));
  } else if (ctx.key === "brownstone" || ctx.key === "terrace" || ctx.key === "tinhouse") {
    // Sash windows: the meeting rail across the middle and a bar down each sash.
    out.push(rect(u, x + 8, y + 1, 1, 10, frame), rect(u, x + 1, y + 6, 15, 1, frame));
  } else {
    out.push(shape(u, x + 8, y + 1, 1, 10, frame).opacity(0.85));
  }
  out.push(rect(u, x - 1, y + 12, 19, 1, p.sill));
  if (ctx.key === "kapt" || ctx.key === "terrace" || ctx.key === "hotel" || ctx.key === "haussmann") {
    out.push(rect(u, x - 2, y - 1, 4, 13, p.curtain), rect(u, x + 15, y - 1, 4, 13, p.curtain));
    out.push(rect(u, x - 1, y - 1, 1, 13, p.curtainLine), rect(u, x + 17, y - 1, 1, 13, p.curtainLine));
    out.push(rect(u, x - 3, y - 2, 23, 1, p.curtainLine));
  }
  if (ctx.key === "tonglau") {
    // A metal security grille over the window.
    for (let gx = x + 1.5; gx < x + 16; gx += 2) out.push(rect(u, gx, y + 1, 0.5, 10, p.grilleIn));
    out.push(rect(u, x + 1, y + 3.5, 15, 0.5, p.grilleIn), rect(u, x + 1, y + 8, 15, 0.5, p.grilleIn));
  }
  if (ctx.key === "apartment") {
    out.push(rect(u, x + 1, y + 1, 15, 3, p.blind));
    for (let by = y + 2; by < y + 4; by++) out.push(rect(u, x + 1, by, 15, 0.5, p.blindLine));
  }
  return out;
}

// What stands in front of the room at the facade line: the glass rail (KR), the balcony bars with the
// AC unit and the laundry (JP), the shoji (old house), the maru's low wooden railing (hanok).
function frontOf(ctx, H, laundry) {
  const { u, p } = ctx, IW = ctx.IW;
  const out = [];
  if (ctx.key === "kapt") {
    out.push(shape(u, 0, H - 6, IW, 6, p.glass).opacity(0.38), rect(u, 0, H - 7, IW, 1, p.rail));
    for (let x = 0; x < IW; x += 32) out.push(rect(u, x, H - 7, 1, 7, p.railPost));
    out.push(rect(u, IW - 1, H - 7, 1, 7, p.railPost));
  } else if (ctx.key === "apartment") {
    const ax = IW - 11;
    out.push(rect(u, ax, H - 9, 9, 7, p.ac), rect(u, ax, H - 3, 9, 1, p.acShade));
    out.push(shape(u, ax + 1, H - 8, 5, 5, p.acGrille).rounded(2.5 * u), shape(u, ax + 2, H - 7, 3, 3, p.acShade).rounded(1.5 * u));
    if (laundry) {
      out.push(rect(u, IW - 30, 2, 26, 0.5, p.frame));
      out.push(rect(u, IW - 27, 2.5, 5, 6, p.towel), rect(u, IW - 27, 7.5, 5, 1, mix(p.towel, "#000000", 0.12)));
      out.push(rect(u, IW - 18, 2.5, 8, 2, p.shirt), rect(u, IW - 16.5, 2.5, 5, 6, p.shirt), rect(u, IW - 16.5, 8, 5, 0.5, p.shirtShade));
    }
    out.push(rect(u, 0, H - 9, IW, 1, p.barTop));
    for (let x = 1; x < IW; x += 3) out.push(shape(u, x, H - 8, 1, 8, p.bars).opacity(0.9));
  } else if (ctx.key === "hanok") {
    out.push(rect(u, 0, H - 6, IW, 1, p.woodLight), rect(u, 0, H - 5, IW, 0.5, p.wood), rect(u, 0, H - 3.5, IW, 0.5, p.wood));
    for (let x = 1.5; x < IW; x += 3) out.push(rect(u, x, H - 4.5, 0.5, 1, p.wood));
    for (let x = 0; x < IW; x += 24) out.push(rect(u, x, H - 7, 1.5, 4, p.wood));
    out.push(rect(u, IW - 1.5, H - 7, 1.5, 4, p.wood));
  } else if (ctx.key === "minka") {
    // Half-open shoji at both ends: a lattice of paper panes over a low wooden panel.
    for (const sx of [0, IW - 8]) {
      out.push(rect(u, sx, 0, 8, H - 3, p.lattice), rect(u, sx + 1, 1, 6, H - 8, p.shoji));
      for (let ly = 5; ly < H - 7; ly += 4) out.push(rect(u, sx + 1, ly, 6, 0.5, p.lattice));
      out.push(rect(u, sx + 4, 1, 0.5, H - 8, p.lattice), rect(u, sx + 1, H - 7, 6, 3, p.woodLight));
    }
  }
  return out;
}

// A resident sprite with its motion, its tooltip, its click and right-click. Placed by the caller.
function resident(ctx, a, r, id, onAgent, onAgentRight) {
  const { u } = ctx;
  const motion = {
    working: { to: -0.6 * u, period: 380, easing: "ease-in-out" },
    blocked: null,
    done: { to: -1.2 * u, period: 900, easing: "ease-out" },
    idle: { to: 0.4 * u, period: 3200, easing: "ease-in-out" },
  }[a.status];
  const img = art(spriteFile(r.kind, r.variant, a.status)).w(RESIDENT_W * u).h(RESIDENT_H * u);
  return div().id(`who-${id}`).w(RESIDENT_W * u).h(RESIDENT_H * u).cursor_pointer()
    .tooltip(`${r.label} · ${STATUS_TEXT[a.status] ?? a.status}`)
    .on_click((e, cx) => { cx.stop_propagation(); onAgent?.(a, e, cx); })
    .when(Boolean(onAgentRight), (el) => el.on_mouse_down("right", (e, cx) => { cx.stop_propagation(); onAgentRight(a, e, cx); }))
    .child(motion ? div().loop("top", { from: 0, to: motion.to, period: motion.period, easing: motion.easing }).child(img) : img);
}

// A desk slot at (sx, sy): the chair's back, the resident behind the desk (shoulders down hidden), the
// monitor (glowing while working, red while blocked) and a mug.
function desk(u, sx, sy, f, status, who) {
  const top = 19, y0 = top - SHOULDER; // the sprite's top, so its SHOULDER row meets the desk top
  const screen = SCREEN[status] ?? f.screenOff;
  const out = [
    rect(u, sx + 5, sy + 12, 10, 8, f.chair), rect(u, sx + 5, sy + 12, 10, 1, f.chairTop),
    box(u, sx + 2, sy + y0, RESIDENT_W, RESIDENT_H).child(who),
    rect(u, sx + 9, sy + 25, 2, 1, f.chairDark), rect(u, sx + 6, sy + 26, 8, 1, f.chairDark),
    rect(u, sx, sy + top, SLOT_W, 1, f.deskTop), rect(u, sx, sy + top + 1, SLOT_W, 1, f.desk),
    rect(u, sx + 1, sy + top + 2, SLOT_W - 2, 4, f.deskDark), rect(u, sx + 1, sy + top + 2, SLOT_W - 2, 1, f.desk),
    rect(u, sx + 1, sy + 25, 2, 3, f.deskDark), rect(u, sx + SLOT_W - 3, sy + 25, 2, 3, f.deskDark),
    rect(u, sx + 20, sy + 17, 3, 1, f.stand), rect(u, sx + 19, sy + 18, 5, 1, f.stand),
    rect(u, sx + 17, sy + 10, 9, 7, f.monitor),
    rect(u, sx, sy + 17, 2, 2, f.mug), rect(u, sx, sy + 17, 2, 0.5, f.coffee),
  ];
  if (status === "working" || status === "blocked") {
    out.push(shape(u, sx + 15, sy + 8, 13, 11, screen).rounded(4 * u).opacity(0.18)
      .loop("opacity", { from: 0.08, to: 0.3, period: status === "blocked" ? 1100 : 900, easing: "ease-in-out" }));
    out.push(shape(u, sx + 18, sy + 11, 7, 5, screen).loop("opacity", { from: 0.7, to: 1, period: status === "blocked" ? 1100 : 900, easing: "ease-in-out" }));
  } else {
    out.push(rect(u, sx + 18, sy + 11, 7, 5, screen));
  }
  return out;
}

// A bed slot at (sx, sy), seen from its foot: a solid wood headboard against the wall, a wide pillow,
// the bottom sheet, the sleeper's head on the pillow, the top sheet folded over the quilt, and the
// frame's foot on two legs. Without `who` it is a made bed.
function bed(u, sx, sy, f, quilt, who) {
  const R = (x, y, w, h, c) => rect(u, sx + x, sy + y, w, h, c);
  const out = [
    R(1, 12, 1, 1, f.bedLight), R(24, 12, 1, 1, f.bedLight),      // headboard: two posts with round caps,
    R(2, 14, 22, 1, f.bedLight), R(1, 13, 1, 8, f.bedDark), R(24, 13, 1, 8, f.bedDark),  // a low top rail,
    R(2, 15, 22, 6, f.bedWood), R(3, 16, 20, 1, f.bedDark),
    R(4, 16, 18, 1, f.pillow), R(3, 17, 20, 2, f.pillow),        // the pillow,
    R(3, 18, 20, 1, f.pillowShade), R(3, 17, 1, 1, f.pillowCorner), R(22, 17, 1, 1, f.pillowCorner),
    R(2, 19, 22, 1, f.under),                                     // the bottom sheet
  ];
  if (who) out.push(box(u, sx + 5, sy + 20 - SHOULDER, RESIDENT_W, RESIDENT_H).child(who));
  const stitch = mix(quilt, "#5a3a3a", 0.22), hem = mix(quilt, "#5a3a3a", 0.1);
  out.push(
    R(1, 20, 24, 1, f.sheet), R(1, 21, 24, 1, f.sheetShade),     // the top sheet folded over the quilt
    R(1, 22, 24, 3, quilt), R(1, 24, 24, 1, hem),
    R(5, 22, 1, 1, stitch), R(11, 23, 1, 1, stitch), R(16, 22, 1, 1, stitch), R(21, 23, 1, 1, stitch),
    R(0, 25, 26, 1, f.bedDark),                                   // the frame's foot and two legs
    R(1, 26, 1, 2, f.bedFoot), R(24, 26, 1, 2, f.bedFoot),
  );
  return out;
}

// A "z" drifting up from a sleeper.
function snore(u, sx, sy, id) {
  return [box(u, sx + 19, sy + 6, 5, 5).child(div().loop("top", { from: 0, to: -4 * u, period: 2600, easing: "ease-out" })
    .child(div().loop("opacity", { from: 1, to: 0.1, period: 2600, easing: "ease-out" })
      .text_size(Math.max(8, 4.5 * u)).font_semibold().text_color("#5b6b8c").child("z")))];
}

// The pulsing red "!" bubble over a resident who needs you.
function bubble(u, sx, sy) {
  const red = "#e5484d";
  return box(u, sx + 5, sy + 1, 10, 8).loop("opacity", { from: 0.45, to: 1, period: 900, easing: "ease-in-out" })
    .child(shape(u, 0, 0, 10, 7, "#ffffff").rounded(2 * u).border(1).border_color(red))
    .child(rect(u, 4, 7, 2, 1, "#ffffff"))
    .child(rect(u, 4, 1.5, 2, 3, red)).child(rect(u, 4, 5, 2, 1, red));
}

// Five twinkling confetti cells over a resident who is done.
function confetti(u, sx, sy) {
  const spots = [[4, 5], [8, 2], [12, 6], [16, 3], [6, 8]];
  return spots.map(([x, y], i) => shape(u, sx + x, sy + y, 1, 1, CONFETTI[i])
    .loop("opacity", { from: 0.1, to: 1, period: 600 + i * 170, easing: "ease-in-out" }));
}
