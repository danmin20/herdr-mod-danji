// Danji (단지, an apartment complex): a sidebar block in place of the spaces list. Each Herdr space
// with agents is a floor of a pixel-art building standing in a town, and its agents are residents who
// work at desks, wait for you, celebrate when done or sleep in bed. Top to bottom: a header (the
// town chip that opens the choices menu, and agent counts), the town (scene.js) with the roof
// standing in front of it, the secretary's office (assistant-floor.js), a floor per space with agents
// (most urgent first), the folded empty floors, the lobby. The building follows the town (BUILDING_OF).
//
// The same mod also draws its popups (menus.js), opened as overlays of this mod with props().menu.
// Choices (town, sky, season, showEmpty) live in localStorage. Commands, as `<mod>.<command>`:
// next-town, next-sky, next-season, toggle-empty, menu (the choices menu), floor-menu (the shown
// space's floor menu), and set-<town|sky|season>-<key> from the menu.
import { View, div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { spaces, agents, theme, run, props, openOverlay, nextCommand, checking, shared, setShared, window, settings } from "herdr";
import { MOD } from "./mod-name.js";
import { TOWNS } from "./towns.js";
import { SKIES, SEASONS, skyNow, seasonFor, skyColors, createScene } from "./scene.js";
import { context, crown, storey, plate, emptyBand, lobby } from "./building.js";
import { room, roomCells } from "./rooms.js";
import { officeFloor } from "./assistant-floor.js";
import { initMenu, renderChoiceMenu, renderFloorMenu, choiceMenuSize, floorMenuSize } from "./menus.js";
import { hash } from "./pixel.js";
import { probeLoop, flatView } from "./perf.js"; // EXPERIMENT ONLY

// The building each town stands for (kapt for a town not listed).
export const BUILDING_OF = {
  seoul: "kapt", countryside: "minka", koreancountry: "hanok", tokyo: "apartment", sapporo: "ryokan", lasvegas: "hotel",
  newyork: "brownstone",
  london: "terrace",
  jeju: "hanok", hongkong: "tonglau", paris: "haussmann", prague: "burgher", santorini: "cycladic", reykjavik: "tinhouse",
};
const DEFAULTS = { town: "seoul", sky: "auto", season: "auto", showEmpty: false };
const CHOICES = { town: () => TOWNS, sky: () => SKIES, season: () => SEASONS };
const RANK = { blocked: 0, done: 1, working: 2, idle: 3 };
const COUNTS = [
  ["blocked", "Needs you", "#e5484d"],
  ["done", "Done", "#30a46c"],
  ["working", "Working", "#3e8ed0"],
  ["idle", "Idle", "#8b8d98"],
];

// Art px per cell for a block width: about 2 at 290 px, in half-px steps (whole device px on Retina).
const unitFor = (width) => Math.max(1, Math.min(4, Math.floor((width / 140) * 2) / 2));
const zoom = () => Number(settings()?.zoom ?? 1) || 1;

function load() {
  const st = { ...DEFAULTS };
  for (const k of Object.keys(CHOICES)) {
    const v = localStorage.getItem(k);
    if (v && CHOICES[k]().some((it) => it.key === v)) st[k] = v;
  }
  st.showEmpty = localStorage.getItem("showEmpty") === "true";
  // The building used to be a choice of its own; it follows the town now.
  if (localStorage.getItem("building") != null) localStorage.removeItem("building");
  return st;
}

export default class Danji extends View {
  init(_props, cx) {
    if (!(props() ?? {}).menu) cx.timer.every(1000, () => localStorage.setItem("perf.renders", String(globalThis.__perfRenders ?? 0))); // EXPERIMENT ONLY
    const p = props() ?? {};
    this.menu = p.menu ?? null;
    if (this.menu) { initMenu(this, cx); return; }
    this.state = load();
    this.width = 290;
    this.height = 800;
    this.scene = createScene(cx, () => this.sceneArgs());
    if (checking()) return;
    // The assistant mod hides its floating character where a host's block draws the office.
    const hosts = shared("assistant.hosts");
    const list = Array.isArray(hosts) ? hosts : [];
    if (!list.includes(MOD)) setShared("assistant.hosts", [...list, MOD]);
    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        this.command(String(c ?? ""));
        cx.notify();
      }
    });
    this.tick(cx);
  }

  // Redraw just after each minute turns (the office clock); none while the window is hidden.
  tick(cx) {
    this.paused = false;
    const ms = 60000 - (Date.now() % 60000) + 150;
    cx.timer.after(ms, (cx) => {
      if (window()?.visible === false) { this.paused = true; return; }
      cx.notify();
      this.tick(cx);
    });
  }

  town() { return TOWNS.find((t) => t.key === this.state.town) ?? TOWNS[0]; }

  sceneArgs() {
    const town = this.town().key;
    return { town, sky: skyNow(this.state.sky, town), season: seasonFor(this.state.season, this.town()) };
  }

  set(key, value) {
    this.state[key] = value;
    localStorage.setItem(key, String(value));
  }

  command(raw) {
    const c = raw.startsWith(`${MOD}.`) ? raw.slice(MOD.length + 1) : raw;
    const next = (key) => {
      const list = CHOICES[key]();
      const i = list.findIndex((it) => it.key === this.state[key]);
      this.set(key, list[(i + 1) % list.length].key);
    };
    if (c === "next-town") next("town");
    else if (c === "next-sky") next("sky");
    else if (c === "next-season") next("season");
    else if (c === "toggle-empty") this.set("showEmpty", !this.state.showEmpty);
    else if (c === "menu") this.openChoiceMenu(null);
    else if (c === "floor-menu") {
      const s = spaces().find((x) => x.active);
      if (s) this.openFloorMenu(s);
    } else {
      const m = /^set-(town|sky|season)-(.+)$/.exec(c);
      if (m && CHOICES[m[1]]().some((it) => it.key === m[2])) this.set(m[1], m[2]);
    }
  }

  openChoiceMenu(at) {
    const { town, sky, season } = this.state;
    openOverlay({ mod: MOD, kind: "popup", props: { menu: "choices", current: { town, sky, season } },
      ...choiceMenuSize(), ...(at ? { at } : {}) });
  }

  // a: the resident right-clicked, if any (its menu adds Rename session).
  openFloorMenu(s, a = null) {
    const p = { menu: "floor", space: s.id, folder: s.folder, machine: s.machine, showEmpty: this.state.showEmpty,
      pane: a?.pane ?? null };
    openOverlay({ mod: MOD, kind: "popup", props: p, ...floorMenuSize(p) });
  }

  render(cx) {
    if (this.menu === "choices") return renderChoiceMenu(this);
    if (this.menu === "floor") return renderFloorMenu(this);
    if (this.paused && window()?.visible !== false) this.tick(cx);
    return flatView() ?? this.renderDanji();
  }

  header(t, list) {
    const chip = h_flex().id("danji-chip").flex_shrink_1().min_w(0).h(18).px(7).gap(4).rounded(9).items_center()
      .bg(t.raised).hover((s) => s.bg(t.hover)).cursor_pointer().text_size(11.5).text_color(t.foreground)
      .tooltip("Town, sky and season")
      .on_mouse_down("left", (e, cx) => {
        cx.stop_propagation();
        const b = e.bounds, z = zoom();
        this.chipAt = b ? { x: b.x / z, y: (b.y + b.height) / z + 3 } : null;
      })
      .on_click(() => this.openChoiceMenu(this.chipAt))
      .child(div().min_w(0).truncate().child(this.town().title))
      .child(div().flex_none().text_size(9).text_color(t.muted).child("▼"));
    const n = (status) => list.filter((a) => a.status === status).length;
    const counts = h_flex().flex_none().gap(7).items_center().children(COUNTS.filter(([k]) => n(k) > 0).map(([k, label, color]) =>
      h_flex().id(`danji-count-${k}`).gap(3).items_center().tooltip(label)
        .child(div().size(7).rounded_full().bg(color))
        .child(div().text_size(11).text_color(t.muted).child(String(n(k))))));
    return h_flex().id("danji-head").flex_none().h(22).px(6).gap(6).items_center().justify_between()
      .bg(t.chrome).border_b(1).border_color(t.border).child(chip).child(counts);
  }

  // index: the floor's place from the top (the office is 0).
  floor(ctx, s, list, quiet, index) {
    const { u } = ctx;
    const tip = [s.folder || "~", s.branch].filter(Boolean).join("  ·  ");
    const plateEl = plate(ctx, { id: `plate-${s.id}`, text: s.name, sub: s.machine ? `@${s.machine}` : null, on: s.active, tip, maxW: ctx.IW * u - 8 });
    const roomEl = room(ctx, { agents: list, quiet, id: s.id, laundry: hash(s.id) % 3 !== 0,
      onAgent: (a) => run("pane.focus", { pane: a.pane }), onAgentRight: (a) => this.openFloorMenu(s, a) });
    return storey(ctx, { id: `floor-${s.id}`, roomCells: roomCells(ctx, list.length, quiet), room: roomEl, plateEl, index,
      lit: list.some((a) => a.status !== "idle"),
      onClick: () => run("space.select", { id: s.id }),
      onRight: (_e, cx) => { cx.stop_propagation(); this.openFloorMenu(s); } });
  }

  renderDanji() {
    globalThis.__perfRenders = (globalThis.__perfRenders ?? 0) + 1; // EXPERIMENT ONLY
    const t = theme();
    const W = this.width, u = unitFor(W);
    const town = this.town();
    const { sky, season } = this.sceneArgs();
    const ctx = context(BUILDING_OF[town.key] ?? "kapt", u, W, sky, season, town);
    // The secretary's office (the assistant mod) is furnished to suit the building, wherever it's drawn
    // (the ryokan as the old house: the assistant's room art has no theme of its own for it).
    const officeKey = ctx.key === "ryokan" ? "minka" : ctx.key;
    if (shared("danji.building") !== officeKey) setShared("danji.building", officeKey);
    const all = agents();
    const bySpace = new Map();
    for (const a of all) {
      if (!bySpace.has(a.space)) bySpace.set(a.space, []);
      bySpace.get(a.space).push(a);
    }
    const list = spaces();
    // Floors with agents: the most urgent first (blocked, done, working, idle), then the most recently changed.
    const busy = list.filter((s) => bySpace.has(s.id)).map((s) => {
      const ag = bySpace.get(s.id);
      return { s, ag, rank: Math.min(...ag.map((a) => RANK[a.status] ?? 3)),
        since: Math.max(...ag.map((a) => a.since ?? 0)), seq: Math.max(...ag.map((a) => a.seq ?? 0)) };
    }).sort((a, b) => a.rank - b.rank || b.since - a.since || b.seq - a.seq);
    const empty = list.filter((s) => !bySpace.has(s.id));

    const sceneH = this.scene.height(u);
    const roof = crown(ctx);
    const parts = [
      div().relative().w(W).h(Math.max(0, sceneH - roof.overlap)).flex_none()
        .child(div().absolute().left(0).top(0).w(W).h(sceneH).child(this.scene.render(u, W))),
      // The roof, with the traffic behind it: what of the roof stands in front of the street (a stair
      // house, a water tank, a fence) hides a passing car.
      div().relative().w(W).h(roof.height).flex_none()
        .child(div().absolute().left(0).top(-(sceneH - roof.overlap)).w(W).h(sceneH).child(this.scene.traffic(u, W)))
        .child(roof.el),
      officeFloor(ctx).el,
      ...busy.map((b, i) => this.floor(ctx, b.s, b.ag, false, i + 1).el),
    ];
    if (empty.length) {
      const show = this.state.showEmpty;
      parts.push(emptyBand(ctx, {
        id: "danji-empty",
        plateEl: plate(ctx, { id: "danji-empty-plate", text: `Empty floors · ${empty.length}`, maxW: ctx.IW * u - 8 }),
        tip: show ? "Hide empty floors" : "Show empty floors",
        onClick: (_e, cx) => { this.set("showEmpty", !this.state.showEmpty); cx.notify(); },
      }).el);
      if (show) parts.push(...empty.map((s, i) => this.floor(ctx, s, [], true, busy.length + 1 + i).el));
    }
    parts.push(lobby(ctx).el);

    const skyTop = skyColors(town, sky, season)[0];
    const bodyH = Math.max(0, this.height - 22);
    return v_flex().id("danji-root").size_full().bg(t.chrome).overflow_hidden()
      .on_size_change((size, cx) => {
        const z = zoom(), w = size.width / z, h = size.height / z;
        if (Math.abs(w - this.width) < 0.5 && Math.abs(h - this.height) < 0.5) return;
        this.width = w;
        this.height = h;
        cx.notify();
      })
      .child(this.header(t, all))
      .child(div().id("danji-body").flex_1().min_h(0).overflow_y_scroll()
        .child(v_flex().id("danji-content").relative().w(W).min_h(bodyH).bg(skyTop)
          // The spare height over the building is open sky: the moon and stars spread over it too.
          .child(this.scene.skyLayer(u, W))
          .child(div().id("danji-sky").flex_1().on_size_change((size) => this.scene.setAbove(size.height / zoom())))
          .children(parts)
          .children([probeLoop()].filter(Boolean))
          .child(this.scene.snowfall(u, W))));
  }
}
