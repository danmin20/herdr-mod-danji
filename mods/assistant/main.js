// The secretary (비서): a Claude Code session that's always on, shown as a pixel secretary in an office (the office
// block, or another mod's block that draws the same office: see "assistant.hosts"), or, in a layout
// without one, as a character the person can drop anywhere in the window. It's also a pet (pet.js):
// in the office the person clicks the bed (sleep / wake up), the desk (work a while) or the table (eat
// what it needs) and it goes there; the card (palette, or the right-click menu) feeds, dresses, pats
// and puts it to bed too. Right-click the secretary (the character, or in the office wherever it's
// drawn), or anywhere in the office, for its menu: Edit (the face editor, the face-editor mod) and
// Notes and care (the card). The office is furnished to suit the Danji building it's in.
//
// One mod, six copies, told apart by props():
//   - engine    (no props): a floating block in the layout (id "assistant"). Draws nothing; keeps the
//                session running, sends it "[자동] …" messages, posts its notes as notifications,
//                takes the commands (palette, keys, and the office's clicks: assistant.chat,
//                assistant.start, assistant.bed, assistant.desk, assistant.table, and a host office's
//                assistant.menu), keeps the pet and "assistant.unread" current, and opens the character
//                window where the layout has no office.
//   - room      ({ room: true }): the office block (office.js draws it). Click the secretary or the wall:
//                the chat, opened beside it; the bed, the desk, the table: what they do. Right-click:
//                the menu.
//   - character ({ character: true }): a frameless window ("assistant-character", kept), dragged
//                anywhere and left where dropped. Click: the chat. Right-click: the menu.
//   - menu      ({ menu: true }): the right-click popup at the pointer: Edit (run mod.open face-editor,
//                like the palette's "Secretary: edit face") and Notes and care (the card).
//   - card      ({ card: true, notes }): a popup with the status, the recent notes in full and buttons.
//   - bar       ({ bar: true }): the chat window's title bar.
// Shared state: "assistant.chat" (open chat window id), "assistant.seen" (notes read up to),
// "assistant.stopped" (the person turned it off), "assistant.floor" (the office's rect, logical px,
// set by whatever draws it), "assistant.unread" ({ count, warn }), "assistant.pet" (pet.js),
// "assistant.roomArt" (sprites/room.json, read by the engine, for whatever draws the office),
// "danji.building" (the Danji building's key, set by Danji: the office is furnished to suit it),
// "assistant.hosts" (names of other mods whose layout block draws the office too, with a copy of
// office.js; each adds its own name, and the character then stays hidden where one is in the layout).
//
// The session is a herdr-core terminal named "assistant" in ~/.config/herdr-app/assistant (its
// CLAUDE.md says who it is and what it does; the first start copies CLAUDE.md, ./say and
// .claude/settings.json there from this mod's home/, never over files already there), outside any tab, so it keeps running with Herdr
// closed and doesn't show in the tab bar. The engine starts it when it isn't running (with
// --continue, so the conversation goes on), and sends it "[자동] …" messages, only while it is idle:
//   - 아침 브리핑 (morning briefing): weekdays, once a day from 09:00 (until 18:00)
//   - 업무 확인 (work check): weekdays 09:00-19:00, every 30 minutes
//   - 세션 알림 (session alert): when another agent turns done or blocked (batched, at most once a minute)
//   - 회의 요약 (meeting summary): after a recorded meeting is written down (below)
// Meetings: the menu's Record meeting (or the palette, assistant.meeting) starts meeting/meeting.sh, which
// records the computer's sound and the microphone into ~/.config/herdr-app/assistant/meetings/<date-time>;
// the same item stops it, the script writes it down on this machine (whisper.cpp) in the background, and
// the session gets "[자동] 회의 요약: <folder>" and writes summary.md there. Shared "assistant.meeting":
// null, or { phase: "starting" | "recording" | "transcribing" | "summary", dir, since }.
// The assistant answers through its `./say` script: notes in ~/.local/state/herdr-assistant/notes.jsonl.
import { View, div, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { pet, care, refreshPet, settlePet, OUTFITS, FOODS, foodImage } from "./pet.js";
import { officeView, officeLabel, OFFICE_W } from "./office.js";
import { theme, agents, terminals, hc, exec, home, appHome, readTextFile, watchFolder, notify, openOverlay, closeOverlay,
  props, shared, setShared, run, nextCommand, checking, settings, layout } from "herdr";

const NAME = "assistant";
const HOME_DIR = () => `${appHome()}/assistant`;
const NOTES_DIR = () => `${home()}/.local/state/herdr-assistant`;
const PROJECT = () => `${home()}/.claude/projects/${HOME_DIR().replace(/[^A-Za-z0-9]/g, "-")}`;
// The secretary (sprites/secretary.py draws them): idle (done too), working, blocked; 24x18 cells.
const SPRITE = (status, outfit = "suit") => `mods/assistant/sprites/secretary-${outfit}-${status === "working" || status === "blocked" || status === "eat" ? status : "idle"}.svg`;
const CHARACTER_KEY = "assistant-character";
const CHECK_EVERY = 30 * 60e3;
const SHOWN_NOTES = 5;
const CARD_WIDTH = 320;
const CARE_H = 150; // the card's Care section
const CHECK_TIP = "Check now for new review requests, Jira changes, Slack mentions and meetings about to start (automatic every 30 minutes, weekdays 9–19)";
const CHAT_W = 640, CHAT_H = 540, CHAT_GAP = 8;
const CHARACTER_W = 52, CHARACTER_H = 42;
// The right-click menu's items (danji's floor menu has the same look).
const MENU = [
  { key: "edit", title: "Edit", tip: "Edit the secretary's face" },
  { key: "meeting", title: "Record meeting", tip: "Record the meeting (your microphone and the computer's sound); stop it to get a summary" },
  { key: "care", title: "Notes and care", tip: "Status, the recent notes, and care" },
];
// The menu's meeting item reads what is going on.
const menuTitle = (it) => {
  if (it.key !== "meeting") return it.title;
  const m = meeting();
  return !m ? it.title : m.phase === "recording" ? `Stop recording · ${minutes(m.since)}` : "Summing up the meeting";
};
const MENU_W = 196, MENU_ROW = 26, MENU_PAD = 6;
// The layout shown has the office: the office block (this mod with props.room), or a block of a mod
// listed in shared "assistant.hosts" (it draws the office itself).
function hasRoom(node = layout()) {
  if (!node) return false;
  const c = node.content;
  if (c?.mod === NAME && c?.props?.room) return true;
  if (c?.mod && (shared("assistant.hosts") ?? []).includes(c.mod)) return true;
  return (node.children ?? []).some((ch) => hasRoom(ch));
}
const zoom = () => Number(settings()?.zoom ?? 1) || 1;

const pad = (n) => String(n).padStart(2, "0");
const today = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const clock = (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const weekday = (d) => d.getDay() >= 1 && d.getDay() <= 5;
const sleep = (cx, ms) => new Promise((ok) => cx.timer.after(ms, () => ok()));
const readJson = async (path) => { try { return JSON.parse(await readTextFile(path)); } catch { return null; } };
// The right-click menu, a popup at the pointer.
const openMenu = () => openOverlay({ mod: NAME, kind: "popup", width: MENU_W,
  height: MENU.length * MENU_ROW + 2 * MENU_PAD + 2, props: { menu: true } });

const MEETING_SH = () => `${appHome()}/mods/${NAME}/meeting/meeting.sh`;
const meeting = () => shared("assistant.meeting") ?? null;
const minutes = (since) => `${Math.max(0, Math.floor((Date.now() - since) / 60e3))}m`;

const ROOM_JSON = () => `${appHome()}/mods/${NAME}/sprites/room.json`;

// The assistant's terminal, if it is running.
const self = () => terminals().find((t) => t.name === NAME && t.state === "live") ?? null;
const stopped = () => shared("assistant.stopped") === true;
const seenAt = () => Number(shared("assistant.seen") ?? 0);
// What the person sees is English. The "[자동] …" messages to the session and its replies follow its
// CLAUDE.md (Korean), so they stay as they are.
const STATUS_TEXT = { working: "Working", idle: "Idle", done: "Idle", blocked: "Needs you" };

export default class Assistant extends View {
  init(p, cx) {
    const pr = props() ?? p ?? {};
    this.role = pr.bar ? "bar" : pr.menu ? "menu" : pr.card ? "card" : pr.character ? "character" : pr.room ? "room" : "engine";
    this.notes = [];
    this.statuses = {};
    this.events = [];
    this.sentEvents = 0;
    this.starting = false;
    if (this.role === "menu") {
      this.handle = cx.focus_handle();
      this.handle.focus();
      this.at = 0;
      return;
    }
    if (this.role === "room" && !checking()) {
      // The office's clock shows the time: draw again just after each minute turns.
      const next = () => 60e3 - (Date.now() % 60e3) + 50;
      const tick = (cx) => { cx.notify(); cx.timer.after(next(), tick); };
      cx.timer.after(next(), tick);
    }
    if (checking() || this.role === "card" || this.role === "room") return;
    if (this.role === "bar") {
      // Where the room or the character is, so a press on it doesn't count as outside the chat.
      cx.spawn(async () => { this.anchorRect = await this.anchor(); });
      return;
    }
    if (this.role === "character") {
      cx.spawn(async (cx) => {
        for (;;) {
          await this.loadNotes(cx, false);
          try { await watchFolder(NOTES_DIR()); } catch { await sleep(cx, 5000); }
        }
      });
      cx.spawn((cx) => this.followCharacter(cx));
      return;
    }
    // engine. "seen" and "stopped" used to be this copy's localStorage; the other copies read them too now.
    for (const key of ["seen", "stopped"]) {
      const old = localStorage.getItem(key);
      if (old == null) continue;
      if (shared(`assistant.${key}`) == null) setShared(`assistant.${key}`, key === "seen" ? Number(old) : old === "1");
      localStorage.removeItem(key);
    }
    this.since = Date.now();
    cx.spawn(async (cx) => {
      await exec("/bin/mkdir", ["-p", NOTES_DIR()]).catch(() => null);
      this.roomMode = hasRoom();
      const art = await readJson(ROOM_JSON());
      if (art) setShared("assistant.roomArt", art);
      await this.placeCharacter();
      if (!stopped()) await this.ensure(cx);
      for (;;) {
        await this.loadNotes(cx, true);
        try { await watchFolder(NOTES_DIR()); } catch { await sleep(cx, 5000); }
      }
    });
    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        if (c === "chat") await this.toggleChat();
        else if (c === "card") await this.openCard();
        else if (c === "menu") openMenu();
        else if (c === "brief") await this.askNow("[자동] 아침 브리핑", cx);
        else if (c === "check") await this.askNow("[자동] 업무 확인", cx);
        else if (c === "start") { setShared("assistant.stopped", false); await this.ensure(cx); }
        else if (c === "meeting") await this.toggleMeeting(cx);
        else if (c.startsWith("feed-")) care.feed(c.slice(5));
        else if (c === "pat") care.pat();
        else if (c === "sleep" || c === "bed") care.bed();
        else if (c === "desk") care.work();
        else if (c === "table") care.meal();
        else if (c === "stop") {
          setShared("assistant.stopped", true);
          await hc(["kill", NAME]).catch(() => null);
        }
        cx.notify();
      }
    });
    cx.timer.every(60e3, (cx) => cx.spawn((cx) => this.tick(cx)));
    cx.timer.every(5e3, (cx) => { this.watchAgents(cx); this.syncCharacter(cx); this.wakeIfNeeded(); this.followMeeting(cx); });
    cx.timer.every(1e3, () => settlePet());
    cx.timer.every(60e3, () => refreshPet());
  }

  // Asleep, it wakes when something needs the person.
  wakeIfNeeded() {
    if (pet().sleeping && self()?.status === "blocked") care.wake();
  }

  // How many notes the person hasn't seen, for whatever draws the office (it may not read the notes).
  publishUnread() {
    const unread = this.notes.filter((n) => n.at > seenAt());
    const now = { count: unread.length, warn: unread.some((n) => n.level === "warn") };
    const was = shared("assistant.unread");
    if (!was || was.count !== now.count || was.warn !== now.warn) setShared("assistant.unread", now);
  }

  // The office came or went (a layout edit): hide or show the character to match.
  syncCharacter(cx) {
    if (this.roomMode === undefined || hasRoom() === this.roomMode) return;
    this.roomMode = hasRoom();
    cx.spawn(() => this.placeCharacter());
  }

  // The character window, only where the layout has no office. Herdr remembers where it was dropped
  // (windows.json "places") and, being kept, reopens it on the next start; the first time it goes to
  // the window's bottom right. With the office shown, a kept one is closed for good (opening the same
  // key replaces it, and a kept window closed by closeOverlay stays closed).
  async placeCharacter() {
    if (hasRoom()) {
      closeOverlay(openOverlay({ mod: NAME, props: { character: true }, kind: "window", key: CHARACTER_KEY, frame: "none" }));
      return;
    }
    const places = (await readJson(`${appHome()}/windows.json`))?.places ?? {};
    let at;
    if (!places[CHARACTER_KEY]) {
      const b = (await readJson(`${appHome()}/window.json`))?.bounds;
      if (Array.isArray(b)) at = { x: Math.max(0, b[2] - 300), y: Math.max(0, b[3] - 130) };
    }
    openOverlay({ mod: NAME, props: { character: true }, kind: "window", key: CHARACTER_KEY, keep: true,
      frame: "none", ...(at ? { at } : {}) });
  }

  async ensure(cx) {
    if (self() || this.starting) return;
    this.starting = true;
    cx.notify();
    try {
      await this.seedHome();
      const old = await exec("/bin/sh", ["-c", 'ls "$0"/*.jsonl >/dev/null 2>&1', PROJECT()]).catch(() => null);
      const resume = old?.code === 0 ? " --continue" : "";
      // Through the login shell, as Herdr's own tabs start agents: the same PATH and environment.
      const r = await hc(["run", "--bg", "--keep", "--name", NAME, "--cwd", HOME_DIR(), "--",
        "/bin/zsh", "-lic", `exec claude --model sonnet --effort medium${resume}`]);
      if (r.code !== 0 && !/name/i.test(r.stderr)) notify({ title: "Couldn't start the secretary", body: (r.stderr || r.stdout).trim().slice(0, 200), level: "error" });
    } finally {
      this.starting = false;
      cx.notify();
    }
  }

  // The session's folder: what home/ holds, copied only where a file is missing (the person's own
  // CLAUDE.md, memory and settings stay as they are).
  async seedHome() {
    const from = `${appHome()}/mods/${NAME}/home`, to = HOME_DIR();
    await exec("/bin/mkdir", ["-p", `${to}/.claude`]).catch(() => null);
    for (const f of ["CLAUDE.md", "say", ".claude/settings.json"]) {
      await exec("/bin/sh", ["-c", '[ -e "$1" ] || cp "$0" "$1"', `${from}/${f}`, `${to}/${f}`]).catch(() => null);
    }
  }

  async loadNotes(cx, post) {
    const text = await readTextFile(`${NOTES_DIR()}/notes.jsonl`).catch(() => null);
    const notes = [];
    for (const line of (text ?? "").split("\n")) {
      try { const n = JSON.parse(line); if (n?.text) notes.push(n); } catch {}
    }
    if (post) {
      const known = this.notes.at(-1)?.at ?? this.since;
      for (const n of notes) {
        if (n.at <= known) continue;
        notify({ title: "Secretary", body: n.text, level: n.level === "warn" ? "warning" : n.level === "done" ? "success" : "info",
          action: { name: "assistant.chat" } });
      }
    }
    this.notes = notes;
    if (post) this.publishUnread();
    cx.notify();
  }

  // Types a message into the assistant, only while it is idle (never over the person's typing).
  // Record meeting: start, or stop and get it written down and summed up.
  async toggleMeeting(cx) {
    const m = meeting();
    if (m?.phase === "recording") return this.stopMeeting();
    if (m) {
      notify({ title: "Meeting", body: m.phase === "starting" ? "Starting to record" : "Still summing up the last meeting" });
      return;
    }
    const d = new Date();
    const dir = `${HOME_DIR()}/meetings/${today(d)}-${pad(d.getHours())}${pad(d.getMinutes())}`;
    setShared("assistant.meeting", { phase: "starting", dir, since: Date.now() });
    const r = await exec(MEETING_SH(), ["start", dir], { timeout: 60e3 }).catch((e) => ({ code: 1, stdout: `error: ${e}` }));
    const out = String(r?.stdout ?? "").trim().split("\n").pop() ?? "";
    if (out === "ok") {
      setShared("assistant.meeting", { phase: "recording", dir, since: Date.now() });
      notify({ title: "Recording the meeting", body: "Stop it from the secretary's menu (right-click) to get a summary" });
    } else {
      setShared("assistant.meeting", null);
      const body = out.startsWith("missing:")
        ? `Missing:${out.slice(8)}. Install with: brew install ffmpeg whisper-cpp, and the model (see the mod's README)`
        : out.startsWith("error:") && out.length > 7 ? out.slice(7)
        : "Allow Screen & System Audio Recording and Microphone for Herdr in System Settings, then try again";
      notify({ title: "Could not record the meeting", body, level: "warn" });
    }
    cx?.notify();
  }

  async stopMeeting() {
    const m = meeting();
    if (!m) return;
    setShared("assistant.meeting", { ...m, phase: "transcribing" });
    await exec("/bin/sh", ["-c", 'nohup "$0" finish "$1" >/dev/null 2>&1 &', MEETING_SH(), m.dir]).catch(() => null);
    notify({ title: "Meeting recorded", body: `${minutes(m.since)}. Writing it down, then the secretary sums it up` });
  }

  // Every 5 s: is the writing down done? Then hand it to the session (when it's idle).
  async followMeeting(cx) {
    const m = meeting();
    if (!m || this.meetingBusy || (m.phase !== "transcribing" && m.phase !== "summary")) return;
    this.meetingBusy = true;
    try {
      if (m.phase === "transcribing") {
        const status = (await readTextFile(`${m.dir}/status`).catch(() => "")).trim();
        if (!status) return;
        if (status !== "ok") {
          setShared("assistant.meeting", null);
          notify({ title: "Could not write the meeting down", body: status.replace(/^error: /, ""), level: "warn" });
          return;
        }
        setShared("assistant.meeting", { ...m, phase: "summary" });
      }
      if (await this.ask(`[자동] 회의 요약: ${m.dir}`, cx)) setShared("assistant.meeting", null);
    } finally {
      this.meetingBusy = false;
    }
  }

  // Types a message into the session while it's free: idle, or done (it finished while nobody was
  // looking, which is most of the time for a session outside any tab; it stays done until someone
  // looks). hc send --if takes only idle or working, so a done one is sent to without it; hc send
  // still waits for the person's unfinished draft.
  async ask(text, cx) {
    const t = self();
    if (!t) { if (cx) await this.ensure(cx); return false; }
    if (t.status !== "idle" && t.status !== "done") return false;
    const args = t.status === "idle" ? ["send", "--if", "idle", t.address, text] : ["send", t.address, text];
    const r = await hc(args).catch(() => null);
    return r?.code === 0;
  }

  // Briefing and Check now: say why when the message can't go in, instead of doing nothing.
  async askNow(text, cx) {
    if (await this.ask(text, cx)) return true;
    const st = self()?.status;
    const body = st === "working" ? "Busy with something else. Try again when it's done"
      : st === "blocked" ? "Waiting for your answer in the chat first"
      : "Not running yet. Try again in a moment";
    notify({ title: "Secretary", body, level: "warning" });
    return false;
  }

  async tick(cx) {
    if (!self()) {
      if (!stopped()) await this.ensure(cx);
      return;
    }
    const now = new Date();
    if (!weekday(now)) return;
    const h = now.getHours();
    if (h >= 9 && h < 18 && localStorage.getItem("briefDate") !== today(now)) {
      if (await this.ask("[자동] 아침 브리핑")) {
        localStorage.setItem("briefDate", today(now));
        localStorage.setItem("checkedAt", String(Date.now()));
      }
      return;
    }
    if (h >= 9 && h < 19 && Date.now() - Number(localStorage.getItem("checkedAt") ?? 0) > CHECK_EVERY) {
      if (await this.ask("[자동] 업무 확인")) localStorage.setItem("checkedAt", String(Date.now()));
    }
  }

  // Other agents turning done (finished while unseen) or blocked (waiting for the person).
  watchAgents(cx) {
    const me = self()?.address;
    const helpers = new Set(terminals().filter((t) => t.parent).map((t) => t.address));
    for (const a of agents()) {
      if (a.address === me || helpers.has(a.address)) continue;
      const before = this.statuses[a.address];
      this.statuses[a.address] = a.status;
      if (before && before !== a.status && (a.status === "done" || a.status === "blocked")) {
        this.events = this.events.filter((e) => e.address !== a.address);
        this.events.push({ address: a.address, name: a.tab_name || a.title, space: a.space_name, status: a.status });
      }
    }
    if (!this.events.length || Date.now() - this.sentEvents < 60e3) return;
    const events = this.events;
    cx.spawn(async () => {
      const list = events.map((e) => `${e.address} "${e.name}" (${e.space}) ${e.status === "blocked" ? "기다림" : "끝남"}`).join(" · ");
      if (await this.ask(`[자동] 세션 알림: ${list}`)) {
        this.sentEvents = Date.now();
        this.events = this.events.filter((e) => !events.includes(e));
      }
    });
  }

  // What the chat and the card open beside, {x, y, w, h} in logical px: the office (its rect as it
  // last saw the pointer; before any pointer has been over it, near the sidebar's top), or the
  // character (where Herdr saved it when it was dropped: windows.json "places").
  async anchor() {
    if (hasRoom()) {
      const r = shared("assistant.floor");
      if (r && typeof r.x === "number") return r;
      return { x: 0, y: 250, w: 298, h: 100 };
    }
    const place = (await readJson(`${appHome()}/windows.json`))?.places?.[CHARACTER_KEY];
    return Array.isArray(place) ? { x: place[0], y: place[1], w: CHARACTER_W, h: CHARACTER_H } : null;
  }

  // Beside the anchor (right of it, or left if there's no space), level with it (bottom-aligned in the
  // lower half of the window, top-aligned in the upper half).
  async beside(w, h) {
    const r = await this.anchor();
    if (!r) return undefined;
    const b = (await readJson(`${appHome()}/window.json`))?.bounds;
    const ww = Array.isArray(b) ? b[2] : 1600, wh = Array.isArray(b) ? b[3] : 1000;
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, Math.max(lo, hi)));
    let ax = r.x + r.w + CHAT_GAP;
    if (ax + w > ww - 8) ax = r.x - CHAT_GAP - w;
    const ay = r.y + r.h / 2 < wh / 2 ? r.y : r.y + r.h - h;
    return { x: clamp(ax, 8, ww - w - 8), y: clamp(ay, 8, wh - h - 8) };
  }

  async chatSpot() { return this.beside(CHAT_W, CHAT_H); }

  // No key: a keyed window opens where it was last dropped, and this one goes by the character.
  openChat(t, at) {
    const id = openOverlay({
      kind: "window", width: CHAT_W, height: CHAT_H, ...(at ? { at } : {}),
      layout: { id: "assistant-window", type: "column", children: [
        { id: "assistant-bar", type: "block", size: { px: 30 }, content: { mod: NAME, props: { bar: true } } },
        { id: "assistant-terminal", type: "block", content: { terminal: t.address } },
      ] },
    });
    setShared("assistant.chat", id);
  }

  // Any copy can open or close the chat: everything it needs is shared.
  async toggleChat() {
    const open = shared("assistant.chat");
    if (open) { closeOverlay(open); setShared("assistant.chat", null); return; }
    const t = self();
    if (!t) return;
    if (pet().sleeping) care.wake();
    this.openChat(t, await this.chatSpot());
    setShared("assistant.seen", this.notes.at(-1)?.at ?? Date.now());
    setShared("assistant.unread", { count: 0, warn: false });
    // No pane.focus here: it can't reach a terminal inside a window overlay ("no such pane" toast).
    // A click in the window gives the terminal the keyboard.
  }

  // The character copy: when the character is dropped somewhere new, the open chat moves with it.
  // Herdr can't move an open window, so the chat is opened again there (the session is untouched).
  async followCharacter(cx) {
    const spot = async () => JSON.stringify((await readJson(`${appHome()}/windows.json`))?.places?.[CHARACTER_KEY] ?? null);
    let last = await spot();
    for (;;) {
      let paths = null;
      try { paths = await watchFolder(appHome()); } catch { await sleep(cx, 2000); }
      if (paths && !paths.some((p) => p.includes("windows.json") || p.replace(/\/$/, "") === appHome())) continue;
      const now = await spot();
      if (now === last) continue;
      last = now;
      const open = shared("assistant.chat");
      const t = self();
      if (!open || !t) continue;
      const at = await this.chatSpot();
      closeOverlay(open);
      this.openChat(t, at);
    }
  }

  // The card opens beside the room or the character like the chat (never at the pointer, which may be anywhere
  // when it comes from the palette). Its height is reckoned from the notes so it can line up with the
  // character's bottom in the lower half of the window.
  async openCard() {
    const notes = this.notes.slice(-SHOWN_NOTES).reverse().map(({ at, level, text, link }) => ({ at, level, text, link }));
    const width = (s) => [...s].reduce((w, ch) => w + (ch.codePointAt(0) > 0x2e80 ? 12 : 6.8), 0);
    const lines = (s) => Math.max(1, Math.ceil(width(s) / (CARD_WIDTH - 84)));
    const height = 12 + 30 + (notes.length ? notes.reduce((h, n) => h + lines(n.text) * 16 + 12, 0) + 9 : 28) + 30 + CARE_H;
    const at = await this.beside(CARD_WIDTH, height);
    openOverlay({ mod: NAME, kind: "popup", width: CARD_WIDTH, ...(at ? { at } : {}), props: { card: true, notes } });
  }

  async close() {
    // Only if it's still the open chat: following the character replaces the window, and the old
    // one's bar closes after the new one is set.
    if (this.role === "bar" && shared("assistant.chat") === props()?.overlay) setShared("assistant.chat", null);
  }

  render() {
    if (this.role === "bar") return this.renderBar();
    if (this.role === "menu") return this.renderMenu();
    if (this.role === "card") return this.renderCard();
    if (this.role === "character") return this.renderCharacter();
    if (this.role === "room") return this.renderRoom();
    return div();
  }

  // The chat window's title bar: drags the window; its buttons stop the press.
  renderBar() {
    const t = theme();
    const me = self();
    const stop = (_e, cx) => cx.stop_propagation();
    const button = (id, label, tip, action) => div().id(id).h(22).px(8).flex().items_center().rounded(5).cursor_pointer()
      .text_size(11.5).text_color(t.muted).hover((s) => s.bg(t.hover).text_color(t.foreground))
      .on_mouse_down("left", stop).tooltip(tip)
      .on_click((_e, cx) => { cx.stop_propagation(); action(cx); }).child(label);
    return h_flex().id("assistant-bar").size_full().px(10).gap(6).items_center().bg(t.chrome).border_b(1).border_color(t.border)
      .on_mouse_down_out((e) => this.outsideChat(e))
      .child(image(SPRITE(me?.status === "working" ? "working" : "idle", pet().outfit)).w(24).h(18))
      .child(div().text_size(12.5).font_semibold().text_color(t.foreground).child("Secretary"))
      .child(div().flex_1().min_w(0).truncate().text_size(11.5).text_color(t.dim).child(me ? STATUS_TEXT[me.status] ?? "" : "Off"))
      .child(button("bar-brief", "Briefing", "Get the morning briefing again", (cx) => cx.spawn(() => this.askNow("[자동] 아침 브리핑"))))
      .child(button("bar-check", "Check now", CHECK_TIP, (cx) => cx.spawn(() => this.askNow("[자동] 업무 확인"))))
      .child(button("bar-close", "×", "Close (the secretary keeps running)", () => { closeOverlay(props().overlay); setShared("assistant.chat", null); }));
  }

  // A press outside the chat window closes it, like a dialog. The bar is the window's top strip, so
  // "inside" is the bar's width and the window's height below it. Presses on the room or the
  // character don't count: a click there toggles the chat itself, and a drag takes the chat along.
  outsideChat(e) {
    const z = zoom();
    const lp = e.local_position, b = e.bounds;
    if (lp && b && lp.x >= 0 && lp.x <= b.width && lp.y >= 0 && lp.y <= CHAT_H * z) return;
    const r = this.anchorRect;
    if (r) {
      const x = e.position.x / z, y = e.position.y / z;
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return;
    }
    const id = props()?.overlay;
    if (shared("assistant.chat") === id) setShared("assistant.chat", null);
    if (id) closeOverlay(id);
  }

  // The office block: a name plate over the office, scaled to the block's width (at most 2 px an art
  // cell), drawn again each minute for its clock. Click the secretary or anywhere but the furniture: the
  // chat (or start it when it's off), opened beside the block, whose rect goes to shared
  // "assistant.floor" while the pointer is over it. The bed, the desk and the table (office.js's hit
  // areas, which keep their clicks) send it there. A right-click anywhere on it (the secretary too):
  // the menu, at the pointer.
  renderRoom() {
    const a = self(), status = a?.status ?? "idle", p = pet();
    const unread = shared("assistant.unread") ?? { count: 0, warn: false };
    const u = Math.max(1, Math.min(2, ((this.roomW ?? 268) - 20) / OFFICE_W));
    const talk = () => run(a ? "assistant.chat" : "assistant.start");
    const plate = h_flex().justify_center().child(div().max_w_full().px(6).h(17).flex().items_center()
      .bg("#ffffff").border(1).border_color("#3a3f47").rounded(3)
      .text_size(10.5).font_semibold().text_color("#2b2d36").truncate().child(officeLabel(Boolean(a), status, p, unread, Date.now(), meeting())));
    return v_flex().id("assistant-room").size_full().px(8).py(6).gap(4).justify_end().cursor_pointer()
      .tooltip(a ? "Click the secretary to chat · Click the bed, desk or table · Right-click: menu" : "The secretary is off · click to start · Right-click: menu")
      .on_size_change((size, cx) => {
        const w = size.width / zoom();
        if (Math.abs((this.roomW ?? 0) - w) >= 1) { this.roomW = w; cx.notify(); }
      })
      .on_mouse_move((e) => this.remember(e.bounds))
      .on_mouse_down("left", (e) => this.remember(e.bounds))
      .on_mouse_down("right", (e, cx) => { cx.stop_propagation(); this.remember(e.bounds); openMenu(); })
      .on_click(talk)
      .child(plate)
      .child(div().w_full().p(2).rounded(3).bg("#b8c2cf")
        .child(officeView({ u, live: Boolean(a), status, pet: p, unread,
          building: shared("danji.building") ?? "kapt", art: shared("assistant.roomArt"),
          on: { bed: () => care.bed(), desk: () => care.work(), table: () => care.meal(), person: talk, menu: () => openMenu() } })));
  }

  // The office block's rect in logical px, for the chat and the card to open beside.
  remember(bounds) {
    if (!bounds) return;
    const z = zoom(), r = { x: bounds.x / z, y: bounds.y / z, w: bounds.width / z, h: bounds.height / z };
    const was = shared("assistant.floor");
    if (was && Math.abs(was.x - r.x) + Math.abs(was.y - r.y) + Math.abs(was.w - r.w) + Math.abs(was.h - r.h) < 1) return;
    setShared("assistant.floor", r);
  }

  // The character on its own, no frame: pressing and moving drags the window, a click opens the chat,
  // a right-click the menu. A press that moved is a drag, not a click.
  renderCharacter() {
    const t = theme();
    const me = self();
    const status = me?.status ?? "idle";
    const unread = this.notes.filter((n) => n.at > seenAt());
    const tip = !me ? (this.starting ? "Starting…" : "The secretary is off · click to start")
      : `Secretary · ${STATUS_TEXT[status] ?? status}${unread.length ? ` · ${unread.length} new` : ""}  (click: chat, right-click: menu)`;
    const sprite = image(SPRITE(status, pet().outfit)).w(48).h(36)
      .when(!me, (el) => el.opacity(0.45));
    return div().id("assistant-character").relative().w(CHARACTER_W).h(CHARACTER_H).cursor_pointer()
      .tooltip(tip)
      .on_mouse_down("left", (e) => { this.downAt = e.position; this.upAt = null; })
      .on_mouse_up("left", (e) => { this.upAt = e.position; })
      .on_mouse_down("right", (_e, cx) => { cx.stop_propagation(); openMenu(); })
      .on_click((_e, cx) => {
        const a = this.downAt, b = this.upAt;
        if (a && b && Math.hypot(b.x - a.x, b.y - a.y) > 4) return;
        if (!me) { run("assistant.start"); return; }
        cx.spawn(() => this.toggleChat());
      })
      .child(div().absolute().left(2).top(3).child(status === "working"
        ? div().child(sprite).loop("top", { from: 0, to: -1.5, period: 380, easing: "ease-in-out" })
        : div().child(sprite).loop("top", { from: 0, to: 1.2, period: 2800, easing: "ease-in-out" })))
      .when(unread.length > 0 || status === "blocked", (el) => el.child(
        div().absolute().top(2).right(2).size(10).rounded(5).border(1).border_color(t.background)
          .bg(status === "blocked" || unread.some((n) => n.level === "warn") ? t.blocked : t.accent)));
  }

  // The right-click menu: up and down move, Enter picks, Esc closes (like danji's floor menu).
  renderMenu() {
    const t = theme();
    const pick = (it) => {
      closeOverlay(props().overlay);
      if (it.key === "edit") run("mod.open", { name: "face-editor" });
      else if (it.key === "care") run("assistant.card");
      else if (it.key === "meeting") run("assistant.meeting");
    };
    const move = (e, cx) => {
      if (e.key === "down") this.at = (this.at + 1) % MENU.length;
      else if (e.key === "up") this.at = (this.at + MENU.length - 1) % MENU.length;
      else if (e.key === "enter") pick(MENU[this.at]);
      else if (e.key === "escape") closeOverlay(props().overlay);
      else return;
      cx.notify();
    };
    return v_flex().id("assistant-menu").track_focus(this.handle).on_key_down(move)
      .size_full().p(MENU_PAD).bg(t.popover).text_size(12.5)
      .children(MENU.map((it, i) => h_flex().id(`menu-${it.key}`).h(MENU_ROW).px(8).rounded(6).items_center()
        .text_color(t.foreground).cursor_pointer().tooltip(it.tip)
        .when(i === this.at, (el) => el.bg(t.selected))
        .hover((st) => st.bg(t.hover))
        .on_click(() => pick(it))
        .child(div().child(menuTitle(it)))));
  }

  // Care: the three meters, then food, clothes, a pat and sleep. Food, a pat and sleep close the
  // card (to watch it happen); clothes keep it open to try them on.
  renderCare(t) {
    const p = pet();
    const done = () => closeOverlay(props().overlay);
    const meter = (label, v, color) => h_flex().w_full().gap(8).items_center().h(14)
      .child(div().w(52).flex_none().text_size(11).text_color(t.muted).child(label))
      .child(div().flex_1().h(6).rounded(3).bg(t.hover).child(div().h_full().rounded(3).w(Math.max(2, (CARD_WIDTH - 136) * v / 100)).bg(color)))
      .child(div().w(26).flex_none().text_size(10.5).text_color(t.dim).child(String(Math.round(v))));
    const chip = (id, tip, child, action, on = false) => h_flex().id(id).h(26).px(7).gap(5).items_center().rounded(5).cursor_pointer()
      .border(1).border_color(on ? t.accent : t.border).text_size(11.5).text_color(t.foreground)
      .hover((s) => s.bg(t.hover)).tooltip(tip).on_click(() => action()).child(child);
    const label = (text) => div().w(52).flex_none().text_size(11).text_color(t.muted).child(text);
    return v_flex().id("care").w_full().px(10).py(4).gap(5)
      .child(meter("Fullness", p.fullness, p.hungry ? t.blocked : t.done))
      .child(meter("Energy", p.energy, p.tired ? t.blocked : t.working))
      .child(meter("Mood", p.mood, t.accent))
      .child(h_flex().w_full().gap(4).items_center().pt(2).child(label("Food"))
        .children(FOODS.map((f) => chip(`food-${f.id}`, `Give ${f.name.toLowerCase()}`,
          h_flex().gap(4).items_center().child(image(foodImage(f.id)).size(14)).child(f.name),
          () => { care.feed(f.id); done(); }))))
      .child(h_flex().w_full().gap(4).items_center().child(label("Outfit"))
        .children(OUTFITS.map((o) => chip(`outfit-${o.id}`, o.name,
          div().size(12).rounded(3).bg(o.color), () => care.dress(o.id), p.outfit === o.id)))
        .child(div().pl(4).text_size(11).text_color(t.dim).child(OUTFITS.find((o) => o.id === p.outfit)?.name ?? "")))
      .child(h_flex().w_full().gap(4).items_center().child(label(""))
        .child(chip("pat", "Pat", "Pat", () => { care.pat(); done(); }))
        .child(p.sleeping
          ? chip("wake", "Wake up", "Wake up", () => { care.wake(); done(); })
          : chip("sleep", "Put to bed (click the office to wake it)", "Sleep", () => { care.sleep(); done(); })));
  }

  // The card (palette, or the menu's Notes and care): status, the recent notes in full (wrapped, never cut), and buttons.
  renderCard() {
    const t = theme();
    const me = self();
    const status = me?.status ?? "idle";
    const notes = props()?.notes ?? [];
    const seen = seenAt();
    const done = () => closeOverlay(props().overlay);
    const color = (n) => (n.level === "warn" ? t.working : n.level === "done" ? t.done : t.muted);
    const row = (n, i) => h_flex().id(`note-${i}`).w_full().px(10).py(5).gap(8).items_start().rounded(5)
      .when(Boolean(n.link), (el) => el.cursor_pointer().hover((s) => s.bg(t.hover))
        .on_click(() => { exec("open", [n.link]).catch(() => null); done(); }))
      .child(div().flex_none().w(36).text_size(10.5).text_color(color(n)).child(clock(n.at)))
      .child(div().flex_1().min_w(0).text_size(12).text_color(n.at > seen ? t.foreground : t.muted).child(n.text));
    const button = (id, label, tip, action) => div().id(id).h(26).px(9).flex().items_center().rounded(5).cursor_pointer()
      .text_size(11.5).text_color(t.muted).hover((s) => s.bg(t.hover).text_color(t.foreground)).tooltip(tip)
      .on_click(() => { action(); done(); }).child(label);
    return v_flex().id("assistant-card").w_full().p(6).gap(2).text_size(12)
      .child(h_flex().w_full().px(10).py(4).gap(6).items_center()
        .child(div().text_size(12.5).font_semibold().text_color(t.foreground).child("Secretary"))
        .child(div().text_size(11.5).text_color(t.dim).child(!me ? "Off" : STATUS_TEXT[status] ?? status)))
      .when(notes.length > 0, (el) => el.children(notes.map(row)).child(div().mx(10).my(4).h(1).bg(t.border)))
      .when(notes.length === 0, (el) => el.child(div().px(10).py(5).text_color(t.dim).child("No notes yet")))
      .child(this.renderCare(t))
      .child(div().mx(10).my(4).h(1).bg(t.border))
      .child(h_flex().w_full().px(4).gap(2).items_center().justify_end()
        .when(Boolean(me), (el) => el
          .child(button("card-stop", "Turn off", "Turn the secretary off (click it to start it again)", () => run("assistant.stop")))
          .child(div().flex_1())
          .child(button("card-brief", "Briefing", "Get the morning briefing again", () => run("assistant.brief")))
          .child(button("card-check", "Check now", CHECK_TIP, () => run("assistant.check")))
          .child(button("card-chat", "Chat", "Open or close the chat", () => run("assistant.chat"))))
        .when(!me, (el) => el.child(button("card-start", "Turn on", "Start the secretary", () => run("assistant.start")))));
  }
}
