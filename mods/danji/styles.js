// The thirteen building styles (Korean first, then by country): their walls, colors by day and night, and
// the measures shared by every drawing. Everything is in art cells (u px each). The building always
// spans the block's full width, so its walls stay put and its rooms stretch.
import { mix } from "./pixel.js";

export const BUILDINGS = [
  { key: "kapt", title: "APT. (KR)" },
  { key: "hanok", title: "Hanok (KR)" },
  { key: "apartment", title: "APT. (JP)" },
  { key: "minka", title: "Old House (JP)" },
  { key: "ryokan", title: "Ryokan (JP)" },
  { key: "brownstone", title: "Brownstone (US)" },
  { key: "terrace", title: "Terrace (UK)" },
  { key: "hotel", title: "Hotel (US)" },
  { key: "tonglau", title: "Tong Lau (HK)" },
  { key: "haussmann", title: "Haussmann (FR)" },
  { key: "burgher", title: "Burgher House (CZ)" },
  { key: "cycladic", title: "Cycladic (GR)" },
  { key: "tinhouse", title: "Tin House (IS)" },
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
    // In Jeju the hanok is a worn choga: a thatched roof tied down with a rope net (the tile colors turn
    // to straw, the gate's little roof too), earthen walls, weathered grey wood, a basalt base.
    jeju: {
      wall: "#d2bb92", wallLine: "#bca27a", wood: "#574b40", woodLight: "#75685a",
      slab: "#5e5246", slabTop: "#7a6c5c", slabShadow: "#352d26", frame: "#574b40",
      tile: "#c4a061", tileLine: "#a8864d", tileDark: "#8c7041", tileLight: "#d9ba7c", ridge: "#9c7d47", ridgeTop: "#c4a061",
      thatch: "#c49a55", thatchLight: "#e0c283", thatchDark: "#9c7a42", thatchShade: "#6e5530", thatchGrey: "#a39b88",
      rope: "#5e4626", ropeKnot: "#4a3620",
      rafter: "#6a5a48", rafterEnd: "#b9a88c", hanji: "#eadcba", lattice: "#5e4e3e",
      doorWood: "#6a5a4a", doorPlank: "#5a4b3d", doorDark: "#3a3029",
      stone: "#5c5b62", stoneTop: "#706f76", stoneLine: "#3f3e44",
      ground: "#b9ac92", groundLine: "#a3967c", groundEdge: "#cbbfa6", gravelDot: "#8f846e",
      shut: "#e2d4b2", shutLine: "#5e4e3e",
    },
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
  tonglau: {
    // A Hong Kong tong lau block: mint tiles with pink bands, the street front down the right packed
    // with small aluminium windows, grilles, AC units and a bamboo laundry pole; a billboard, water
    // tanks, antennas and a rooftop cage hut on the roof; shopfronts with neon at street level. Rooms
    // with tiled floors and a grilled window.
    walls: { left: [[3, "wall"], [1, "edge"]], right: [[1, "edge"], [17, "wall"]] },
    facade: "right",
    texture: 2,
    pad: 3,
    ext: {
      wall: "#a9dcc6", wallLine: "#97ccb5", edge: "#f2b8c0", trim: "#f4c3c9", trimShade: "#d99aa4",
      slab: "#e6efea", slabTop: "#fbfdfb", slabShadow: "#7fae9b", coping: "#dfe7e2",
      frame: "#c9d1d3", glass: "#9cc7d6", glassShine: "#d5ecf2", curtain: "#f2b8c0", curtainLine: "#d99aa4",
      grille: "#4c5a5f", grilleHi: "#7a8a90", pot: "#c0653c", leaf: "#5f9f5a", leafDark: "#447a42",
      ac: "#eceae4", acShade: "#c9c6bd", acGrille: "#a6a399", pipe: "#b9c0c2", pipeHi: "#dde2e3",
      pole: "#d1b46a", poleKnot: "#a68d4b", clothHem: "#cfc8bb",
      cloth1: "#f28c8c", cloth2: "#7fa9e6", cloth3: "#f7dc7a", cloth4: "#ffffff", cloth5: "#9bd18e",
      steel: "#8a959b", steelDark: "#545e64", steelHi: "#c2cacd",
      board: "#c8323c", boardDark: "#9a2530", boardNight: "#241a2c", boardInk: "#fff3d6", bladeFace: "#f7efdd",
      neonPink: "#ff6fb1", neonCyan: "#6fe9f2", neonYellow: "#ffd84d", neonRed: "#ff4d5a", lampGlow: "#ffe7a3",
      stair: "#d6d3ca", stairShade: "#b3b0a6", door: "#5d6a70", tank: "#8fbde0", tankShade: "#6697bf", tankTop: "#b9d8ee",
      warn: "#b53a3a", warnLit: "#ff3b3b", dish: "#eceff1", dishShade: "#b8c0c5",
      hutIn: "#5e6259", hutInLit: "#e9c27e", bulbOff: "#f1ecd8", chair: "#c0392b", mesh: "#5d6b62",
      corr: "#b7bcc0", corrLine: "#8f969b", rust: "#b06a3b", foam: "#f4f4f0", foamShade: "#d6d6cf",
      fence: "#3f8a68", fenceHi: "#63a886", cat: "#e8a65a", catEye: "#3a2a1e", frost: "#eef4fa",
      fascia: "#1f4a3a", fasciaInk: "#f2c94c", shopFrame: "#3b4a4a", cafeIn: "#f1e2c2", cafeLine: "#d8c39e", cafeTile: "#e8efe4",
      menu: "#e2574a", menuY: "#f6d36b", ink: "#2b3a36", tableTop: "#f4f2ea", cup: "#ffffff", tea: "#b07a4a", stool: "#d2463c",
      granite: "#9aa39f", graniteLine: "#7f8985", awning: "#2f8a5f", awningStripe: "#f4efe4", awningDark: "#1f5c40",
      stairIn: "#cfd8cf", stairInLit: "#e4f6ea", stairStep: "#aab6ab", stairEdge: "#e2e8e2", letterbox: "#b9c3c6", tubeOff: "#eef0ec",
      gate: "#3d4a4f", gateHi: "#62727a", plate: "#fbfaf4", plateOn: "#d6455d", plateOnInk: "#ffffff",
      shopBoard: "#f2c230", shopBoardDark: "#c99a18", shutter: "#aab0b3", shutterLine: "#8b9195", shutterDark: "#6c7276", poster: "#f4efe4",
      shopIn: "#ece0c6", shelf: "#8a6a4a", counter: "#c79a64", counterTop: "#e2bb86",
      goods1: "#ef8a3c", goods2: "#4a8fc9", goods3: "#e8504a", goods4: "#f2d35b", crate: "#c8a46a", crateLine: "#9c7c46",
      mailbox: "#c8282e", mailboxTop: "#e2444a", mailboxSlot: "#2a1a1a", mailboxDark: "#8e1a1f",
      ground: "#bdb8ad", groundLine: "#a5a095", groundEdge: "#d5d0c6", shut: "#d8ecdf", shutLine: "#97ccb5", lamp: "#efe9d6",
    },
    // After dark the mint deepens to a sea green instead of the general gray, the pink to a dusky rose.
    night: {
      wall: "#476b64", wallLine: "#3f6059", edge: "#7c5964", trim: "#7c5f67", trimShade: "#5f464e",
      slab: "#5c6b69", slabTop: "#73827f", slabShadow: "#2f423e", coping: "#6a7674", frame: "#5d676a",
      fence: "#24503d", fenceHi: "#356a52", granite: "#4c5452", graniteLine: "#3c4341", boardNight: "#241a2c",
    },
    int: {
      paper: "#f1efe2", paperLine: "#dfdccb", ceiling: "#e6e3d5", base: "#8ea69c",
      floor: "#ecead9", floorLine: "#c9c3b0", floorTop: "#f5f3ea", tileB: "#a7d3c1", sill: "#f4f4ef",
      winFrame: "#c9d1d3", grilleIn: "#55636a", lampShade: "#fbfbf6",
    },
    lit: {
      neonPink: "#ff6fb1", neonCyan: "#6fe9f2", neonYellow: "#ffd84d", neonRed: "#ff4d5a", lampGlow: "#ffe7a3", warnLit: "#ff3b3b",
      hutInLit: "#e9c27e", stairInLit: "#e4f6ea", cafeIn: "#ffe6b0", fasciaInk: "#ffd866", plate: "#fffaf0", shut: "#f0cf8e", lamp: "#ffe08a",
    },
  },
  haussmann: {
    // A Paris Haussmann block: cream limestone with fine courses, tall French windows in stone
    // surrounds with grey shutters, wrought-iron balconies, a grey-blue zinc mansard with dormers and
    // chimney stacks, a stone cornice; a rusticated ground floor with a green porte cochere and a cafe
    // under a striped awning. Rooms with cream panelled walls over herringbone parquet.
    walls: { left: [[3, "wall"]], right: [[18, "wall"]] },
    facade: "right",
    texture: 4,
    pad: 3,
    ext: {
      wall: "#ebe1ca", wallLine: "#ddd0b4", slab: "#e3d7bc", slabTop: "#f7f0e1", slabShadow: "#b7a888",
      stone: "#f4ecda", stoneDark: "#c8b998", groove: "#cbbc9c", plinth: "#a99c86",
      zinc: "#8396a9", zincHi: "#a3b4c4", zincLine: "#6f8296", zincDark: "#55667a",
      iron: "#1f2127", ironHi: "#4a4d57",
      trim: "#f8f5ee", frame: "#5c6470", glass: "#8fb2c8", glassShine: "#d0e4ee", shutter: "#cdcabf", shutterLine: "#a9a597",
      pot: "#c0653c", potRim: "#da8a5e",
      door: "#24473a", doorPanel: "#2c5546", doorShine: "#3f6d5b", doorDark: "#16302a", brass: "#d6ae55", brassHi: "#f2d98e",
      fanGlass: "#4b5a63", lamp: "#efe7d2", lampGlass: "#f1e3b8", planter: "#a85d3c", leaf: "#5f8f4a", geranium: "#e0474c",
      cafe: "#7a2432", cafeDark: "#56161f", cafeGold: "#e0b85c", cafeGlass: "#a3c2cf",
      awning: "#c23b3b", awningCream: "#f6eddb", awningShade: "#6e1e22", bulb: "#fff0c0",
      marble: "#efebe3", marbleShade: "#c6c0b4", cup: "#ffffff", rattan: "#c48d4c", rattanDark: "#8d5f2d",
      bike: "#5fa596", tyre: "#2a2b30", wheelIn: "#c4c0b8", spoke: "#9a9da3", saddle: "#6b4228",
      basket: "#c49a5e", basketDark: "#93703e", bread: "#e3ae5f", breadLine: "#b8823d",
      morris: "#2f5a43", morrisHi: "#4a7d60", poster1: "#f0c04a", poster2: "#d9534f", poster3: "#4a78b5", poster4: "#f4efe3",
      plate: "#fbf7ef", ink: "#2a2b33", plateOn: "#24473a", plateOnInk: "#ffffff",
      ground: "#c4c0b8", groundLine: "#aaa69e", groundEdge: "#dad6ce", shut: "#e2dccc", shutLine: "#a9a597",
    },
    // After dark the zinc keeps its blue instead of going gray-brown with the general tint.
    night: { zinc: "#3f4c62", zincHi: "#4f5e76", zincLine: "#354155", zincDark: "#2b3546" },
    int: {
      paper: "#f2ebdb", paperLine: "#e0d4bc", moulding: "#faf6ec", ceiling: "#ebe2cf", base: "#faf6ec",
      floor: "#b9844f", floorLine: "#966639", floorTop: "#cc9a63", floorAlt: "#a6733f", sill: "#faf6ec", winFrame: "#faf6ec",
      curtain: "#ebe4d6", curtainLine: "#d5ccbb", lampShade: "#fbf5e6",
    },
    lit: { lamp: "#ffe08a", shut: "#f0cf8e", plate: "#fffaf0", bulb: "#ffe6a0", cafeGold: "#ffd27a" },
  },
  burgher: {
    // An Old Town Prague burgher house: ochre plaster with white stucco trim, a Baroque gable with
    // scrolls and an oval window over a steep terracotta roof with dormers, a tall window in a stucco
    // surround under a pediment down the right, an arcade of round arches at the street with the house
    // door under its house sign, a trdelnik bakery and a cafe. Rooms with a painted beamed ceiling,
    // wooden floorboards and a green tiled stove.
    walls: { left: [[1, "stucco"], [2, "wall"]], right: [[15, "wall"], [1, "stucco"]] },
    facade: "right",
    pad: 9,
    ext: {
      wall: "#efcf8c", wallLine: "#dbb56e", stucco: "#fbf6ea", stuccoShade: "#e0d2b6", trim: "#fbf6ea",
      slab: "#f4ecdb", slabTop: "#fffaf0", slabShadow: "#c4a160",
      roof: "#d6703f", roofLine: "#b35a30", roofHi: "#e88b5a", roofDark: "#a24a24", ridge: "#9a4626",
      frame: "#5e4636", glass: "#9cc4d4", glassShine: "#d2e8ef", shop: "#cfe2e6",
      plate: "#fbf6ea", ink: "#3b2a1e", plateOn: "#3f7a66", plateOnInk: "#ffffff",
      gold: "#d9ac45", goldHi: "#f4d57e", emblem: "#3f7a66",
      door: "#6a4127", doorPanel: "#5a361f", doorDark: "#3f2515", brass: "#d8b25a", stone: "#d9ccb2",
      iron: "#2d2f36", ironHi: "#4f525c", lampGlass: "#f3ead0",
      vault: "#9a8670", passage: "#b9a68a", passageFloor: "#8f8273",
      dough: "#c98a3e", doughDark: "#97602a", sugar: "#f8efdc",
      ruby: "#b8304a", cobalt: "#3459a8", bottle: "#3f8a5c", amber: "#d99a2e",
      box: "#8a5a3a", leaf: "#5f8f4a", geranium: "#e0473e",
      ground: "#a59c8f", groundLine: "#857c70", groundEdge: "#c9c2b6", cobble: "#b2aa9d", cobbleHi: "#c8c1b5",
      shut: "#9fc4b0", shutLine: "#6f9984",
    },
    // After dark the plaster keeps a warm ochre and the roof a deep terracotta.
    night: {
      wall: "#7f6a50", wallLine: "#6d5a43", roof: "#7c3d27", roofLine: "#65311f", roofHi: "#8e4a31", roofDark: "#57291a", ridge: "#4f2618",
    },
    int: {
      paper: "#f5ead2", paperLine: "#e6d5b2", ceiling: "#6b4630", base: "#7a5236", beam: "#5a3a26",
      paint: "#c0563a", paint2: "#3f7a66",
      floor: "#b98552", floorLine: "#9c6c3e", floorTop: "#cc9a66", sill: "#fbf6ea", winFrame: "#fbf6ea",
      stove: "#4f8a74", stoveHi: "#78ae98", stoveLine: "#386a56", stoveTop: "#ece1c8", lampShade: "#fbf3e0",
    },
    lit: { plate: "#fffaf0", shut: "#f1d39a", lampGlass: "#ffe08a" },
  },
  cycladic: {
    // A whitewashed Cycladic house on the Santorini cliff: thick white walls with soft edges, a flat
    // roof behind a rounded parapet with a blue dome and a bell gable, blue doors and shutters, arched
    // niches, bougainvillea and geraniums in terracotta pots. Rooms whitewashed over a blue-tiled floor.
    walls: { left: [[1, "wallEdge"], [3, "wall"]], right: [[15, "wall"], [1, "wallEdge"]] },
    facade: "right",
    pad: 3,
    ext: {
      wall: "#f8f6f0", wallLine: "#e3e3e2", wallEdge: "#e2e6ec", wallShade: "#cdd4de", outline: "#b9c2cf",
      slab: "#f1eee6", slabTop: "#ffffff", slabShadow: "#cdc7b8", plinth: "#ebe7dd",
      blue: "#2c6db5", blueDark: "#1f4f88", blueLight: "#5d96d4", glass: "#9cc9e2", glassShine: "#d6ecf7",
      frame: "#2c6db5", plate: "#ffffff", ink: "#1f3550", plateOn: "#2c6db5", plateOnInk: "#ffffff",
      cross: "#f2f0ea", bell: "#c9973f", bellHi: "#ecc56c", bellDark: "#8a6428", wood: "#7a5a3c", brass: "#d8b25a", lamp: "#f1e7c8",
      niche: "#e2dccd",
      pot: "#c9683f", potHi: "#e08a5c", potDark: "#9a4a2a", potRim: "#d97a4c",
      leaf: "#5b8f45", leafLight: "#77ab58", geranium: "#e23b3b", geraniumHi: "#ff6f61",
      bougain: "#c8307c", bougainHi: "#e8579f", bougainDark: "#9c2262", vine: "#7a5a3c",
      step: "#c6beaf", stepEdge: "#ffffff", stepShade: "#a8a092",
      cat: "#e39a4f", catStripe: "#c27632", catEar: "#d4883f", catInk: "#5a3a22", catWhite: "#fbf3e6",
      ground: "#b8b0a2", groundLine: "#f4f1ea", groundEdge: "#d6d0c4",
      shut: "#3f7cc0", shutLine: "#2a5c96",
    },
    // After dark the whitewash stays a moonlit pale blue-gray instead of fading to slate.
    night: {
      wall: "#a3a9c2", wallLine: "#9197b2", wallEdge: "#959bb5", wallShade: "#868ca8", outline: "#737a98", plinth: "#999fb9",
      slab: "#9ca2bb", slabTop: "#b9bed3", slabShadow: "#6e738f", cross: "#c6cadb", groundLine: "#8e93a8",
    },
    int: {
      paper: "#f7f4ec", paperLine: "#e9e4d8", ceiling: "#ece7da", base: "#dcd6c8",
      floor: "#efebe2", floorLine: "#3a74b5", floorTop: "#f8f5ef", tile: "#3a74b5", tileLight: "#8fb4dc",
      sill: "#ffffff", winFrame: "#2c6db5", lampShade: "#fbf8f0", vault: "#e9e4d7",
    },
    lit: { lamp: "#ffe08a", shut: "#f0cf8e", plate: "#fffaf0", cross: "#e9ddb0" },
  },
  ryokan: {
    // A grand onsen ryokan: dark timber in fine vertical slats, a green copper roof with a gable and
    // lanterns along the eaves, a round shoji window per floor on the right, a stone plinth
    // (ryokan.js). Rooms of tatami under earthen walls, a dark beam, a hanging scroll, snow-viewing
    // shoji (paper over a glass strip).
    walls: { left: [[2, "wood"], [2, "wall"]], right: [[18, "wall"]] },
    facade: "right",
    pad: 4,
    ext: {
      wall: "#3d2f27", wallLine: "#56443a", wood: "#4a372b", woodLight: "#b08a5c", slab: "#4a382d", slabTop: "#b08a5c", slabShadow: "#241a15",
      frame: "#4a372b", plate: "#f6eedb", ink: "#2b1f18", plateOn: "#6e2633", plateOnInk: "#ffffff",
      copper: "#5e9c88", copperHi: "#7fb8a3", copperDark: "#457a68", copperSeam: "#4f8876", ridge: "#3e6658", ridgeTop: "#5a8a7a",
      plaster: "#efe8d8", gold: "#d6a84a", rafterEnd: "#d9c29a", shojiDay: "#ece0c4", latticeOut: "#4a372b",
      noren: "#6e2633", norenHem: "#561c27", crest: "#f4ecdc",
      lantern: "#f6ead2", lanternRib: "#d9c7a6", lanternCap: "#2b1f18",
      bamboo: "#a9a25a", bambooDark: "#837d3f", tie: "#3b2e22",
      stone: "#a29e95", stoneTop: "#bdb9af", stoneDark: "#7a776f", plinth: "#85817a", plinthLine: "#6c6962",
      parasol: "#c8343a", parasolDark: "#9c262c", felt: "#c8343a", feltDark: "#9c262c", benchWood: "#6e5340",
      ground: "#d8d2c4", groundLine: "#c2bba9", groundEdge: "#e6e1d5", gravelDot: "#bdb5a2", shut: "#e2cfa6", shutLine: "#3d2f27",
    },
    // After dark the timber stays a deep brown that still shows its slats, the copper a dark green.
    night: {
      wall: "#2b2226", wallLine: "#3d3132", wood: "#33282a", slab: "#33282a", slabTop: "#6e5a48", slabShadow: "#161214",
      copper: "#2f4d48", copperHi: "#3b5d57", copperDark: "#243d39", copperSeam: "#294540", ridge: "#1f3330", ridgeTop: "#2f4a45",
      plaster: "#8f8aa0", woodLight: "#7a6450", stone: "#5f5d64", stoneTop: "#6f6d74", stoneDark: "#4a4850", plinth: "#4f4d54", plinthLine: "#3f3d44",
    },
    int: {
      paper: "#e9dcbc", paperLine: "#d9c9a4", ceiling: "#d6c39c", base: "#4a372b", beam: "#4a372b",
      floor: "#cdc690", floorLine: "#b9b17b", floorTop: "#dbd5a0", tatamiEdge: "#3f3b2c", sill: "#4a372b", winFrame: "#4a372b",
      shojiIn: "#f6eedb", latticeIn: "#7a5c42", lampShade: "#f7efd9", scroll: "#f1ead8", scrollMount: "#7d6a52", scrollInk: "#3a3330",
    },
    lit: { plate: "#fff8e6", shut: "#f1d39a", lantern: "#ffe3a8" },
  },
  tinhouse: {
    // A Reykjavik tin house: red corrugated iron walls (fine vertical ribs), white window frames and
    // trim, a steep charcoal corrugated roof with a dormer and a chimney, a concrete plinth. The
    // street front keeps a white sash window per floor on the right. Rooms in white walls over pale
    // birch boards, a candle on the sill.
    walls: { left: [[3, "wall"]], right: [[18, "wall"]] },
    facade: "right",
    pad: 3,
    ext: {
      wall: "#c4493c", wallLine: "#a5372d", slab: "#f3f1ec", slabTop: "#ffffff", slabShadow: "#c9c4ba",
      trim: "#f6f4ef", trimShade: "#d6d1c6", frame: "#f6f4ef", lace: "#ffffff",
      roof: "#3d434e", roofHi: "#4f5866", roofDark: "#30353f", ridge: "#2a2f38",
      chimney: "#e2ded6", chimneyLine: "#c4bfb5", chimneyCap: "#4d535e",
      glass: "#a9cfe0", glassShine: "#d8ecf4",
      door: "#f6f4ef", doorPanel: "#dcd7cc", doorGlass: "#f6d99b", brass: "#d0a650", lamp: "#efe7d2",
      concrete: "#bcbab4", concreteTop: "#d6d4ce", concreteLine: "#a3a19b",
      wood: "#8c6a4a", woodTop: "#a8825d", woodDark: "#6b4f36", grate: "#6e737c",
      horse: "#a5643a", horseShade: "#87502d", mane: "#ecd9a8", hoof: "#3a2c22", puffinBlack: "#26282e", puffinWhite: "#f4f2ee", beak: "#ec7a3a", beakRed: "#c9423a", feet: "#f08a3c",
      plate: "#fbfaf6", ink: "#2a2c33", plateOn: "#1f4e7a", plateOnInk: "#ffffff",
      ground: "#bcbab4", groundLine: "#a5a39d", groundEdge: "#d4d2cc", shut: "#e9e6df", shutLine: "#c4493c",
    },
    // After dark the iron stays a deep red, the white trim a cool grey that still reads, the roof near black.
    night: {
      wall: "#7a3538", wallLine: "#652a2e", trim: "#b4b8c6", trimShade: "#8d91a0", frame: "#b4b8c6",
      slab: "#a3a7b4", slabTop: "#bcc0cc", slabShadow: "#5d6070", door: "#b4b8c6", doorPanel: "#9a9eae",
      roof: "#262a33", roofHi: "#363c48", roofDark: "#1a1d24", ridge: "#1a1d24", chimney: "#8f93a2", chimneyLine: "#7a7e8d",
    },
    int: {
      paper: "#f7f6f2", paperLine: "#e9e7e0", ceiling: "#efeee9", base: "#e0dbd0",
      floor: "#e6d3ad", floorLine: "#d0bb92", floorTop: "#f1e3c5", sill: "#ffffff", winFrame: "#ffffff",
      lampShade: "#ffffff",
    },
    lit: { lamp: "#ffe08a", shut: "#f0cf8e", plate: "#fffaf0", doorGlass: "#f6d99b" },
  },
};

const NIGHT = "#1f2740", DUSK = "#ffae72", WARM = "#ffc777";
// A window lit from inside after dark, and an unlit one.
export const LIT_GLASS = "#f2cd87", DARK_GLASS = "#2a3246";

// The colors for a building at a time of day ("day" | "sunset" | "night"). Worked out once per
// building, time and variant and shared: nothing may change the object it gives.
const looks = new Map();
export function look(key, time, variant = null) {
  const id = `${key}|${time}|${variant}`;
  let p = looks.get(id);
  if (!p) looks.set(id, (p = Object.freeze(lookOf(key, time, variant))));
  return p;
}
function lookOf(key, time, variant) {
  const s = STYLE[key] ?? STYLE.kapt;
  const p = {};
  for (const [k, c] of Object.entries({ ...s.ext, ...(variant ? s[variant] : null) })) p[k] = time === "night" ? mix(c, NIGHT, 0.6) : time === "sunset" ? mix(c, DUSK, 0.14) : c;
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
    p: look(k, time, k === "hanok" && town?.key === "jeju" ? "jeju" : null), WL, WR, IW: cells - WL - WR, pad: s.pad, lintel: lintelCells(u),
  };
}
