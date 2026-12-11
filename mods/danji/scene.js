// The town band above the building: a stepped sky, the sun or the moon, clouds by day, the town's
// skyline, and a street strip under it (a road with traffic, or rice fields with a farm truck or a
// tractor) with four street trees. Winter lays snow on the ground and the trees. A town with snow
// (TOWNS snow: true) gets a snowy winter: its pictures under deep snow, deep snow on the street, an
// overcast sky with no sun, moon or stars, and snow falling.
//
// Everything moves natively. The clouds are `loop`s. A car is a `transition` on one fresh element
// per lap: drawn at its start, then given its end; so is each curtain of falling snow. One task
// starts laps and checks the sky once a minute; it sleeps while the window is hidden.
//
// The stars and the sun or the moon sit on a layer of their own (a nested view) that drifts at a
// share of the sidebar's scroll, as a far sky would: scrolling down, they sink behind the skyline
// slower than the building leaves. Only that layer is redrawn while the sidebar scrolls.
import { View, div, image } from "gpui-kit";
import { window as appWindow, checking } from "herdr";
import { MOD } from "./mod-name.js";
import { TOWN_H, TOWNS, partFile, CLOUD, SUN, MOON, SNOWFALL, snowfallFile } from "./towns.js";
import { PERF } from "./perf.js";

// EXPERIMENT (b1, perf-exp): with PERF.moveLoop a car or a curtain of snow moves by a `loop` (redrawn
// on the loop clock, about 16 fps) instead of a `transition` (every frame).
//
// Every loop in the window runs on one shared clock (seen in Herdr 0.1.21): a loop is at `from` at
// the clock's origin and every whole period after it, at `to` half a period after, whenever it was
// first drawn. A loop's phase can't be set, so the scene finds the clock's origin (calibrate, below)
// and picks each one's `from` and `to` so it is at its start when its trip starts and moves one way
// for the trip and at least SLACK ms more. Every one uses the same long period (CLOCK_P, an hour), so
// a trip fits in half of it except near a turn: one that can't, or any before the clock is known, is
// a transition as before. A trip is taken away at its end (endAt), up to 2 * SLACK late unseen.
const SLACK = 750;
const CLOCK_P = 3600000;
// The clock is read by a loop on a hidden probe's width (CAL_W wide at the turn), from its sizes.
const CAL_W = 36000;
const RECAL_EVERY = 20 * 60000;
const RUN = Date.now().toString(36);

export const SKIES = [
  { key: "auto", title: "Auto" },
  { key: "day", title: "Day" },
  { key: "sunset", title: "Sunset" },
  { key: "night", title: "Night" },
];
export const SEASONS = [
  { key: "auto", title: "Auto" },
  { key: "spring", title: "Spring" },
  { key: "summer", title: "Summer" },
  { key: "autumn", title: "Autumn" },
  { key: "winter", title: "Winter" },
];
export const SNOW = "#f4f8fc";

const STREET_H = 14;          // cells under the ground line
// How far a tiled roof (minka, hanok) may stand in front of the fields strip: its ridge stays under
// the farm lane, so a truck or a tractor never drives over the roof.
export const FIELD_ROOF = 4;
const CHECK_EVERY = 60000;    // ms between sky checks
const GLOW = 40 * 60000;      // the sunset sky lasts this long either side of sunrise and sunset
const NIGHT_TINT = "#161c38";
const DEFAULT_CARS = ["#e8ecf0", "#3f72b4", "#c9473b", "#454b55"];

// ---------------------------------------------------------------- colors

function rgb(c) {
  let h = String(c).replace("#", "");
  if (h.length < 6) h = h.split("").map((d) => d + d).join("");
  const n = parseInt(h.slice(0, 6), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const two = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
function mix(a, b, t) {
  const x = rgb(a), y = rgb(b);
  return "#" + x.map((v, i) => two(v + (y[i] - v) * t)).join("");
}
const fade = (c, a) => "#" + rgb(c).map(two).join("") + two(a * 255);
const dim = (c, night, t = 0.42) => (night ? mix(c, NIGHT_TINT, t) : c);
function hue(c) {
  const [r, g, b] = rgb(c).map((v) => v / 255);
  const hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo;
  if (d < 0.12) return { h: 0, s: 0, l: (hi + lo) / 2 };
  const h = hi === r ? ((g - b) / d) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s: d / (1 - Math.abs(hi + lo - 1) || 1), l: (hi + lo) / 2 };
}
const isYellow = (c) => { const k = hue(c); return k.s > 0.5 && k.h > 38 && k.h < 62; };
const isRed = (c) => { const k = hue(c); return k.s > 0.45 && (k.h < 14 || k.h > 345); };
const isDark = (c) => hue(c).l < 0.22;

// A small stable hash, for placing things the same way on every render.
function hash(a, b = 0) {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

// ---------------------------------------------------------------- sun and seasons

const RAD = Math.PI / 180;

// Sunrise and sunset (ms, UTC) on the town's local day that holds `now`, after NOAA's solar
// calculator: the sun's declination and the equation of time at that day's noon, and the hour
// angle at which the sun's centre sits 0.833 degrees below the horizon.
function sunEvents(lat, lon, now) {
  const day = Math.floor((now + (lon / 15) * 3600000) / 86400000) * 86400000;
  let noon = day + (720 - 4 * lon) * 60000;
  let out = { rise: null, set: null, polar: null };
  for (let pass = 0; pass < 2; pass++) {
    const T = (noon / 86400000 + 2440587.5 - 2451545) / 36525;
    const L0 = (((280.46646 + T * (36000.76983 + T * 0.0003032)) % 360) + 360) % 360;
    const M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
    const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
    const C = Math.sin(M * RAD) * (1.914602 - T * (0.004817 + 0.000014 * T))
      + Math.sin(2 * M * RAD) * (0.019993 - 0.000101 * T) + Math.sin(3 * M * RAD) * 0.000289;
    const omega = 125.04 - 1934.136 * T;
    const lambda = L0 + C - 0.00569 - 0.00478 * Math.sin(omega * RAD);
    const eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60;
    const eps = eps0 + 0.00256 * Math.cos(omega * RAD);
    const decl = Math.asin(Math.sin(eps * RAD) * Math.sin(lambda * RAD));
    const y = Math.tan((eps * RAD) / 2) ** 2;
    const eqTime = (4 / RAD) * (y * Math.sin(2 * L0 * RAD) - 2 * e * Math.sin(M * RAD)
      + 4 * e * y * Math.sin(M * RAD) * Math.cos(2 * L0 * RAD)
      - 0.5 * y * y * Math.sin(4 * L0 * RAD) - 1.25 * e * e * Math.sin(2 * M * RAD));
    noon = day + (720 - 4 * lon - eqTime) * 60000;
    const cosH = Math.cos(90.833 * RAD) / (Math.cos(lat * RAD) * Math.cos(decl))
      - Math.tan(lat * RAD) * Math.tan(decl);
    if (cosH > 1) out = { rise: null, set: null, polar: "night" };
    else if (cosH < -1) out = { rise: null, set: null, polar: "day" };
    else {
      const minutes = (Math.acos(cosH) / RAD) * 4;
      out = { rise: noon - minutes * 60000, set: noon + minutes * 60000, polar: null };
    }
  }
  return out;
}

const townOf = (key) => TOWNS.find((t) => t.key === key) ?? TOWNS[0];
const SEASON_KEYS = ["spring", "summer", "autumn", "winter"];

/** The season a town shows: a town with no seasons (TOWNS seasons: false) always looks as drawn; on
 *  Auto, a town's own months (TOWNS months: the months its spring, summer, autumn and winter start)
 *  if it has them. */
export function seasonFor(choice, town, date = new Date()) {
  if (town?.seasons === false) return "summer";
  if (!town?.months || SEASON_KEYS.includes(choice)) return seasonNow(choice, date);
  const m = (date instanceof Date ? date : new Date(date)).getMonth();
  const [spring, summer, autumn, winter] = town.months;
  return m >= spring && m < summer ? "spring" : m >= summer && m < autumn ? "summer"
    : m >= autumn && m < winter ? "autumn" : "winter";
}

/** Whether it snows in the scene: winter in a town with snow (TOWNS snow: true). */
export const snowingIn = (town, season) => season === "winter" && town?.snow === true;

/** The sky's top and bottom colors: the town's snow sky while it snows. */
export function skyColors(town, sky, season) {
  const set = (snowingIn(town, season) && town.snowSky) || town?.sky;
  return set?.[sky] ?? set?.day ?? ["#7fb7ea", "#cfe6f7"];
}

export function seasonNow(choice, date = new Date()) {
  if (SEASON_KEYS.includes(choice)) return choice;
  const m = (date instanceof Date ? date : new Date(date)).getMonth();
  return m >= 2 && m <= 4 ? "spring" : m >= 5 && m <= 7 ? "summer" : m >= 8 && m <= 10 ? "autumn" : "winter";
}

export function skyNow(choice, townKey, now = Date.now()) {
  if (choice === "day" || choice === "sunset" || choice === "night") return choice;
  const town = townKey && typeof townKey === "object" ? townKey : townOf(townKey);
  const [lat, lon] = town?.place ?? [37.57, 126.98];
  const s = sunEvents(lat, lon, now);
  if (s.polar) return s.polar;
  if (Math.abs(now - s.rise) <= GLOW || Math.abs(now - s.set) <= GLOW) return "sunset";
  return now > s.rise && now < s.set ? "day" : "night";
}

// ---------------------------------------------------------------- pixel art

// Rows of characters become rectangles: runs along a row, merged down while they repeat.
const rectCache = new Map();
function rectsOf(rows) {
  const key = rows.join("\n");
  if (rectCache.has(key)) return rectCache.get(key);
  const out = [];
  let open = [];
  rows.forEach((row, y) => {
    const next = [];
    for (let x = 0; x < row.length;) {
      const ch = row[x];
      let end = x + 1;
      while (end < row.length && row[end] === ch) end++;
      if (ch !== "." && ch !== " ") {
        const prev = open.find((r) => r.x === x && r.w === end - x && r.ch === ch);
        if (prev) { prev.rect[3]++; next.push(prev); }
        else {
          const rect = [x, y, end - x, 1, ch];
          out.push(rect);
          next.push({ x, w: end - x, ch, rect });
        }
      }
      x = end;
    }
    open = next;
  });
  rectCache.set(key, out);
  return out;
}

// Paints rectangles in cells of `cell` px. Edges are rounded to whole px so neighbours never gap.
function paint(rects, pal, cell, flipWidth = 0) {
  const els = [];
  for (const [x0, y0, w, h, ch] of rects) {
    const c = pal[ch];
    if (!c) continue;
    const x = flipWidth ? flipWidth - x0 - w : x0;
    const l = Math.round(x * cell), t = Math.round(y0 * cell);
    // Half a px over into the next cells, so no seam of what's behind shows between two runs when the
    // picture sits off the pixel grid (the cells drawn after cover the overlap).
    els.push(div().absolute().left(l).top(t).w(Math.round((x + w) * cell) - l + 0.5).h(Math.round((y0 + h) * cell) - t + 0.5).bg(c));
  }
  return els;
}

// ---------------------------------------------------------------- trees

const TREE_W = 13, TREE_H = 15;
const LEAFY = [
  "....bbbbb....",
  "..bbbbbbabb..",
  ".bbbbaaaaaac.",
  ".bbaaaabaaac.",
  "bbaaaabbaaacc",
  "baacaaaaaaacc",
  "aacccaaaacacc",
  "aaaaaaaaccccc",
  ".aaaaacaacccc",
  "..cccaaacccc.",
  "....cctTcc...",
  "......tT.....",
  "......tT.....",
  "......tT.....",
  ".....ttTT....",
];
const BARE = [
  "....s.sss....",
  "..ssusu.uss..",
  ".su.s.t.s.us.",
  ".u.t.utu.t.u.",
  "su.ut.t.tu.us",
  "u.u.tut.t.u.u",
  ".u.u.tt.tu.u.",
  "..u.u.ttu.u..",
  "....u.tT.u...",
  "......tT.....",
  "......tT.....",
  "......tT.....",
  "......tT.....",
  "......tT.....",
  "....vvtTTvv..",
];
// Extra cells per season, drawn over the crown: [x, y, color key].
const TREE_SPOTS = {
  spring: [[3, 2, "d"], [8, 4, "d"], [5, 6, "d"], [10, 3, "w"], [2, 5, "w"], [7, 8, "d"], [9, 6, "w"],
    [1, 12, "p"], [11, 11, "p"], [3, 14, "p"], [10, 14, "p"]],
  summer: [],
  autumn: [[4, 3, "r"], [9, 5, "r"], [2, 7, "r"], [6, 8, "y"], [8, 2, "y"], [3, 5, "y"], [10, 7, "r"],
    [2, 14, "o"], [10, 14, "r"], [11, 13, "y"]],
  winter: [],
};
const TREE_COLORS = {
  spring: { b: "#fde3ec", a: "#f6b6cd", c: "#e48dae", d: "#ee7fa6", w: "#fff7fa", p: "#f6b6cd", t: "#77503d", T: "#5c3b2d" },
  summer: { b: "#93d26a", a: "#5eae4d", c: "#3c8441", t: "#86593b", T: "#674330" },
  autumn: { b: "#f6cd4d", a: "#ee9533", c: "#cf4f2f", r: "#c83a2c", y: "#f8dc6a", o: "#ee9533", t: "#7b553c", T: "#5f412f" },
  winter: { s: SNOW, v: "#dbe4ee", u: "#6f564670", t: "#6f5646", T: "#54402f" },
};
function treeArt(season) {
  const rows = season === "winter" ? BARE : LEAFY;
  const grid = rows.map((r) => r.split(""));
  for (const [x, y, k] of TREE_SPOTS[season] ?? []) grid[y][x] = k;
  return rectsOf(grid.map((r) => r.join("")));
}
function treePalette(season, night) {
  const pal = { ...TREE_COLORS[season] };
  for (const k in pal) {
    const c = dim(pal[k].slice(0, 7), night, k === "s" || k === "v" ? 0.3 : 0.5);
    pal[k] = pal[k].length > 7 ? c + pal[k].slice(7) : c;
  }
  return pal;
}

/** A free-standing seasonal tree, 13x15 cells at size 1. `time` "night" darkens it. */
export function treeView(season, u, size = 1, time = "day") {
  const s = seasonNow(season);
  const cell = u * size;
  return div().relative().flex_none().w(Math.round(TREE_W * cell)).h(Math.round(TREE_H * cell))
    .children(paint(treeArt(s), treePalette(s, time === "night"), cell));
}

// ---------------------------------------------------------------- vehicles

// Side views facing right. B body, L lighter body, D darker body, W glass, E dark glass, K tyre,
// H hub, G trim, Y headlight, R tail light, S taxi sign, A amber cab light, C cream band, Q cargo.
const VEHICLES = {
  sedan: { speed: 19, light: 3, rows: [
    "....BBBBBB....",
    "...BWWBWWWB...",
    ".LLLLLLLLLLLL.",
    "RBBBBBBBBBBBBY",
    "GDKKKDDDDKKKDG",
    "..KHK....KHK..",
  ] },
  hatch: { speed: 17, light: 3, rows: [
    "..BBBBBB....",
    ".BWWWBWWWB..",
    ".LLLLLLLLLLL",
    "RBBBBBBBBBBY",
    "GDKKKDDKKKDG",
    "..KHK..KHK..",
  ] },
  van: { speed: 16, light: 4, rows: [
    ".BBBBBBBBBB..",
    ".BWWBWWBWWWB.",
    ".BWWBWWBWWWWB",
    "BLLLLLLLLLLLL",
    "RBBBBBBBBBBBY",
    "GDKKKDDDKKKDG",
    "..KHK...KHK..",
  ] },
  taxi: { speed: 20, light: 4, rows: [
    "......SS......",
    "....BBBBBB....",
    "...BWWBWWWB...",
    ".LLLLLLLLLLLL.",
    "RBBBBBBBBBBBBY",
    "GDKKKDDDDKKKDG",
    "..KHK....KHK..",
  ] },
  cab: { speed: 17, light: 4, rows: [
    "......A......",
    "...LLLLLLL...",
    "..BWWBWWWWB..",
    ".BBWWBWWWWBB.",
    "RBBBBBBBBBBBY",
    "GDKKKDDDKKKDG",
    "..KHK...KHK..",
  ] },
  bus: { speed: 12, light: 7, rows: [
    ".BBBBBBBBBBBBBBBBBBBBBB.",
    "BBWWWBWWWBWWWBWWWBWWWWBB",
    "BBWWWBWWWBWWWBWWWBWWWWBB",
    "BBBBBBBBBBBBBBBBBBBBBBBB",
    "CCCCCCCCCCCCCCCCCCCCCCCC",
    "BBWWWBWWWBWWWBWWWBEBWWWB",
    "BBWWWBWWWBWWWBWWWBEBWWWB",
    "RBBBBBBBBBBBBBBBBBEBBBBY",
    "GDDKKKDDDDDDDDDDDKKKDDDG",
    "...KHK...........KHK....",
  ] },
  // A farm tractor: the canopy on its frame, the big rear wheel, the hood with the exhaust, the small
  // front wheel.
  tractor: { speed: 7, light: 3, rows: [
    ".GGGGGGG.....",
    ".G.....G...E.",
    ".G.....G...E.",
    ".G..BBBBBBBBB",
    "KKKKLLLLLLLLY",
    "KKKKKBBBBBBBB",
    "KKHHKKDDDKKKG",
    "KKHHKK...KHK.",
    ".KKKK....KKK.",
  ] },
  truck: { speed: 10, light: 3, rows: [
    ".QQQQQQ.BBBB.",
    ".QQQQQQ.BWWWB",
    "GGGGGGGGBWWWB",
    "RBBBBBBBBBBBY",
    "GDKKKDDDDKKKG",
    "..KHK....KHK.",
  ] },
};
const CARGO = { spring: "#7fc46b", summer: "#3f8a3d", autumn: "#e0b45a", winter: "#8a6a4c" };
const BEAM = 6;

function vehiclePalette(v, night) {
  const B = dim(v.color, night, 0.3);
  return {
    B, L: mix(B, "#ffffff", 0.25), D: mix(B, "#000000", 0.28),
    W: night ? (v.kind === "bus" ? "#ffe39a" : "#36426a") : "#a9d5f0",
    E: night ? "#1f2433" : "#3a4252", K: "#25262c", H: night ? "#666b78" : "#a8aeb6",
    G: night ? "#535868" : "#8d939c", Y: night ? "#fff4b8" : "#f4ecc4", R: night ? "#ff5544" : "#d6443a",
    S: night ? "#fffbe0" : "#f6f6ee", A: night ? "#ffd24c" : "#f0b630", C: dim("#efe5cc", night, 0.3),
    Q: dim(CARGO[v.season] ?? CARGO.summer, night, 0.35),
  };
}

// ---------------------------------------------------------------- the scene

// get: the town, sky and season choices.
export function createScene(cx, get) {
  const st = {
    u: 0, width: 0,
    sky: { above: 0, kick: null },
    resetKey: "", drawnKey: "",
    cars: [], laneAt: {}, seq: 0,
    flurries: [], flurryAt: {},
    cal: { X: null, at: 0, want: true, samples: [], n: 0, redraw: false },
    checkAt: Date.now() + CHECK_EVERY,
    parked: false, kick: null,
  };
  const shown = () => appWindow()?.visible !== false;
  const wake = () => { const k = st.kick; st.kick = null; if (k) k(); };

  function want() {
    const w = get() ?? {};
    const town = townOf(w.town);
    return { town, sky: skyNow(w.sky ?? "auto", town), season: seasonFor(w.season ?? "auto", town) };
  }
  const lanesOf = (town) => (town.street === "fields" || town.street === "olle" ? ["farm"] : ["far", "near"]);

  function newCar(town, lane, season) {
    const r = Math.random();
    const pick = Math.floor(Math.random() * 4);
    const color = town.cars?.[pick] ?? DEFAULT_CARS[pick];
    let kind;
    if (lane === "farm") kind = town.key === "koreancountry" && r < 0.4 ? "tractor" : "truck";
    else if (town.key === "london" && (isRed(color) || r < 0.2)) kind = "bus";
    else if (town.key === "london" && isDark(color)) kind = "cab";
    else if (town.key === "newyork" && isYellow(color)) kind = "taxi";
    else if (town.key === "hongkong" && isRed(color)) kind = "taxi";
    else kind = ["sedan", "hatch", "van"][Math.floor(Math.random() * 3)];
    let body = color;
    if (kind === "bus") body = (town.cars ?? []).find((c) => c && isRed(c)) ?? "#c8262e";
    if (kind === "tractor") body = "#d0492f";
    // Right-hand traffic: the near lane runs left to right, the far lane right to left.
    let dir = lane === "near" ? 1 : -1;
    if (town.keepLeft) dir = -dir;
    if (lane === "farm") dir = Math.random() < 0.5 ? 1 : -1;
    const art = VEHICLES[kind];
    const w = art.rows[0].length;
    const speed = art.speed * (0.9 + Math.random() * 0.2);
    const cells = st.width / st.u + w + BEAM;
    return {
      id: PERF.moveLoop ? `scene-car-${RUN}-${++st.seq}` : `scene-car-${++st.seq}`, lane, kind, color: body, season, dir,
      dur: Math.round((cells / speed) * 1000), go: false, drawn: false,
    };
  }

  // The next curtain of falling snow in a layer, which falls through the spare sky and the scene
  // (H cells). A fresh one (the first, or after a pause) starts already filling them; the rest start
  // just above. Each is set to start when the one before clears the top, so they follow on with no
  // gap. A curtain falls a tile's height past the bottom, so a taller sky (more spare height) is
  // still covered; by the time the one after next starts, it is out of sight.
  function newFlurry(layer, now) {
    const L = FLURRY[layer], H = Math.ceil(sk.above / st.u) + TOWN_H + STREET_H;
    const rows = Math.ceil(H / SNOWFALL.h), ch = rows * SNOWFALL.h;
    const due = st.flurryAt[layer];
    const fresh = due == null || now - due > 1500;
    const from = fresh ? H - ch : -ch, to = H + SNOWFALL.h;
    st.flurryAt[layer] = (fresh ? now : due) + Math.round((-from / L.speed) * 1000);
    return {
      id: PERF.moveLoop ? `scene-snow-${RUN}-${++st.seq}` : `scene-snow-${++st.seq}`, layer, rows, from, to, fresh, seed: st.seq,
      dur: Math.round(((to - from) / L.speed) * 1000), go: false, drawn: false,
    };
  }

  // Sleeps until `ms` pass or a render wakes the task (a new town or season, or the window back).
  function nap(cx, ms) {
    return new Promise((res) => { st.kick = res; cx.sleep(ms).then(res); });
  }
  // Waits for the next render, with no timer at all: while the window is hidden, or while nobody
  // draws the scene.
  async function park() {
    st.parked = true;
    await new Promise((res) => { st.kick = res; });
    st.parked = false;
    // The clock may have moved against Date.now() meanwhile (the Mac asleep): read it again.
    if (PERF.moveLoop) { st.cal.X = null; st.cal.want = true; st.cal.redraw = true; }
  }

  // The shared loop clock's origin (X, Date.now() ms), from the probe's sizes: two different widths
  // give the direction, each one the phase. Sizes come during layout, where nothing can be redrawn:
  // the task is woken to redraw without the probe.
  function calSample(width) {
    const c = st.cal;
    if (!c.want) return;
    const t = Date.now();
    c.samples.push({ t, w: width });
    if (c.samples.length < 3) return;
    const [a, b] = c.samples.slice(-2);
    if (a.w === b.w) return;
    const rate = CAL_W / (CLOCK_P / 2);
    const xs = c.samples.slice(-3).map(({ t: ts, w }) => ts - (b.w > a.w ? w / rate : CLOCK_P - w / rate));
    c.X = ((xs.reduce((m, x) => m + x, 0) / xs.length) % CLOCK_P + CLOCK_P) % CLOCK_P;
    c.at = t;
    c.want = false;
    c.samples = [];
    c.n++;
    c.redraw = true;
    wake();
  }
  // The probe while the clock is wanted: a hidden loop on a width that nobody sees.
  function calProbe() {
    if (!PERF.moveLoop || !st.cal.want) return null;
    return div().id(`danji-clock-${RUN}-${st.cal.n}`).absolute().left(0).top(0).h(0).overflow_hidden()
      .loop("width", { from: 0, to: CAL_W, period: CLOCK_P, easing: "linear" })
      .on_size_change((size) => calSample(size.width));
  }
  // A car or a curtain starting its trip now: where on the trip (0 at its start, 1 at its end) its
  // loop is at `from` and at `to`, so that it is at 0 now and moves at its own speed. Rising half
  // of the period, or falling half, whichever has the whole trip and SLACK left; else none.
  function planLoop(o, ts) {
    o.lp = null;
    const X = st.cal.X;
    if (X == null) return;
    const P = CLOCK_P, half = P / 2, phase = (((ts - X) % P) + P) % P;
    const at = (ph) => (ph - phase) / o.dur;
    const need = o.dur + SLACK;
    if (phase + need <= half) o.lp = { from: at(0), to: at(half) };
    else if (phase >= half && phase + need <= P) o.lp = { from: at(P), to: at(half) };
    if (o.lp) o.endAt = ts + o.dur;
  }
  async function drive(cx) {
    for (;;) {
      if (!shown()) { await park(); continue; }
      const now = Date.now();
      const { town, season } = want();
      const lanes = lanesOf(town);
      const snowing = snowingIn(town, season);
      const started = [];
      if (snowing && st.width > 0 && st.u > 0) {
        for (const layer of Object.keys(FLURRY)) {
          if (st.flurryAt[layer] != null && st.flurryAt[layer] > now) continue;
          const f = newFlurry(layer, now);
          // The one before is still falling out of the scene: keep it; any older one has left.
          const before = f.fresh ? [] : st.flurries.filter((o) => o.layer === layer).slice(-1);
          st.flurries = st.flurries.filter((o) => o.layer !== layer).concat(before, f);
          started.push(f);
        }
      }
      if (st.width > 0 && st.u > 0) {
        for (const lane of lanes) {
          if (st.laneAt[lane] == null) st.laneAt[lane] = now + 1500 + Math.random() * 5000;
          if (st.laneAt[lane] > now) continue;
          const car = newCar(town, lane, season);
          st.cars = st.cars.filter((c) => c.lane !== lane).concat(car);
          const gap = lane === "farm" ? 12000 + Math.random() * 24000 : 3000 + Math.random() * 14000;
          st.laneAt[lane] = now + car.dur + gap;
          started.push(car);
        }
      }
      if (PERF.moveLoop) for (const s of started) planLoop(s, now);
      // A looping one needs one draw; a transition one two.
      const handshake = started.filter((s) => !s.lp);
      if (started.length || (PERF.moveLoop && st.cal.redraw)) {
        st.cal.redraw = false;
        // First draw: every new car at its start. Second: every one sent to its end.
        cx.notify();
        if (handshake.length) {
          for (let i = 0; i < 20 && handshake.some((s) => !s.drawn); i++) await cx.sleep(50);
          const drawn = handshake.every((s) => s.drawn);
          for (const s of handshake) s.go = true;
          if (!drawn) { await park(); continue; }
          await cx.sleep(60);
          if (shown()) cx.notify();
        }
      }
      if (PERF.moveLoop) {
        // Take off each looping car and curtain at the end of its trip, before it swings back.
        const t = Date.now();
        const live = (o) => !(o.endAt <= t);
        if (!st.cars.every(live) || !st.flurries.every(live)) {
          st.cars = st.cars.filter(live);
          st.flurries = st.flurries.filter(live);
          if (shown()) cx.notify();
        }
        if (t - st.cal.at > RECAL_EVERY && !st.cal.want) { st.cal.want = true; if (shown()) cx.notify(); }
      }
      if (now >= st.checkAt) {
        st.checkAt = now + CHECK_EVERY;
        const w = want();
        if (`${w.town.key}|${w.sky}|${w.season}` !== st.drawnKey && shown()) cx.notify();
      }
      let next = st.checkAt;
      for (const lane of lanes) if (st.laneAt[lane] != null) next = Math.min(next, st.laneAt[lane]);
      if (snowing) for (const at of Object.values(st.flurryAt)) next = Math.min(next, at);
      if (PERF.moveLoop) for (const o of [...st.cars, ...st.flurries]) if (o.endAt != null) next = Math.min(next, o.endAt);
      await nap(cx, Math.max(100, next - Date.now()));
    }
  }
  if (!checking()) cx.spawn((cx) => drive(cx));

  // The far sky: stars, and the sun or the moon, drawn by skyLayer() with the rest of the sidebar.
  // When the sidebar is taller than the building, the plain sky above the scene (`above` px) is sky
  // too: the far sky covers it (more stars, the sun or the moon at its share of the height), so they
  // stay spread over the whole sky instead of sliding down with the building.
  const sk = st.sky;
  // A new spare height is measured during layout, where nothing can be redrawn: it pokes this task,
  // which sleeps with no timer until then and redraws the sidebar.
  const poke = () => { const k = sk.kick; sk.kick = null; if (k) k(); };
  async function relayout(cx) {
    for (;;) {
      await new Promise((res) => { sk.kick = res; });
      cx.notify();
    }
  }
  if (!checking()) cx.spawn((cx) => relayout(cx));
  // above: the plain sky over the scene, in px (the sidebar's spare height).
  function setAbove(above) {
    const a = Math.max(0, Math.round(above));
    if (a === sk.above) return;
    sk.above = a;
    poke();
  }

  // The sky behind the sidebar's content, from its top down to the scene's ground: plain top color
  // over the spare height (`above`), then bands two cells tall from the top color to the bottom one
  // over the town band, and the far sky on top. The caller puts it first in the content (absolute at
  // its top), so the town and the building cover it.
  function skyLayer(u, width) {
    const { town, sky, season } = want();
    const wc = Math.ceil(width / u), above = sk.above;
    const [top, bottom] = skyColors(town, sky, season);
    const bands = Math.ceil(TOWN_H / 2);
    const els = [div().absolute().left(0).top(0).w(width).h(above).bg(top)];
    // Each band runs down to the bottom of the sky and the next one covers the rest. Bands that only
    // met edge to edge left a hairline gap now and then: with the window's zoom their edges land
    // between device pixels and round apart.
    const end = above + TOWN_H * u;
    for (let i = 0; i < bands; i++) {
      const y = above + i * 2 * u;
      els.push(div().absolute().left(0).top(y).w(wc * u).h(end - y).bg(mix(top, bottom, i / (bands - 1))));
    }
    if (!snowingIn(town, season)) els.push(...farSky(town, u, wc, sky === "night", sky === "sunset", above));
    return div().id("danji-skylayer").absolute().left(0).top(0).w(width).h(above + TOWN_H * u).overflow_hidden().children(els);
  }

  function height(u) { return (TOWN_H + STREET_H) * u; }

  function render(u, width) {
    const { town, sky, season } = want();
    const night = sky === "night";
    const time = night ? "night" : "day";
    const winter = season === "winter";
    const snowing = snowingIn(town, season);
    const resetKey = `${town.key}|${season}`;
    let changed = false;
    if (resetKey !== st.resetKey) {
      st.resetKey = resetKey;
      st.cars = [];
      st.laneAt = {};
      st.flurries = [];
      st.flurryAt = {};
      changed = true;
    }
    st.drawnKey = `${town.key}|${sky}|${season}`;
    st.u = u;
    st.width = width;
    if (shown() && (st.parked || changed)) wake();

    const wc = Math.ceil(width / u);
    const H = TOWN_H + STREET_H;
    const box = (x, y, w, h, c) => div().absolute().left(x * u).top(y * u).w(w * u).h(h * u).bg(c);
    const els = [];

    // The sky itself (its colors, stars, the sun or the moon) is skyLayer(), behind the whole sidebar.

    // Two clouds drift to and fro by day, each in its own side of the sky (the left one clear of the
    // sun), so they keep well apart: at the closest, about 0.6 of the width less 54 cells. None while
    // it snows: the sky is overcast.
    if (sky === "day" && !snowing) {
      const span = Math.max(6, Math.round(wc * 0.1));
      const clouds = [{ x0: Math.round(wc * 0.2), y: 5, span, period: 40000 },
        { x0: wc - CLOUD.w - 2, y: 12, span: -span, period: 52000 }];
      clouds.forEach((c, i) => {
        const x0 = c.x0;
        els.push(image(`mods/${MOD}/${CLOUD.file}`).id(`scene-cloud-${i}`).absolute()
          .left(x0 * u).top(c.y * u).w(CLOUD.w * u).h(CLOUD.h * u)
          .loop("left", { from: x0 * u, to: (x0 + c.span) * u, period: c.period }));
      });
    }

    // Black gulls at sunset, high over the skyline: each glides to and fro across the band (the gull
    // looks the same either way), flapping and bobbing as it goes.
    if (sky === "sunset" && !snowing) els.push(...gulls(u, wc));

    // The town: its parts back to front, bottoms on the ground line.
    for (const p of town.parts ?? []) {
      const file = `mods/${MOD}/${partFile(town.key, p.name, time, snowing)}`;
      const y = (TOWN_H - p.h) * u;
      const at = (x) => image(file).absolute().left(x * u).top(y).w(p.w * u).h(p.h * u);
      if (p.x === "tile") { for (let x = 0; x < wc; x += p.w) els.push(at(x)); continue; }
      els.push(at(partX(p, wc)));
    }

    // The street strip.
    const g = TOWN_H;
    const snowNight = "#c3cde0";
    const ground = winter ? (night ? snowNight : SNOW) : (town.ground?.[time] ?? (night ? "#3a4436" : "#8a9a6a"));
    els.push(box(0, g, wc, STREET_H, ground));
    const fields = town.street === "fields" || town.street === "olle";
    if (town.street === "olle") els.push(...olleStrip(box, wc, g, season, night));
    else if (fields) els.push(...fieldStrip(box, wc, g, season, night, ground));
    else els.push(...roadStrip(box, wc, g, season, night, town.keepLeft, snowing));

    // Four street trees along the back of the strip (none in a town with no seasons).
    const treeBottom = fields ? g + 1 : g + 3;
    for (const x of town.seasons === false ? [] : treeSpots(town, wc)) {
      els.push(treeView(season, u, 1, time).absolute().left(Math.round(x * u)).top(Math.round((treeBottom - TREE_H) * u)));
    }

    // The cars are traffic(), drawn behind the building's roof.

    // A warm wash over everything at sunset.
    if (sky === "sunset") els.push(box(0, 0, wc, H, "#ff8a3c1c"));

    return div().id("scene").relative().overflow_hidden().flex_none().w(width).h(height(u)).children(els);
  }

  // A looping one past its trip (the window was hidden, say) is left out, wherever its loop has got to.
  const unfinished = (o) => !(o.endAt <= Date.now());

  // The cars, far lane first, in a layer as big as the scene. The caller puts it behind the building's
  // roof, so whatever of the roof stands in front of the street strip hides a passing car. Each is
  // drawn at its start, then sent to its end.
  function traffic(u, width) {
    const { sky } = want();
    const g = TOWN_H, order = { far: 0, farm: 1, near: 2 };
    const els = [];
    if (PERF.moveLoop) st.cars = st.cars.filter(unfinished);
    for (const car of [...st.cars].sort((a, b) => order[a.lane] - order[b.lane])) {
      els.push(carEl(car, u, width, g, sky === "night"));
      if (!car.go) car.drawn = true;
    }
    const probe = calProbe();
    if (probe) els.push(probe);
    return div().id("scene-traffic").relative().overflow_hidden().w(width).h(height(u)).children(els);
  }

  // The falling snow, over the spare sky and the scene: the caller puts it at the top of the
  // sidebar's content, after the building's roof, so the flakes fall in front of everything up there.
  function snowfall(u, width) {
    const { town, sky, season } = want();
    const els = [];
    if (snowingIn(town, season)) {
      for (const layer of Object.keys(FLURRY)) {
        if (PERF.moveLoop) st.flurries = st.flurries.filter(unfinished);
        for (const f of st.flurries.filter((o) => o.layer === layer)) {
          els.push(flurryEl(f, u, width, sky === "night"));
          if (!f.go) f.drawn = true;
        }
      }
    }
    return div().id("scene-snowfall").absolute().left(0).top(0).w(width).h(sk.above + height(u))
      .overflow_hidden().children(els);
  }

  return { render, height, setAbove, skyLayer, traffic, snowfall };
}

// The far sky's pieces in cells of `u` px: still stars at night, spread over the whole width above
// the skyline and clear of the moon, and the sun by day and at sunset or the moon at night, in the
// top-left corner. above: the spare sky over the town band, in px (the layer's top is that far above
// the band). The band's own stars stay where they are; the spare sky gets more at the same spread
// (one in each STAR_COLS by STAR_ROWS cells); the sun or the moon keeps its share of the whole height.
const STAR_COLS = 18, STAR_ROWS = 14;
function farSky(town, u, wc, night, sunset, above = 0) {
  const T = TOWN_H * u, share = (T + above) / T;
  const box = (x, py, w, h, c) => div().absolute().left(x * u).top(py).w(w * u).h(h * u).bg(c);
  // A body (the sun or the moon) whose top is `y` cells into the band, kept at its share of the sky.
  const body = (art, x, y, halo) => {
    const py = Math.round(y * u * share);
    return [box(x - 2, py + 2 * u, art.w + 4, art.h - 4, halo), box(x + 2, py - 2 * u, art.w - 4, art.h + 4, halo),
      box(x - 1, py - u, art.w + 2, art.h + 2, halo),
      image(`mods/${MOD}/${art.file}`).absolute().left(x * u).top(py).w(art.w * u).h(art.h * u)];
  };
  const els = [];
  if (night) {
    const mx = 6, my = 3, moonTop = Math.round(my * u * share);
    // Most stars twinkle, each at its own pace (a stable hash of where it is); one in five holds still.
    const star = (x, py, big) => {
      const h = hash(x * 13 + 5, Math.round(py / u) + 17);
      const twinkle = (e, low) => (h % 5 === 0 ? e
        : e.loop("opacity", { from: 1, to: low, period: 1400 + (h >>> 4) % 2600, easing: "ease-in-out" }));
      const s = div().id(`star-${x}-${py}`).absolute().left(0).top(0);
      if (big) {
        els.push(twinkle(s.child(box(x - 1, py, 3, 1, "#c9d6ff88")).child(box(x, py - u, 1, 3, "#c9d6ff88")), 0.1),
          box(x, py, 1, 1, "#fff8dc"));
      } else {
        els.push(twinkle(s.child(box(x, py, 1, 1, (x + Math.round(py / u)) % 3 ? "#e8eeffcc" : "#fff3c8")), 0.2));
      }
    };
    for (const [x, y, big] of starSpots(town, wc)) star(x, above + y * u, big);
    // The spare sky: a star in each STAR_COLS by STAR_ROWS cells, placed by a stable hash, clear of the moon.
    const rows = Math.floor(above / u);
    for (let gy = 0; gy + 2 < rows; gy += STAR_ROWS) {
      for (let gx = 0; gx < wc; gx += STAR_COLS) {
        const h = hash(gx * 7 + 3, gy + 11);
        const x = gx + 1 + (h % (STAR_COLS - 2)), y = gy + 1 + ((h >> 5) % (STAR_ROWS - 2));
        if (y >= rows - 1 || x >= wc - 1) continue;
        const py = y * u;
        if (x > mx - 3 && x < mx + MOON.w + 3 && py > moonTop - 3 * u && py < moonTop + (MOON.h + 3) * u) continue;
        star(x, py, h % 7 === 0);
      }
    }
    els.push(...body(MOON, mx, my, "#dfe6ff0c"));
  } else {
    els.push(...body(SUN, 5, sunset ? 4 : 2, sunset ? "#ffcf8a40" : "#fff6d020"));
  }
  return els;
}

// The gulls: a wings-up and a wings-down silhouette ("#" a cell), shown in turn.
const GULL_UP = ["#.......#", ".##...##.", "...#.#...", "....#...."];
const GULL_DOWN = ["", "..##.##..", ".#..#..#.", "#.......#"];
const GULL_INK = "#1d1720";
const GULLS = [
  { y: 4, from: -0.1, to: 0.9, period: 46000, flap: 620, bob: 2600 },
  { y: 8, from: 0.05, to: 1.0, period: 58000, flap: 540, bob: 3100 },
  { y: 6, from: 0.95, to: -0.05, period: 52000, flap: 700, bob: 2900 },
];
function gullArt(rows, u) {
  const out = [];
  rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === "#") out.push(div().absolute().left(x * u).top(y * u).w(u).h(u).bg(GULL_INK)); });
  return out;
}
function gulls(u, wc) {
  const W = GULL_UP[0].length, H = GULL_UP.length;
  return GULLS.map((g, i) => {
    const wing = (rows, from, to) => div().id(`gull-${i}-${from}`).absolute().left(0).top(0).w(W * u).h(H * u)
      .children(gullArt(rows, u)).loop("opacity", { from, to, period: g.flap, easing: "linear" });
    const bird = div().id(`gull-${i}-bob`).absolute().left(0).w(W * u).h(H * u)
      .loop("top", { from: 0, to: u, period: g.bob })
      // Overdriven past 0..1 (clamped when drawn), so each pose holds and the swap is quick.
      .child(wing(GULL_UP, 4, -3)).child(wing(GULL_DOWN, -3, 4));
    return div().id(`gull-${i}`).absolute().top(g.y * u).w(W * u).h((H + 1) * u)
      .loop("left", { from: Math.round(g.from * wc) * u, to: Math.round(g.to * wc) * u, period: g.period, easing: "linear" })
      .child(bird);
  });
}

// A town part's left edge in cells: from the left, from the right, or at a share of the width.
function partX(p, wc) {
  if (p.x?.left != null) return p.x.left;
  if (p.x?.right != null) return wc - p.x.right - p.w;
  if (p.x?.at != null) return Math.round(p.x.at * wc);
  return 0;
}

// Where the four street trees stand: one in each quarter of the width, each where it hides the
// least of the town's landmarks (tall ones count more), nearest the quarter's middle on a tie.
const spotCache = new Map();
function treeSpots(town, wc) {
  const key = `${town.key}|${wc}`;
  if (spotCache.has(key)) return spotCache.get(key);
  const parts = (town.parts ?? []).filter((p) => p.x !== "tile")
    .map((p) => ({ a: partX(p, wc), b: partX(p, wc) + p.w, h: p.h }));
  const cost = (x) => parts.reduce((n, p) => n + Math.max(0, Math.min(x + TREE_W - 2, p.b) - Math.max(x + 2, p.a)) * p.h, 0);
  const spots = [];
  for (let q = 0; q < 4; q++) {
    const lo = Math.round((q * wc) / 4) + 1, hi = Math.round(((q + 1) * wc) / 4) - TREE_W - 1;
    const mid = (lo + hi) / 2;
    let best = Math.round(mid), bestCost = Infinity;
    for (let x = lo; x <= hi; x++) {
      const c = cost(x) + Math.abs(x - mid) * 0.5;
      if (c < bestCost) { best = x; bestCost = c; }
    }
    spots.push(best);
  }
  spotCache.set(key, spots);
  return spots;
}

// Where the night's still stars go: one in each strip of nine cells, at a height the skyline leaves
// open (each part's `tops`, else its whole box) and clear of the moon's corner, so they spread
// from edge to edge. [x, y, big] in cells.
const starCache = new Map();
function starSpots(town, wc) {
  const key = `${town.key}|${wc}`;
  if (starCache.has(key)) return starCache.get(key);
  // The first row of each column that the skyline covers.
  const open = new Array(wc).fill(TOWN_H);
  for (const p of town.parts ?? []) {
    const top = (i) => TOWN_H - p.h + (p.tops?.[i] ?? 0);
    if (p.x === "tile") {
      for (let x = 0; x < wc; x++) open[x] = Math.min(open[x], top(x % p.w));
      continue;
    }
    const a = partX(p, wc);
    for (let i = 0; i < p.w; i++) if (a + i >= 0 && a + i < wc) open[a + i] = Math.min(open[a + i], top(i));
  }
  const STEP = 9, seed = TOWNS.indexOf(town) + 1;
  const out = [];
  for (let s = 0; s * STEP < wc - 3; s++) {
    for (let k = 0; k < 10; k++) {
      const h = hash(seed * 101 + s, k + 1);
      const big = (h >>> 20) % 4 === 0;
      const r = big ? 1 : 0;
      const x = s * STEP + 1 + (h % (STEP - 3));
      const y = 1 + ((h >>> 8) % 18);
      if (x + r >= wc || (x - r < 21 && y - r < 16)) continue;
      // A free row between the star and the skyline, beside it too.
      let clear = true;
      for (let c = x - r - 1; c <= x + r + 1; c++) if (c >= 0 && c < wc && y + r + 1 >= open[c]) clear = false;
      if (!clear) continue;
      out.push([x, y, big]);
      break;
    }
  }
  starCache.set(key, out);
  return out;
}

function carEl(car, u, width, g, night) {
  const art = VEHICLES[car.kind];
  const w = art.rows[0].length, h = art.rows.length;
  const W = w + BEAM;
  const bottom = car.lane === "far" ? g + 9 : car.lane === "near" ? g + 13 : g + 10;
  const right = car.dir > 0;
  const pal = vehiclePalette(car, night);
  const body = div().absolute().left((right ? 0 : BEAM) * u).top(0).w(w * u).h(h * u)
    .children(paint(rectsOf(art.rows), pal, u, right ? 0 : w));
  const kids = [body];
  if (night) {
    const bx = right ? w : 0;
    const ly = art.light;
    kids.push(div().absolute().left(bx * u).top(ly * u).w(BEAM * u).h(u).bg("#fff2b04a"));
    kids.push(div().absolute().left((right ? w : 2) * u).top((ly - 1) * u).w((BEAM - 2) * u).h(3 * u).bg("#fff2b022"));
  }
  const start = right ? -W * u : width;
  const end = right ? width : -W * u;
  const el = div().id(car.id).absolute().top((bottom - h) * u).w(W * u).h(h * u).children(kids);
  if (car.lp) {
    const x = (p) => start + (end - start) * p;
    return el.left(start).loop("left", { from: x(car.lp.from), to: x(car.lp.to), period: CLOCK_P, easing: "linear" });
  }
  return el.left(car.go ? end : start).transition("left", { duration: car.dur, easing: "linear" });
}

// The falling snow's layers: far flakes small and slow, near ones bigger and quicker. speed: cells a
// second; sway: how far a curtain swings to either side, in cells, every `period` ms.
const FLURRY = {
  far: { speed: 5, sway: 1, period: 3600 },
  near: { speed: 9, sway: 2, period: 2600 },
};

// A curtain of falling snow: rows of SNOWFALL tiles across the scene, each row set off by its own
// amount and the two tile variants taken in turn, so the pattern never lines up. It falls by a
// `transition` on its top and sways by a `loop` on its inner layer's left.
function flurryEl(f, u, width, night) {
  const L = FLURRY[f.layer], tw = SNOWFALL.w, th = SNOWFALL.h;
  const wc = Math.ceil(width / u) + 2 * L.sway;
  const time = night ? "night" : "day";
  const tiles = [];
  for (let r = 0; r < f.rows; r++) {
    const shift = (f.seed * 17 + r * 23) % tw;
    for (let c = 0; c * tw - shift < wc; c++) {
      const variant = (c + r + f.seed) % 2 ? "b" : "a";
      tiles.push(image(`mods/${MOD}/${snowfallFile(f.layer, variant, time)}`).absolute()
        .left((c * tw - shift - L.sway) * u).top(r * th * u).w(tw * u).h(th * u));
    }
  }
  const h = f.rows * th * u;
  const sway = div().id(`${f.id}-sway`).absolute().left(0).top(0).w(width).h(h)
    .loop("left", { from: -L.sway * u, to: L.sway * u, period: L.period }).children(tiles);
  const el = div().id(f.id).absolute().left(0).w(width).h(h).child(sway);
  if (f.lp) {
    const y = (p) => (f.from + (f.to - f.from) * p) * u;
    return el.top(f.from * u).loop("top", { from: y(f.lp.from), to: y(f.lp.to), period: CLOCK_P, easing: "linear" });
  }
  return el.top((f.go ? f.to : f.from) * u).transition("top", { duration: f.dur, easing: "linear" });
}

// deep: a town with snow in winter (snowingIn): deep snow over the sidewalk, banks shovelled up
// along both curbs, the road packed white with grey ruts where the wheels run and a little slush.
function roadStrip(box, wc, g, season, night, keepLeft, deep = false) {
  if (deep) return deepRoad(box, wc, g, night);
  const winter = season === "winter";
  const walk = winter ? (night ? "#b6c1d4" : "#e8eef5") : (night ? "#5d5f70" : "#d7d0c3");
  const joint = winter ? (night ? "#a6b1c6" : "#d3dce7") : (night ? "#4f5162" : "#c1b8a9");
  const curb = night ? "#464958" : "#9a948a";
  const asphalt = night ? "#262a36" : "#585d67";
  const dash = keepLeft ? (night ? "#a9adb6" : "#f2f2ec") : (night ? "#a88f3e" : "#f0c446");
  const nearCurb = winter ? (night ? "#c3cde0" : SNOW) : (night ? "#4e5060" : "#b4aea3");
  const els = [];
  els.push(box(0, g + 1, wc, 3, walk));
  for (let x = 3; x < wc; x += 7) els.push(box(x, g + 1, 1, 3, joint));
  els.push(box(0, g + 4, wc, 1, curb));
  els.push(box(0, g + 5, wc, 8, asphalt));
  for (let x = 1; x < wc; x += 8) els.push(box(x, g + 9, 4, 1, dash));
  els.push(box(0, g + 13, wc, 1, nearCurb));
  if (winter) {
    // Plowed snow along both curbs.
    const pile = night ? "#b3bdd0" : "#eef3f8";
    for (let x = 0; x < wc; x += 9) {
      els.push(box(x, g + 5, 3 + (hash(x, 7) % 4), 1, pile));
      els.push(box(x + 4, g + 12, 2 + (hash(x, 9) % 4), 1, pile));
    }
  }
  return els;
}

function deepRoad(box, wc, g, night) {
  const snow = night ? "#c3cde0" : SNOW, shade = night ? "#a9b3c9" : "#dbe3ec";
  const packed = night ? "#8f98ae" : "#d3d9e1", rut = night ? "#6d758b" : "#a7aeb8";
  const slush = night ? "#7b7686" : "#bbb1a3";
  const els = [box(0, g + 1, wc, 4, snow), box(0, g + 5, wc, 8, packed)];
  // Two ruts in each lane, broken where the snow has drifted over, slush here and there.
  for (const y of [g + 7, g + 8, g + 10, g + 11]) {
    for (let x = 0; x < wc; x += 6) els.push(box(x + (hash(x, y) % 2), y, 4 + (hash(x, y + 3) % 2), 1, rut));
  }
  for (let x = 4; x < wc; x += 17) els.push(box(x + (hash(x, 5) % 5), g + 9, 2, 1, slush));
  // The banks: lumpy, two to three cells high along the far curb, one to two along the near one.
  for (let x = 0; x < wc; x += 3) {
    const far = 2 + (hash(x, 31) % 2), near = 1 + (hash(x, 37) % 2);
    els.push(box(x, g + 6 - far, 3, far, snow), box(x, g + 5, 3, 1, shade));
    els.push(box(x, g + 14 - near, 3, near, snow));
  }
  return els;
}

// Jeju's olle: a narrow lane of packed earth and gravel between two batdam, the island's walls of
// loose black basalt (rounded stones, light between some of them); over the far wall the tangerine
// orchard's rows (in flower in spring, green in summer, hung with fruit in autumn and winter), grass
// under the near one. Snow on the wall tops and the fields in winter.
function olleStrip(box, wc, g, season, night) {
  const winter = season === "winter";
  const d = (c, k = 0.45) => dim(c, night, k);
  const stone = d("#4a4950"), stoneHi = d("#66656c"), stoneDk = d("#2f2e34");
  const lane = winter ? (night ? "#aab4c6" : "#e6e9ec") : d("#b59a72");
  const gravel = winter ? (night ? "#929bb0" : "#cfd3d8") : d("#97805c");
  const grass = winter ? (night ? "#b6c0d2" : "#eef3f8") : d(season === "autumn" ? "#8f9a4a" : "#6fa850");
  const leaf = d("#2f6a37"), leafHi = d("#3f7d3c");
  const dot = { spring: d("#fbf7ee", 0.3), summer: d("#9cb848"), autumn: d("#f08a24", 0.3), winter: d("#f08a24", 0.3) }[season];
  const snow = night ? "#c3cde0" : SNOW;
  const els = [];
  // the orchard behind the far wall: a row of little round tangerine trees on short trunks, hung with
  // fruit (bright orange in autumn and winter, a few snowflakes on top; white flowers in spring;
  // small green fruit in summer)
  els.push(box(0, g + 1, wc, 4, grass));
  const fruitHi = d("#ffc46a", 0.3), trunk = d("#5e4230");
  for (let x = 1; x < wc; x += 7) {
    els.push(box(x + 1, g + 1, 4, 1, leaf), box(x, g + 2, 6, 2, leaf), box(x + 1, g + 1, 2, 1, leafHi), box(x + 1, g + 2, 1, 1, leafHi),
      box(x + 2.5, g + 4, 1, 1, trunk));
    const spots = [[x + 3, g + 1], [x + 1, g + 2], [x + 4, g + 2], [x + 2, g + 3], [x + 5, g + 3], [x + 3, g + 3]];
    spots.forEach(([fx, fy], k) => {
      if (season === "summer" && k % 2) return;
      els.push(box(fx, fy, 1, 1, dot));
      if ((season === "autumn" || season === "winter") && k % 3 === 0) els.push(box(fx, fy, 0.5, 0.5, fruitHi));
    });
    if (winter) els.push(box(x + 1, g + 1, 2, 0.5, snow), box(x + 4, g + 1.5, 1, 0.5, snow));
  }
  // a batdam: two courses of rounded stones, staggered, a gap of light here and there
  const wall = (y, seed) => {
    els.push(box(0, y, wc, 2, stoneDk));
    for (let r = 0; r < 2; r++) {
      for (let x = -(r * 2) - (hash(seed, r) % 3); x < wc; ) {
        const w = 2 + (hash(x, seed + r) % 3);
        els.push(box(x, y + r, w - 0.5, 1, stone));
        if (hash(x, seed + r + 7) % 3 === 0) els.push(box(x, y + r, Math.min(1.5, w - 0.5), 0.5, stoneHi));
        x += w;
      }
    }
    if (winter) for (let x = 0; x < wc; x += 3) els.push(box(x, y - 0.5, 2 + (hash(x, seed) % 2), 0.5, snow));
  };
  wall(g + 5, 11);
  // the lane: packed earth with gravel along its edges and a worn middle
  els.push(box(0, g + 7, wc, 3, lane));
  for (let x = 1; x < wc; x += 3) els.push(box(x + (hash(x, 5) % 2), g + 7 + (hash(x, 6) % 2) * 2, 1, 1, gravel));
  wall(g + 10, 23);
  els.push(box(0, g + 12, wc, 2, grass));
  return els;
}

function fieldStrip(box, wc, g, season, night, ground) {
  const looks = {
    spring: ["#9bd0c6", "#74bf63"],
    summer: ["#3f8e3b", "#5aa94b"],
    autumn: ["#d8a838", "#efc95c"],
    winter: [SNOW, "#d8d2c4"],
  };
  const [base, row] = looks[season].map((c) => dim(c, night, season === "winter" ? 0.3 : 0.45));
  const bund = season === "winter" ? (night ? "#b0bacd" : "#e1e8f0") : ground;
  const lane = season === "winter" ? (night ? "#aab4c6" : "#e3e7eb") : dim("#c9b58c", night);
  const rut = season === "winter" ? (night ? "#8e93a0" : "#bab3a6") : dim("#b29d74", night);
  const els = [];
  const paddies = (y0, h, seed) => {
    els.push(box(0, y0, wc, h, base));
    for (let y = y0 + 1; y < y0 + h; y += 2) els.push(box(0, y, wc, 1, row));
    for (let x = (hash(seed) % 9) + 4; x < wc; x += 20 + (hash(x, seed) % 9)) els.push(box(x, y0, 1, h, bund));
  };
  paddies(g + 1, 5, 3);
  els.push(box(0, g + 6, wc, 1, bund));
  els.push(box(0, g + 7, wc, 3, lane));
  els.push(box(0, g + 7, wc, 1, rut), box(0, g + 9, wc, 1, rut));
  els.push(box(0, g + 10, wc, 1, bund));
  paddies(g + 11, 3, 5);
  return els;
}
