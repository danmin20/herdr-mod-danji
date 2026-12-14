globalThis.localStorage = { m: {}, getItem(k) { return this.m[k] ?? null; }, setItem(k, v) { this.m[k] = String(v); }, removeItem(k) { delete this.m[k]; } };
const { S } = await import("./stub/stats.js"); const { H } = await import("./stub/herdr.js");
const Danji = (await import("./mod/main.js")).default; const { TOWNS } = await import("./mod/towns.js");
const ST = ["working", "blocked", "done", "idle"]; const cx = { spawn() {}, timer: { after() {}, every() {} }, notify() {}, sleep: () => new Promise(() => {}) };
let worst = [];
for (const t of TOWNS) for (const sky of ["day","night"]) {
  H.spaces = Array.from({ length: 8 }, (_, i) => ({ id: `s${i}`, name: `s${i}`, active: !i }));
  H.agents = Array.from({ length: 32 }, (_, i) => ({ space: `s${i % 8}`, status: ST[i % 4], address: `a${i}`, pane: "p", program: { key: "claude" } }));
  const v = new Danji(); v.init({}, cx); Object.assign(v.state, { town: t.key, sky, season: "summer" }); v.width = 290; v.height = 900; v.scene.setAbove(200);
  S.reset(); v.render(cx); worst.push([t.key, sky, S.els, S.calls, Object.values(S.loop).reduce((a, b) => a + b, 0)]);
}
worst.sort((a, b) => b[2] - a[2]); console.log(worst.map((r) => r.join(" ")).join("\n"));
