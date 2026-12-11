// The building's top floor is the secretary's office (the assistant mod's always-on Claude Code
// session). The office itself is office.js, a verbatim copy of mods/assistant/office.js (a mod can't
// import another's files): copy it again whenever that one changes. This file gives it a floor of the
// building: the style's lintel with the office's plate, a frame in the style's frame color, the ledge.
// One difference to keep when copying: danji's office.js stops the sleeping secretary's bob (asleepSince).
// Drawn from what the assistant mod shares: its terminal's status, "assistant.pet" and
// "assistant.unread". Clicks go to its commands: the bed, desk and table to assistant.bed / .desk /
// .table, the secretary and the rest of the floor to assistant.chat (or assistant.start when it's off);
// a right-click (on the secretary or anywhere on the floor) to assistant.menu (Edit: the face editor;
// Notes and care). The office is furnished to suit the building (ctx.key: room.json's themes). The floor's rect goes to
// "assistant.floor" so the chat opens beside it.
import { div } from "gpui-kit";
import { terminals, shared, setShared, run, settings } from "herdr";
import { OFFICE_H, officeView, officeLabel } from "./office.js";
import { storey, plate } from "./building.js";

const FRAME = 1.5; // cells of frame around the office picture

const assistant = () => terminals().find((t) => t.name === "assistant" && t.state === "live") ?? null;

// The last rect written to "assistant.floor", so moving the pointer doesn't rewrite it.
let last = null;
function remember(bounds) {
  if (!bounds) return;
  const z = Number(settings()?.zoom ?? 1) || 1;
  const r = { x: bounds.x / z, y: bounds.y / z, w: bounds.width / z, h: bounds.height / z };
  if (last && Math.abs(last.x - r.x) + Math.abs(last.y - r.y) + Math.abs(last.w - r.w) + Math.abs(last.h - r.h) < 1) return;
  last = r;
  setShared("assistant.floor", r);
}

// The office floor for the building context ctx (building.context()). now: the time the clock shows.
// Returns { el, height } like building.storey().
export function officeFloor(ctx, now = Date.now()) {
  const { u, p } = ctx;
  const a = assistant();
  const status = a?.status ?? "idle";
  const pet = shared("assistant.pet") ?? {};
  const unread = shared("assistant.unread") ?? { count: 0 };
  const chat = () => run(a ? "assistant.chat" : "assistant.start");
  const on = { bed: () => run("assistant.bed"), desk: () => run("assistant.desk"), table: () => run("assistant.table"), person: chat,
    menu: () => run("assistant.menu") };
  const roomCells = OFFICE_H + 2 * FRAME;
  const room = div().w(ctx.IW * u).h(roomCells * u).p(FRAME * u).bg(p.frame)
    .child(officeView({ u, live: Boolean(a), status, pet, unread, now, on,
      building: ctx.town?.key === "jeju" ? "jeju" : (ctx.key === "ryokan" ? "minka" : ctx.key), art: shared("assistant.roomArt") }));
  const plateEl = plate(ctx, { id: "office-plate", text: officeLabel(Boolean(a), status, pet, unread, now, shared("assistant.meeting") ?? null), maxW: ctx.IW * u - 8 });
  const tip = !a ? "The secretary is off · click to start" : "Click the secretary to chat · Click the bed, desk or table · Right-click: menu";
  const floor = storey(ctx, { id: "floor-office", roomCells, room, plateEl, tip, onClick: chat, index: 0, lit: ctx.time === "night" });
  floor.el = floor.el
    .on_mouse_move((e) => remember(e.bounds))
    .on_mouse_down("left", (e, cx) => { cx.stop_propagation(); remember(e.bounds); })
    .on_mouse_down("right", (e, cx) => { cx.stop_propagation(); remember(e.bounds); run("assistant.menu"); });
  return floor;
}
