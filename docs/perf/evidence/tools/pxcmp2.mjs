import { readPNG, crop, diff } from "./png.mjs";
const im = readPNG(process.argv[2]); const Z = +process.env.Z;
let oy = -1; for (let y = 0; y < im.h; y++) { const i = (y * im.w) * 4; if (im.d[i] === 0 && im.d[i + 1] === 0 && im.d[i + 2] === 0) { oy = y; break; } }
const K = ["1_5", "2", "3", "3_3", "4", "4_4", "6_6", "16"]; let top = 0;
for (const u of [1.5, 2]) for (let r = 0; r < 3; r++) { const ks = K.slice(r * 3, r * 3 + 3); const H = 50 * Math.ceil((24 * u + 4) / 50);
  const y0 = Math.round(oy + top * Z), w = Math.round(98 * Z), h = Math.round(H * Z) - 2; const a = crop(im, 0, y0, w, h);
  console.log(`u=${u} Z=${Z}`, ks.map((k, i) => `${k}:${diff(a, crop(im, Math.round((i + 1) * 100 * Z), y0, w, h)).n}`).join(" ")); top += H; }
