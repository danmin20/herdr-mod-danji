// The seven building styles (Korean first, then by country): their walls, colors by day and night, and
// the measures shared by every drawing. Everything is in art cells (u px each). The building always
// spans the block's full width, so its walls stay put and its rooms stretch.
import { mix } from "./pixel.js";

export const BUILDINGS = [
  { key: "kapt", title: "APT. (KR)" },
  { key: "hanok", title: "Hanok (KR)" },
  { key: "apartment", title: "APT. (JP)" },
  { key: "minka", title: "Old House (JP)" },
  { key: "brownstone", title: "Brownstone (US)" },
  { key: "terrace", title: "Terrace (UK)" },
  { key: "hotel", title: "Hotel (US)" },
];

export const ROW_H = 30;   // one row of furniture in a room
export const SLAB = 3;     // the ledge under each room
export const LOBBY_H = 34; // the ground floor, above the ground strip
export const GROUND_H = 6; // the ground strip under the lobby
// The lintel over each room holds the name plate, so it never gets thinner than the plate (17 px).
export const lintelCells = (u) => Math.max(9, Math.ceil(17 / u));

// Per style:
// - walls: the bands of the left and right walls, [cells, color role], outside in.
// - facade: a wide wall section ("left" | "right") that keeps the street front (a tall window with
//   the fire escape, a bay window) beside the cut-away rooms.
// - texture: joints across the walls every n cells (tiles, stone courses, brick courses).
// - pad: cells between a room's side and its first furniture slot.
// - ext: the outside (darkened at night, warmed at sunset); int: the rooms (warmly lit at night);
//   night: outside colors picked by hand for after dark (instead of the general tint); lit: what
//   glows after dark. Shared role names let the floor shell and the rooms draw any style.
export const STYLE = {
  kapt: {
    // A white-cream slab block with a coral stripe band (and a navy pinstripe) down the left side.
    walls: { left: [[2, "wall"], [4, "stripe"], [1, "stripe2"], [1, "wall"]], right: [[4, "wall"]] },
    pad: 3,
    ext: {
      wall: "#f3ede0", wallLine: "#e3dbcb", slab: "#e6dfcf", slabTop: "#fbf8f1", slabShadow: "#c9c0ae",
      stripe: "#e2775c", stripe2: "#2f4858", coping: "#cdd3da", number: "#2f4858",
      frame: "#7b8794", plate: "#fffdf7", ink: "#2f3a45", plateOn: "#e2775c", plateOnInk: "#ffffff",
      glass: "#a8d8e8", rail: "#e6ebef", railPost: "#b4bec7",
      granite: "#bdb6aa", graniteLine: "#a8a195", canopy: "#ebe5d9", canopyEdge: "#c5bdae", canopyUnder: "#b3ab9c",
      door: "#5d6873", doorGlass: "#9fd0e2", doorShine: "#cfeaf3", handle: "#d9dee3", lamp: "#e9e4d4",
      ground: "#cdc7bc", groundLine: "#b6b0a5", groundEdge: "#e4dfd6", plant: "#5f8f5a",
      shut: "#c9d3da", shutLine: "#b3bec7",
      concrete: "#bfb9ad", concreteShade: "#9a9487", concreteDeck: "#dcd7cd", concreteTop: "#f4f2ed", concreteLine: "#a39d91", steel: "#e8edf1", steelShade: "#8e9aa5",
    },
    int: {
      paper: "#eef2ea", paperLine: "#dce3d8", ceiling: "#e1e6dd", base: "#b9a48b",
      floor: "#c99b6b", floorLine: "#b3865a", floorTop: "#ddb486", sill: "#f7f7f2",
      curtain: "#f1c7b5", curtainLine: "#e0ad98", lampShade: "#fbf8f0",
    },
    lit: { number: "#ffe7a8", doorGlass: "#f6d99b", doorShine: "#fbe8bf", lamp: "#ffe08a", shut: "#f3d595", plate: "#fffaf0" },
  },
  hanok: {
    // A Korean tiled house: a giwa roof with upturned eaves, white plaster between dark wood posts and
    // beams, hanji lattice windows (the street front keeps one per floor on the right), a dressed
    // stone base, a wooden gate. Rooms with hanji walls over a yellow ondol floor, a wooden railing.
    walls: { left: [[1, "wood"], [3, "wall"], [1, "wood"]], right: [[1, "wood"], [14, "wall"], [1, "wood"]] },
    facade: "right",
    pad: 4,
    ext: {
      wall: "#f4efe3", wallLine: "#e3dbca", wood: "#5a3d2a", woodLight: "#7d5940",
      slab: "#6e4b33", slabTop: "#94694a", slabShadow: "#3b281b",
      frame: "#5a3d2a", plate: "#f7efdc", ink: "#3a2a1e", plateOn: "#2f5b4e", plateOnInk: "#ffffff",
      tile: "#525965", tileLine: "#454b56", tileDark: "#353a44", tileLight: "#6a7280", ridge: "#30343c", ridgeTop: "#4a505b",
      rafter: "#8a6446", rafterEnd: "#e6dcc6",
      hanji: "#f6efd9", lattice: "#6b4a33",
      doorWood: "#6e4a30", doorPlank: "#5c3d27", doorDark: "#3f2a1b", stud: "#c9a65a", taeRed: "#c8413a", taeBlue: "#2f5fa8",
      stone: "#b2ab9c", stoneTop: "#cbc5b7", stoneLine: "#8f887b",
      onggi: "#6a4129", onggiHi: "#8c5a3a", onggiDark: "#4a2c1b", onggiLid: "#5a3624",
      kennel: "#a47a50", kennelRoof: "#6e4a30", dog: "#f3ece0", dogShade: "#d5c9b5", dogInk: "#3a2a1e",
      shoe: "#ffffff", shoeShade: "#d9dde2",
      ground: "#d8ccb0", groundLine: "#c2b594", groundEdge: "#e6dcc4", gravelDot: "#b8aa88",
      shut: "#ece3cc", shutLine: "#6b4a33",
    },
    int: {
      paper: "#f4ecd6", paperLine: "#e6dcc0", ceiling: "#dcc9a6", base: "#6e4b33", beam: "#6e4b33",
      floor: "#e0b456", floorLine: "#c49a3f", floorTop: "#eccb78", sill: "#6e4b33", winFrame: "#6e4b33",
      hanjiIn: "#f8f1dd", latticeIn: "#8b6748", lampShade: "#f7efd9",
    },
    lit: { plate: "#fff8e6", shut: "#f1d39a" },
  },
  apartment: {
    // Warm orange tiles (a Japanese "mansion") with pale ledges, metal balcony bars with an AC unit and
    // laundry, a parapet with a fence on the roof.
    walls: { left: [[5, "wall"]], right: [[5, "wall"]] },
    texture: 3,
    pad: 3,
    ext: {
      wall: "#e0905e", wallLine: "#cb7b4b", slab: "#f0d6bd", slabTop: "#fbeee0", slabShadow: "#b86d43",
      coping: "#c4703f", frame: "#6e4634", plate: "#fbf3ea", ink: "#3b2a22", plateOn: "#2e6670", plateOnInk: "#ffffff",
      bars: "#5a453c", barTop: "#7a6055", ac: "#ecebe6", acShade: "#cfcdc6", acGrille: "#a3a199",
      towel: "#f2b2a5", shirt: "#a9cbe8", shirtShade: "#8fb4d6",
      brick: "#a85b38", brickLine: "#8c4a2d", foyer: "#efe1d2", mailbox: "#c9cdd1", mailboxLine: "#8e959b",
      metal: "#b9bec3", autoGlass: "#a9d1de", autoBand: "#4f9d6a", sensor: "#3d4248", eave: "#c4703f", eaveEdge: "#a65c33", lamp: "#ebe7da",
      ground: "#bab7af", groundLine: "#a3a098", groundEdge: "#d3d0c8", shut: "#f3d2b2", shutLine: "#d39a6e",
    },
    // After dark the tiles stay a deep terracotta instead of fading to brown-gray with the general tint.
    night: {
      wall: "#8d5443", wallLine: "#7b483a", slab: "#8f7d78", slabTop: "#a8968f", slabShadow: "#5e3a33",
      coping: "#7a4536", eave: "#7a4536", eaveEdge: "#653a2e", brick: "#6e3e33", brickLine: "#5c3329",
      frame: "#3f2e2c", bars: "#3a2e2e", barTop: "#4f3f3c",
    },
    int: {
      paper: "#f6f2ea", paperLine: "#e8e1d3", ceiling: "#ebe5d9", base: "#a28d73",
      floor: "#d8b68b", floorLine: "#c39f73", floorTop: "#e7caa2", sill: "#fbf9f4",
      blind: "#efe8da", blindLine: "#d8cfbd", lampShade: "#fbf8f0",
    },
    lit: { foyer: "#f3dcaa", autoGlass: "#f5dca6", lamp: "#ffe08a", shut: "#f0cf8e", plate: "#fffaf0" },
  },
  minka: {
    // Dark wood posts and beams, white plaster, a tiled roof, an engawa under every room and shoji.
    walls: { left: [[2, "wood"], [2, "wall"], [1, "wood"]], right: [[1, "wood"], [2, "wall"], [2, "wood"]] },
    pad: 10,
    ext: {
      wall: "#f2ede2", wallLine: "#e2dacb", wood: "#4b3527", woodLight: "#6e4f39",
      slab: "#7e5a3a", slabTop: "#a77a51", slabShadow: "#3a291e",
      frame: "#4b3527", plate: "#f5eddb", ink: "#3a2a1e", plateOn: "#2f4b7c", plateOnInk: "#ffffff",
      tile: "#5f6a7a", tileLine: "#525c6c", tileDark: "#3f4755", ridge: "#3b424e", ridgeTop: "#56606e",
      shoji: "#fbf8ef", lattice: "#8b6b4b",
      noren: "#2f4b7c", norenHem: "#253d66", doorWood: "#5c412d", doorPaper: "#ebe5d5",
      koshi: "#5c412d", koshiBack: "#3a2f28", gravel: "#c3b9a7", gravelDot: "#aaa08e", stone: "#9d998f", stoneTop: "#b9b5ab",
      ground: "#c3b9a7", groundLine: "#aaa08e", groundEdge: "#d6cdbd", shut: "#ddd3c0", shutLine: "#5c412d",
    },
    int: {
      paper: "#efe5cd", paperLine: "#e1d5b9", ceiling: "#ddd1b6", base: "#6e4f39", beam: "#6e4f39",
      floor: "#cdc690", floorLine: "#b9b17b", floorTop: "#dbd5a0", tatamiEdge: "#3f3b2c", sill: "#6e4f39",
      lampShade: "#f7efd9",
    },
    lit: { shoji: "#ffeab9", koshiBack: "#f1c675", doorPaper: "#f8dfa6", shut: "#f1d39a", plate: "#fff8e6" },
  },
  brownstone: {
    // A New York rowhouse: reddish-brown sandstone, tall windows under stone lintels with the black
    // fire escape zigzagging down the right, a cornice on the flat roof, a stoop up to the door.
    walls: { left: [[3, "wall"]], right: [[18, "wall"]] },
    facade: "right",
    texture: 4,
    pad: 3,
    ext: {
      wall: "#8e4b37", wallLine: "#7d4130", slab: "#bba78b", slabTop: "#d3c2a5", slabShadow: "#6a3527",
      stone: "#cdbb9c", stoneDark: "#a8977a", keystone: "#e0d3b9",
      frame: "#33251f", glass: "#8fb3c6", glassShine: "#c3dbe6", iron: "#1f1f24", ironHi: "#45454d",
      cornice: "#3b302b", corniceTop: "#6a5a50", frieze: "#9c5640", chimney: "#7a3b2a",
      tank: "#9a7350", tankHi: "#b38a63", tankRoof: "#5b4a3f", chimneyCap: "#a8977a", pipe: "#7c838b",
      door: "#6b3f24", doorPanel: "#7f4d2e", doorDark: "#4e2c18", brass: "#d8b25a", transom: "#9cc0d0",
      step: "#b4a183", stepTop: "#cdbb9c", lamp: "#efe7d2",
      plate: "#f6efe3", ink: "#3a2219", plateOn: "#2f6b54", plateOnInk: "#ffffff",
      ground: "#c2c0ba", groundLine: "#a9a7a1", groundEdge: "#d8d6d0", shut: "#c9b79a", shutLine: "#7d4130",
    },
    int: {
      paper: "#a9b78f", paperLine: "#98a67f", ceiling: "#c3cdb0", base: "#5e3b25",
      panel: "#8a5a3a", panelTop: "#a8744d", panelLine: "#6f4529",
      floor: "#8b5a36", floorLine: "#744a2c", floorTop: "#a26d45", sill: "#5e3b25", winFrame: "#4a3328",
      lampShade: "#f4ecd8",
    },
    lit: { transom: "#f6d99a", lamp: "#ffe08a", shut: "#f0cf8e", plate: "#fff8ec" },
  },
  terrace: {
    // A Victorian terraced house: red-brown brick, white-trimmed bay windows on the left, a slate roof
    // between chimney stacks with pots, a glossy navy door under a white portico behind iron railings.
    walls: { left: [[18, "wall"]], right: [[3, "wall"]] },
    facade: "left",
    texture: 2,
    pad: 3,
    ext: {
      wall: "#9a4a33", wallLine: "#ad6f58", slab: "#ece6db", slabTop: "#fbf8f2", slabShadow: "#7c3a28",
      trim: "#f4f1ea", trimShade: "#d5cfc3", frame: "#4a3a36", glass: "#8fb3c6", glassSide: "#6f93a8", glassShine: "#c3dbe6", bayRoof: "#4e5361",
      slate: "#6c7286", slateLine: "#5a6074", ridge: "#a85a3c", chimney: "#8a4430", chimneyCap: "#d0c7b7", pot: "#c0653c", potRim: "#da8a5e",
      door: "#1f3a68", doorShine: "#4d6ea3", doorPanel: "#183058", brass: "#d8b25a", fan: "#9cc0d0",
      iron: "#1f1f24", step: "#e8e3d8", stepShadow: "#bdb6a8", lamp: "#efe7d2",
      plate: "#fbf7f0", ink: "#2a2730", plateOn: "#1f3a68", plateOnInk: "#ffffff",
      ground: "#b9b0a0", groundLine: "#a19886", groundEdge: "#d0c8b9", shut: "#e0d3c0", shutLine: "#9a4a33",
    },
    int: {
      paper: "#f2e7dc", paperLine: "#e7d2c8", ceiling: "#ebe0d4", rail: "#fbf8f2", base: "#f4f1ea",
      floor: "#a8774f", floorLine: "#916440", floorTop: "#bb8a60", sill: "#fbf8f2", winFrame: "#fbf8f2",
      curtain: "#c6d6bd", curtainLine: "#afc3a4", lampShade: "#fbf3e4",
    },
    lit: { fan: "#f6d99a", lamp: "#ffe08a", shut: "#f0cf8e", plate: "#fffaf0" },
  },
  hotel: {
    // A Las Vegas Strip hotel-casino tower: cream walls, gold mirror glass down the right with the
    // HOTEL blade sign above it, a stepped gold crown with a CASINO marquee, a porte-cochere with
    // chaser bulbs over a red carpet, palms. Rooms in warm cream over patterned casino carpet.
    walls: { left: [[3, "wall"]], right: [[16, "wall"]] },
    facade: "right",
    pad: 3,
    ext: {
      wall: "#f2ebdd", wallLine: "#e2d8c4", slab: "#e9dfca", slabTop: "#fbf6ec", slabShadow: "#bfb29a",
      gold: "#d9aa45", goldHi: "#f3d27a", goldDark: "#a67a24", trim: "#fbf6ec", trimShade: "#d9cfbb",
      mirror: "#e3bd66", mirrorHi: "#f6e0a6", mirrorLine: "#b58b38", frame: "#5a4a32",
      glass: "#9cc9da", glassShine: "#d4ecf3", door: "#3a3f48", brass: "#d9aa45", lamp: "#f0e2b8",
      sign: "#b3203a", signDark: "#7e1328", signInk: "#fff3c4", bulb: "#f3e6c0",
      carpet: "#b3203a", carpetEdge: "#d9aa45", gravel: "#cdb68e", gravelDot: "#a8946c",
      plate: "#fbf6ec", ink: "#3a2a1a", plateOn: "#b3203a", plateOnInk: "#ffffff",
      ground: "#d8c39b", groundLine: "#bfa880", groundEdge: "#ead8b4", shut: "#efe2c4", shutLine: "#bfa880",
    },
    // After dark the walls go a dusky mauve under the Strip's glow, the gold and the glass deepen.
    night: {
      wall: "#6f6a78", wallLine: "#635e6c", slab: "#6a6573", slabTop: "#7f7a88", slabShadow: "#45414f",
      trimShade: "#5e5966", mirror: "#3e3830", mirrorLine: "#2e2a26", gold: "#a8843c", goldDark: "#755a28",
      sign: "#9a1a34", signDark: "#6a1024", carpet: "#8a1830",
    },
    int: {
      paper: "#efe3cf", paperLine: "#e2d2b6", ceiling: "#e6d8c0", base: "#6b2a35", rail: "#d9aa45",
      floor: "#7a1f3a", floorLine: "#5e1630", floorTop: "#93304d", carpetDot: "#d9aa45", sill: "#fbf6ec",
      winFrame: "#d9aa45", curtain: "#b3203a", curtainLine: "#8a1830", lampShade: "#fbf1dc",
    },
    lit: { lamp: "#ffe08a", shut: "#f0cf8e", plate: "#fffaf0", bulb: "#fff2b0", goldHi: "#ffe28a", signInk: "#fff8dc" },
  },
};

const NIGHT = "#1f2740", DUSK = "#ffae72", WARM = "#ffc777";
// A window lit from inside after dark, and an unlit one.
export const LIT_GLASS = "#f2cd87", DARK_GLASS = "#2a3246";

// The colors for a building at a time of day ("day" | "sunset" | "night").
export function look(key, time) {
  const s = STYLE[key] ?? STYLE.kapt;
  const p = {};
  for (const [k, c] of Object.entries(s.ext)) p[k] = time === "night" ? mix(c, NIGHT, 0.6) : time === "sunset" ? mix(c, DUSK, 0.14) : c;
  for (const [k, c] of Object.entries(s.int)) p[k] = time === "night" ? mix(c, WARM, 0.16) : c;
  // A style's own night colors; plates stay readable after dark; the lights come on.
  if (time === "night") Object.assign(p, s.night ?? {}, s.lit, { ink: s.ext.ink, plateOn: s.ext.plateOn, plateOnInk: s.ext.plateOnInk });
  return p;
}

// Everything a drawing needs, worked out once per render. width: the block's px; time: the resolved
// sky; season: the resolved season; town: a TOWNS entry (for the windows' sky).
export function context(key, u, width, time, season, town) {
  const k = STYLE[key] ? key : "kapt";
  const s = STYLE[k];
  const sum = (list) => list.reduce((n, [w]) => n + w, 0);
  const WL = sum(s.walls.left), WR = sum(s.walls.right);
  const cells = width / u;
  return {
    key: k, style: s, u, W: width, cells, time, season, town, winter: season === "winter",
    p: look(k, time), WL, WR, IW: cells - WL - WR, pad: s.pad, lintel: lintelCells(u),
  };
}
