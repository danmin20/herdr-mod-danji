// generates rect lists + svgs
import fs from "fs";
let s = 12345; const r = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
const C = ["#c4493c","#3d434e","#f6f4ef","#a9cfe0","#8c6a4a","#5e9c88","#ffe08a","#2a2c33"];
const rects = [];
for (let i = 0; i < 120; i++) {
  const q = [1, 0.5, 0.25][i % 3];
  rects.push({ x: Math.floor(r() * 40 / q) * q, y: Math.floor(r() * 20 / q) * q, w: Math.max(q, Math.floor(r() * 8 / q) * q), h: Math.max(q, Math.floor(r() * 4 / q) * q), c: C[i % 8], o: 1 });
}
fs.writeFileSync("rects.js", "export const RECTS = " + JSON.stringify(rects) + ";\n");
const body = rects.map((t) => `<rect x="${t.x}" y="${t.y}" width="${t.w}" height="${t.h}" fill="${t.c}"${t.o < 1 ? ` fill-opacity="${t.o}"` : ""}/>`).join("");
for (const k of [1.5, 2, 3, 3.3, 4, 4.4, 6.6, 16]) fs.writeFileSync(`t${String(k).replace(".","_")}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 24" width="${48 * k}" height="${24 * k}" shape-rendering="crispEdges">${body}</svg>\n`);
