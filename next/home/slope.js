/* What stands on the hill between the star tree and the places, so that he finds something of its own wherever he turns his world: a snowman, a sled and an igloo in winter; a tent, a well and a beehive when it is green.
   Each is a function that gives one named thing about 1.2 high, its foot at y = 0, its front toward +z. Touched, it moves and says its name (engine/answer.js).
     SLOPE.winter, SLOPE.green     six of them, in the order in which they go round the hill twice     brook(land, water, winter)  the little stream that runs down to the pool */
import { C, like } from "../engine/colors.js";
import { clamp, ease, mix } from "../engine/move.js";
import { Part, ball, bend, box, can, coarse, disc, lathe, lump, plate, rect, ring, sheet, tinted, tube } from "../engine/shape.js";
import { flower, rocks, tree } from "../engine/nature.js";
import { CatmullRomCurve3, Vector3 } from "../engine/three.js";

const { sin, cos, PI, abs, hypot, max } = Math, TAU = PI * 2, straw = like(C.sand, "#e8b04a"), round = (r, y, n = 9) => [...Array(n)].map((_, i) => [sin((i / n) * TAU) * r, y, cos((i / n) * TAU) * r]);

function snowman() {
  const p = new Part("Snowman"), snow = (r, y, seed) => p.add(lump(r, { seg: 24, swell: 0.05, flat: 0.93, seed }), C.snow, [0, y, 0]);
  snow(0.44, 0.35, 1); snow(0.33, 0.92, 2); p.add(ball(0.25), C.snow, [0, 1.36, 0]);
  p.pair(ball(0.036), C.ink, [0.088, 1.42, 0.226]).add(lathe([[0, 0], [0.058, 0, 0.02], [0.012, 0.3, 0.01], [0, 0.31]], 18), C.orange, [0, 1.36, 0.22], [84, 0, 0]);
  for (let i = -2; i < 3; i++) p.add(ball(0.02), C.ink, [i * 0.045, 1.25 + i * i * 0.011, 0.224 - i * i * 0.004]);
  for (const [y, z] of [[0.76, 0.3], [0.92, 0.325], [1.07, 0.285]]) p.add(ball(0.036), C.navy, [0, y, z]);
  p.add(tube(round(0.225, 1.155), 0.062, 0.062, { closed: true, sides: 14, smooth: 3 }), C.felt).add(tube([[0.12, 1.15, 0.22], [0.2, 1.0, 0.33], [0.23, 0.8, 0.36]], 0.06, 0.052, { sides: 12 }), C.felt);
  p.pair(tube([[0.28, 0.98, 0], [0.5, 1.12, 0.05], [0.7, 1.32, 0.08]], 0.026, 0.017, { sides: 8 }), C.bark).pair(tube([[0.56, 1.18, 0.06], [0.68, 1.17, 0.13]], 0.016, 0.01, { sides: 7 }), C.bark);
  return p.add(lathe([[0, 0], [0.31, 0, 0.02], [0.31, 0.045, 0.02], [0.2, 0.05, 0.03], [0.185, 0.33, 0.04], [0, 0.34]], 32), C.navy, [0, 1.53, -0.02], [-7, 0, 5]).add(ring(0.205, 0.17, 0.07, 0.02), C.red, [0, 1.61, -0.03], [-7, 0, 5]);
}
function sled() {
  const p = new Part("Sled");
  p.pair(tube([[0.27, 0.05, -0.66], [0.27, 0.035, 0], [0.27, 0.05, 0.48], [0.27, 0.17, 0.73], [0.27, 0.35, 0.74], [0.27, 0.4, 0.62]], 0.034, 0.034, { sides: 12, smooth: 5 }), C.red);
  for (const z of [-0.45, 0, 0.42]) p.pair(can(0.026, 0.2, 0.006), C.red, [0.27, 0.14, z]).add(box(0.66, 0.05, 0.09, 0.02), C.post, [0, 0.245, z]);
  for (const x of [-0.243, -0.081, 0.081, 0.243]) p.add(box(0.142, 0.05, 1.22, 0.022), abs(x) > 0.1 ? C.plank : C.wood, [x, 0.295, -0.02]);
  return p.add(tube([[-0.27, 0.39, 0.64], [-0.24, 0.2, 0.95], [0, 0.05, 1.12], [0.24, 0.2, 0.95], [0.27, 0.39, 0.64]], 0.018, 0.018, { sides: 8, smooth: 6 }), C.cream);
}
/** Blocks of snow, one row over the other: a ball with soft joints pressed into it. */
function igloo() {
  const p = new Part("Igloo"), near = (x) => abs(x - Math.round(x)), joint = (d, w) => 1 - ease.inOut(clamp(d / w));
  const dome = bend(ball(0.74, 56), ([x, y, z]) => { const up = Math.asin(clamp(y / 0.74, -1, 1)) / (PI / 2), row = up * 4.4, n = [11, 10, 8, 5, 3][clamp(Math.floor(row), 0, 4)], a = (Math.atan2(x, z) / TAU + 1) * n + (Math.floor(row) % 2) * 0.5, k = 1 - 0.05 * max(joint(near(row), 0.12), row > 4 ? 0 : joint(near(a), 0.7 / n)); return [x * k, y * k * 0.95, z * k]; });
  p.add(dome, C.snow).add(ring(0.36, 0.235, 0.42, 0.06, undefined, 0.5, 0.25), C.snow, [0, -0.02, 0.74], [90, 0, 0]);
  return p.add(plate(disc(0.25), 0.02, 0, { rim: 0, back: false }), C.navy, [0, -0.02, 0.72]).add(ball(0.05), C.warm, [0, 0.13, 0.735]);
}
function snowballs() {
  const p = new Part("Snowballs"), one = lump(0.17, { seg: 16, swell: 0.05 });
  [[-0.17, -0.1], [0.17, -0.1], [0, 0.19], [-0.34, 0.2], [0.34, 0.2], [0, -0.39]].forEach(([x, z], i) => p.add(one, C.snow, [x, 0.15, z], [i * 40, i * 70, 0]));
  [[-0.16, 0.06], [0.16, 0.06], [0, -0.2]].forEach(([x, z], i) => p.add(one, C.snow, [x, 0.42, z], [i * 50, i * 90, 0])); p.add(one, C.snow, [0, 0.68, -0.03]);
  return p.add(can(0.022, 1.0, 0.008), C.wood, [0.02, 1.0, -0.04]).add(ball(0.04), C.brass, [0.02, 1.52, -0.04]).add(bend(plate([[0, 0], [0.5, 0.15, 0.03], [0, 0.32]], 0.022, 0.008), ([x, y, z]) => [x, y, z + sin(x * 9) * 0.05]), C.felt, [0.03, 1.15, -0.04]);
}
function skis() {
  const p = new Part("Skis"), ski = bend(plate(rect(0.15, 1.5, 0.07), 0.04, 0.012), ([x, y, z]) => [x, y, z - 0.05 * (y * 1.3) ** 2 + (y > 0.5 ? (y - 0.5) ** 2 * 1.8 : 0)]), band = box(0.17, 0.12, 0.07, 0.02);
  for (const s of [-1, 1]) p.add(ski, s < 0 ? C.blue : C.teal, [s * 0.13, 0.62, 0], [-8, 0, s * -5]).add(band, C.yellow, [s * 0.125, 0.56, 0.0], [-8, 0, s * -5]).add(band, C.cream, [s * 0.15, 0.86, -0.06], [-8, 0, s * -5], [1, 0.4, 1]);
  p.pair(can(0.017, 1.2, 0.006), C.steel, [0.42, 0.58, 0.05], [0, 0, -7]).pair(ring(0.085, 0.045, 0.02, 0.008), C.red, [0.375, 0.17, 0.05], [0, 0, -7]).pair(can(0.03, 0.2, 0.012), C.navy, [0.49, 1.14, 0.05], [0, 0, -7]);
  return p.add(lathe([[0.17, 0], [0.18, 0.04, 0.03], [0.17, 0.17, 0.08], [0, 0.26]], 24), C.felt, [0.5, 1.17, 0.05], [0, 0, -12]).add(lump(0.075, { seg: 14, swell: 0.14, lumps: 20 }), C.cream, [0.55, 1.45, 0.05]);
}
function birdhouse(winter) {
  const p = new Part("Bird house", "sway"); p.add(can(0.055, 1.0, 0.012), C.post, [0, 0.45, 0]).add(plate([[-0.26, 0], [0.26, 0], [0.26, 0.36, 0.02], [0, 0.62, 0.03], [-0.26, 0.36, 0.02]], 0.42, 0.02), C.teal, [0, 0.93, 0]);
  p.add(ring(0.115, 0.08, 0.05, 0.016), C.cream, [0, 1.2, 0.215], [90, 0, 0]).add(plate(disc(0.085), 0.02, 0, { rim: 0, back: false }), C.ink, [0, 1.2, 0.2]).add(can(0.018, 0.16, 0.006), C.wood, [0, 1.03, 0.28], [90, 0, 0]);
  for (const s of [-1, 1]) { p.add(box(0.5, 0.05, 0.58, 0.02), C.red, [s * 0.165, 1.445, 0.01], [0, 0, s * -43]); if (winter) p.add(bend(ball(1, 22), ([x, y, z]) => [x * 0.24, max(y, -0.15) * 0.09, z * 0.29]), C.snow, [s * 0.17, 1.475, 0.01], [0, 0, s * -40]); }
  return p;
}
/** A small fir with coloured lamps. */
function lights() {
  const p = new Part("Tree", "sway").join(tree({ kind: "fir", seed: 2, snow: true, size: 0.72 })), bulbs = [C.red, C.yellow, C.sky, C.orange, C.go], top = p.build([0, 0, 0], 0).boundingBox.max.y;
  for (let i = 0; i < 22; i++) { const k = i / 22, y = mix(0.36, top * 0.9, k), a = i * 2.05, r = mix(0.62, 0.1, k ** 0.85); p.add(ball(0.05), like(bulbs[i % 5], { g: 0.75 }), [sin(a) * r, y, cos(a) * r]); }
  return p.add(lathe([[0, 0.12], [0.05, 0.05], [0.14, 0], [0.05, -0.05], [0, -0.12]], 5, 1, 1), like(C.gold, { g: 0.6 }), [0, top + 0.06, 0]);
}

function tent() {
  const p = new Part("Tent"), side = [[-0.72, 0], [0.72, 0], [0.05, 0.98, 0.05], [-0.05, 0.98, 0.05]], cloth = (d, z, paint, k = 1) => p.add(plate(side.map(([x, y, r]) => [x * k, y * k, r]), d, 0.02), paint, [0, 0, z]);
  cloth(1.26, 0, C.canvas); for (const z of [-0.42, 0, 0.42]) cloth(0.17, z, C.cream, 1.012);
  p.add(plate([[-0.3, 0], [0.3, 0], [0, 0.66, 0.03]], 0.02, 0, { rim: 0, back: false }), C.navy, [0, 0.01, 0.64]).pair(tube([[0.33, 0.03, 0.66], [0.19, 0.36, 0.67], [0.02, 0.7, 0.66]], 0.055, 0.03, { sides: 12 }), C.cream);
  p.add(can(0.03, 1.62, 0.01), C.post, [0, 0.99, 0], [90, 0, 0]).add(can(0.018, 0.34, 0.006), C.wood, [0, 1.12, 0.62]).add(plate([[0, 0], [0.3, 0.09, 0.02], [0, 0.19]], 0.02, 0.006), C.teal, [0.015, 1.1, 0.62]);
  for (const s of [-1, 1]) for (const z of [-0.5, 0.5]) p.add(can(0.02, 0.18, 0.006), C.wood, [s * 0.86, 0.05, z], [0, 0, s * -25]).add(tube([[s * 0.4, 0.45, z], [s * 0.87, 0.1, z]], 0.009, 0.009, { sides: 6 }), C.cream);
  return p;
}
function well() {
  const p = new Part("Well"), stoneOf = lump(0.13, { seg: 10, swell: 0.1, flat: 0.8 }); p.add(ring(0.46, 0.32, 0.46, 0.05), C.stone, [0, 0.23, 0]).add(plate(disc(0.33), 0.02, 0, { rim: 0, back: false }), { ...C.water, sway: 0.2 }, [0, 0.3, 0], [-90, 0, 0]);
  for (let row = 0; row < 2; row++) for (let i = 0; i < 11; i++) { const a = ((i + row / 2) / 11) * TAU; p.add(stoneOf, (i + row) % 3 ? C.stone : C.slate, [sin(a) * 0.42, 0.11 + row * 0.19, cos(a) * 0.42], [0, (a * 180) / PI, 0], [1.15, 0.8, 0.75]); }
  p.pair(box(0.08, 1.0, 0.08, 0.02), C.post, [0.42, 0.78, 0]).add(can(0.04, 0.86, 0.01), C.wood, [0, 1.02, 0], [0, 0, 90]).add(tube([[0.44, 1.02, 0], [0.56, 1.02, 0], [0.57, 0.88, 0.03], [0.67, 0.87, 0.03]], 0.02, 0.02, { sides: 8 }), C.iron);
  for (const s of [-1, 1]) p.add(box(1.1, 0.05, 0.5, 0.02), C.red, [0, 1.38, s * 0.19], [s * 35, 0, 0]);
  p.add(can(0.014, 0.34, 0.004), C.cream, [0, 0.85, 0]);
  return p.add(lathe([[0, 0], [0.1, 0, 0.02], [0.135, 0.2, 0.012], [0.115, 0.2, 0.01], [0.085, 0.03], [0, 0.03]], 24), C.plank, [0, 0.5, 0]).add(ring(0.128, 0.11, 0.03, 0.008), C.iron, [0, 0.63, 0]).add(tube([[-0.12, 0.69, 0], [-0.07, 0.81, 0], [0, 0.84, 0], [0.07, 0.81, 0], [0.12, 0.69, 0]], 0.011, 0.011, { sides: 7 }), C.iron);
}
function beehive() {
  const p = new Part("Beehive"); for (let i = 0; i < 7; i++) { const k = i / 6, r = 0.36 * Math.sqrt(max(0.02, 1 - (k * 0.96) ** 2.4)); p.add(tube(round(r, 0.42 + i * 0.105), 0.068, 0.068, { closed: true, sides: 14, smooth: 3 }), i % 2 ? straw : like(C.sand, "#dca03a")); }
  p.add(ball(0.11), straw, [0, 1.07, 0], [0, 0, 0], [1, 0.7, 1]).add(plate(disc(0.085), 0.03, 0.01), C.ink, [0, 0.52, 0.42], [-8, 0, 0]).add(ring(0.115, 0.08, 0.05, 0.02), straw, [0, 0.52, 0.415], [82, 0, 0]);
  p.add(box(0.94, 0.08, 0.8, 0.025), C.plank, [0, 0.31, 0]); for (const x of [-0.36, 0.36]) for (const z of [-0.28, 0.28]) p.add(can(0.045, 0.32, 0.01), C.post, [x, 0.14, z]);
  // Three bees that sit there.
  for (const [x, y, z, a] of [[0.24, 0.79, 0.27, 40], [-0.2, 0.66, 0.36, -60], [0.13, 0.36, 0.47, 100]]) { const bee = new Part().add(ball(0.05), C.yellow, [0, 0, 0], [0, 0, 0], [1, 0.85, 1.4]).add(ring(0.052, 0.03, 0.022, 0.008), C.ink, [0, 0, 0.012], [90, 0, 0]).add(ball(0.03), C.ink, [0, 0.005, 0.068]).pair(ball(1, 10), C.white, [0.045, 0.045, -0.01], [0, 0, 30], [0.045, 0.01, 0.03]); p.join(bee, [x, y + 0.02, z], [0, a, 0]); }
  return p;
}
function barrow() {
  const p = new Part("Barrow"), tray = bend(box(0.72, 0.34, 0.86, 0.05, 2), ([x, y, z]) => { const k = 0.78 + (y + 0.17) * 0.75; return [x * k, y, z * k]; });
  p.add(tray, C.red, [0, 0.5, 0]).add(bend(ball(1, 22), ([x, y, z]) => [x * 0.33, max(y, -0.2) * 0.12, z * 0.4]), C.earth, [0, 0.66, 0]);
  p.pair(tube([[0.12, 0.24, 0.74], [0.24, 0.34, 0.3], [0.3, 0.42, -0.4], [0.32, 0.52, -0.86]], 0.032, 0.032, { sides: 10 }), C.post).pair(can(0.045, 0.2, 0.015), C.ink, [0.32, 0.53, -0.92], [82, 0, 0]).pair(can(0.03, 0.4, 0.01), C.post, [0.27, 0.2, -0.32], [8, 0, 0]);
  p.add(ring(0.2, 0.14, 0.1, 0.03), C.rubber, [0, 0.2, 0.74], [0, 0, 90]).add(can(0.145, 0.06, 0.012), C.yellow, [0, 0.2, 0.74], [0, 0, 90]).add(can(0.03, 0.3, 0.008), C.steel, [0, 0.2, 0.74], [0, 0, 90]);
  [["daisy", -0.16, 0.12], ["tulip", 0.13, 0.16], ["bell", 0.0, -0.12], ["tulip", -0.2, -0.2], ["daisy", 0.2, -0.14]].forEach(([kind, x, z], i) => p.join(flower({ kind, seed: i }), [x, 0.68, z], [0, i * 70, 0], 0.85));
  return p;
}
function picnic() {
  const p = new Part("Picnic"), check = (x, y, z) => ((Math.floor(x / 0.2 + 40) + Math.floor(z / 0.2 + 40)) % 2 ? 1 : 0), rug = tinted(sheet(28, 24, (u, v) => { const x = (u - 0.5) * 1.5, z = (0.5 - v) * 1.25; return [x, 0.035 + 0.012 * sin(x * 7) * cos(z * 6), z]; }), (x, y, z) => (check(x, y, z) ? [1, 1, 1] : [0.9, 0.22, 0.16]));
  p.add(rug, C.linen).add(lathe([[0, 0], [0.24, 0, 0.03], [0.29, 0.13, 0.05], [0.3, 0.27, 0.02], [0.26, 0.27, 0.01], [0.22, 0.06], [0, 0.05]], 32), straw, [-0.32, 0.05, -0.2]).add(tube([[-0.28, 0.26, 0], [-0.24, 0.48, 0], [0, 0.6, 0], [0.24, 0.48, 0], [0.28, 0.26, 0]], 0.024, 0.024, { sides: 9 }), straw, [-0.32, 0.05, -0.2], [0, 25, 0]);
  for (let i = 0; i < 3; i++) p.add(tube(round(0.292, 0.08 + i * 0.075), 0.016, 0.016, { closed: true, sides: 7, smooth: 2 }), C.wood, [-0.32, 0.05, -0.2]);
  for (const [x, y, z] of [[-0.4, 0.33, -0.13], [-0.25, 0.34, -0.26], [0.02, 0.13, 0.3]]) p.add(ball(0.1), C.red, [x, y, z]).add(tube([[x, y + 0.08, z], [x + 0.02, y + 0.16, z]], 0.012, 0.01, { sides: 6 }), C.bark);
  p.add(lathe([[0, 0], [0.24, 0, 0.02], [0.27, 0.03, 0.012], [0, 0.035]], 32), C.white, [0.36, 0.05, 0.05]).add(lathe([[0, 0], [0.17, 0, 0.02], [0.17, 0.12, 0.03], [0, 0.13]], 28), C.brown, [0.36, 0.085, 0.05]).add(lathe([[0, 0], [0.175, 0, 0.02], [0.17, 0.045, 0.02], [0, 0.05]], 28), C.pink, [0.36, 0.2, 0.05]).add(ball(0.045), C.red, [0.36, 0.28, 0.05]);
  return p.add(lathe([[0, 0], [0.09, 0, 0.02], [0.1, 0.17, 0.03], [0.075, 0.27, 0.03], [0.09, 0.33, 0.012], [0.07, 0.33, 0.01], [0, 0.2]], 24), C.sky, [0.1, 0.05, -0.36]);
}
// They stand a little further back than the places: half as fine is still round there.
const back = (make) => (winter) => { const was = coarse(0.45); try { return make(winter); } finally { coarse(was); } };
export const SLOPE = { winter: [snowman, sled, igloo, snowballs, lights, skis].map(back), green: [tent, well, beehive, barrow, picnic, birdhouse].map(back) };

/* The stream: where it runs (r how far out, side how far beside its line), its water between two soft banks, and stones. high(r): how high the land is; place(r, side, y) → [x, y, z] on it. */
// On the terrace it runs between two places, falls over the edge, and turns between two of the first ring to its pool.
const RUN = [[3.5, -0.9], [4.3, -1.12], [5, -1.31], [5.6, -1.46], [6.3, -1.65], [6.9, -1.78], [7.35, -1.72], [7.8, -1.06], [8.3, -0.24], [9, 0.02], [9.7, 0], [10.7, 0.02], [11.42, 0]];
/** How far beside its line it runs there. */
export const bed = (r) => { let i = 0; while (i < RUN.length - 2 && r > RUN[i + 1][0]) i++; const [a, p] = RUN[i], [b, q] = RUN[i + 1]; return mix(p, q, clamp((r - a) / (b - a))); };
export function brook(land, water, { place, winter }) {
  const line = new CatmullRomCurve3(RUN.map(([r, s]) => new Vector3(r, 0, s))), P = new Vector3(), wide = (v) => mix(0.17, 0.25, clamp(v * 3)) - 0.03 * clamp((v - 0.55) * 6), at = (u, v) => { line.getPoint(clamp(v), P); return [P.x, P.z + u]; };
  water.add(sheet(6, 70, (u, v) => { const x = 1 - 2 * u, [r, s] = at(-x * wide(v) * 1.12, v); return place(r, s, 0.05); }), { ...C.water, sway: (x, y, z) => { const r = hypot(x, z); return 0.3 + 0.62 * ease.inOut(clamp((5.2 - r) / 1.2)) + 0.12 * sin(r * 9); } });
  const bank = winter ? C.snow : C.grass;
  for (const s of [-1, 1]) land.add(sheet(9, 70, (u, v) => { const k = s > 0 ? u : 1 - u, off = wide(v) + k * 0.34, end = clamp(v * 14) * clamp((1 - v) * 24), up = (0.03 + 0.1 * sin(PI * clamp(k * 1.06 + 0.02)) ** 0.8) * mix(0.4, 1, end) - 0.12 * clamp((k - 0.8) * 5) - 0.05 * clamp(1 - k * 7), [r, side] = at(s * off, v); return place(r, side, up); }), bank);
  const pebble = lump(0.11, { seg: 12, swell: 0.12, flat: 0.75 }); for (let i = 0; i < 16; i++) { const v = 0.05 + (i / 16) * 0.92, s = i % 2 ? 1 : -1, [r, side] = at(s * (wide(v) + 0.03 + (i % 3) * 0.03), v), k = 0.75 + ((i * 0.618) % 1) * 0.75; land.add(pebble, i % 3 ? C.stone : C.slate, place(r, side, 0.05), [0, i * 57, 0], [k, k * 0.85, k * 0.9]); }
  // It springs from between three rocks.
  [[3.3, 0.3, 0.62, 1], [3.34, -0.33, 0.55, 3], [3.12, 0, 0.5, 5]].forEach(([r, s, k, seed]) => land.join(rocks({ seed }), place(r, s + RUN[0][1], -0.03), [0, seed * 50, 0], k));
}
