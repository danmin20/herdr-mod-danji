// Secretary face: a dot paint board for the secretary's face (mods/assistant/sprites). Opened as a
// centered dialog by `mod.open --name face-editor` (palette: "Secretary: edit face").
//
// The sprite is 24x18 cells; rows 0-9 (the head) can be painted, rows 10-17 are shown dimmed for
// context. What it paints over: sprites/secretary.json (written by secretary.py: palette, outfits and
// every pose's grid before edits), in the outfit from shared "assistant.pet". Until that file exists it
// reads the drawn secretary-<outfit>-<pose>.svg rects instead.
//
// The edits: sprites/face.json = {"all": {"x,y": "#RRGGBB" | ""}, "idle": {...}, "working", "blocked",
// "eat", "sleep"}; "" erases, only changed cells are kept. "all" goes on the four awake poses (not
// sleep), then each pose's own layer; secretary.py applies them the same way when it draws.
// The base face: sprites/look.json = {"face": "man" | "woman" | "cat" | "dog"} (missing or invalid:
// "man"). secretary.py draws every outfit and pose with it and names it in secretary.json ("face", and
// the choices in "faces"); picking one here writes look.json and runs secretary.py. The edits above go
// on top of whichever face it is.
// Unsaved edits are kept in .draft.json beside this file (hidden: no reload), so a click outside the
// dialog loses nothing; Save clears it.
//
// Left-click paints, left-drag paints a line, right-click picks a cell's color. Cmd-Z undoes a
// stroke, Cmd-S saves, Esc closes.
import { View, div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { theme, appHome, readTextFile, writeTextFile, exec, shared, props, closeOverlay, checking } from "herdr";

const SPRITES = "mods/assistant/sprites";
const W = 24, H = 18, HEAD = 10;
const CELL = 15;  // px per cell on the board
const MINI = 3;   // px per cell in the pose strip
const OUTFITS = ["suit", "hoodie", "cardigan", "tee", "pajamas"];
const POSES = ["idle", "working", "blocked", "eat", "sleep"];
const LAYERS = ["all", ...POSES];
// The base faces, until secretary.json lists them ("faces": [[key, title], ...]).
const FACES = [["man", "Man"], ["woman", "Woman"], ["cat", "Cat"], ["dog", "Dog"]];
const LABEL = { all: "All poses", idle: "Idle", working: "Working", blocked: "Needs you", eat: "Eating", sleep: "Asleep" };
const awake = (pose) => pose !== "sleep";

// The sprite's own face colors by palette letter (secretary.json "palette" has the base face's own);
// the hex values are only used until secretary.json exists. "o" is fur on a cat or dog.
const FACE = [
  ["o", "Skin", "#F7C6A3"], ["h", "Hair", "#4A3426"], ["e", "Eye", "#3A2A33"],
  ["x", "Shine", "#FFFFFF"], ["y", "Blush", "#F59A9A"], ["m", "Mouth", "#9A4A3A"],
];
const FURRY = new Set(["cat", "dog"]);
const EXTRAS = [
  ["Black", "#1C1C22"], ["Dark brown", "#4A2E1F"], ["Brown", "#8B5A2B"], ["Blond", "#E8C468"], ["Gray", "#8E939C"],
  ["White", "#FFFFFF"], ["Red", "#D7263D"], ["Pink", "#F29BBF"], ["Blue", "#3E6FD8"], ["Green", "#3FA34D"],
];
// Empty cells show the office wall (sprites/room.py) in a faint check, so the face reads as it will there.
const WALL = ["#DCE6DA", "#D2DDD0"];
const GRID = "#7A86784D";
const UNDO_MAX = 200;

const norm = (c) => (typeof c === "string" && /^#[0-9a-fA-F]{6}$/.test(c) ? c.toUpperCase() : null);
const emptyFace = () => Object.fromEntries(LAYERS.map((l) => [l, {}]));
const cellKey = (x, y) => `${x},${y}`;
const byRow = (a, b) => { const [ax, ay] = a.split(",").map(Number), [bx, by] = b.split(",").map(Number); return ay - by || ax - bx; };

// face.json text -> {layer: {"x,y": "#RRGGBB" | ""}}; null if absent or unreadable. Bad cells are dropped.
function parseFace(text) {
  if (!text) return null;
  let raw;
  try { raw = JSON.parse(text); } catch { return null; }
  if (!raw || typeof raw !== "object") return null;
  const face = emptyFace();
  for (const l of LAYERS) {
    for (const [k, v] of Object.entries(raw[l] && typeof raw[l] === "object" ? raw[l] : {})) {
      const m = /^(\d+),(\d+)$/.exec(k);
      const c = v === "" ? "" : norm(v);
      if (m && c !== null && +m[1] < W && +m[2] < H) face[l][cellKey(+m[1], +m[2])] = c;
    }
  }
  return face;
}

// One layer per line, cells in reading order: stable, so "unsaved" is a plain text comparison.
function faceText(face) {
  return "{\n" + LAYERS.map((l) => {
    const cells = face[l] ?? {};
    const body = Object.keys(cells).sort(byRow).map((k) => `${JSON.stringify(k)}: ${JSON.stringify(cells[k])}`).join(", ");
    return ` ${JSON.stringify(l)}: {${body}}`;
  }).join(",\n") + "\n}\n";
}

// The rects secretary.py draws (one row high, merged runs) -> a grid of "#RRGGBB" | "".
function parseSvg(text) {
  const g = Array.from({ length: H }, () => Array(W).fill(""));
  const re = /<rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)" fill="(#[0-9a-fA-F]{6})"\/>/g;
  for (const m of text.matchAll(re)) {
    const [x, y, w, h] = [+m[1], +m[2], +m[3], +m[4]];
    for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) {
      if (y + dy < H && x + dx < W) g[y + dy][x + dx] = m[5].toUpperCase();
    }
  }
  return g;
}

// A copy of grid g with the cells painted over (only the rows that change are copied).
function over(g, cells) {
  const keys = cells ? Object.keys(cells) : [];
  if (!keys.length) return g;
  const out = g.slice();
  for (const k of keys) {
    const [x, y] = k.split(",").map(Number);
    if (out[y] === g[y]) out[y] = g[y].slice();
    out[y][x] = cells[k];
  }
  return out;
}

// The cells from (x0, y0) to (x1, y1), so a fast drag leaves no gaps.
function line(x0, y0, x1, y1) {
  const pts = [];
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    pts.push([x0, y0]);
    if (x0 === x1 && y0 === y1) return pts;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

export default class FaceEditor extends View {
  init(_props, cx) {
    this.spec = null;      // secretary.json
    this.svg = null;       // fallback: {outfit: {pose: grid}} from the drawn SVGs
    this.cache = {};       // "outfit/pose" -> base grid
    this.loaded = false;
    this.face = emptyFace();
    this.savedText = null; // face.json as last read or written (writeTextFile's expected)
    this.savedCanon = faceText(this.face);
    this.draftText = null; // what .draft.json holds ("" or null: nothing)
    this.draftWant = "";   // what it should hold
    this.draftBusy = false;
    this.layer = "all";
    this.color = FACE[0][2];
    this.colorName = FACE[0][1];
    this.undo = [];
    this.stroke = null;
    this.status = "";
    this.busy = false;
    this.look = "man";     // the base face (secretary.json "face", else look.json)
    this.lookText = null;  // look.json as last read or written
    this.lookBusy = false;
    this.handle = cx.focus_handle();
    this.handle.focus();
    if (checking()) return;
    cx.spawn(async (cx) => { await this.load(); cx.notify(); });
  }

  spritesDir() { return `${appHome()}/${SPRITES}`; }
  facePath() { return `${this.spritesDir()}/face.json`; }
  lookPath() { return `${this.spritesDir()}/look.json`; }
  draftPath() { return `${appHome()}/mods/face-editor/.draft.json`; }

  async load() {
    await this.loadBase();
    this.lookText = await readTextFile(this.lookPath()).catch(() => null);
    this.look = this.lookOf(this.spec?.face) ?? this.lookOf(this.parseLook(this.lookText)) ?? "man";
    [this.colorName, this.color] = this.swatches()[0];
    const text = await readTextFile(this.facePath()).catch(() => null);
    const saved = text == null ? emptyFace() : parseFace(text);
    if (!saved) this.status = "face.json could not be read; Save replaces it.";
    this.savedText = text;
    this.face = saved ?? emptyFace();
    this.savedCanon = faceText(this.face);
    this.draftText = await readTextFile(this.draftPath()).catch(() => null);
    const draft = parseFace(this.draftText);
    if (draft && faceText(draft) !== this.savedCanon) {
      this.face = draft;
      this.status = "Unsaved edits restored.";
    }
    this.loaded = true;
  }

  // What the edits paint over: secretary.json, else the drawn SVGs. Again after secretary.py runs.
  async loadBase() {
    const dir = this.spritesDir();
    this.spec = null;
    this.svg = null;
    try {
      const s = JSON.parse((await readTextFile(`${dir}/secretary.json`)) ?? "null");
      if (s && s.poses && s.palette) this.spec = s;
    } catch (e) {
      this.status = `secretary.json: ${e?.message ?? e}`;
    }
    if (!this.spec) {
      const svg = {};
      for (const o of OUTFITS) for (const p of POSES) {
        const text = await readTextFile(`${dir}/secretary-${o}-${p}.svg`).catch(() => null);
        if (text) (svg[o] ??= {})[p] = parseSvg(text);
      }
      this.svg = svg;
    }
    this.cache = {};
  }

  // The base faces secretary.py offers: [[key, title], ...].
  faces() {
    const f = this.spec?.faces;
    const ok = Array.isArray(f) && f.length && f.every((p) => Array.isArray(p) && typeof p[0] === "string" && typeof p[1] === "string");
    return ok ? f : FACES;
  }

  lookOf(key) { return this.faces().some(([k]) => k === key) ? key : null; }

  parseLook(text) {
    try { return JSON.parse(text ?? "null")?.face ?? null; } catch { return null; }
  }

  // Writes look.json, redraws with secretary.py and reloads the base. Unsaved strokes stay: they are
  // cell edits and go on the new face the same way.
  pickLook(key, cx) {
    if (this.busy || this.lookBusy || !this.loaded || key === this.look) return;
    const title = this.faces().find(([k]) => k === key)?.[1] ?? key;
    this.lookBusy = true;
    this.status = `Drawing the ${title.toLowerCase()} face…`;
    cx.notify();
    cx.spawn(async (cx) => {
      this.status = await this.writeLook(key, title);
      this.lookBusy = false;
      cx.notify();
    });
  }

  async writeLook(key, title) {
    const text = JSON.stringify({ face: key }) + "\n";
    try {
      await writeTextFile(this.lookPath(), text, this.lookText);
    } catch {
      // Changed on disk since it was read: take what is there and try once more.
      this.lookText = await readTextFile(this.lookPath()).catch(() => null);
      try {
        await writeTextFile(this.lookPath(), text, this.lookText);
      } catch (e) {
        return `look.json could not be written: ${e?.message ?? e}`;
      }
    }
    this.lookText = text;
    // A face color in hand becomes the same color of the new face (its skin or fur, and so on).
    const i = this.swatches().findIndex(([n, h, kind]) => kind === "face" && n === this.colorName && h === this.color);
    this.look = key;
    let msg;
    try {
      const r = await exec("python3", ["secretary.py"], { cwd: this.spritesDir(), timeout: 60000 });
      const err = (r.stderr || r.stdout).trim().split("\n").pop();
      msg = r.code === 0 ? `Base face: ${title}. The secretary is redrawn.` : `Base face: ${title}, but secretary.py failed: ${err}`;
    } catch (e) {
      return `Base face: ${title}, but secretary.py did not run: ${e?.message ?? e}`;
    }
    await this.loadBase();
    if (i >= 0) [this.colorName, this.color] = this.swatches()[i];
    if (msg.endsWith("redrawn.") && this.dirty()) msg += " Unsaved edits still apply; Save keeps them.";
    return msg;
  }

  outfit() {
    const o = shared("assistant.pet")?.outfit;
    return typeof o === "string" && (this.spec?.outfits?.[o] || this.svg?.[o]) ? o : "suit";
  }

  outfits() { return Object.keys(this.spec?.outfits ?? this.svg ?? {}); }

  // The pose as secretary.py draws it in an outfit (default: the current one), before any edits.
  base(pose, outfit = this.outfit()) {
    const key = `${outfit}/${pose}`;
    if (this.cache[key]) return this.cache[key];
    let g = null;
    if (this.spec) {
      const rows = this.spec.poses?.[pose];
      const colors = { ...this.spec.palette, ...(this.spec.outfits?.[outfit] ?? {}) };
      if (Array.isArray(rows)) {
        g = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => {
          const ch = String(rows[y] ?? "")[x] ?? ".";
          return ch === "." ? "" : norm(colors[ch]) ?? "";
        }));
      }
    } else {
      g = this.svg?.[outfit]?.[pose] ?? this.svg?.suit?.[pose] ?? null;
    }
    g ??= Array.from({ length: H }, () => Array(W).fill(""));
    return (this.cache[key] = g);
  }

  // A pose as it will be drawn: the base, "all" (awake poses), then its own layer.
  final(pose) {
    return over(awake(pose) ? over(this.base(pose), this.face.all) : this.base(pose), this.face[pose]);
  }

  // What the board shows: "All poses" shows idle with only the "all" layer, so every stroke shows.
  board() {
    return this.layer === "all" ? over(this.base("idle"), this.face.all) : this.final(this.layer);
  }

  // Would this value change nothing, in every outfit? Then the cell is dropped from the layer instead
  // of stored (clothes colors differ by outfit, so matching only the current one isn't enough).
  same(layer, x, y, value) {
    const outfits = this.outfits().length ? this.outfits() : [this.outfit()];
    const base = (p) => outfits.every((o) => this.base(p, o)[y][x] === value);
    if (layer === "all") return POSES.filter(awake).every(base);
    const below = awake(layer) ? this.face.all[cellKey(x, y)] : undefined;
    return below !== undefined ? below === value : base(layer);
  }

  // ---- painting ----
  begin() {
    this.stroke = { before: { [this.layer]: {} }, last: null };
  }

  paint(x, y) {
    if (x < 0 || y < 0 || x >= W || y >= HEAD) return false;
    const layer = this.layer, cells = this.face[layer], key = cellKey(x, y);
    const next = this.same(layer, x, y, this.color) ? undefined : this.color;
    const prev = cells[key];
    if (prev === next) return false;
    const before = this.stroke.before[layer];
    if (!(key in before)) before[key] = prev;
    if (next === undefined) delete cells[key];
    else cells[key] = next;
    return true;
  }

  // Paints from the stroke's last cell to (x, y). True if anything changed.
  strokeTo(x, y) {
    const s = this.stroke;
    if (s.last && s.last.x === x && s.last.y === y) return false;
    let changed = false;
    for (const [px, py] of s.last ? line(s.last.x, s.last.y, x, y) : [[x, y]]) changed = this.paint(px, py) || changed;
    s.last = { x, y };
    return changed;
  }

  end() {
    const s = this.stroke;
    this.stroke = null;
    if (!s || !Object.values(s.before).some((b) => Object.keys(b).length)) return false;
    this.push(s.before);
    return true;
  }

  push(before) {
    this.undo.push(before);
    if (this.undo.length > UNDO_MAX) this.undo.shift();
    this.status = "";
    this.saveDraft();
  }

  undoOnce() {
    const before = this.undo.pop();
    if (!before) return;
    const layers = Object.keys(before);
    for (const l of layers) {
      for (const [k, v] of Object.entries(before[l])) {
        if (v === undefined) delete this.face[l][k];
        else this.face[l][k] = v;
      }
    }
    if (layers.length === 1) this.layer = layers[0];
    this.status = "";
    this.saveDraft();
  }

  resetLayer() {
    const cells = this.face[this.layer];
    if (!Object.keys(cells).length) return;
    this.face[this.layer] = {};
    this.push({ [this.layer]: { ...cells } });
  }

  revert() {
    const saved = parseFace(this.savedText) ?? emptyFace();
    const before = {};
    for (const l of LAYERS) {
      const b = {};
      for (const k of new Set([...Object.keys(this.face[l]), ...Object.keys(saved[l])])) {
        if (this.face[l][k] !== saved[l][k]) b[k] = this.face[l][k];
      }
      if (Object.keys(b).length) before[l] = b;
    }
    if (!Object.keys(before).length) return;
    this.face = saved;
    this.push(before);
  }

  pick(x, y) {
    const c = this.board()[y]?.[x];
    if (c === undefined) return;
    this.color = c;
    this.colorName = c === "" ? "Eraser" : (this.swatches().find(([, v]) => v === c)?.[0] ?? "Picked");
  }

  swatches() {
    const pal = this.spec?.palette ?? {};
    return [
      ...FACE.map(([letter, name, hex]) => [letter === "o" && FURRY.has(this.look) ? "Fur" : name, norm(pal[letter]) ?? hex, "face"]),
      ...EXTRAS.map(([name, hex]) => [name, hex, "extra"]),
    ];
  }

  dirty() { return faceText(this.face) !== this.savedCanon; }

  // Unsaved edits go to .draft.json ("" once saved), so closing the dialog loses nothing. One write at
  // a time, each replacing the file whole; edits made meanwhile go in the next one.
  saveDraft() {
    if (checking()) return;
    this.draftWant = this.dirty() ? faceText(this.face) : "";
    if (!this.draftBusy) this.flushDraft();
  }

  async flushDraft() {
    this.draftBusy = true;
    const path = this.draftPath();
    while (this.draftWant !== (this.draftText ?? "")) {
      const text = this.draftWant;
      try {
        await writeTextFile(path, text, this.draftText);
        this.draftText = text;
      } catch {
        // Not what was last read or written (or gone): take what is there and try once more.
        const now = await readTextFile(path).catch(() => null);
        if (now === this.draftText) break;
        this.draftText = now;
      }
    }
    this.draftBusy = false;
  }

  save(cx) {
    if (this.busy || this.lookBusy || !this.loaded || !this.dirty()) return;
    this.busy = true;
    this.status = "Saving…";
    cx.notify();
    cx.spawn(async (cx) => { await this.write(); cx.notify(); });
  }

  // Writes face.json, then (phase 2) redraws the sprites with secretary.py.
  async write() {
    this.busy = true;
    const text = faceText(this.face);
    try {
      await writeTextFile(this.facePath(), text, this.savedText);
    } catch {
      // Someone else changed face.json since it was read: say so, and let the next Save replace it.
      this.savedText = await readTextFile(this.facePath()).catch(() => null);
      this.status = "face.json changed on disk since it was opened. Save again to replace it.";
      this.busy = false;
      return;
    }
    this.savedText = text;
    this.savedCanon = text;
    this.saveDraft();
    try {
      const r = await exec("python3", ["secretary.py"], { cwd: this.spritesDir(), timeout: 60000 });
      const err = (r.stderr || r.stdout).trim().split("\n").pop();
      this.status = r.code === 0 ? "Saved. The secretary is redrawn." : `Saved, but secretary.py failed: ${err}`;
    } catch (e) {
      this.status = `Saved, but secretary.py did not run: ${e?.message ?? e}`;
    }
    this.busy = false;
  }

  close() { closeOverlay(props().overlay); }

  // ---- drawing ----
  cellAt(e) {
    const p = e.local_position, b = e.bounds;
    if (!p || !b || !b.width || !b.height) return null;
    const x = Math.floor((p.x * W) / b.width), y = Math.floor((p.y * H) / b.height);
    return x >= 0 && y >= 0 && x < W && y < H ? { x, y } : null;
  }

  boardView(t) {
    const g = this.board();
    const cell = (c, x, y) => div().w(CELL).h(CELL).flex_none().border_r(1).border_b(1).border_color(GRID)
      .bg(c || WALL[(x + y) % 2]);
    const rows = (from, to) => g.slice(from, to).map((row, i) =>
      h_flex().flex_none().children(row.map((c, x) => cell(c, x, from + i))));
    return div().w(W * CELL + 1).h(H * CELL + 1).border_t(1).border_l(1).border_color(GRID).flex_none().child(
      v_flex().id("board").flex_none()
        .on_mouse_down("left", (e, cx) => {
          const at = this.cellAt(e);
          if (!at || !this.loaded) return;
          this.begin();
          if (this.strokeTo(at.x, at.y)) cx.notify();
        })
        .on_mouse_move((e, cx) => {
          if (!this.stroke) return;
          if (e.pressed_button !== "left") { if (this.end()) cx.notify(); return; }
          const at = this.cellAt(e);
          if (at && this.strokeTo(at.x, at.y)) cx.notify();
        })
        .on_mouse_down("right", (e, cx) => {
          const at = this.cellAt(e);
          if (!at) return;
          this.pick(at.x, at.y);
          cx.notify();
        })
        .child(v_flex().cursor_crosshair().children(rows(0, HEAD)))
        .child(v_flex().opacity(0.4).children(rows(HEAD, H))));
  }

  // A small picture of a grid, one div per run of equal cells.
  mini(g) {
    return v_flex().flex_none().children(g.map((row) => {
      const runs = [];
      for (let x = 0; x < W;) {
        let n = 1;
        while (x + n < W && row[x + n] === row[x]) n++;
        const c = row[x];
        runs.push(div().w(n * MINI).h(MINI).flex_none().when(Boolean(c), (el) => el.bg(c)));
        x += n;
      }
      return h_flex().flex_none().children(runs);
    }));
  }

  strip(t) {
    return h_flex().gap(6).flex_none().children(POSES.map((pose) => {
      const on = this.layer === pose || (this.layer === "all" && awake(pose));
      return v_flex().id(`pose-${pose}`).flex_none().items_center().gap(3).cursor_pointer()
        .on_click((_e, cx) => { this.layer = pose; cx.notify(); })
        .child(div().p(2).rounded(5).bg(WALL[0]).border(1).border_color(on ? t.accent : t.border).child(this.mini(this.final(pose))))
        .child(div().text_size(10.5).text_color(on ? t.foreground : t.dim).child(LABEL[pose]));
    }));
  }

  swatch(t, name, hex, size = 22) {
    const on = this.color === hex && (hex !== "" || this.colorName === "Eraser");
    return div().id(`sw-${name}`).w(size).h(size).flex_none().rounded(4).cursor_pointer()
      .border(on ? 2 : 1).border_color(on ? t.accent : t.input).bg(hex || WALL[0]).tooltip(hex ? `${name} ${hex}` : name)
      .on_click((_e, cx) => { this.color = hex; this.colorName = name; cx.notify(); });
  }

  button(t, id, label, { primary = false, enabled = true, onClick }) {
    return div().id(id).h(26).px(10).flex_none().flex().items_center().justify_center().rounded(6).text_size(12)
      .border(1).border_color(primary ? t.solid : t.input)
      .bg(primary ? t.solid : t.raised).text_color(primary ? t.solid_foreground : t.foreground)
      .when(!enabled, (el) => el.opacity(0.4))
      .when(enabled, (el) => el.cursor_pointer().hover((s) => s.opacity(0.85)).on_click((_e, cx) => { onClick(cx); cx.notify(); }))
      .child(label);
  }

  // Base face: one segmented row, the current face selected.
  lookRow(t) {
    const enabled = this.loaded && !this.busy && !this.lookBusy;
    const faces = this.faces();
    return h_flex().gap(6).flex_none().items_center()
      .child(div().text_size(11).text_color(t.dim).child("Base face"))
      .child(h_flex().flex_none().rounded(6).border(1).border_color(t.input).overflow_hidden()
        .when(!enabled, (el) => el.opacity(0.5))
        .children(faces.map(([key, title], i) => {
          const on = key === this.look;
          return div().id(`look-${key}`).h(22).px(9).flex_none().flex().items_center().text_size(11.5)
            .when(i > 0, (el) => el.border_l(1).border_color(t.input))
            .bg(on ? t.selected : t.raised).text_color(on ? t.foreground : t.muted)
            .when(on, (el) => el.font_semibold())
            .when(enabled && !on, (el) => el.cursor_pointer().hover((s) => s.bg(t.hover))
              .on_click((_e, cx) => this.pickLook(key, cx)))
            .child(title);
        })));
  }

  render(cx) {
    const t = theme();
    const sw = this.swatches();
    const dirty = this.dirty();
    const count = (l) => Object.keys(this.face[l]).length;
    const outfit = this.outfit();
    const source = this.spec ? "secretary.json" : "the current SVGs (fallback)";

    const tab = (l) => {
      const on = this.layer === l;
      const n = count(l);
      return h_flex().id(`tab-${l}`).h(24).px(9).gap(5).flex_none().items_center().rounded(6).cursor_pointer().text_size(12)
        .bg(on ? t.selected : t.raised).border(1).border_color(on ? t.accent : t.border)
        .text_color(on ? t.foreground : t.muted)
        .when(!on, (el) => el.hover((s) => s.bg(t.hover)))
        .on_click((_e, cx) => { this.layer = l; cx.notify(); })
        .child(LABEL[l])
        .when(n > 0, (el) => el.child(div().text_size(10.5).text_color(t.dim).child(String(n))));
    };

    const selected = h_flex().gap(8).items_center()
      .child(div().w(30).h(30).flex_none().rounded(5).border(1).border_color(t.input).bg(this.color || WALL[0])
        .when(this.color === "", (el) => el.child(div().size_full().flex().items_center().justify_center().text_size(15).text_color(t.blocked).child("×"))))
      .child(v_flex().min_w(0)
        .child(div().text_size(12.5).text_color(t.foreground).child(this.colorName))
        .child(div().text_size(11).text_color(t.dim).child(this.color || "empty cell")));

    const heading = (s) => div().text_size(11).text_color(t.dim).child(s);
    const row = (items) => h_flex().gap(5).children(items);

    const side = v_flex().flex_1().min_w(0).gap(8)
      .child(heading("Color"))
      .child(selected)
      .child(heading("Face"))
      .child(row(sw.filter((s) => s[2] === "face").map(([n, h]) => this.swatch(t, n, h))))
      .child(heading("Hair, hats, eyes"))
      .child(row(sw.filter((s) => s[2] === "extra").slice(0, 5).map(([n, h]) => this.swatch(t, n, h))))
      .child(row(sw.filter((s) => s[2] === "extra").slice(5).map(([n, h]) => this.swatch(t, n, h))))
      .child(h_flex().id("eraser").h(26).px(8).gap(7).items_center().rounded(6).cursor_pointer().text_size(12)
        .border(this.color === "" ? 2 : 1).border_color(this.color === "" ? t.accent : t.input).bg(t.raised).text_color(t.foreground)
        .on_click((_e, cx) => { this.color = ""; this.colorName = "Eraser"; cx.notify(); })
        .child(div().w(14).h(14).rounded(3).border(1).border_color(t.input).bg(WALL[0]))
        .child("Eraser"))
      .child(div().flex_1())
      .child(h_flex().gap(6)
        .child(this.button(t, "undo", "Undo", { enabled: this.undo.length > 0, onClick: () => this.undoOnce() }))
        .child(this.button(t, "reset", "Reset layer", { enabled: count(this.layer) > 0, onClick: () => this.resetLayer() })));

    const hints = v_flex().flex_1().min_w(0).gap(6).text_size(11).text_color(t.dim).line_height(1.4)
      .child(div().child(this.layer === "all"
        ? "Paints the four awake poses (not Asleep). A pose's own layer wins."
        : "Paints only this pose, on top of All poses."))
      .child(div().child("Left: paint, drag for a line. Right: pick a color."));

    const status = this.status
      || `${dirty ? "Unsaved changes" : this.savedText == null ? "No edits saved yet" : "All changes saved"} · drawn over ${source}`;

    return v_flex().id("face-editor").track_focus(this.handle).size_full().min_h(0).bg(t.popover).p(14).gap(10)
      .text_size(13).text_color(t.foreground)
      .on_key_down((e, cx) => {
        const mod = e.modifiers.platform || e.modifiers.control;
        if (e.key === "escape") this.close();
        else if (mod && e.key === "z") { this.undoOnce(); cx.notify(); }
        else if (mod && e.key === "s") this.save(cx);
        else return;
        cx.stop_propagation();
      })
      .on_window_mouse_up("left", (_e, cx) => { if (this.end()) cx.notify(); })
      .child(h_flex().items_center()
        .child(div().flex_1().text_size(15).font_semibold().child("Secretary face"))
        .child(this.lookRow(t))
        .child(div().w(14).flex_none())
        .child(div().text_size(11).text_color(t.dim).child(`Outfit: ${outfit} · Esc`)))
      .child(h_flex().gap(5).children(LAYERS.map(tab)))
      .child(h_flex().gap(16).items_start()
        .child(this.boardView(t))
        .child(side.h(H * CELL + 1)))
      .child(h_flex().gap(16).items_start().child(this.strip(t)).child(hints))
      .child(div().flex_1())
      .child(h_flex().gap(8).items_center()
        .child(div().flex_1().min_w(0).truncate().text_size(11.5)
          .text_color(this.status && /fail|could not|changed on disk|did not/.test(this.status) ? t.blocked : dirty ? t.foreground : t.dim)
          .child(this.loaded ? status : "Loading…"))
        .when(dirty, (el) => el.child(this.button(t, "revert", "Revert", { onClick: () => this.revert() })))
        .child(this.button(t, "close", "Close", { onClick: () => this.close() }))
        .child(this.button(t, "save", this.busy ? "Saving…" : "Save", { primary: true, enabled: dirty && !this.busy && !this.lookBusy && this.loaded, onClick: (cx) => this.save(cx) })));
  }
}
