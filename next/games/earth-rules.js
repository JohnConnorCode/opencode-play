/* What is where on the globe, and what the Earth game asks: pure, no screen. The sizes of animals and buildings are far too large, as on a picture map; only their places are true. */
import { LANDS, RAD, SEAS, apart, vec } from "./earth-geo.js";

/** land: where its family lives, the continent he carries it to (none: it lives in the sea). tall: how big it stands, the globe being 3 in radius. */
export const ANIMALS = [
  { id: "bison", name: "Bison", land: "northam", at: [-101, 46], tall: 0.34, sound: ["cow", 0.7] },
  { id: "bear", name: "Bear", land: "northam", at: [-121, 61], tall: 0.36, sound: ["roar", 0.8] },
  { id: "eagle", name: "Eagle", land: "northam", at: [-88, 34], tall: 0.36, sound: ["peep", 0.7], flies: true },
  { id: "llama", name: "Llama", land: "southam", at: [-69, -19], tall: 0.44, sound: ["maa", 1.2] },
  { id: "toucan", name: "Toucan", land: "southam", at: [-54, -5], tall: 0.36, sound: ["peep", 1.1], flies: true },
  { id: "elephant", name: "Elephant", land: "africa", at: [27, -13], tall: 0.44, sound: ["trumpet", 1] },
  { id: "giraffe", name: "Giraffe", land: "africa", at: [38, 1], tall: 0.62, sound: ["tiptap", 0.8] },
  { id: "lion", name: "Lion", land: "africa", at: [10, 10], tall: 0.36, sound: ["roar", 1] },
  { id: "fox", name: "Fox", land: "europe", at: [34, 54], tall: 0.36, sound: ["yip", 1] },
  { id: "reindeer", name: "Reindeer", land: "europe", at: [17, 66], tall: 0.44, sound: ["chime", 0.8] },
  { id: "panda", name: "Panda", land: "asia", at: [104, 29], tall: 0.36, sound: ["crunch", 1] },
  { id: "tiger", name: "Tiger", land: "asia", at: [78, 22], tall: 0.36, sound: ["roar", 1.3] },
  { id: "kangaroo", name: "Kangaroo", land: "australia", at: [145, -23], tall: 0.44, sound: ["boing", 1] },
  { id: "penguin", name: "Penguin", land: "antarctica", at: [-12, -74], tall: 0.4, sound: ["peep", 0.9] },
  { id: "seal", name: "Seal", land: "antarctica", at: [66, -70], tall: 0.32, sound: ["maa", 0.6] },
  { id: "whale", name: "Whale", land: null, at: [-145, 6], tall: 0.66, sound: ["splosh", 0.8] },
  { id: "dolphin", name: "Dolphin", land: null, at: [-35, 17], tall: 0.44, sound: ["splash", 1.3] },
];
export const THINGS = [
  { id: "pyramid", name: "Pyramid", land: "africa", at: [29, 26] },
  { id: "tower", name: "Tower", land: "europe", at: [1, 47] },
  { id: "wall", name: "Wall", land: "asia", at: [111, 41] },
  { id: "statue", name: "Statue", land: "northam", at: [-74, 43] },
  { id: "volcano", name: "Volcano", land: "asia", at: [139, 37] },
  { id: "redrock", name: "Red rock", land: "australia", at: [129, -25] },
  { id: "lighthouse", name: "Lighthouse", land: "australia", at: [149, -35] },
];
/** The great ranges. */
export const MOUNTAINS = [
  [-149, 63], [-129, 58], [-121, 52], [-115, 46], [-110, 42], [-107, 37], [-103, 24], [-77, -7], [-73, -13], [-68, -23], [-70, -30], [-71, -37], [-72, -46],
  [8, 46], [13, 47], [23, 46], [-4, 32], [3, 34], [37, -3], [36, 9], [30, -1], [43, 42], [59, 62], [59, 55], [74, 36], [78, 33], [83, 29], [88, 29], [93, 30], [98, 31], [87, 45], [90, 49], [147, -36], [151, -27], [-118, -79], [-96, -77], [150, -76],
];
/** Forests, one little tree each; the third number: 1 jungle (lighter). */
export const TREES = [
  [-66, -3, 1], [-61, -9, 1], [-71, -5, 1], [-58, -2, 1], [-64, -12, 1], [-68, 1, 1], [-52, -11, 1], [21, 1, 1], [17, 3, 1], [26, -1, 1], [23, -4, 1], [-7, 8, 1], [101, 17, 1], [105, 19, 1], [114, 1, 1], [103, 0, 1], [143, -6, 1], [-88, 15, 1], [77, 17, 1],
  [-124, 55], [-110, 57], [-97, 55], [-86, 50], [-76, 52], [-68, 50], [-83, 36], [-92, 44], [12, 51], [21, 53], [27, 61], [42, 59], [50, 63], [63, 61], [72, 63], [84, 60], [93, 64], [103, 59], [112, 62], [123, 57], [132, 63], [144, -20], [148, -32],
];
export const TOWNS = [
  [-74, 40.5], [-118, 34], [-99, 19], [-88, 42], [-43, -22], [-58, -34], [-77, -12], [-74, 5], [0, 51], [2, 48.5], [13, 52], [12, 42], [37, 56], [31, 30], [3, 7], [37, -1], [20, -32], [28, -26],
  [55, 25], [51, 35], [74, 19], [77, 28], [90, 24], [116, 40], [121, 31], [127, 37], [139.5, 35.5], [100, 14], [108, -7], [151, -34], [116, -32], [145, -37], [-123, 49], [30, 50],
];

const sin = Math.sin, cos = Math.cos;
/** Where a place points when the globe shows `view` to him: [right, up, towards him]. */
export function turned([lon, lat], [vlon, vlat]) {
  const [x, y, z] = vec(lon - vlon, lat), a = vlat * RAD;
  return [x, y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)];
}
export const inSight = (at, view, least = 0.45) => turned(at, view)[2] > least;
/** Where the sunlight comes from, for the sun at this angle of its ring (0: up behind the Earth, so that it is night for him; π: low in front, full day). */
export function sunlight(a) { const d = [sin(a), 0.3 + 0.18 * cos(a), 0.2 - cos(a)], l = Math.hypot(...d); return d.map((v) => v / l); }
/** How much day there is at a place: under 0 it is night. */
export const daylight = (at, view, sun) => { const p = turned(at, view), s = sunlight(sun); return p[0] * s[0] + p[1] * s[1] + p[2] * s[2]; };

const LIKES = [
  { item: "ice", line: "Who lives in the ice?", right: ["penguin", "seal"] },
  { item: "hops", line: "Who hops?", right: ["kangaroo"] },
  { item: "neck", line: "Who has a long neck?", right: ["giraffe"] },
  { item: "nose", line: "Who has a very long nose?", right: ["elephant"] },
  { item: "flies", line: "Who can fly?", right: ["eagle", "toucan"] },
  { item: "night", line: "Who is asleep?", right: null },
];
const of = (list, rnd) => list[Math.min(list.length - 1, Math.floor(rnd() * list.length))];
const shuffled = (list, rnd) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// The globe is turned so that the one that is looked for is in sight, never right in the middle.
const look = ([lon, lat], rnd) => [Math.round(lon + (rnd() * 2 - 1) * 36), Math.round(Math.max(-52, Math.min(52, lat * 0.8 + (rnd() * 2 - 1) * 22)))];
const lands = (view) => LANDS.filter((L) => inSight(L.at, view, 0.35)).map((L) => L.id);
const beasts = (view) => ANIMALS.filter((a) => inSight(a.at, view));

/** One question of the ladder `know` (engine/levels.js): { item, kind: tap | home | sleep, line, view, choices, right, lost?, sun? }. had: what was asked lately. */
export function question(level, rnd = Math.random, had = []) {
  for (let tries = 0; tries < 200; tries++) {
    const q = make(level, rnd);
    if (q && (!had.includes(q.item) || tries > 40)) return q;
  }
  return null;
}
function make(level, rnd) {
  const dice = rnd();
  if (level <= 1) {
    const t = of([...LANDS, ...ANIMALS], rnd), view = look(t.at, rnd), land = LANDS.includes(t), seen = land ? lands(view) : beasts(view).map((a) => a.id);
    if (seen.length < 3 || !seen.includes(t.id)) return null;
    return { item: "find " + t.id, kind: "tap", line: land ? `Find ${t.name}!` : `Find the ${t.name.toLowerCase()}!`, show: t.id, view, choices: seen, right: [t.id] };
  }
  if (level === 2 && dice < 0.55) {
    const like = of(LIKES, rnd);
    if (like.right) {
      const one = of(like.right, rnd), t = ANIMALS.find((a) => a.id === one), view = look(t.at, rnd), seen = beasts(view).map((a) => a.id);
      const others = shuffled(seen.filter((id) => !like.right.includes(id)), rnd).slice(0, 3);
      return seen.includes(t.id) && others.length >= 2 ? { item: like.item, kind: "tap", line: like.line, show: like.item, view, choices: shuffled([t.id, ...others], rnd), right: like.right } : null;
    }
    return night(rnd, "tap", "night", like.line);
  }
  if (level === 4) return night(rnd, "sleep", "sleep", "Who will fall asleep?");
  if (level === 3 && dice < 0.4) {
    const view = [Math.round(-92 + rnd() * 16), Math.round(14 + rnd() * 16)], seen = SEAS.filter((s) => inSight(s.at, view, 0.3)).map((s) => s.id);
    return seen.length >= 3 && seen.includes("pacific") ? { item: "biggest sea", kind: "tap", line: "Which is the biggest sea?", show: "sea", view, choices: seen, right: ["pacific"] } : null;
  }
  const a = of(ANIMALS.filter((x) => x.land), rnd), home = LANDS.find((L) => L.id === a.land), view = look(home.at, rnd), seen = lands(view);
  return seen.length >= 3 && seen.includes(home.id) ? { item: "home " + a.id, kind: "home", line: `Take the ${a.name.toLowerCase()} home!`, show: a.id, lost: a.id, view, choices: seen, right: [home.id] } : null;
}
// Three in sight, and a sun that leaves exactly one of them in the dark.
function night(rnd, kind, item, line) {
  const view = [Math.round(rnd() * 360 - 180), Math.round(rnd() * 70 - 35)], seen = shuffled(beasts(view), rnd);
  if (seen.length < 3) return null;
  const sun = rnd() * Math.PI * 2, dark = seen.filter((a) => daylight(a.at, view, sun) < -0.12), lit = seen.filter((a) => daylight(a.at, view, sun) > 0.14);
  if (!dark.length || lit.length < 2) return null;
  const choices = shuffled([dark[0].id, lit[0].id, lit[1].id], rnd);
  return { item, kind, line, show: item, view, sun, choices, right: [dark[0].id] };
}
/** Of the presents, in this order: each star leaves one on the globe for good. */
export const PRESENTS = ["flag africa", "satellite", "flag europe", "balloon", "flag asia", "rainbow", "flag northam", "rocket", "flag southam", "submarine", "flag australia", "flag antarctica"];
/** Where the flags are planted: a free place on each continent. */
export const FLAGS = { africa: [21, 17], europe: [-4, 40], asia: [95, 55], northam: [-92, 55], southam: [-48, -16], australia: [134, -15], antarctica: [120, -76] };
/** The closest two that stand on the globe (the tests keep them apart). */
export const crowd = () => { const all = [...ANIMALS, ...THINGS]; let best = 180, pair = ""; for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const d = apart(all[i].at, all[j].at); if (d < best) { best = d; pair = all[i].id + " " + all[j].id; } } return [best, pair]; };
