import { readPNG, crop, diff, writePNG } from "./png.mjs";
const im = readPNG(process.argv[2]); const Z = +(process.env.Z ?? 2.2);
// find block origin: first pixel (scan rows) that is pure black with black run to right
let ox = -1, oy = -1;
outer: for (let y = 0; y < im.h; y++) for (let x = 0; x < 50; x++) { const i = (y * im.w + x) * 4; if (im.d[i] === 0 && im.d[i + 1] === 0 && im.d[i + 2] === 0) { ox = x; oy = y; break outer; } }
console.log("origin", ox, oy);
let top = 0;
for (const u of [1.5, 2, 2.5]) for (const off of [0, 0.5]) {
  const S = 50 * Math.ceil((48 * u + 4) / 50), H = 50 * Math.ceil((24 * u + 4) / 50);
  const y0 = Math.round(oy + top * Z), h = Math.round(H * Z) - 2, w = Math.round(S * Z) - 2;
  const a = crop(im, ox, y0, w, h), b = crop(im, ox + Math.round(S * Z), y0, w, h), c = crop(im, ox + Math.round(2 * S * Z), y0, w, h);
  const d1 = diff(a, b), d8 = diff(a, c);
  console.log(`u=${u} off=${off} dev/cell=${(u * Z).toFixed(2)} S*Z=${S * Z} t1:${d1.n} t8:${d8.n}`);
  if (process.argv[3]) { writePNG(`${process.argv[3]}-u${u}-o${off}-div.png`, a); writePNG(`${process.argv[3]}-u${u}-o${off}-t8.png`, c); writePNG(`${process.argv[3]}-u${u}-o${off}-d8.png`, d8.img); }
  top += H;
}
