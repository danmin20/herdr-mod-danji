// The secretary's office: the room's pieces (a wall, floor, bed, desk and table, drawn by
// sprites/room.py) furnished to suit the building it's in (room.json's themes: a Korean home in the
// Korean apartment, a Japanese old house in the minka, a hotel room in the hotel, and so on), with
// the secretary in it, drawn from its terminal's status and the pet (pet.js). Where it is follows what
// it does: asleep in the bed, seen from the front (its sleep pose, secretary-<outfit>-sleep.svg, with
// the head on the pillow and the bed's quilt over it, breathing slowly, the room dimmed); eating,
// sitting behind the table (the table's front over it) with the food on the table; else at the desk
// (working there while its session works, or for a while after the desk is clicked: pet.focus). It
// walks from one to the other. The clock's hands show the time now. Clicks on the bed, the desk, the
// table and the secretary go to the handlers the caller passes in `on` (on.menu: a right-click on the
// secretary). Used by the office block (props { room: true }) and, as a verbatim copy, by any other
// mod that draws the office (a mod can't import another's files), so it imports nothing from herdr or
// pet.js: the caller passes the building's key and room.json (shared "assistant.roomArt"). The wall and floor
// run on to both sides of the picture, so it fills any width.
import { div, image } from "gpui-kit";
import { h_flex } from "gpui-base";

const ART = "mods/assistant/sprites";
export const OFFICE_W = 116, OFFICE_H = 40; // the room, in art cells
// What a room without its art (room.json not read yet) shows: a plain wall and floor.
const BARE = [[0, 33, "#e6e0d4"], [33, 7, "#c49a6c"]];
// Where each piece's picture goes: [x, y, w, h] in art cells (room.py's boxes).
const BOX = { wall: [0, 0, 116, 33], floor: [0, 33, 116, 7], bed: [0, 16, 36, 24], desk: [34, 16, 46, 24], table: [78, 0, 38, 40] };
// The theme's piece of a kind: its entry in art, else the kind's first (null with no art).
function piece(art, room, kind) {
  const list = art?.[`${kind}s`] ?? [];
  return list.find((e) => e.key === room?.[kind]) ?? list[0] ?? null;
}
const TEXT = { working: "Working", idle: "Idle", done: "Idle", blocked: "Needs you" };

// Where things are, in art cells. The secretary (24x18) is at a spot: at the desk, standing in front
// of its chair; at the table, sitting behind it (the table's seat, its front drawn over it); or at the
// bed, where it stands on the way in and out and lies (the sleep pose) with its head on the pillow
// under the quilt (the bed's sleeper). Every desk's screen and every wall's clock are in the same
// place. The hit areas are [x, y, w, h].
const DESK = [36, 19];
const SCREEN = [61, 18, 12, 7];  // the monitor's screen
const CLOCK = [67, 9];           // the clock's middle: its hands show the time now
const HIT = { desk: [37, 16, 41, 22], person: [3, 2, 21, 16], seated: [3, 2, 21, 11] };
const WALK = 900;                // ms from one spot to another
// Danji's copy only (mods/assistant/office.js has no such thing): when the secretary was last seen
// falling asleep, so that its bob, a loop that would otherwise run on unseen all night, stops at the
// first render after it has faded into the bed.
let asleepSince = null;

// What the secretary is doing now. pet: pet() or the shared "assistant.pet" snapshot (maybe {}).
function doing(status, pet, now) {
  const asleep = Boolean(pet.sleeping) && status !== "blocked";
  const eating = !asleep && pet.eating && pet.eating.until > now ? pet.eating.food : null;
  const focused = !asleep && !eating && Boolean(pet.focus && pet.focus.until > now);
  return { asleep, eating, working: status === "working" || focused };
}

// meeting: shared "assistant.meeting" (a meeting being recorded or summed up), or null.
export function officeLabel(live, status, pet, unread, now = Date.now(), meeting = null) {
  if (!live) return "Secretary · Off";
  if (meeting?.phase === "recording") return `Secretary · Recording ${Math.max(0, Math.floor((now - meeting.since) / 60e3))}m`;
  if (meeting?.phase === "transcribing" || meeting?.phase === "summary") return "Secretary · Writing up the meeting";
  const d = doing(status, pet, now);
  if (d.asleep) return "Secretary · Asleep";
  const what = status === "blocked" ? TEXT.blocked : d.eating ? "Eating" : d.working ? "Working" : TEXT[status] ?? status;
  return `Secretary · ${what}${unread.count ? ` · ${unread.count} new` : ""}`;
}

// u: screen px per art cell. live: the session runs. status: its terminal's. pet: pet() or the shared
// snapshot. unread: { count, warn }. now: the time (the clock shows it; the caller draws again as each
// minute turns). building: the building's key (Danji's; its theme furnishes the room); art: room.json
// (shared "assistant.roomArt").
// on: click handlers, each optional: { bed, desk, table, person, menu (right-click on the secretary) }. The furniture takes
// clicks only while the secretary is on (off, the caller's own click starts it). Every hit area stops
// its click, so the caller's own click (the chat) gets the rest of the office.
export function officeView({ u, live, status, pet, unread, now = Date.now(), building = "kapt", art = null, on = {} }) {
  const { asleep, eating, working } = doing(status, pet, now);
  const room = art?.themes?.[building] ?? art?.themes?.kapt ?? {};
  const wall = piece(art, room, "wall"), floor = piece(art, room, "floor"), bed = piece(art, room, "bed");
  const desk = piece(art, room, "desk"), table = piece(art, room, "table");
  const ready = Boolean(wall && floor && bed && desk && table);
  const SPOT = { desk: DESK, table: ready ? table.seat : [84, 17], bed: ready ? bed.sleeper : [6, 19] };
  const bands = ready ? [...wall.bands, ...floor.bands] : BARE;
  const patted = (pet.patted ?? 0) > now;
  const pose = eating ? "eat" : status === "blocked" ? "blocked" : working ? "working" : "idle";
  const [px, py] = asleep ? SPOT.bed : eating ? SPOT.table : SPOT.desk;
  const at = (x, y) => div().absolute().left(x * u).top(y * u);
  const full = () => div().absolute().left(0).top(0).size_full();
  // Lying down: it walks to the bed, then fades into it and the lights go down; getting up is at once.
  const settle = (shown, ms) => (el) => el.opacity(shown ? 1 : 0)
    .transition("opacity", shown ? { duration: ms, delay: WALK - 150 } : { duration: 150 });
  const dim = (id) => full().id(id).bg("#0b1020").opacity(asleep ? 0.45 : 0)
    .transition("opacity", asleep ? { duration: 700, delay: WALK - 150 } : { duration: 300 });
  const hit = (id, [x, y, w, h], handler, tip) => at(x, y).id(id).w(w * u).h(h * u).cursor_pointer().tooltip(tip)
    .on_click((e, cx) => { cx.stop_propagation(); handler(e, cx); });

  const bob = eating ? { to: -u, period: 260 } : working ? { to: -u, period: 380 } : { to: 0.8 * u, period: 2800 };
  if (!asleep) asleepSince = null;
  else if (asleepSince === null) asleepSince = now;
  const bobbing = !asleep || now - asleepSince < WALK + 300;
  const sprite = image(`${ART}/secretary-${pet.outfit ?? "suit"}-${pose}.svg`).w(24 * u).h(18 * u).when(!live, (el) => el.opacity(0.45));
  const rise = (x, y, child, period) => at(x, y).child(div()
    .loop("top", { from: 0, to: -5 * u, period, easing: "ease-out" })
    .child(div().loop("opacity", { from: 1, to: 0.15, period, easing: "ease-out" }).child(child)));
  const heart = () => image(`${ART}/heart.svg`).w(7 * u).h(6 * u);
  const zed = (text, size) => div().text_size(size).font_semibold().text_color("#cfe0ff").child(text);
  const screen = status === "blocked" ? "#e5484d" : working ? "#7fc4e8" : null;
  // The clock's hands, a cell at a time out from its middle: the minute hand 4 long, the hour hand 2.
  const time = new Date(now), minute = time.getMinutes(), hour = (time.getHours() % 12) + minute / 60;
  const hand = (turns, length, color) => Array.from({ length }, (_, i) => at(
    CLOCK[0] + Math.round((i + 1) * Math.sin(turns * 2 * Math.PI)),
    CLOCK[1] - Math.round((i + 1) * Math.cos(turns * 2 * Math.PI))).size(u).bg(color));

  // The secretary with what floats around it (bubble, hearts, the unread dot), moving as one.
  const person = div().id("office-person").absolute().left(px * u).top(py * u).w(24 * u).h(18 * u)
    .transition("left", { duration: WALK, easing: "ease-in-out" }).transition("top", { duration: WALK, easing: "ease-in-out" })
    .opacity(asleep ? 0 : 1).transition("opacity", asleep ? { duration: 200, delay: WALK - 100 } : { duration: 200 })
    .child(div().when(bobbing, (el) => el.loop("top", { from: 0, to: bob.to, period: bob.period, easing: "ease-in-out" })).child(sprite))
    .when(!asleep && Boolean(pet.hungry) && !eating, (el) => el.child(at(5, -11).w(12 * u).h(10 * u).flex().items_center().justify_center()
      .rounded(3 * u).bg("#ffffff").border(1).border_color("#3a3f47")
      .loop("opacity", { from: 0.6, to: 1, period: 1600, easing: "ease-in-out" })
      .child(image(`${ART}/food-rice.svg`).w(7 * u).h(7 * u))))
    .when(!asleep && Boolean(pet.tired) && !eating && !pet.hungry, (el) => el.child(rise(20, -3, zed("z", 4.5 * u), 2000)))
    .when(!asleep && (Boolean(eating) || patted), (el) => el.child(rise(8, -5, heart(), 1200)).child(rise(14, -7, heart(), 1500)))
    .when(!asleep && (unread.count > 0 || status === "blocked"), (el) => el.child(at(21, 0).size(4 * u).rounded(2 * u)
      .border(1).border_color("#ffffff").bg(status === "blocked" || unread.warn ? "#e5484d" : "#3e6fd8")))
    .when(!asleep && Boolean(on.person), (el) => el.child(hit("office-hit-person", eating ? HIT.seated : HIT.person, on.person,
      live ? "Chat with the secretary · Right-click: menu" : "The secretary is off · click to start")
      .when(Boolean(on.menu), (h) => h.on_mouse_down("right", (e, cx) => { cx.stop_propagation(); on.menu(e, cx); }))));

  // Back to front: the room, the clock's hands, the screen, the food, the bed's sleeper under its
  // quilt, the furniture's hit areas, the secretary, the table's front (it sits behind the table), the
  // night (dimming, z and Z).
  const pic = (name, [x, y, w, h]) => at(x, y).child(image(`${ART}/${name}.svg`).w(w * u).h(h * u));
  const cut = ([x0, y0, x1, y1]) => [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
  const scene = div().relative().flex_none().w(OFFICE_W * u).h(OFFICE_H * u)
    .when(ready, (el) => el.child(pic(`room-wall-${wall.key}`, BOX.wall)).child(pic(`room-floor-${floor.key}`, BOX.floor))
      .child(pic(`room-bed-${bed.key}`, BOX.bed)).child(pic(`room-desk-${desk.key}`, BOX.desk))
      .child(pic(`room-table-${table.key}`, BOX.table)))
    .children([...hand(minute / 60, 4, "#3a3f47"), ...hand(hour / 12, 2, "#2b2d36")])
    .when(Boolean(screen), (el) => el.child(at(SCREEN[0], SCREEN[1]).w(SCREEN[2] * u).h(SCREEN[3] * u).bg(screen)
      .loop("opacity", { from: 0.7, to: 1, period: status === "blocked" ? 1400 : 900, easing: "ease-in-out" })))
    .child(at(...(ready ? table.food : [105, 22])).id("office-food").map(settle(Boolean(eating), 300))
      .child(image(`${ART}/food-${eating ?? "rice"}.svg`).w(8 * u).h(8 * u)))
    .child(at(...SPOT.bed).id("office-sleeper").map(settle(asleep, 400))
      .child(div().when(asleep, (el) => el.loop("top", { from: 0, to: 0.5 * u, period: 2800, easing: "ease-in-out" }))
        .child(image(`${ART}/secretary-${pet.outfit ?? "suit"}-sleep.svg`).w(24 * u).h(18 * u))))
    .when(ready, (el) => el.child(pic(`room-quilt-${bed.key}`, cut(bed.quilt))))
    .when(live && ready && Boolean(on.bed), (el) => el.child(hit("office-hit-bed", bed.hit, on.bed, asleep ? "Bed: wake up" : "Bed: go to sleep")))
    .when(live && Boolean(on.desk), (el) => el.child(hit("office-hit-desk", HIT.desk, on.desk, "Desk: work a while")))
    .when(live && ready && Boolean(on.table), (el) => el.child(hit("office-hit-table", table.hit, on.table, "Table: eat something")))
    .child(person)
    .when(ready, (el) => el.child(pic(`room-tablefront-${table.key}`, cut(table.front))))
    .child(dim("office-dim"))
    .child(full().id("office-night").map(settle(asleep, 400))
      .when(asleep, (el) => el.child(rise(27, 15, zed("z", 4.5 * u), 1800)).child(rise(30, 10, zed("Z", 5.5 * u), 2300))));

  return div().relative().w_full().h(OFFICE_H * u).bg(bands[0][2]).overflow_hidden()
    .children(bands.map(([y, h, color]) => div().absolute().left(0).top(y * u).w_full().h(h * u).bg(color)))
    .child(dim("office-dim-sides"))
    .child(h_flex().absolute().left(0).top(0).size_full().justify_center().child(scene));
}
