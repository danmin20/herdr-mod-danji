import { readPNG, writePNG, crop } from "./png.mjs";
const [f, out, x, y, w, h, k] = process.argv.slice(2); const im = crop(readPNG(f), +x, +y, +w, +h); const K = +k;
const d = Buffer.alloc(im.w * K * im.h * K * 4);
for (let yy = 0; yy < im.h * K; yy++) for (let xx = 0; xx < im.w * K; xx++) im.d.copy(d, (yy * im.w * K + xx) * 4, (((yy / K) | 0) * im.w + ((xx / K) | 0)) * 4, (((yy / K) | 0) * im.w + ((xx / K) | 0)) * 4 + 4);
writePNG(out, { w: im.w * K, h: im.h * K, d });
