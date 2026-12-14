// Estimates how many plain one-color rect divs could be merged (same parent, same color, opaque,
// exact edge-adjacent, nothing different drawn between them in z-order overlapping) or dropped (fully covered by a later opaque rect).
globalThis.localStorage = { m: {}, getItem(k) { return this.m[k] ?? null; }, setItem(k, v) { this.m[k] = String(v); }, removeItem(k) { delete this.m[k]; } };
const { S } = await import("./stub/stats.js");
const { H } = await import("./stub/herdr.js");
const Danji = (await import("./mod/main.js")).default;
const { TOWNS } = await import("./mod/towns.js");
const cx = { spawn() {}, timer: { after() {}, every() {} }, notify() {}, sleep: () => new Promise(() => {}) };
const ST = ["working", "blocked", "done", "idle"];
function plain(n) { // returns {x,y,w,h,c} or null
  if (n.kind !== "div" || n.kids.length) return null; const r = {};
  for (const [m, v] of n.calls) { if (m === "absolute") continue; if (["left", "top", "w", "h", "bg"].includes(m)) r[m] = v; else return null; }
  if (r.bg == null || r.left == null || r.top == null || r.w == null || r.h == null || (typeof r.bg === "string" && r.bg.length > 7)) return null;
  return { x: r.left, y: r.top, w: r.w, h: r.h, c: r.bg };
}
const ov = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
function optimise(list) { // list: entries {r (plain or null), box(any child bbox unknown -> null)}
  let removed = 0;
  // occlusion: rect i fully covered by a later plain rect
  for (let i = 0; i < list.length; i++) { const a = list[i].r; if (!a) continue;
    for (let j = i + 1; j < list.length; j++) { const b = list[j].r; if (b && b.x <= a.x && b.y <= a.y && b.x + b.w >= a.x + a.w && b.y + b.h >= a.y + a.h) { list[i].r = null; list[i].dead = true; removed++; break; } } }
  list = list.filter((e) => !e.dead);
  let changed = true;
  while (changed) { changed = false;
    for (let i = 0; i < list.length; i++) { const a = list[i].r; if (!a) continue;
      for (let j = i + 1; j < list.length; j++) { const b = list[j].r; if (!b || b.c !== a.c) continue;
        let m = null;
        if (a.y === b.y && a.h === b.h && (a.x + a.w === b.x || b.x + b.w === a.x)) m = { x: Math.min(a.x, b.x), y: a.y, w: a.w + b.w, h: a.h, c: a.c };
        else if (a.x === b.x && a.w === b.w && (a.y + a.h === b.y || b.y + b.h === a.y)) m = { x: a.x, y: Math.min(a.y, b.y), w: a.w, h: a.h + b.h, c: a.c };
        if (!m) continue;
        // anything between i and j (non-plain counts as unknown -> blocks) overlapping m blocks
        let ok = true; for (let k = i + 1; k < j; k++) { const e = list[k].r; if (!e || ov(e, m)) { ok = false; break; } }
        if (!ok) continue;
        list[i].r = m; list.splice(j, 1); removed++; changed = true; j--; }
    } }
  return removed;
}
function walk(n) { let total = 1, saved = 0;
  const list = n.kids.map((k) => ({ r: plain(k) }));
  for (const k of n.kids) { const s = walk(k); total += s.total; saved += s.saved; }
  saved += optimise(list); return { total, saved }; }
function run(town, sky, season, nAg) {
  H.spaces = [{ id: "s0", name: "a", active: true }]; H.agents = Array.from({ length: nAg }, (_, i) => ({ space: "s0", status: ST[i % 4], address: "a" + i, pane: "p", program: { key: "claude" } }));
  const v = new Danji(); v.init({}, cx); Object.assign(v.state, { town, sky, season }); v.width = 290; v.height = 900; v.scene.setAbove(200);
  S.reset(); const root = v.render(cx).__node; const r = walk(root); return { town, sky, season, els: S.els, mergeable: r.saved, after: S.els - r.saved };
}
for (const t of TOWNS) console.log(JSON.stringify(run(t.key, "day", "summer", 4)));
for (const t of ["paris", "jeju", "seoul"]) console.log(JSON.stringify(run(t, "night", "winter", 4)));
