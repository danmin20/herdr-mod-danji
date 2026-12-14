globalThis.localStorage = { m: {}, getItem(k) { return this.m[k] ?? null; }, setItem(k, v) { this.m[k] = String(v); }, removeItem(k) { delete this.m[k]; } };
const { S } = await import("./stub/stats.js");
const { H } = await import("./stub/herdr.js");
const Danji = (await import("./mod/main.js")).default;
const B = await import("./mod/building.js");
const { officeFloor } = await import("./mod/assistant-floor.js");
const { BUILDING_OF } = await import("./mod/main.js");
const ST = ["working", "blocked", "done", "idle"];
const cx = { spawn() {}, timer: { after() {}, every() {} }, notify() {}, sleep: () => new Promise(() => {}) };
const cnt = (f) => { S.reset(); f(); return `${S.els}e/${Object.values(S.loop).reduce((a,b)=>a+b,0)}L`; };
for (const [town, sky, season, above] of [["seoul","day","summer",200],["seoul","night","summer",200],["seoul","night","summer",600],["jeju","day","summer",200],["paris","day","summer",200],["prague","day","summer",200],["hongkong","day","summer",200],["koreancountry","night","winter",200]]) {
  H.spaces = [{ id: "s0", name: "a", active: true }]; H.agents = ST.map((s, i) => ({ space: "s0", status: s, address: "a"+i, pane: "p", program: { key: "claude" } }));
  const v = new Danji(); v.init({}, cx); Object.assign(v.state, { town, sky, season }); v.width = 290; v.height = 900; v.scene.setAbove(above);
  const u = 2, W = 290, t = v.town(); const ctx = B.context(BUILDING_OF[t.key] ?? "kapt", u, W, sky, season, t);
  const out = { town, sky, above,
    sceneRender: cnt(() => v.scene.render(u, W)), skyLayer: cnt(() => v.scene.skyLayer(u, W)), traffic: cnt(() => v.scene.traffic(u, W)),
    crown: cnt(() => B.crown(ctx)), office: cnt(() => officeFloor(ctx)), floor4: cnt(() => v.floor(ctx, H.spaces[0], H.agents, false, 1)),
    emptyFloor: cnt(() => v.floor(ctx, H.spaces[0], [], true, 1)), lobby: cnt(() => B.lobby(ctx)) };
  console.log(JSON.stringify(out));
}
