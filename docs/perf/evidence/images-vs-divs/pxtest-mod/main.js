import { View, div, image } from "gpui-kit";
import { RECTS } from "./rects.js";
const K = ["1_5", "2", "3", "3_3", "4", "4_4", "6_6", "16"];
export default class PxTest extends View {
  init() {}
  render() {
    const rows = [];
    for (const u of [1.5, 2]) for (let r = 0; r < 3; r++) {
      const ks = [null, ...K.slice(r * 3, r * 3 + 3)];
      if (ks.length < 2) continue;
      rows.push(div().relative().w(400).h(50 * Math.ceil((24 * u + 4) / 50)).flex_none().bg("#000000").children(ks.map((k, i) => k === null
        ? div().absolute().left(0).top(0).w(48 * u).h(24 * u).children(RECTS.map((t) => div().absolute().left(t.x * u).top(t.y * u).w(t.w * u).h(t.h * u).bg(t.c)))
        : image(`mods/pxtest/t${k}.svg`).absolute().left(i * 100).top(0).w(48 * u).h(24 * u))));
    }
    return div().size_full().bg("#000000").flex().flex_col().children(rows);
  }
}
