export const S = { reset() { this.els = 0; this.roots = []; } };
S.reset();
function make(kind) {
  S.els++;
  const node = { kind, calls: [], kids: [] };
  const el = new Proxy({}, { get(_t, m) {
    if (m === "then") return undefined;
    if (m === "__node") return node;
    return (...a) => {
      if (m === "when") { if (a[0]) { const r = a[1](el); return r ?? el; } return el; }
      if (m === "map") return a[0](el);
      if (m === "child") { if (a[0]?.__node) node.kids.push(a[0].__node); return el; }
      if (m === "children") { for (const c of a[0] ?? []) if (c?.__node) node.kids.push(c.__node); return el; }
      node.calls.push([m, ...a.filter((x) => typeof x !== "function" && typeof x !== "object")]);
      return el;
    };
  } });
  return el;
}
export { make };
