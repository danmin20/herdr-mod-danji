// The building as a whole: its roof (crown), the shell of each floor around its room (storey), the
// band of folded empty floors (emptyBand) and the lobby with the ground strip and the season's tree.
// The styles and their colors are styles.js's; the shared pieces shell.js's; the roofs and lobbies
// asia.js's (kapt, apartment, minka), west.js's (brownstone, terrace), vegas.js's (hotel) and
// hanok.js's (hanok), and one file each for tonglau, haussmann, burgher, cycladic, tinhouse, ryokan; the rooms
// rooms.js's.
import { div } from "gpui-kit";
import { rect, box } from "./pixel.js";
import { SLAB, LOBBY_H, GROUND_H } from "./styles.js";
import { walls, band, bodyTexture, lintel, ledge, ground, tree, underStreet } from "./shell.js";
import { crownKapt, crownApartment, crownMinka, lobbyKapt, lobbyApartment, lobbyMinka } from "./asia.js";
import { crownBrownstone, crownTerrace, lobbyBrownstone, lobbyTerrace, facadeStorey } from "./west.js";
import { crownHotel, lobbyHotel, facadeHotel } from "./vegas.js";
import { crownHanok, lobbyHanok, facadeHanok } from "./hanok.js";
import { crownTonglau, lobbyTonglau, facadeTonglau } from "./tonglau.js";
import { crownHaussmann, lobbyHaussmann, facadeHaussmann } from "./haussmann.js";
import { crownBurgher, lobbyBurgher, facadeBurgher } from "./burgher.js";
import { crownCycladic, lobbyCycladic, facadeCycladic } from "./cycladic.js";
import { crownTinHouse, lobbyTinHouse, facadeTinHouse } from "./tinhouse.js";
import { crownRyokan, lobbyRyokan, facadeRyokan } from "./ryokan.js";
import { frontDoor } from "./props.js";

export { BUILDINGS, context } from "./styles.js";
export { plate } from "./shell.js";

// The roof: { el, height, overlap }; overlap px of it stand in front of the town band. Below the band,
// whatever the roof leaves open (a hipped roof's corners) shows the street carried on, not the sky.
export function crown(ctx) {
  const make = { apartment: crownApartment, minka: crownMinka, brownstone: crownBrownstone, terrace: crownTerrace, hotel: crownHotel,
    hanok: crownHanok, tonglau: crownTonglau, haussmann: crownHaussmann, burgher: crownBurgher, cycladic: crownCycladic, tinhouse: crownTinHouse,
    ryokan: crownRyokan }[ctx.key] ?? crownKapt;
  const c = make(ctx);
  const { u } = ctx, top = c.overlap / u;
  const el = div().relative().w(ctx.W).h(c.height).flex_none()
    .children(underStreet(ctx, top, c.height / u - top))
    .child(c.el.absolute().left(0).top(0));
  return { ...c, el };
}

// A whole floor around a room: the lintel with the plate, the room, the ledge, the walls and the
// street front. Returns { el, height } (px). room: the room element (IW x roomCells cells); plateEl:
// the plate; index: the floor's place from the top (0 = top); lit: its room is lit after dark.
export function storey(ctx, { id, roomCells, room, plateEl, onClick, onRight, tip, index = 0, lit = false }) {
  const { u } = ctx, L = ctx.lintel;
  const h = L + roomCells + SLAB;
  const el = div().id(id).relative().w(ctx.W).h(h * u).flex_none()
    .children(lintel(ctx, 0))
    .child(box(u, ctx.WL, L, ctx.IW, roomCells).overflow_hidden().child(room))
    .children(ledge(ctx, L + roomCells))
    .children(walls(ctx, 0, h))
    .children(({ hotel: facadeHotel, hanok: facadeHanok, tonglau: facadeTonglau, haussmann: facadeHaussmann, burgher: facadeBurgher, cycladic: facadeCycladic, tinhouse: facadeTinHouse, ryokan: facadeRyokan }[ctx.key] ?? facadeStorey)(ctx, h, { index, lit, L, roomCells }))
    .child(div().absolute().left((ctx.WL + 2) * u).top((L * u - 15) / 2).child(plateEl))
    .when(Boolean(tip), (e) => e.tooltip(tip))
    .when(Boolean(onClick), (e) => e.cursor_pointer().on_click(onClick))
    .when(Boolean(onRight), (e) => e.on_mouse_down("right", onRight));
  return { el, height: h * u };
}

// The "Empty floors" band: a short storey of shut windows with the plate on it; a click folds or
// unfolds the empty floors.
export function emptyBand(ctx, { id, plateEl, onClick, tip }) {
  const { u, p } = ctx;
  const BODY = 12, h = BODY + SLAB;
  const out = [band(ctx, 0, BODY, p.wall), ...bodyTexture(ctx, 0, BODY)];
  if (ctx.key === "minka" || ctx.key === "hanok") out.push(band(ctx, 0, 1, p.wood), band(ctx, BODY - 2, 2, p.wood));
  const n = Math.max(1, Math.floor((ctx.IW - 4) / 14));
  const gap = (ctx.IW - n * 10) / (n + 1);
  for (let i = 0; i < n; i++) {
    const x = ctx.WL + gap + i * (10 + gap);
    out.push(rect(u, x, 3, 10, 6, p.trim ?? p.frame ?? p.wallLine), rect(u, x + 1, 4, 8, 4, p.shut), rect(u, x + 5, 4, 1, 4, p.shutLine));
  }
  out.push(...ledge(ctx, BODY), ...walls(ctx, 0, h));
  const el = div().id(id).relative().w(ctx.W).h(h * u).flex_none().cursor_pointer().children(out)
    .child(div().absolute().left(0).top(0).w(ctx.W).h(BODY * u).flex().flex_row().items_center().justify_center().child(plateEl))
    .on_click(onClick).when(Boolean(tip), (e) => e.tooltip(tip));
  return { el, height: h * u };
}

// The lobby (the ground floor) over the ground strip, with the season's tree by the door and the
// town's things before the door (props.js), at the spots the lobby leaves for them.
export function lobby(ctx) {
  const { u } = ctx;
  const make = { apartment: lobbyApartment, minka: lobbyMinka, brownstone: lobbyBrownstone, terrace: lobbyTerrace, hotel: lobbyHotel,
    hanok: lobbyHanok, tonglau: lobbyTonglau, haussmann: lobbyHaussmann, burgher: lobbyBurgher, cycladic: lobbyCycladic, tinhouse: lobbyTinHouse,
    ryokan: lobbyRyokan }[ctx.key] ?? lobbyKapt;
  const body = make(ctx);
  const h = LOBBY_H + GROUND_H;
  const el = div().relative().w(ctx.W).h(h * u).flex_none()
    .children(body.back)
    .children(walls(ctx, 0, LOBBY_H))
    .children(body.wallsOver ?? [])
    .children(ground(ctx, LOBBY_H))
    .children(body.front)
    .when(Boolean(body.tree) && ctx.town?.seasons !== false, (e) => e.child(tree(ctx, body.tree)))
    .children(body.over ?? [])
    .children(frontDoor(ctx, body.spots));
  return { el, height: h * u };
}
