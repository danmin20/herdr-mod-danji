// Written by tools/towns.py: change the tool and run it again rather than editing this file.
export const TOWN_H = 44;   // the town band's height in cells (ground line at the bottom)
export const TOWNS = [
  {
    key: "seoul", title: "Seoul", place: [37.57, 126.98],
    street: "road", keepLeft: false,
    cars: ["#f2f2ee", "#2b2f37", "#9aa4ae", "#e8772d"],
    sky: { day: ["#87c0ec", "#d8edfa"], sunset: ["#5c6db0", "#f7b489"], night: ["#111a37", "#2d3867"] },
    ground: { day: "#b6ae9e", night: "#474a5e" },
    parts: [
      { name: "far", w: 48, h: 22, x: "tile", tops: [5, 5, 4, 4, 5, 5, 6, 7, 7, 8, 9, 9, 9, 8, 8, 7, 6, 6, 5, 5, 5, 6, 6, 5, 5, 5, 6, 6, 6, 6, 16, 16, 16, 16, 9, 8, 8, 8, 9, 9, 9, 9, 11, 10, 9, 8, 7, 6] },
      { name: "namsan", w: 34, h: 42, x: { left: 8 }, tops: [40, 37, 36, 35, 33, 32, 33, 31, 30, 31, 30, 29, 30, 9, 8, 7, 0, 2, 7, 8, 9, 30, 29, 30, 31, 30, 31, 33, 32, 33, 35, 36, 37, 40] },
      { name: "gate", w: 29, h: 17, x: { at: 0.42 }, tops: [8, 9, 2, 3, 3, 2, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 2, 3, 3, 2, 9, 8] },
      { name: "lotte", w: 17, h: 43, x: { right: 7 }, tops: [38, 38, 38, 30, 22, 14, 7, 0, 3, 0, 7, 14, 22, 30, 38, 38, 38] },
    ],
  },
  {
    key: "koreancountry", title: "Countryside (KR)", place: [35.82, 127.15],
    street: "fields", keepLeft: false,
    cars: ["#f2f2ef", "#3b6fb6", null, "#c8402e"],
    sky: { day: ["#78bdf0", "#ddf0fb"], sunset: ["#626aae", "#ffb886"], night: ["#0d1432", "#2a3666"] },
    ground: { day: "#83ad52", night: "#2d4636" },
    parts: [
      { name: "far", w: 48, h: 24, x: "tile", tops: [8, 8, 8, 8, 8, 9, 10, 10, 11, 11, 12, 12, 12, 11, 11, 10, 9, 9, 9, 8, 9, 9, 10, 11, 12, 12, 13, 14, 15, 14, 14, 14, 14, 15, 16, 16, 16, 17, 17, 16, 16, 15, 14, 13, 12, 11, 9, 9] },
      { name: "jangseung", w: 26, h: 24, x: { left: 5 }, tops: [16, 15, 10, 10, 8, 8, 8, 10, 10, 15, 15, 11, 10, 10, 10, 11, 15, 0, 1, 0, 0, 1, 1, 15, 15, 16] },
      { name: "house", w: 32, h: 19, x: { at: 0.31 }, tops: [10, 9, 8, 7, 6, 4, 3, 3, 6, 6, 6, 6, 6, 6, 4, 6, 6, 4, 4, 4, 4, 2, 1, 1, 1, 1, 1, 2, 2, 3, 4, 6] },
      { name: "poles", w: 46, h: 24, x: { right: 3 }, tops: [3, 2, 2, 3, 3, 2, 2, 1, 1, 1, 1, 1, 2, 2, 3, 4, 4, 5, 5, 5, 5, 5, 5, 5, 4, 4, 4, 3, 3, 2, 2, 3, 4, 4, 5, 5, 5, 5, 5, 5, 4, 4, 3, 2, 2, 3] },
    ],
  },
  {
    key: "tokyo", title: "Tokyo", place: [35.68, 139.77],
    street: "road", keepLeft: true,
    cars: ["#f4f4f1", "#24324f", "#a9afb7", "#c63d31"],
    sky: { day: ["#92c5ec", "#dcebf6"], sunset: ["#6962a8", "#ffab8a"], night: ["#141936", "#38355f"] },
    ground: { day: "#b2aea6", night: "#45465a" },
    parts: [
      { name: "far", w: 48, h: 20, x: "tile", tops: [9, 9, 9, 9, 3, 3, 3, 11, 11, 11, 11, 11, 3, 2, 2, 0, 8, 8, 8, 12, 12, 12, 12, 12, 12, 4, 4, 4, 4, 1, 0, 1, 10, 10, 10, 10, 10, 5, 5, 5, 5, 13, 13, 13, 4, 4, 4, 4] },
      { name: "skytree", w: 11, h: 43, x: { right: 27 }, tops: [40, 37, 17, 9, 8, 0, 8, 9, 17, 37, 40] },
      { name: "offices", w: 28, h: 31, x: { at: 0.38 }, tops: [9, 9, 9, 9, 9, 9, 9, 8, 9, 0, 0, 0, 1, 1, 2, 2, 3, 3, 13, 13, 13, 13, 13, 13, 13, 13, 12, 13] },
      { name: "tower", w: 21, h: 40, x: { left: 22 }, tops: [39, 38, 36, 34, 33, 24, 24, 20, 15, 8, 0, 8, 15, 20, 24, 24, 33, 34, 36, 38, 39] },
      { name: "store", w: 17, h: 11, x: { right: 3 }, tops: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
    ],
  },
  {
    key: "countryside", title: "Countryside (JP)", place: [36.3, 137.9],
    street: "fields", keepLeft: true,
    cars: ["#f2f2ef", "#8fb6cc", null, "#d8cfb8"],
    sky: { day: ["#7cc0f0", "#e0f2fb"], sunset: ["#6a6cae", "#ffbf80"], night: ["#0c1330", "#283463"] },
    ground: { day: "#7caa4e", night: "#2c4636" },
    parts: [
      { name: "far", w: 48, h: 24, x: "tile", tops: [4, 4, 3, 3, 3, 4, 4, 4, 5, 5, 6, 7, 7, 8, 9, 11, 12, 13, 14, 15, 14, 14, 13, 13, 13, 13, 13, 12, 12, 11, 11, 11, 11, 12, 13, 13, 14, 14, 14, 14, 13, 12, 11, 10, 8, 7, 6, 5] },
      { name: "shrine", w: 28, h: 24, x: { left: 5 }, tops: [12, 13, 13, 13, 13, 13, 13, 13, 13, 13, 12, 11, 9, 7, 4, 2, 1, 1, 1, 0, 1, 1, 1, 2, 2, 4, 5, 7] },
      { name: "farmhouse", w: 30, h: 18, x: { at: 0.31 }, tops: [11, 5, 5, 4, 3, 3, 2, 2, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 2, 2, 3, 3, 4, 5, 5, 18] },
      { name: "poles", w: 46, h: 24, x: { right: 3 }, tops: [24, 24, 3, 2, 2, 3, 4, 4, 5, 5, 5, 5, 6, 6, 6, 5, 5, 5, 5, 4, 4, 3, 2, 2, 3, 4, 4, 5, 5, 5, 5, 6, 6, 6, 5, 5, 5, 5, 4, 4, 3, 2, 2, 3, 24, 24] },
    ],
  },
  {
    key: "lasvegas", title: "Las Vegas", place: [36.17, -115.14],
    street: "road", keepLeft: false,
    cars: ["#ebe7de", "#d2453b", null, "#3b6fb6"],
    sky: { day: ["#6fb3ec", "#f3e3c6"], sunset: ["#5a4f9f", "#ff9b6b"], night: ["#140f2e", "#3e2b5d"] },
    ground: { day: "#d6be92", night: "#4a3d52" },
    parts: [
      { name: "far", w: 48, h: 16, x: "tile", tops: [6, 7, 7, 8, 8, 7, 6, 6, 5, 5, 5, 4, 4, 4, 4, 4, 5, 5, 4, 4, 4, 4, 4, 4, 4, 4, 5, 5, 6, 7, 7, 8, 5, 5, 5, 5, 5, 5, 4, 3, 2, 2, 2, 2, 2, 3, 4, 5] },
      { name: "tower", w: 13, h: 42, x: { left: 22 }, tops: [42, 9, 8, 8, 7, 7, 0, 7, 7, 8, 8, 9, 42] },
      { name: "hotel", w: 11, h: 34, x: { at: 0.31 }, tops: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
      { name: "sign", w: 13, h: 18, x: { at: 0.47 }, tops: [8, 7, 6, 5, 1, 1, 0, 1, 1, 5, 6, 7, 8] },
      { name: "pyramid", w: 31, h: 26, x: { right: 4 }, tops: [25, 24, 23, 22, 21, 20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 0, 10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25] },
    ],
  },
  {
    key: "newyork", title: "New York", place: [40.71, -74.01],
    street: "road", keepLeft: false,
    cars: ["#f6c21c", "#f6c21c", null, "#f6c21c"],
    sky: { day: ["#8abbe0", "#dde8f0"], sunset: ["#5c6aa6", "#f7b27e"], night: ["#111a33", "#33395e"] },
    ground: { day: "#a9a7a2", night: "#444657" },
    parts: [
      { name: "far", w: 48, h: 16, x: "tile", tops: [4, 4, 4, 4, 8, 5, 4, 5, 8, 2, 2, 2, 6, 6, 6, 6, 6, 6, 3, 3, 3, 3, 9, 6, 5, 6, 9, 5, 5, 5, 5, 7, 7, 7, 7, 7, 7, 2, 2, 2, 6, 6, 6, 6, 6, 8, 8, 8] },
      { name: "empire", w: 13, h: 42, x: { left: 22 }, tops: [42, 24, 18, 14, 10, 6, 0, 6, 10, 14, 18, 24, 42] },
      { name: "chrysler", w: 9, h: 38, x: { at: 0.28 }, tops: [13, 11, 9, 7, 0, 7, 9, 11, 13] },
      { name: "bridge", w: 26, h: 20, x: { at: 0.43 }, tops: [14, 12, 10, 2, 2, 2, 2, 2, 9, 10, 11, 12, 12, 12, 12, 11, 10, 9, 2, 2, 2, 2, 2, 10, 12, 14] },
      { name: "liberty", w: 13, h: 32, x: { right: 8 }, tops: [31, 13, 12, 7, 6, 5, 6, 7, 7, 5, 0, 1, 32] },
    ],
  },
  {
    key: "london", title: "London", place: [51.51, -0.13],
    street: "road", keepLeft: true,
    cars: ["#1f2126", "#1f2126", "#cf2a2c", "#1f2126"],
    sky: { day: ["#8fb2d4", "#d6e2ec"], sunset: ["#6a6c9e", "#f0b090"], night: ["#141a30", "#323a58"] },
    ground: { day: "#a8a49a", night: "#41454f" },
    parts: [
      { name: "far", w: 48, h: 16, x: "tile", tops: [9, 8, 7, 7, 5, 9, 9, 8, 7, 4, 4, 4, 4, 4, 4, 7, 5, 9, 9, 8, 7, 7, 5, 9, 9, 8, 7, 7, 8, 3, 3, 3, 3, 3, 3, 3, 9, 8, 7, 7, 5, 9, 9, 8, 7, 7, 8, 9] },
      { name: "bigben", w: 11, h: 42, x: { left: 22 }, tops: [13, 9, 7, 6, 4, 0, 4, 6, 7, 9, 13] },
      { name: "shard", w: 11, h: 40, x: { at: 0.31 }, tops: [35, 27, 19, 11, 2, 0, 3, 11, 19, 27, 35] },
      { name: "bridge", w: 26, h: 18, x: { at: 0.45 }, tops: [12, 10, 8, 1, 1, 0, 1, 1, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 1, 1, 0, 1, 1, 7, 9, 11] },
      { name: "eye", w: 29, h: 32, x: { right: 3 }, tops: [11, 11, 6, 6, 5, 4, 2, 3, 2, 2, 2, 0, 1, 1, 1, 1, 1, 0, 2, 2, 2, 3, 2, 4, 5, 6, 6, 11, 11] },
    ],
  },
];
export const partFile = (town, part, time) => `icons/town-${town}-${part}-${time}.svg`;  // time: "day" | "night"
export const CLOUD = { file: "icons/cloud.svg", w: 26, h: 7 };
export const SUN = { file: "icons/sun.svg", w: 10, h: 10 };
export const MOON = { file: "icons/moon.svg", w: 9, h: 9 };
