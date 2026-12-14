export const H = { spaces: [], agents: [], shared: {} };
export const spaces = () => H.spaces, agents = () => H.agents, terminals = () => [];
export const theme = () => new Proxy({}, { get: () => "#808080" });
export const run = () => {}, openOverlay = () => {}, closeOverlay = () => {}, notify = () => {}, exec = async () => ({ code: 0, stdout: "", stderr: "" });
export const props = () => ({}), nextCommand = () => new Promise(() => {}), checking = () => true;
export const shared = (k) => H.shared[k], setShared = (k, v) => { H.shared[k] = v; };
export const window = () => ({ visible: true }), settings = () => ({ zoom: 1 }), home = () => "/tmp";
