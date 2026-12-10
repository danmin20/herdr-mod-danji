// The secretary as a pet: fullness, energy and mood that wear down with time, an outfit, sleep, food,
// pats and a spell of work at the desk. Kept in shared "assistant.pet", so whatever draws the office can
// read it (another mod drawing the office can't import this file). The office's furniture comes here too: the bed
// (care.bed: sleep or wake), the desk (care.work: about 6 s at the desk, "focus") and the table
// (care.meal: food by need). The engine keeps the hungry/tired flags current (refreshPet each minute)
// and ends eating, pats and work when their time is up (settlePet).
import { shared, setShared } from "herdr";

export const OUTFITS = [
  { id: "suit", name: "Suit", color: "#2E3A5C" },
  { id: "hoodie", name: "Hoodie", color: "#8A93A3" },
  { id: "cardigan", name: "Cardigan", color: "#D9B98A" },
  { id: "tee", name: "Tee", color: "#5FB7A0" },
  { id: "pajamas", name: "Pajamas", color: "#9EC5E8" },
];
export const FOODS = [
  { id: "rice", name: "Rice", fullness: 45, energy: 5, mood: 8 },
  { id: "coffee", name: "Coffee", fullness: 5, energy: 25, mood: 5 },
  { id: "snack", name: "Snack", fullness: 20, energy: 5, mood: 15 },
];
export const foodImage = (id) => `mods/assistant/sprites/food-${id}.svg`;
// What the table serves: rice when it's getting hungry, else coffee when it's getting tired, else a snack.
export const mealFor = (p) => (p.fullness < 60 ? "rice" : p.energy < 60 ? "coffee" : "snack");
const BUSY = 6000; // ms a meal or a spell at the desk lasts

const KEY = "assistant.pet";
const START = { outfit: "suit", fullness: 80, energy: 80, mood: 75, sleeping: false };
const clamp = (v) => Math.max(0, Math.min(100, Math.round(v * 10) / 10));

// The pet now: what was saved, worn down by the hours since. Awake it gets hungry (10/h) and
// tired (7/h); asleep hunger is slow (4/h) and energy comes back (25/h). Mood sinks 1/h, faster
// (6/h each) while hungry or tired.
export function pet(now = Date.now()) {
  const s = { ...START, ...(shared(KEY) ?? {}) };
  const h = Math.max(0, (now - (s.at ?? now)) / 3600e3);
  const fullness = clamp(s.fullness - h * (s.sleeping ? 4 : 10));
  const energy = clamp(s.energy + h * (s.sleeping ? 25 : -7));
  const low = (fullness < 30 ? 1 : 0) + (energy < 25 ? 1 : 0);
  const mood = clamp(s.mood - h * (low ? 6 * low : 1));
  return { ...s, fullness, energy, mood, hungry: fullness < 30, tired: energy < 25, at: now };
}

function save(change) {
  const p = pet();
  setShared(KEY, { ...p, ...change(p), at: Date.now() });
}

export const care = {
  // Food: more than it can eat (fuller than 90) spoils the mood a little.
  feed(id) {
    const f = FOODS.find((x) => x.id === id);
    if (!f) return;
    save((p) => ({ fullness: clamp(p.fullness + f.fullness), energy: clamp(p.energy + f.energy),
      mood: clamp(p.mood + (p.fullness > 90 ? -5 : f.mood)), sleeping: false, focus: null, eating: { food: id, until: Date.now() + BUSY } }));
  },
  // The table: a meal by need (mealFor).
  meal() { care.feed(mealFor(pet())); },
  // The desk: it gets up if asleep, leaves the table, and works at the desk for a while.
  work() { save(() => ({ sleeping: false, eating: null, focus: { until: Date.now() + BUSY } })); },
  // The bed: to sleep, or up again.
  bed() { (pet().sleeping ? care.wake : care.sleep)(); },
  pat() { save((p) => ({ mood: clamp(p.mood + 10), patted: Date.now() + 3000 })); },
  dress(id) { save((p) => ({ outfit: id, mood: clamp(p.mood + (id === p.outfit ? 0 : 3)) })); },
  sleep() { save(() => ({ sleeping: true, eating: null, patted: 0, focus: null })); },
  wake() { save(() => ({ sleeping: false })); },
};

// Each minute: write the pet back when hungry or tired turned, so readers see it.
export function refreshPet() {
  const p = pet(), s = shared(KEY) ?? {};
  if (s.hungry !== p.hungry || s.tired !== p.tired) setShared(KEY, p);
}

// Each second: end eating, pats and work whose time is up (readers redraw on the change).
export function settlePet() {
  const s = shared(KEY);
  if (!s) return;
  const now = Date.now();
  const over = (x) => Boolean(x) && x.until <= now;
  if (over(s.eating) || over(s.focus) || (s.patted && s.patted <= now)) {
    setShared(KEY, { ...s, eating: over(s.eating) ? null : s.eating ?? null, focus: over(s.focus) ? null : s.focus ?? null,
      patted: s.patted > now ? s.patted : 0 });
  }
}
