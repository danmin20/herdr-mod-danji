import { readPNG } from "./png.mjs";
const a = readPNG(process.argv[2]), b = readPNG(process.argv[3]); const hist = {}; const ex = {};
for (let i = 0; i < a.w * a.h; i++) { const d = Math.max(...[0,1,2].map(k => Math.abs(a.d[i*4+k]-b.d[i*4+k]))); if (d) { hist[d] = (hist[d]||0)+1; const key = [0,1,2].map(k=>a.d[i*4+k]).join(",")+" vs "+[0,1,2].map(k=>b.d[i*4+k]).join(","); ex[key]=(ex[key]||0)+1; } }
console.log(hist); console.log(Object.entries(ex).sort((x,y)=>y[1]-x[1]).slice(0,15));
