// EXPERIMENT ONLY (branch perf-exp): switches for measuring where the cost goes. Not for main.
import { div, image } from "gpui-kit";
// moveLoop: cars and falling snow move on the loop clock (b1) instead of one transition per lap.
export const PERF = { loops: true, transitions: true, oneLoop: false, oneProp: "opacity", flat: false, moveLoop: true };
const proto = Object.getPrototypeOf(div());
// The prototype is shared and outlives a reload: keep the originals and set both ways every load.
globalThis.__perfOrig ??= { loop: proto.loop, transition: proto.transition };
const self = function () { return this; };
proto.loop = PERF.loops ? globalThis.__perfOrig.loop : self;
proto.transition = PERF.transitions ? globalThis.__perfOrig.transition : self;
const realLoop = globalThis.__perfOrig.loop;
// One tiny always-on loop, to see whether a single animation costs as much as many.
export const probeLoop = () => PERF.oneLoop
  ? realLoop.call(div().absolute().top(0).left(0).w(1).h(1).bg("#00000001"), PERF.oneProp, PERF.oneProp === "opacity" ? { from: 0.2, to: 1, period: 1000 } : { from: 0, to: 2, period: 1000 })
  : null;
// Upper bound for caching static art: the whole block as one picture of itself (flat.png).
export const flatView = () => PERF.flat
  ? div().relative().size_full().child(image("mods/danji/flat.png").size_full()).children([probeLoop()].filter(Boolean))
  : null;
