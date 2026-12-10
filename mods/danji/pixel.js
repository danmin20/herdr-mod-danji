// Small drawing helpers shared by the building and its rooms. Everything is placed in art cells:
// u is the screen px per cell, and x, y, w, h are cells.
import { div, image } from "gpui-kit";
import { MOD } from "./mod-name.js";

// A filled rectangle at a cell position inside a relative parent.
export const rect = (u, x, y, w, h, color) => div().absolute().left(x * u).top(y * u).w(w * u).h(h * u).bg(color);
// An empty box at a cell position (for children, motion or hit areas).
export const box = (u, x, y, w, h) => div().absolute().left(x * u).top(y * u).w(w * u).h(h * u);
// One of this mod's own pictures, by its path inside the mod folder.
export const art = (file) => image(`mods/${MOD}/${file}`);

// Mixes two #rrggbb colors: t = 0 gives a, 1 gives b.
export function mix(a, b, t) {
  const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
}

// A stable small number from a string (an agent's address, a space's id).
export function hash(text) {
  let h = 7;
  for (const ch of String(text)) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return h;
}

// A 3x5 pixel font for digits, drawn with one div per lit run of a row.
const GLYPHS = {
  0: ["111", "101", "101", "101", "111"],
  1: ["010", "110", "010", "010", "111"],
  2: ["111", "001", "111", "100", "111"],
  3: ["111", "001", "011", "001", "111"],
  4: ["101", "101", "111", "001", "001"],
  5: ["111", "100", "111", "001", "111"],
  6: ["111", "100", "111", "101", "111"],
  7: ["111", "001", "010", "010", "010"],
  8: ["111", "101", "111", "101", "111"],
  9: ["111", "101", "111", "001", "111"],
};

// The width in cells of `text` drawn by digits() at `scale`.
export const digitsWidth = (text, scale) => String(text).length * 4 * scale - scale;

// Digits at cell (x, y), each glyph cell `scale` cells big, one cell gap between glyphs (times scale).
export function digits(u, x, y, text, scale, color) {
  const out = [];
  [...String(text)].forEach((ch, i) => {
    const g = GLYPHS[ch];
    if (!g) return;
    g.forEach((row, r) => {
      let c = 0;
      while (c < 3) {
        if (row[c] !== "1") { c++; continue; }
        let e = c;
        while (e < 3 && row[e] === "1") e++;
        out.push(rect(u, x + (i * 4 + c) * scale, y + r * scale, (e - c) * scale, scale, color));
        c = e;
      }
    });
  });
  return out;
}
