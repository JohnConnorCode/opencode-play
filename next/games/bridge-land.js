/* The shapes of the bridge game's four gorges, made beside the page (forge.js: bake). How they are used: bridge-world.js.
   x runs along the gap, the road is at y = 0, the camera looks from +z, the river lies at y = RIVER.
   left, right: the two banks, each with its edge at x = 0. river: water and its stones, x = 0 the middle of the gap. back: what stands behind, its foot at y = 0, x = 0 its middle; sails turn at hub. */
import { C, like, tone } from "../engine/colors.js";
import { Part, ball, box, can, lathe, plate, ring, sheet, star, tube } from "../engine/shape.js";
import { bush, chance, fence, flower, lantern, reeds, stone, tree, tuft } from "../engine/nature.js";
import { cliff, hill, mountain, waterfall } from "../engine/heights.js";
import { barrel, crate, house, lighthouse, tent, windmill } from "../engine/town.js";
import { clamp, mix } from "../engine/move.js";
import { HIGH } from "./bridge-rules.js";

export const DEEP = 1.3, RIVER = -4.6;
/* Four landscapes, each with its own light: a golden morning, a blue noon in the desert, a pink and violet evening, a snowy night with moon and lanterns.
   sky: from the top to the horizon. air: the two colours that light everything from around, bright even at night, so that all he needs is as easy to see as at noon. rock: a factor on the warm rock. */
export const THEMES = [
  { sky: ["#3f9fee", "#8fd0f8", "#dff3fb", "#fff1d6"], air: ["#a9d4f2", "#ffe6b4"], sun: ["#ffdfa6", 3.1, [-0.55, 0.65, 0.55]], rock: [1, 1, 1], turf: C.grass, road: "#d8ab72", water: "#1d93b4", trees: ["fir", "round", "apple"], home: ["cream", "red"] },
  { sky: ["#2f8fdc", "#6fc0f2", "#c4ecff", "#fdf3dc"], air: ["#8fccf0", "#fff0cc"], sun: ["#fff6e2", 3.2, [0.3, 0.85, 0.5]], rock: [1.12, 1.04, 0.8], turf: C.sand, road: "#e8bd7c", water: "#189fae", trees: ["palm", "palm", "round"], home: ["yellow", "teal"] },
  { sky: ["#5a48a8", "#a56fc4", "#ff9fa8", "#ffd9a0"], air: ["#c3a6ee", "#ffc4b8"], sun: ["#ffbe96", 3.3, [-0.8, 0.52, 0.45]], rock: [1.04, 0.9, 0.98], turf: C.grass, road: "#dca684", water: "#5d62b4", trees: ["round", "fir", "apple"], home: ["rose", "navy"], lit: true },
  { sky: ["#101845", "#1f2f70", "#3d529c", "#7482c0"], air: ["#9db2ea", "#c2cdf2"], sun: ["#dbe6ff", 2.9, [-0.45, 0.7, 0.55]], rock: [0.78, 0.88, 1.25], turf: C.snow, road: "#d7e0f2", water: "#2a53a0", trees: ["fir", "fir", "birch"], home: ["blue", "red"], snow: true, lit: true, night: true },
];
/** Stones in the river: from the middle of the gap, how far back, how big. */
export const STONES = [[-1.9, -5, 0.8], [1.5, -1.6, 0.55], [3.4, -9, 0.9], [-5.6, -8, 0.7], [0.6, 3.6, 0.45]];
/** Where the waterfall stands in what is behind, and how high it is. */
export const FALL = { x: 2.4, high: 3.2 };

const soft = (k) => { const t = clamp(k); return t * t * (3 - 2 * t); };
// The rock of this country: the kit's warm cliff with its own light on it, and its own ground on top. Without the kit's loose stones (this country lays its own); bare: far off or under snow, without tufts too.
const own = (part, t, bare) => {
  part.pieces = part.pieces.filter((p) => !p.of || (p.of.name === "Grass" && !bare && !t.snow));
  for (const p of part.pieces) if (p.paint === C.rock) p.paint = like(C.rock, tint(C.rock.c, t.rock)); else if (p.paint === C.grass || p.paint === C.sand) p.paint = t.turf;
  return part;
};
const tint = (hex, k) => "#" + [0, 1, 2].map((i) => Math.min(255, Math.round(parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) * k[i])).toString(16).padStart(2, "0")).join("");
const grow = (t, i, far = false) => tree({ kind: t.trees[i % t.trees.length], seed: i * 7 + 3, snow: t.snow, far });
// Foam round what stands in the river.
const skirt = (p, water, x, z, rx, rz) => p.add(sheet(16, 2, (u, v) => { const a = -u * Math.PI * 2, k = 1 + v * 0.9; return [x + Math.sin(a) * rx * k, RIVER + 0.04, z + Math.cos(a) * rz * k]; }), { ...water, sway: (px, _, pz) => clamp(1.75 - Math.hypot((px - x) / rx, (pz - z) / rz)) });

/* One bank. side -1: the left one, its land toward -x; 1: the right one. */
function bank(t, side) {
  const p = new Part(), rnd = chance(side < 0 ? 5 : 31), water = like(C.water, t.water), at = (x, y, z) => [side * x, y, z], high = -RIVER + 0.02, foot = RIVER - 0.05;
  const wall = (seed, wide, bare) => own(cliff({ seed, wide, high, deep: 3, top: "grass" }), t, bare);
  p.join(wall(side < 0 ? 1 : 4, 3.4), at(4, foot, -0.1), [0, 0, 0], [2.36, 1, 1]);
  p.join(wall(side < 0 ? 2 : 6, 2, true), at(17, foot, -0.1), [0, 0, 0], [9, 1, 1]);
  // The side of the gorge, going back, its face toward the other bank.
  p.join(own(cliff({ seed: side < 0 ? 9 : 11, wide: 2.6, high, deep: 1.4 }), t, true), at(0.72, foot, -4.2), [0, -side * 90, 0], [2.15, 1, 1]);
  // The land behind the road, and the road itself, its top exactly at 0.
  p.thing(null, () => p.add(sheet(16, 5, (u, v) => { const q = side < 0 ? 1 - u : u, x = side * mix(0.6, 26, q * q), z = mix(-1.4, -7.4, v); return [x, -0.04 + soft((v - 0.45) / 0.55) * soft(q * 4) * 0.5, z]; }), t.turf));
  p.thing({ name: "Road" }, () => {
    p.add(box(26, 0.14, 1.72, 0.05, 1), like(C.sand, t.road), at(13, -0.07, 0));
    for (let x = 0.45; x < 10; x += 0.9) p.add(box(0.5, 0.13, 0.19, 0, 0), t.snow ? C.snow : C.plaster, at(x, -0.015, -0.93), [0, rnd.in(-4, 4), 0], 1, true);
  });
  // Where a beam's end comes to rest: a steel plate with bolts, on a slanted iron brace.
  p.thing({ name: "Bridge" }, () => {
    p.add(box(0.42, 0.12, DEEP + 0.14, 0.03, 1), C.steel, at(-0.09, -HIGH - 0.061, 0)).add(box(0.13, 0.95, 0.14, 0.04, 1), C.iron, at(0.08, -HIGH - 0.45, DEEP / 2 - 0.05), [0, 0, side * -34]);
    for (const x of [-0.22, 0.03]) p.add(can(0.04, 0.05, 0.012), C.iron, at(x, -HIGH - 0.06, DEEP / 2 + 0.09), [90, 0, 0]);
    // Posts with brass caps: two tall ones behind for the ropes, a short one in front.
    for (const [x, z, h] of [[0.2, -0.86, 1.34], [1.15, -1.05, 0.95], [0.2, 0.94, 0.42]]) {
      p.add(can(0.09, h + 0.1, 0.025), C.post, at(x, h / 2 - 0.05, z)).add(can(0.115, 0.07, 0.022), C.brass, at(x, h - 0.02, z)).add(ball(0.072), C.brass, at(x, h + 0.05, z));
      p.add(ring(0.11, 0.075, 0.09, 0.025), like(C.canvas, "#d9ab66"), at(x, h - 0.17, z));
    }
    p.add(tube([at(0.2, 1.17, -0.86), at(0.7, 0.82, -0.98), at(1.15, 0.84, -1.05)], 0.03, 0.03, { smooth: 3 }), like(C.canvas, "#d9ab66"));
  });
  if (side < 0 && t.lit) p.join(lantern({ seed: 1 }), at(1.75, -0.02, -1.25), [0, 0, 0], 0.95);
  // What stands on top. Left: a house with its garden. Right, behind what waits for him: this country's own.
  if (side < 0) {
    p.join(house({ seed: 1, floors: 1, wall: t.home[0], roof: t.home[1], lit: t.lit, far: true }), [-5.2, -0.05, -4.3], [0, 14, 0], 0.82);
    if (t.turf !== C.sand) p.join(barrel({ size: 0.72 }), [-7.1, -0.02, -1.75]).join(crate({ size: 0.5, seed: 2 }), [-7.7, -0.02, -2.2], [0, 24, 0]);
  } else if (t.night) snowman(p, 4.6, -3.9);
  else if (t.turf === C.sand) p.join(tent({ color: "red" }), [4.9, -0.05, -4.2], [0, -20, 0], 0.95);
  else if (t.lit) p.join(lighthouse({ far: true }), [4.7, -0.05, -4.4], [0, -20, 0], 0.66);
  else p.join(house({ seed: 3, floors: 1, wall: "yellow", roof: "teal", far: true }), [5, -0.05, -4.3], [0, -18, 0], 0.78);
  const trees = side < 0 ? [[2.5, -3.6, 0.9], [8.4, -3.4, 1.15], [11.5, -4.6, 1.3]] : [[2.8, -5.6, 0.85], [7.6, -3.2, 1.05], [10.5, -5, 1.35]];
  trees.forEach(([x, z, s], i) => p.join(grow(t, i + (side < 0 ? 0 : 1), true), at(x, -0.05, z), [0, rnd() * 360, 0], s));
  if (side < 0) p.join(fence({ long: 2.3, seed: 1 }), at(3.9, -0.04, -2.35), [0, 6, 0], 0.85);
  if (side < 0) p.join(bush({ seed: 6, size: 0.6, snow: t.snow }), at(1.2, -0.06, -2.7));
  // Small things near him, on the lip of the cliff: tufts and flowers, low enough never to hide the road.
  for (let i = 0; i < 7; i++) {
    const x = 0.75 + i * 1.2 + rnd.in(-0.2, 0.2), z = rnd.in(0.97, 1.08);
    if (t.snow) p.add(ball(0.13 + rnd() * 0.08), C.snow, at(x, -0.04, z), [0, 0, 0], [1.6, 0.55, 0.9]);
    else if (i % 2) p.join(flower({ seed: i + side, size: 0.55, kind: ["daisy", "tulip", "bell"][(i >> 1) % 3] }), at(x, -0.05, z), [0, rnd() * 360, 0]);
    else p.join(tuft({ seed: i, size: 0.95 }), at(x, -0.05, z));
  }
  // At the foot: stones in the water, and foam along the rock.
  for (const [x, z, s] of [[-0.25, 1.7, 0.95], [2.6, 1.9, 0.7], [-0.45, -2.6, 1.1]]) { p.join(stone({ seed: x * 3 + 8, size: s, moss: !t.snow }), at(x, RIVER + 0.05, z), [0, rnd() * 360, 0]); skirt(p, water, side * x, z, 0.42 * s, 0.36 * s); }
  p.add(sheet(30, 2, (u, v) => [side * mix(-0.1, 15, side < 0 ? 1 - u : u), RIVER + 0.035, 2.1 - v * 1.35]), { ...water, sway: (_, __, z) => clamp(1 - (z - 1.4) / 0.65) * clamp((z - 0.75) / 0.5) });
  p.add(sheet(2, 14, (u, v) => [side * (-0.55 + u * 0.75), RIVER + 0.03, mix(1.5, -6.8, side < 0 ? 1 - v : v)]), { ...water, sway: (x) => clamp(0.95 - (0.2 - side * x) / 0.7) });
  return p;
}
function snowman(p, x, z) {
  p.thing({ name: "Snowman", how: "hop" }, () => {
    for (const [r, y] of [[0.66, 0.55], [0.48, 1.38], [0.35, 2.02]]) p.add(ball(r), C.snow, [x, y, z]);
    p.add(can(0.27, 0.34, 0.04), C.navy, [x, 2.44, z]).add(can(0.4, 0.06, 0.02), C.navy, [x, 2.28, z]).add(lathe([[0.075, 0], [0, 0.34]]), C.orange, [x, 2.02, z + 0.32], [90, 0, 0]).add(ring(0.36, 0.24, 0.13, 0.05), C.felt, [x, 1.74, z]);
    for (const s of [-1, 1]) p.add(ball(0.048), C.ink, [x + s * 0.12, 2.12, z + 0.31]);
    for (const y of [1.2, 1.45]) p.add(ball(0.06), C.ink, [x, y, z + 0.47]);
  });
}
/* The river from the far wall to under his feet, with the stones that stand in it. */
function river(t) {
  const p = new Part(), water = like(C.water, t.water), rock = like(C.rock, tint(C.rock.c, t.rock));
  p.thing(null, () => p.add(sheet(24, 12, (u, v) => { const k = u * 2 - 1; return [Math.sign(k) * Math.abs(k) ** 1.5 * 62, RIVER, mix(19, -50, v)]; }), { ...water, sway: 0.1 }));
  STONES.forEach(([x, z, r], i) => {
    p.join(stone({ seed: i + 2, size: r * 2, moss: !t.snow && i % 2 === 0, snow: t.snow }), [x, RIVER - r * 0.25, z], [0, i * 71, 0]);
    p.add(ball(r * 0.4), rock, [x + r * 0.95, RIVER, z + r * 0.45], [0, i * 33, 0], [1.3, 0.8, 1]);
    skirt(p, water, x + r * 0.1, z + r * 0.1, r * 0.95, r * 0.75);
  });
  for (const [x, z] of [[-9, -3]]) p.join(reeds({ seed: x + 12 }), [x, RIVER - 0.1, z]);
  return p;
}
/* What is behind: the far wall of the gorge with its waterfall, a village on top, hills and snow mountains. */
function back(t) {
  const p = new Part(), water = like(C.water, t.water), { x: fx, high } = FALL;
  // The wall straight ahead is cut finely; those at the sides, seen only on a wide screen, coarsely.
  const wall = (seed, x, wide, fine, h = high) => p.join(own(cliff({ seed, wide: fine, high: h, deep: 2 }), t, true), [x, 0, -1.3], [0, 0, 0], [wide / fine, 1, 1]);
  wall(3, -5.4, 13.6, 4.2); wall(5, -19, 14, 1.8, high * 0.78); wall(8, 14, 21, 2.2);
  p.thing({ name: "Rock", how: "press" }, () => p.add(box(2.4, high - 0.15, 0.9, 0.18, 2), like(C.rock, tint("#8d4a30", t.rock)), [fx, high / 2 - 0.1, -1.05]));
  p.join(waterfall({ wide: 1.75, high }).still, [fx, 0, -0.45]);
  p.thing({ name: "Water" }, () => skirt(p, { ...water }, fx, 0.55, 1.2, 0.7));
  // skirt() lays its foam at the river's height; here the river is at 0.
  { const s = p.pieces.at(-1).shape; s.translate(0, -RIVER, 0); }
  for (const [x, s] of [[-1.2, 1.1], [5.2, 0.9]]) p.join(stone({ seed: x + 20, size: s * 1.6, moss: !t.snow }), [x, -0.1, 0.25], [0, x * 40, 0]);
  // The village on the wall.
  for (const [i, x, z, s] of [[0, -8.4, -1.5, 0.78], [2, -5.9, -1.7, 0.7], [4, -2.1, -1.4, 0.74], [1, 10.4, -1.6, 0.72]]) p.join(house({ seed: i, floors: i % 3 === 0 ? 2 : 1, lit: t.lit, far: true }), [x, high, z], [0, (i - 2) * 9, 0], s);
  p.join(house({ seed: 3, far: true }), [-10.8, high, -1.9], [0, 12, 0], 0.66);
  const mill = windmill({ far: true }); p.join(mill.still, [6.6, high, -1.5], [0, -14, 0], 0.8);
  [[-13.5, -1.6, 1.1], [4.5, -2.1, 1.05], [12.4, -2, 1.1]].forEach(([x, z, s], i) => p.join(grow(t, i, true), [x, x < -12 ? high * 0.78 : high, z], [0, i * 67, 0], s));
  // Hills behind the village, and the great mountains.
  for (const [seed, x, z, r, h] of [[2, -9, -6.5, 6, 2.8], [5, 7, -7.5, 6.5, 3]]) p.join(hill({ seed, r, high: h, woods: 6, far: true, winter: t.snow }), [x, high - 1.2, z]);
  for (const [seed, x, z, r, h] of [[1, -1, -12, 8, 9], [2, -13, -10.5, 6.5, 6.4], [3, 12.5, -11, 7, 7.2]]) p.join(mountain({ seed, r, high: h, snow: true, woods: 0, far: true }), [x, 1.6, z]);
  return { p, mill };
}

/** Everything of country k that stands still, as finished shapes. */
export function land(k) {
  const t = THEMES[k], { p, mill } = back(t), sails = mill.sails.build([0, 0, 0], 0.3);
  const at = mill.at.map((v) => v * 0.8), turn = (-14 * Math.PI) / 180;
  return {
    left: bank(t, -1).build([0, 0, 0], 0.45), right: bank(t, 1).build([0, 0, 0], 0.45), river: river(t).build([0, 0, 0], 0.3), back: p.build([0, 0, 0], 0.4), sails,
    hub: [6.6 + at[0] * Math.cos(turn) + at[2] * Math.sin(turn), FALL.high + at[1], -1.5 - at[0] * Math.sin(turn) + at[2] * Math.cos(turn)],
  };
}
