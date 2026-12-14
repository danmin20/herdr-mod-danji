globalThis.localStorage = { m: {}, getItem(k) { return this.m[k] ?? null; }, setItem(k, v) { this.m[k] = String(v); }, removeItem(k) { delete this.m[k]; } };
const { S } = await import("./stub/stats.js");
const { H } = await import("./stub/herdr.js");
const Danji = (await import("./mod/main.js")).default;
const { TOWNS } = await import("./mod/towns.js");
const scene = await import("./mod/scene.js");
const ST = ["working", "blocked", "done", "idle"];
function fixture(n, spacesN) {
  H.spaces = Array.from({ length: spacesN }, (_, i) => ({ id: `s${i}`, name: `space ${i}`, folder: `/x/${i}`, active: i === 0, branch: "main" }));
  H.agents = Array.from({ length: n }, (_, i) => ({ space: `s${i % spacesN}`, status: ST[i % 4], address: `a${i}`, pane: `p${i}`, program: { key: "claude" }, since: i, seq: i }));
}
const cx = { spawn() {}, timer: { after() {}, every() {} }, notify() {}, sleep: () => new Promise(() => {}) };
function measure(town, sky, season, n, spacesN, above = 200) {
  fixture(n, spacesN);
  const v = new Danji(); v.init({}, cx);
  v.state.town = town; v.state.sky = sky; v.state.season = season;
  v.width = 290; v.height = 900; v.scene.setAbove(above);
  S.reset(); v.render(cx); const c = JSON.parse(JSON.stringify(S));
  const t0 = performance.now(); for (let i = 0; i < 50; i++) v.render(cx); const ms = (performance.now() - t0) / 50;
  return { town, sky, season, n, els: c.els, images: c.images, loop: c.loop, transition: c.transition, calls: c.calls, handlers: c.handlers, tooltips: c.tooltips, ms: +ms.toFixed(2) };
}
const rows = [];
for (const n of [0, 4, 11, 32]) rows.push(measure("seoul", "day", "summer", n, Math.max(1, Math.ceil(n / 4))));
for (const sky of ["day", "sunset", "night"]) rows.push(measure("seoul", sky, "summer", 4, 1));
for (const t of TOWNS) rows.push(measure(t.key, "night", "winter", 4, 1));
for (const t of TOWNS) rows.push(measure(t.key, "day", "summer", 4, 1));
rows.push(measure("sapporo", "night", "winter", 32, 8, 600));
for (const r of rows) console.log(JSON.stringify(r));
// per-car and per-flurry
S.reset(); scene.carEl({ kind: "sedan", lane: "near", dir: 1, color: "#3f72b4", season: "summer", go: false, id: "c" }, 2, 290, 44, true); console.log("sedan night", JSON.stringify(S));
S.reset(); scene.carEl({ kind: "bus", lane: "near", dir: 1, color: "#c8262e", season: "summer", go: false, id: "c" }, 2, 290, 44, false); console.log("bus day", JSON.stringify(S));
S.reset(); scene.flurryEl({ layer: "near", rows: 3, seed: 3, id: "f", from: 0, to: 0, go: false }, 2, 290, false); console.log("flurry 3 rows", JSON.stringify(S));
