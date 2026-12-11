// Small drawing helpers shared by the building and its rooms. Everything is placed in art cells:
// u is the screen px per cell, and x, y, w, h are cells.
import { div, image } from "gpui-kit";
import { settings } from "herdr";
import { MOD } from "./mod-name.js";

// A filled rectangle at a cell position inside a relative parent. Nothing more may be chained on
// it (flat() below may widen it or leave it out); a rectangle that gets more styling (rounded,
// opacity, an id, a handler, motion) is a shape().
const PLAIN = new WeakMap();
export function rect(u, x, y, w, h, color) {
  const l = x * u, t = y * u, pw = w * u, ph = h * u;
  const el = div().absolute().left(l).top(t).w(pw).h(ph).bg(color);
  PLAIN.set(el, { l, t, w: pw, h: ph, c: color });
  return el;
}
// The same rectangle, to be styled further by the caller.
export const shape = (u, x, y, w, h, color) => div().absolute().left(x * u).top(y * u).w(w * u).h(h * u).bg(color);
// An empty box at a cell position (for children, motion or hit areas).
export const box = (u, x, y, w, h) => div().absolute().left(x * u).top(y * u).w(w * u).h(h * u);
// One of this mod's own pictures, by its path inside the mod folder.
export const art = (file) => image(`mods/${MOD}/${file}`);

// Fewer elements for the same picture. Herdr redraws the whole window about 30 times a second while
// anything moves, and each frame costs about as much as the elements it has to lay out and paint,
// so flat(list) (children of one parent, in paint order) gives back the list with its rect()s
// joined and pruned:
// - two rects of one color in one row (or one column) that meet edge to edge become one, when
//   nothing painted between them overlaps the later one;
// - with `opaque` (no opacity on the parent or above it), a rect that an opaque rect painted later
//   covers is left out.
// Everything else (shapes, pictures, boxes with children) stays as and where it is.
//
// Only where the picture stays the same to the device pixel. Herdr rounds each element's left
// and top (from its parent's) and its width and height to whole device pixels, each on its own,
// so two rects that meet in cells may not meet on screen (a hairline gap, or one pixel over), and
// one long rect can end a pixel off where the short ones did. So each change is checked in device
// pixels at the window's zoom, on a 1x and on a 2x screen, and a value that falls on half a pixel
// (which could round either way) never counts as meeting or covering.
//
// Working it out takes too long for a render (Herdr stops one that runs past about 50 ms), so a
// list seen for the first time is drawn as it is and worked out afterwards by planner() (a task
// Danji starts), which then redraws; the answer is kept for the next renders of the same list.
const TIE = 1e-4;
function snap(v) {
  const f = Math.floor(v), d = v - f;
  if (Math.abs(d - 0.5) < TIE) return NaN;
  return d > 0.5 ? f + 1 : f;
}
const opaqueColor = (c) => typeof c === "string" && (c.length === 7 || (c.length === 9 && c.endsWith("ff")));

// A rect's edges in device px, [x0, x1, y0, y1] for each scale in turn (NaN where a value falls on
// half a pixel).
function edges(r, zs) {
  if (r.d) return r.d;
  const d = [];
  for (const z of zs) {
    const x0 = snap(r.l * z), y0 = snap(r.t * z);
    d.push(x0, x0 + snap(r.w * z), y0, y0 + snap(r.h * z));
  }
  return (r.d = d);
}
// a and b (one color, one row or column) as one rect, or null. pos/len: "l"/"w" or "t"/"h"; o: 0
// for x, 2 for y in edges().
function joined(a, b, pos, len, o, zs) {
  const lo = Math.min(a[pos], b[pos]), hi = Math.max(a[pos] + a[len], b[pos] + b[len]);
  const m = { l: a.l, t: a.t, w: a.w, h: a.h, c: a.c };
  m[pos] = lo; m[len] = hi - lo;
  const A = edges(a, zs), B = edges(b, zs), M = edges(m, zs);
  for (let i = o; i < A.length; i += 4) {
    // They must meet exactly (no gap, no overlap) and the joined one must cover just the two.
    if (!(A[i + 1] === B[i] || B[i + 1] === A[i])) return null;
    if (M[i] !== Math.min(A[i], B[i]) || M[i + 1] !== Math.max(A[i + 1], B[i + 1])) return null;
  }
  return m;
}
// Whether b covers a on screen.
function covers(b, a, zs) {
  const A = edges(a, zs), B = edges(b, zs);
  for (let i = 0; i < A.length; i += 4) {
    if (!(B[i] <= A[i] && B[i + 1] >= A[i + 1] && B[i + 2] <= A[i + 2] && B[i + 3] >= A[i + 3])) return false;
  }
  return true;
}
// Whether a and b may share a device pixel (a tie counts as sharing).
function touches(a, b, zs) {
  if (a.l > b.l + b.w + 1 || b.l > a.l + a.w + 1 || a.t > b.t + b.h + 1 || b.t > a.t + a.h + 1) return false;
  const A = edges(a, zs), B = edges(b, zs);
  for (let i = 0; i < A.length; i += 4) {
    if (!(A[i] >= B[i + 1] || B[i] >= A[i + 1] || A[i + 2] >= B[i + 3] || B[i + 2] >= A[i + 3])) return true;
  }
  return false;
}

// What to do with a list, worked out from its rects (null for anything else): { drop: indices to
// leave out, set: index -> its rect's new box }. Joins are looked for among the next REACH rects only
// (the pieces of one run are drawn close together).
const REACH = 12;
const CELL = 24; // px per bucket when looking for a cover
const near = (a, b) => Math.abs(a - b) < 1e-6;
function plan(recs, opaque, zs) {
  const n = recs.length;
  const r = recs.map((x) => x && { l: x.l, t: x.t, w: x.w, h: x.h, c: x.c });
  const dead = new Uint8Array(n);
  const set = new Map();
  // Covered rects: a cover holds the covered one's top-left corner, so look only at the later
  // opaque rects over that spot.
  if (opaque) {
    const grid = new Map();
    for (let i = n - 1; i >= 0; i--) {
      const a = r[i];
      if (!a) continue;
      const hits = grid.get(Math.floor(a.l / CELL) * 65536 + Math.floor(a.t / CELL));
      if (hits) for (const b of hits) if (covers(b, a, zs)) { dead[i] = 1; break; }
      if (!opaqueColor(a.c) || !(a.w > 0 && a.h > 0)) continue;
      const x1 = Math.floor((a.l + a.w) / CELL), y1 = Math.floor((a.t + a.h) / CELL);
      for (let gx = Math.floor(a.l / CELL); gx <= x1; gx++) {
        for (let gy = Math.floor(a.t / CELL); gy <= y1; gy++) {
          const k = gx * 65536 + gy, list = grid.get(k);
          if (list) list.push(a); else grid.set(k, [a]);
        }
      }
    }
  }
  // Joins. Anything that isn't a rect between two rects keeps them apart (it could be anywhere), and
  // b moves down to a's place in the paint order, so nothing painted between may overlap it.
  const clear = (i, j, b) => {
    for (let k = i + 1; k < j; k++) if (!dead[k] && touches(r[k], b, zs)) return false;
    return true;
  };
  for (let pass = 0, changed = true; changed && pass < 3; pass++) {
    changed = false;
    for (let i = 0; i < n; i++) {
      if (!r[i] || dead[i]) continue;
      for (let j = i + 1, end = Math.min(n, i + 1 + REACH); j < end; j++) {
        const b = r[j];
        if (!b) break;
        if (dead[j]) continue;
        const a = r[i];
        if (a.c !== b.c) continue;
        let m = null;
        if (near(a.t, b.t) && near(a.h, b.h) && (near(a.l + a.w, b.l) || near(b.l + b.w, a.l))) m = joined(a, b, "l", "w", 0, zs);
        else if (near(a.l, b.l) && near(a.w, b.w) && (near(a.t + a.h, b.t) || near(b.t + b.h, a.t))) m = joined(a, b, "t", "h", 2, zs);
        if (!m || !clear(i, j, b)) continue;
        r[i] = m; set.set(i, m); dead[j] = 1; set.delete(j); changed = true;
        j = i; end = Math.min(n, i + 1 + REACH); // a grew: look again from the start
      }
    }
  }
  const drop = [];
  for (let i = 0; i < n; i++) if (dead[i]) drop.push(i);
  return { drop, set };
}

// Plans kept by list length, the latest few each, with the rects they were made for. A list is
// matched by comparing its rects, which is quick next to working a plan out.
const kept = new Map();
const KEEP = 6;
const waiting = [];
let wake = null;
const same = (x, y) => x === y || (x !== null && y !== null && x.l === y.l && x.t === y.t && x.w === y.w && x.h === y.h && x.c === y.c);
function find(recs, zoom, opaque) {
  for (const p of kept.get(recs.length) ?? []) {
    if (p.zoom !== zoom || p.opaque !== opaque) continue;
    let ok = true;
    for (let i = 0; i < recs.length && ok; i++) ok = same(p.recs[i], recs[i]);
    if (ok) return p;
  }
  return null;
}
export function flat(list, opaque = true) {
  const zoom = Number(settings()?.zoom ?? 1) || 1;
  const recs = [];
  let any = false;
  for (const el of list) {
    const r = PLAIN.get(el) ?? null;
    recs.push(r);
    if (r) any = true;
  }
  if (!any) return list;
  const p = find(recs, zoom, opaque);
  if (!p) {
    if (waiting.length < 64 && !waiting.some((w) => w.zoom === zoom && w.opaque === opaque && w.recs.length === recs.length
      && w.recs.every((x, i) => same(x, recs[i])))) {
      waiting.push({ recs: recs.map((x) => x && { l: x.l, t: x.t, w: x.w, h: x.h, c: x.c }), zoom, opaque });
      if (wake) { const w = wake; wake = null; w(); }
    }
    return list;
  }
  if (!p.drop.length && !p.set.size) return list;
  const gone = new Uint8Array(list.length);
  for (const i of p.drop) gone[i] = 1;
  const out = [];
  for (let i = 0; i < list.length; i++) {
    if (gone[i]) continue;
    const el = list[i], m = p.set.get(i);
    if (m) {
      const r = recs[i];
      if (m.l !== r.l) el.left(m.l);
      if (m.t !== r.t) el.top(m.t);
      if (m.w !== r.w) el.w(m.w);
      if (m.h !== r.h) el.h(m.h);
    }
    out.push(el);
  }
  return out;
}

// The task that works out the plans flat() is waiting for, one at a time with a breath between,
// and redraws when a batch is done. Danji's block starts it in init (cx.spawn(planner)).
export async function planner(cx) {
  for (;;) {
    if (!waiting.length) await new Promise((res) => { wake = res; });
    while (waiting.length) {
      const w = waiting.shift();
      if (!find(w.recs, w.zoom, w.opaque)) {
        const p = { ...plan(w.recs, w.opaque, [w.zoom, w.zoom * 2]), recs: w.recs, zoom: w.zoom, opaque: w.opaque };
        const list = kept.get(w.recs.length) ?? [];
        list.unshift(p);
        if (list.length > KEEP) list.pop();
        kept.set(w.recs.length, list);
      }
      await cx.sleep(15);
    }
    cx.notify();
  }
}

// Mixes two #rrggbb colors: t = 0 gives a, 1 gives b.
export function mix(a, b, t) {
  const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
}

// A stable small number from a string (an agent's address, a space's id).
export function hash(text) {
  let h = 7;
  for (const ch of String(text)) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return h;
}

// A 3x5 pixel font for digits, drawn with one div per lit run of a row.
const GLYPHS = {
  0: ["111", "101", "101", "101", "111"],
  1: ["010", "110", "010", "010", "111"],
  2: ["111", "001", "111", "100", "111"],
  3: ["111", "001", "011", "001", "111"],
  4: ["101", "101", "111", "001", "001"],
  5: ["111", "100", "111", "001", "111"],
  6: ["111", "100", "111", "101", "111"],
  7: ["111", "001", "010", "010", "010"],
  8: ["111", "101", "111", "101", "111"],
  9: ["111", "101", "111", "001", "111"],
};

// The width in cells of `text` drawn by digits() at `scale`.
export const digitsWidth = (text, scale) => String(text).length * 4 * scale - scale;

// Digits at cell (x, y), each glyph cell `scale` cells big, one cell gap between glyphs (times scale).
export function digits(u, x, y, text, scale, color) {
  const out = [];
  [...String(text)].forEach((ch, i) => {
    const g = GLYPHS[ch];
    if (!g) return;
    g.forEach((row, r) => {
      let c = 0;
      while (c < 3) {
        if (row[c] !== "1") { c++; continue; }
        let e = c;
        while (e < 3 && row[e] === "1") e++;
        out.push(rect(u, x + (i * 4 + c) * scale, y + r * scale, (e - c) * scale, scale, color));
        c = e;
      }
    });
  });
  return out;
}
