/* The jungle's land, made beside the page (engine/forge.js: bake): giant leaves, lianas, a cliff with its pool, stepping stones, a temple half grown over,
   a smoking volcano, a hollow log, drums, a nest and two big sleepy dinosaurs. Front is +z. What moves and what he plays with is in jungle.js. */
import { Color, Vector3 } from "../engine/three.js";
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, coarse, lathe, lump, ring, tube } from "../engine/shape.js";
import { clamp, ease, mix, ramp } from "../engine/move.js";
import { Scenery } from "../engine/scenery.js";
import { chance, foliage, tree } from "../engine/nature.js";
import { cliff, mountain, waterfall } from "../engine/heights.js";

const { sin, cos, hypot, PI } = Math, TAU = PI * 2;
export const smooth = (x, a, b) => ease.inOut(ramp(x, a, b));
// Flat where he plays; soft mounds all round.
export function high(x, z) {
  const out = smooth(hypot(x, Math.max(0, z) * 0.8), 11.5, 18);
  return out ? out * (z > 8 ? 0.4 : 1) * (1.1 + 0.8 * sin(x * 0.37 + 2) * sin(z * 0.43) + 0.4 * sin(x * 0.9 - z * 0.7)) : 0;
}
export const WX = -8.4, WZ = -9.9, PX = -6.8, PZ = -7.1, PR = 2.1, MX = 4.6, MZ = 5, LX = -7.5, LZ = 4.8, TURN = -0.55, NX = -6.05, NZ = -2.4, BX = 8.9, BZ = 0.2, TX = -8.6, TZ = 0.6, VX = 7.5, VZ = -25, TOP = 6.6;
export const FALL = [WX + 0.26, WZ + 0.2]; // Where the water comes over the edge.
export const PUDDLES = [[-0.7, 5.1, 1], [1, 7.1, 0.7], [-4.1, 6.8, 0.75]], BLOOMS = [[-2.9, 4.9, 0.9, "#ff5a8a"], [-1.6, 7.2, 0.7, "#ff9b1f"], [3.2, 3.4, 0.75, "#b46cff"]], DRUMS = [[4.4, -6.0, 0.95, 0.72], [5.95, -4.9, 0.74, 1], [7.0, -3.5, 0.56, 1.36]];

const teal = like(C.teal, "#2fae9a"), tealD = like(C.deepteal, "#1d8578"), belly = like(C.cream, "#ffe7a6"), spot = like(C.orange, "#ffa62e"), trikeC = like(C.orange, "#f08a2c"), trikeD = like(C.orange, "#c9611d"), horn = like(C.cream, "#fff2d2"), frill = like(C.yellow, "#ffc23c"), bark = like(C.bark, "#8a5530"), bark2 = like(C.bark, "#6d3f22"), heart = like(C.wood, "#edbf7c"), mud = { ...like(C.earth, "#3d1f0c"), r: 0.05 }, mud2 = like(C.earth, "#8a5a2e"), stone = like(C.stone, "#a9a48c"), stone2 = like(C.stone, "#8b8a72");
/* One eye looking toward +z: white, dark, and a glint. */
export const eye = (p, x, y, z, r) => p.add(ball(r), C.white, [x, y, z]).add(ball(r * 0.62), C.ink, [x, y, z + r * 0.6]).add(ball(r * 0.2), C.white, [x + r * 0.22, y + r * 0.24, z + r * 1.12]);

/* A giant leaf from its foot: a rib that goes up and bends over, with many soft leaflets on both sides, so that its edge is round and full. */
function leaf(long, wide, rise, paint, stem) {
  const at = (v) => new Vector3(0, v * long * rise * (1.7 - v * 1.25), v * long * (0.55 + 0.45 * (1 - rise))), list = [];
  const rib = tube([0, 0.3, 0.6, 0.95].map((v) => at(v).toArray()), 0.055, 0.012, { sides: 8, smooth: 3, caps: false });
  const blade = (p, y, z, size, light) => { const c = [light, light, light], tip = [light * 1.22, light * 1.2, light]; for (const k of [1, -1]) list.push({ p, y, z: z.clone().multiplyScalar(k), size, wide: 0.95, c, tip }); }; // Seen from above and from below.
  for (let i = 0; i < 13; i++) {
    const v = 0.1 + (i / 13) * 0.86, p = at(v), ahead = at(v + 0.04).sub(p).normalize(), up = new Vector3(0, ahead.z, -ahead.y), size = wide * 0.55 * Math.pow(sin(PI * (0.12 + v * 0.84)), 0.6) * (1 + 0.1 * sin(i * 5));
    for (const side of [-1, 1]) blade(p, new Vector3(side, -0.12 - 0.1 * v, 0).addScaledVector(ahead, 0.55 + v * 0.5), up, size, 0.9 + ((i + (side > 0 ? 1 : 0)) % 2) * 0.14);
  }
  blade(at(0.93), at(1).sub(at(0.9)).normalize(), new Vector3(0, 1, 0), wide * 0.34, 1.1);
  return [[foliage(list), paint], [rib, stem]];
}

export function land() {
  const was = coarse(0.5); // Seen from a few steps away: nobody can tell, and it is far lighter.
  const L = new Scenery(null, { hills: high }), r = chance(5);
  const earth = new Color("#d79a58").toArray(), damp = new Color("#a86c36").toArray(), moss = new Color("#5a9a34").toArray(), deep = new Color("#2f6a30").toArray(), sun = new Color("#f6d888").toArray();
  const blend = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp(k)));
  L.ground({ x: [-36, 36], z: [-30, 17], cell: 1.25, grow: 0.3, paint: C.white, tint: (x, z, y) => {
    const out = hypot(x, z) - 6.6 - 1.4 * sin(x * 0.7 + 1) * sin(z * 0.6) - sin(x * 0.33 - z * 0.41);
    let c = blend(earth, damp, smooth(sin(x * 0.8 + 2) * sin(z * 0.7 + 1), 0.2, 1) * 0.7);
    c = blend(c, moss, smooth(out, -0.5, 0.8));
    c = blend(c, deep, smooth(sin(x * 0.29) * sin(z * 0.23 + 2) + y * 0.2, 0.15, 0.9) * smooth(out, 0, 2));
    return blend(c, sun, smooth(sin(x * 1.3 + z * 0.55) * sin(x * 0.45 - z * 1.05), 0.55, 1) * 0.7); // Flecks of sun through the leaves.
  } });
  L.water({ x: PX, z: PZ, r: PR }, { y: 0.05, rings: 6 });
  // Puddles: round water in a soft lip of mud, with a thin light line where the two meet.
  PUDDLES.forEach(([x, z, k]) => {
    const oval = [1.12, 1, 0.9];
    L.floor.add(lathe([[k * 1.42, -0.03], [k * 1.22, 0.025, 0.15], [k * 1.05, 0.06, 0.07], [k * 0.93, -0.05]]), mud2, [x, 0.01, z], [0, 0, 0], oval);
    L.floor.add(lathe([[k * 1.01, 0.028], [k * 0.6, 0.033], [0, 0.036]]), C.water, [x, 0.01, z], [0, 0, 0], oval);
    L.floor.add(lathe([[k * 1.02, 0.022], [k * 0.975, 0.046, 0.03], [k * 0.92, 0.028]]), C.foam, [x, 0.01, z], [0, 0, 0], oval);
  });
  L.floor.add(lathe([[0, 0.03], [1.3, 0.025], [1.45, 0]]), mud, [MX, 0.01, MZ], [0, 0, 0], [1.1, 1, 0.9]);
  for (const [x, z, k] of BLOOMS) { L.floor.add(ball(0.2 * k), C.yellow, [x, 0.12, z], [0, 0, 0], [1, 0.7, 1]); for (const e of [-1, 1]) L.floor.add(ball(0.5 * k), C.leaf, [x + e * 0.55 * k, 0.03, z + e * 0.2], [0, e * 30, 0], [1.2, 0.07, 0.6]); }
  const at = (x, z, y = 0) => ({ y: y - high(x, z), lean: 0 });

  // ---------- giant leaves ----------
  const big = [leaf(3.4, 1.7, 0.75, C.leaf, C.leaf2), leaf(2.8, 1.5, 0.55, C.leaf2, C.leaf), leaf(3.9, 1.5, 0.95, C.leaf3, C.leaf)];
  const clumps = [[-10.4, 4.6, 1.15], [-11.2, -6.4, 1.5], [-2.4, -11.8, 1.1], [5.6, -11, 1.3], [10.8, -9, 1.6], [10.9, 5.6, 1.15], [-11.4, 8.8, 1.2], [12.4, -2.4, 1.4], [-12.6, 0.4, 1.3], [8.8, -13.8, 1.7], [-6.4, -13.6, 1.5]];
  clumps.forEach(([x, z, k], n) => {
    const fern = new Part("Plant", "sway");
    for (let i = 0; i < 5; i++) { const turn = [0, i * 72 + n * 37 + r.in(-14, 14), 0], size = k * r.in(0.62, 1); for (const [shape, paint] of big[(i + n) % 3]) fern.add(shape, paint, [0, 0.05, 0], turn, size); }
    L.add(fern, [x, z], { turn: 0, lean: 0 });
  });
  // ---------- far trees, the temple, the volcano ----------
  for (const [x, z, s] of [[-17, -12, 2.6], [-12.5, -17, 2.3], [-8, -21, 2.8], [3.5, -20, 2.2], [13.5, -17, 2.7], [18, -9, 2.4], [17.5, 2, 2.1], [-18, -1, 2.3], [-21, -20, 3], [21, -20, 3], [-15.5, 9, 1.7], [15.5, 9, 1.6]])
    L.add(tree({ kind: "round", seed: Math.round(x + z + 60), far: true }), [x, z], { size: s, turn: x, lean: 0 });
  const temple = new Part("House", "press");
  [[5.6, 1.1], [4.3, 1], [3.1, 0.95], [2, 0.9]].forEach(([w, h], i) => {
    const y = i * 1.02;
    temple.add(box(w, h, w * 0.8, 0.12, 1), i % 2 ? stone2 : stone, [0, y + h / 2, 0]).add(box(w + 0.14, 0.16, w * 0.8 + 0.14, 0.05, 1), C.moss, [0, y + h, 0]);
  });
  for (let i = 0; i < 8; i++) temple.add(box(1.3, 0.3, 0.45, 0.06, 1), stone, [0, 0.15 + i * 0.4, 3.0 - i * 0.29]);
  temple.add(box(0.8, 1.05, 0.2, 0.06, 1), C.hole, [0, 4.5, 0.72]).add(box(1.3, 0.3, 1.4, 0.08, 1), stone2, [0, 5.15, 0]).add(ball(0.32), C.gold, [0, 5.55, 0]);
  for (const [x, y, z, n] of [[-2.3, 1.1, 2.26, 3], [1.9, 2.1, 1.75, 5], [-1.2, 3.1, 1.3, 7], [2.7, 1.1, 2.0, 2]]) {
    temple.add(tube([[x, y + 0.1, z], [x + 0.15 * sin(n), y - 0.55, z + 0.14], [x - 0.1, y - 1.05, z + 0.08]], 0.07, 0.04, { smooth: 3 }), C.leaf3).add(lump(0.55, { seg: 16, swell: 0.5, seed: n, flat: 0.6 }), n % 2 ? C.leaf : C.leaf2, [x, y + 0.15, z - 0.3]);
  }
  L.add(temple, [-1.2, -17.4], { turn: 0.12, lean: 0, y: -0.3 });
  L.add(mountain({ seed: 4, r: 9, high: 7.5, snow: false, far: true }), [VX, VZ], at(VX, VZ, -0.5));
  const glow = { ...like(C.amber, "#ff7a14"), g: 0.7 }, lava = new Part("Mountain", "press").add(lathe([[1.6, 0], [1.1, 0.9, 0.2], [0.75, 1.0], [0, 0.8]]), glow);
  for (const [a, long] of [[0.3, 2.6], [-0.7, 1.7], [1.4, 2]]) lava.add(tube([[sin(a) * 1.2, 0.6, cos(a) * 1.2], [sin(a + 0.15) * 2.1, -0.5, cos(a + 0.15) * 2.1], [sin(a) * (1.6 + long), -long, cos(a) * (1.6 + long)]], 0.28, 0.1, { smooth: 3 }), glow);
  L.add(lava, [VX, VZ], at(VX, VZ, TOP - 1));

  // ---------- the cliff the water falls from ----------
  L.add(cliff({ seed: 3, wide: 4.6, high: 4.3, deep: 2 }), [WX, WZ - 0.5], { turn: 0.35, ...at(WX, WZ - 0.5) });
  L.add(waterfall({ wide: 1.7, high: 4.3 }).still, [FALL[0], FALL[1]], { turn: 0.35, ...at(FALL[0], FALL[1]) });
  const rock = new Part("Rock", "hop").add(lump(1, { seg: 20, swell: 0.35, seed: 4, flat: 0.72 }), like(C.stone, "#8d7564"), [0, 0.3, 0]);
  const rock2 = new Part("Rock", "hop").add(lump(1, { seg: 20, swell: 0.35, seed: 9, flat: 0.72 }), like(C.stone, "#a9907a"), [0, 0.3, 0]).add(lump(0.6, { seg: 16, swell: 0.3, seed: 1, flat: 0.3 }), C.moss, [0, 0.95, 0]);
  for (let i = 0; i < 11; i++) { const a = -1.95 + (i / 10) * 3.9; L.add(i % 2 ? rock : rock2, [PX + sin(a) * (PR + 0.15), PZ + cos(a) * (PR + 0.15)], { size: r.in(0.3, 0.52), turn: i }); }
  for (const [x, z, k] of [[-10.6, 2.6, 0.9], [9.6, -10.6, 1.1], [1.2, -12.2, 0.8], [10.9, 8, 0.9], [-9.8, -13, 1.2]]) L.add(rock2, [x, z], { size: k, turn: x });
  // Stepping stones, from the pool toward the temple.
  const step = new Part("Rock", "press").add(lathe([[0, 0], [0.55, 0, 0.05], [0.5, 0.14, 0.08], [0, 0.16]]), stone).add(lump(0.2, { seg: 12, swell: 0.4, seed: 2, flat: 0.3 }), C.moss, [0.2, 0.14, -0.15]);
  for (const [x, z, s] of [[-5.2, -5.6, 0.85], [-4.4, -6.9, 1], [-4.6, -8.4, 0.9], [-3.8, -9.8, 1.05], [-3, -11.2, 0.95], [-2.2, -12.8, 1.1], [-1.6, -14.2, 1]]) L.add(step, [x, z], { size: s, turn: x * 2 });
  // Lianas: from a long branch and from two more, with leaves and a fruit.
  const vines = [[-10.2, 5.1, -4.0, 3.2], [-8.6, 5.4, -4.6, 2.6], [-7.3, 5.6, -5.2, 3.4], [10.3, 5, -5.7, 3], [11.6, 4.6, -4.4, 2.2], [-2.4, 4.6, -11.6, 2.4], [3.4, 5, -12.4, 2.9]];
  for (const [a, b] of [[[-12.6, 4.2, -2.6], [-5.6, 5.9, -5.8]], [[13.4, 4.6, -3.6], [9, 5, -6.8]], [[-5, 4.3, -12.6], [6, 5.3, -13]]]) { const boughs = new Part("Log", "swing").add(tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.3, (a[2] + b[2]) / 2], b], 0.24, 0.1, { smooth: 4 }), bark2); L.add(boughs, [0, 0], at(0, 0)); }
  vines.forEach(([x, y, z, long], n) => {
    const vine = new Part("Plant", "swing");
    vine.add(tube([0, 0.33, 0.66, 1].map((t) => [sin(t * 5 + n) * 0.14, -t * long, 0]), 0.055, 0.035, { smooth: 3, caps: false }), C.leaf3);
    for (let i = 0; i < 7; i++) vine.add(ball(0.17), i % 2 ? C.leaf2 : like(C.leaf2, "#a9d63a"), [sin((i / 7) * 5 + n) * 0.14 + (i % 2 ? 0.17 : -0.17), -(i / 7) * long - 0.15, 0.04], [0, n * 40 + i * 70, i % 2 ? -35 : 35], [1.4, 0.3, 0.8]);
    vine.add(ball(0.2), C.orange, [sin(5 + n) * 0.14, -long - 0.08, 0]);
    L.add(vine, [x, z], at(x, z, y));
  });
  // Mushrooms and flowers at the edges.
  const shroom = (paint, n) => { const p = new Part("Mushroom", "hop"); for (const [dx, dz, s] of [[0, 0, 1], [0.75, 0.3, 0.62], [-0.5, 0.55, 0.45]]) { const h = 0.85 * s; p.add(can(0.16 * s, h, 0, undefined, 0.12 * s), C.cream, [dx, h / 2, dz]).add(lathe([[0, 0], [0.62 * s, 0, 0.08], [0.45 * s, 0.34 * s, 0.3], [0, 0.48 * s]]), paint, [dx, h - 0.08, dz]); for (let i = 0; i < 3; i++) { const a = i * 2.1 + n; p.add(ball(0.08 * s), C.white, [dx + sin(a) * 0.36 * s, h + 0.26 * s, dz + cos(a) * 0.36 * s], [0, 0, 0], [1, 0.6, 1]); } } return p; };
  [[-7.8, 6.2, 0.9], [9, -8.8, 1.2], [8.6, 6.9, 0.8]].forEach(([x, z, k], n) => L.add(shroom(n % 2 ? C.orange : C.red, n), [x, z], { size: k, turn: n }));
  [[-9.6, 2.9], [3.8, -10.4], [9.8, 1.6], [-6, 8.3], [6.5, 8.6]].forEach(([x, z], n) => {
    const p = new Part("Plant", "sway").add(can(0.06, 0.8, 0), C.leaf3, [0, 0.4, 0]).add(ball(0.45), C.leaf, [-0.3, 0.14, 0], [0, n * 70, 20], [1, 0.16, 0.5]);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; p.add(ball(0.23), n % 2 ? C.yellow : C.orange, [cos(a) * 0.3, 0.86 + sin(a) * 0.3, 0], [0, 0, (a * 180) / PI], [1.25, 0.75, 0.4]); }
    L.add(p.add(ball(0.17), C.red, [0, 0.86, 0.08]), [x, z], {});
  });
  // Pebbles and tufts of grass.
  const pebble = new Part("Rock").add(ball(0.11), like(C.stone, "#a9907a"), [0, 0.02, 0], [0, 0, 0], [1.2, 0.6, 0.9]);
  for (let i = 0; i < 16; i++) { const a = i * 2.4, far = 3.6 + (i % 9) * 0.75; L.add(pebble, [cos(a) * far, sin(a) * far * 0.9], { size: r.in(0.7, 1.4), turn: i }); }
  // Small life on the bare earth: fallen leaves, little ferns, tiny toadstools and flowers.
  const clear = (x, z) => hypot(x, z) > 2.2 && ![[MX, MZ, 2], [NX, NZ, 2], [LX, LZ, 2.6], [2.3, 6, 1.2], ...PUDDLES.map(([a, b, k]) => [a, b, k * 1.7]), ...BLOOMS.map(([a, b]) => [a, b, 1.3]), ...DRUMS.map(([a, b]) => [a, b, 1.2])].some(([a, b, d]) => hypot(x - a, z - b) < d);
  const spots = []; for (let k = 0; spots.length < 34 && k < 1500; k++) { const x = r.in(-7.4, 7.4), z = r.in(-5.8, 8); if (clear(x, z) && spots.every(([a, b]) => hypot(a - x, b - z) > 1.15)) spots.push([x, z]); }
  const fallen = [C.leaf2, C.leaf, like(C.leaf2, "#c9d63a"), C.orange].map((paint) => new Part("Leaf").add(foliage([0, 2.3].map((a, i) => ({ p: new Vector3(0, 0.015 + i * 0.008, 0), y: new Vector3(sin(a), 0.06, cos(a)), z: new Vector3(0, 1, 0), size: 0.34 - i * 0.1, wide: 1.15 }))), paint));
  const fern = new Part("Plant", "sway"); for (let i = 0; i < 5; i++) for (const [shape, paint] of leaf(0.8, 0.45, 0.6, C.leaf2, C.leaf)) fern.add(shape, paint, [0, 0.02, 0], [0, i * 72, 0]);
  const tiny = shroom(C.red, 2), dot = new Part("Plant", "sway").add(ball(0.07), C.yellow, [0, 0.06, 0]);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; dot.add(ball(0.085), C.linen, [cos(a) * 0.11, 0.04, sin(a) * 0.11], [0, (-a * 180) / PI, 0], [1.2, 0.45, 0.85]); }
  spots.forEach(([x, z], i) => L.add(i % 9 === 4 ? fern : i % 11 === 7 ? tiny : i % 4 === 1 ? dot : fallen[(i * 3) % 4], [x, z], { size: i % 11 === 7 ? 0.3 : 0.8 + (i % 3) * 0.2, turn: i * 2.2 }));
  // ---------- the hollow log he can drive through ----------
  const trunk = new Part("Log", "press"), deg = (TURN * 180) / PI, along = (d, up = 0.8) => [sin(TURN) * d, up, cos(TURN) * d];
  trunk.add(ring(1.98, 1.68, 3.3, 0.1), bark, along(0), [90, 0, -deg]).add(ring(1.7, 1.62, 3.34, 0), like(C.wood, "#c98d50"), along(0), [90, 0, -deg]);
  for (const s of [-1, 1]) trunk.add(ring(1.9, 1.76, 0.06, 0), heart, along(s * 1.66), [90, 0, -deg]).add(ring(2.05, 1.9, 0.22, 0), bark2, along(s * 1.5), [90, 0, -deg]);
  for (const [d, a, k] of [[-0.9, 0.2, 0.7], [0.3, -0.5, 0.55], [1, 0.55, 0.45]]) { const [x, y, z] = along(d, 0.8 + cos(a) * 1.95); trunk.add(lump(k, { seg: 16, swell: 0.35, seed: d + 4, flat: 0.35 }), C.moss, [x + sin(a) * 1.95, y, z], [0, 0, (-a * 180) / PI]); }
  trunk.add(can(0.26, 0.9, 0.06, undefined, 0.2), bark2, along(0.6, 2.9), [0, 0, -24]);
  L.add(trunk, [LX, LZ], {});
  // ---------- the nest and the drums ----------
  const nest = new Part("Nest", "press").add(ring(1.35, 0.95, 0.24, 0.1), like(C.plank, "#a9763f"), [0, 0.12, 0]);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU * 2, far = 1.12 + (i % 3) * 0.13; nest.add(can(0.07, 1.1, 0), i % 3 ? like(C.plank, "#a9763f") : bark, [sin(a) * far, 0.14 + (i % 4) * 0.07, cos(a) * far], [0, (a * 180) / PI + 90 + (i % 5) * 9, 82 + (i % 3) * 8]); }
  L.add(nest, [NX, NZ], {});
  const drum = new Part("Drum", "hop").add(lathe([[0, 0], [0.78, 0, 0.08], [0.94, 0.55, 0.4], [1, 1.25, 0.08], [0, 1.25]]), like(C.wood, "#7b4a2a")).add(ring(1.05, 0.9, 0.12, 0.04), C.red, [0, 1.24, 0]).add(can(0.92, 0.06, 0), like(C.linen, "#ffdfa8"), [0, 1.28, 0]).add(ring(0.9, 0.82, 0.1, 0.03), C.teal, [0, 0.3, 0]);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; drum.add(box(0.065, 1.0, 0.06, 0.028), like(C.linen, "#ffdfa8"), [sin(a) * 0.95, 0.72, cos(a) * 0.95], [3, (a * 180) / PI, i % 2 ? 20 : -20]).add(ball(0.08), C.yellow, [sin(a) * 1.02, 1.14, cos(a) * 1.02]); }
  for (const [x, z, k] of DRUMS) L.add(drum, [x, z], { size: k, turn: x });

  // ---------- the two big ones ----------
  const long = new Part("Dinosaur", "press"); // The long-neck lies at the edge; its neck and head are in jungle.js.
  long.add(ball(1), teal, [0, 1.25, 0], [0, 0, 0], [2.3, 1.6, 1.7]).add(ball(1), belly, [-0.3, 0.9, 0.3], [0, 0, 0], [1.9, 1.15, 1.55]);
  for (const [x, z] of [[-1.3, 1.3], [1.4, 1.25], [-1.3, -1.3], [1.4, -1.25]]) { long.add(ball(0.55), teal, [x, 0.42, z], [0, 0, 0], [1.3, 0.9, 1.1]); for (let i = -1; i < 2; i++) long.add(ball(0.13), belly, [x - 0.66, 0.2, z + i * 0.3]); }
  for (let i = 0; i < 9; i++) { const t = i / 9; long.add(ball(mix(0.85, 0.2, t)), i % 3 ? teal : tealD, [1.9 + sin(t * 2) * 1.5, mix(1.1, 0.25, t), -0.2 + t * t * 3]); }
  for (const [x, y, z, k] of [[-0.6, 2.75, 0.3, 0.34], [0.35, 2.83, -0.2, 0.42], [1.25, 2.6, 0.25, 0.3], [0.5, 2.3, 1.35, 0.26], [-0.4, 2.2, 1.4, 0.18]]) long.add(ball(k), spot, [x, y - k * 0.2, z], [z * 22, 0, 0], [1.2, 0.45, 1]);
  L.add(long, [BX, BZ], { turn: 0, lean: 0 });
  const trike = new Part("Dinosaur", "hop");
  trike.add(ball(1), trikeC, [0, 1.25, -0.3], [0, 0, 0], [1.15, 0.95, 1.55]).add(ball(1), belly, [0, 0.98, -0.1], [0, 0, 0], [0.98, 0.72, 1.35]);
  for (const [x, z] of [[-0.75, 0.6], [0.75, 0.6], [-0.75, -1.1], [0.75, -1.1]]) { trike.add(can(0.34, 0.95, 0.14, undefined, 0.3), trikeC, [x, 0.48, z]); for (let i = -1; i < 2; i++) trike.add(ball(0.1), horn, [x + i * 0.19, 0.1, z + 0.32]); }
  trike.add(lathe([[0, 0], [0.6, 0], [0, 1.6]]), trikeC, [0, 1.15, -1.55], [-104, 0, 0]);
  for (const [y, z] of [[2.2, -0.2], [2.08, -0.9], [2.15, 0.45]]) trike.add(ball(0.24), trikeD, [0, y - 0.1, z], [0, 0, 0], [0.7, 0.55, 1]);
  const head = new Part("Dinosaur", "hop");
  head.add(ball(1.05), frill, [0, 0.35, -0.15], [-18, 0, 0], [1.15, 1, 0.22]).add(ball(0.66), trikeC, [0, 0, 0.28], [0, 0, 0], [1, 0.95, 1.15]).add(lathe([[0, 0], [0.42, 0, 0.1], [0.22, 0.55, 0.2], [0, 0.66]]), trikeD, [0, -0.18, 0.75], [105, 0, 0]);
  for (let i = 0; i < 9; i++) { const a = -2.1 + (i / 8) * 4.2; head.add(ball(0.14), trikeD, [sin(a) * 1.18, 0.35 + cos(a) * 1.0, -0.14 - cos(a) * 0.3]); }
  for (const s of [-1, 1]) { head.add(lathe([[0, 0], [0.17, 0], [0, 1.05]]), horn, [s * 0.36, 0.4, 0.4], [56, 0, -s * 14]); eye(head, s * 0.46, 0.16, 0.72, 0.15); head.add(ball(0.055), C.ink, [s * 0.13, -0.08, 1.34]); }
  head.add(lathe([[0, 0], [0.13, 0], [0, 0.52]]), horn, [0, 0.12, 1.02], [46, 0, 0]);
  trike.join(head, [0, 1.45, 1.1], [4, 0, 0]);
  L.add(trike, [TX, TZ], { turn: 1.25, lean: 0 });
  const out = L.shapes();
  coarse(was);
  return out;
}
