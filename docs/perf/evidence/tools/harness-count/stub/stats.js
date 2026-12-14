export const S = { reset() { for (const k of Object.keys(this)) if (typeof this[k] !== "function") delete this[k]; this.els = 0; this.images = 0; this.loop = {}; this.transition = {}; this.handlers = 0; this.tooltips = 0; this.ids = 0; } };
S.reset();
function make(kind) {
  S.els++; if (kind === "image" || kind === "svg") S.images++;
  const el = new Proxy({}, { get(_t, m) {
    if (m === "then") return undefined;
    return (...a) => { S.calls = (S.calls ?? 0) + 1;
      if (m === "when") { if (a[0]) { const r = a[1](el); return r ?? el; } return el; }
      if (m === "map") return a[0](el);
      if (m === "loop") S.loop[a[0]] = (S.loop[a[0]] ?? 0) + 1;
      if (m === "transition") S.transition[a[0]] = (S.transition[a[0]] ?? 0) + 1;
      if (/^on_/.test(m)) S.handlers++;
      if (m === "tooltip") S.tooltips++;
      if (m === "id") S.ids++;
      return el;
    };
  } });
  return el;
}
export { make };
