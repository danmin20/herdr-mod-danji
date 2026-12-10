// The mod's two popups, drawn by copies of this same mod opened with openOverlay and told apart by
// props().menu:
// - "choices": the Town, Sky and Season choices as radio items in two columns (the building follows
//   the town). A pick is sent to the block as the command `<mod>.set-<section>-<key>` (a popup has
//   its own localStorage, so it can't store the choice itself) and the popup stays open to try another.
// - "floor": a floor's menu (right-click): Rename session (on a resident: its pane's name, which the
//   agent lists and tooltips show), Rename floor (the space), Open folder, Copy path, Open on GitHub,
//   and Show / Hide empty floors (`<mod>.toggle-empty`).
// Up and down move, left and right switch columns, Enter picks, Esc closes.
import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { run, props, closeOverlay, theme, exec, home, notify } from "herdr";
import { MOD } from "./mod-name.js";
import { TOWNS } from "./towns.js";
import { SKIES, SEASONS } from "./scene.js";

const SECTIONS = () => [
  { key: "town", title: "Town", list: TOWNS },
  { key: "sky", title: "Sky", list: SKIES },
  { key: "season", title: "Season", list: SEASONS },
];
// Town on the left, Sky and Season on the right.
const COLUMNS = [["town"], ["sky", "season"]];

const ROW = 24, HEAD = 22, PAD = 6;

// The popup's size for openOverlay.
export function choiceMenuSize() {
  const secs = SECTIONS();
  const colH = (keys) => keys.reduce((h, k) => h + HEAD + secs.find((s) => s.key === k).list.length * ROW, 0);
  return { width: 300, height: Math.max(...COLUMNS.map(colH)) + 2 * PAD + 2 };
}

export function floorMenuSize(p) {
  return { width: 196, height: floorItems(p).length * 26 + 2 * PAD + 9 + 2 };
}

// Every radio item in keyboard order, with its column and row.
function radioItems() {
  const secs = SECTIONS();
  const out = [];
  COLUMNS.forEach((keys, col) => {
    let row = 0;
    for (const k of keys) {
      const s = secs.find((x) => x.key === k);
      for (const it of s.list) out.push({ section: k, key: it.key, title: it.title, col, row: row++ });
    }
  });
  return out;
}

export function initMenu(view, cx) {
  const p = props() ?? {};
  view.handle = cx.focus_handle();
  view.handle.focus();
  view.cur = { ...(p.current ?? {}) };
  view.busy = null;
  if (p.menu === "choices") {
    const items = radioItems();
    view.at = Math.max(0, items.findIndex((it) => it.section === "town" && it.key === view.cur.town));
  } else view.at = 0;
}

function pick(view, it) {
  view.cur[it.section] = it.key;
  run(`${MOD}.set-${it.section}-${it.key}`);
}

export function renderChoiceMenu(view) {
  const t = theme();
  const items = radioItems();
  const secs = SECTIONS();
  const move = (e, cx) => {
    const now = items[view.at];
    if (e.key === "down") view.at = (view.at + 1) % items.length;
    else if (e.key === "up") view.at = (view.at + items.length - 1) % items.length;
    else if (e.key === "left" || e.key === "right") {
      const col = now.col === 0 ? 1 : 0;
      const same = items.filter((it) => it.col === col);
      const target = same.find((it) => it.row === now.row) ?? same[same.length - 1];
      view.at = items.indexOf(target);
    } else if (e.key === "enter" || e.key === "space") pick(view, now);
    else if (e.key === "escape") closeOverlay(props().overlay);
    else return;
    cx.notify();
  };
  const radio = (on) => div().flex_none().size(11).rounded_full().border(1).border_color(on ? t.accent : t.muted)
    .flex().items_center().justify_center().when(on, (el) => el.child(div().size(5).rounded_full().bg(t.accent)));
  const column = (keys) => v_flex().flex_1().min_w(0).children(keys.flatMap((k) => {
    const s = secs.find((x) => x.key === k);
    return [
      div().h(HEAD).px(6).pt(6).text_size(10.5).font_semibold().text_color(t.dim).child(s.title),
      ...s.list.map((it) => {
        const i = items.findIndex((x) => x.section === k && x.key === it.key);
        const on = view.cur[k] === it.key;
        return h_flex().id(`dm-${k}-${it.key}`).h(ROW).px(6).gap(7).rounded(6).items_center()
          .text_color(t.foreground).cursor_pointer()
          .when(i === view.at, (el) => el.bg(t.selected))
          .hover((st) => st.bg(t.hover))
          .on_click((_e, cx) => { view.at = i; pick(view, items[i]); cx.notify(); })
          .child(radio(on)).child(div().flex_1().min_w(0).truncate().child(it.title));
      }),
    ];
  }));
  return h_flex().id("danji-menu").track_focus(view.handle).on_key_down(move)
    .size_full().p(PAD).gap(4).items_start().bg(t.popover).text_size(12)
    .children(COLUMNS.map(column));
}

// The floor menu's items for its props: { folder, machine, showEmpty }.
function floorItems(p) {
  return [
    ...(p.pane ? [{ key: "rename-session", title: "Rename session" }] : []),
    { key: "rename-floor", title: "Rename floor" },
    ...(p.machine ? [] : [{ key: "open", title: "Open folder" }]),
    { key: "copy", title: "Copy path" },
    { key: "github", title: "Open on GitHub" },
    { key: "empty", title: p.showEmpty ? "Hide empty floors" : "Show empty floors", rule: true },
  ];
}

function floorAction(view, it, cx) {
  const p = props() ?? {};
  const folder = p.folder || (p.machine ? "" : home());
  const done = () => closeOverlay(p.overlay);
  // Herdr asks for the new name (no name given); an empty one goes back to the default.
  if (it.key === "rename-session") { done(); run("pane.rename", { pane: p.pane }); return; }
  if (it.key === "rename-floor") { done(); run("space.rename", { id: p.space }); return; }
  if (it.key === "open") { exec("open", [folder]); done(); return; }
  if (it.key === "copy") {
    exec("sh", ["-c", 'printf "%s" "$1" | pbcopy', "sh", folder || "~"]);
    notify({ title: "Path copied", body: folder || "~", level: "success", timeout: 2500 });
    done();
    return;
  }
  if (it.key === "empty") { run(`${MOD}.toggle-empty`); done(); return; }
  if (it.key === "github") {
    // Stay open (showing that it works) until gh answers, so a failure can be told.
    view.busy = it.key;
    cx.notify();
    cx.spawn(async (cx) => {
      const opts = { cwd: folder || undefined, on: p.machine ?? null, timeout: 20000 };
      let r;
      try {
        if (p.machine) {
          r = await exec("gh", ["browse", "-n"], opts);
          const url = r.stdout.trim().split("\n").pop();
          if (r.code === 0 && url) await exec("open", [url]);
        } else r = await exec("gh", ["browse"], opts);
      } catch (err) {
        r = { code: 1, stderr: String(err?.message ?? err) };
      }
      if (r.code !== 0) notify({ title: "Couldn't open on GitHub", body: (r.stderr || r.stdout || "").trim().split("\n")[0], level: "warning" });
      done();
    });
  }
}

export function renderFloorMenu(view) {
  const t = theme();
  const p = props() ?? {};
  const items = floorItems(p);
  const move = (e, cx) => {
    if (e.key === "down") view.at = (view.at + 1) % items.length;
    else if (e.key === "up") view.at = (view.at + items.length - 1) % items.length;
    else if (e.key === "enter") floorAction(view, items[view.at], cx);
    else if (e.key === "escape") closeOverlay(p.overlay);
    else return;
    cx.notify();
  };
  return v_flex().id("danji-floor-menu").track_focus(view.handle).on_key_down(move)
    .size_full().p(PAD).bg(t.popover).text_size(12.5)
    .children(items.map((it, i) => v_flex()
      .when(Boolean(it.rule), (el) => el.child(div().mx(6).my(4).h(1).bg(t.border)))
      .child(h_flex().id(`fm-${it.key}`).h(26).px(8).rounded(6).items_center().justify_between()
        .text_color(view.busy && view.busy !== it.key ? t.dim : t.foreground).cursor_pointer()
        .when(i === view.at, (el) => el.bg(t.selected))
        .hover((st) => st.bg(t.hover))
        .on_click((_e, cx) => { view.at = i; floorAction(view, it, cx); cx.notify(); })
        .child(div().child(it.title))
        .when(view.busy === it.key, (el) => el.child(div().text_size(11).text_color(t.dim).child("Opening..."))))));
}
