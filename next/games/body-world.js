/* Where the doll stands: a sunny garden on a little round world, a rug, a low bench in front with what he can give it, a windmill and a candle beside its head for it to blow at,
   and further along a slate where the six bones are a puzzle. gardenShapes() and bonesShapes() are pure (made beside the page, forge.js). */
import { Part, ball, box, can, coarse, lathe, plate, rect, ring, star, tube } from "../engine/shape.js";
import { C, like } from "../engine/colors.js";
import { Scenery } from "../engine/scenery.js";
import { bush, chance, fence, flower, stone, tree, tuft } from "../engine/nature.js";
import { house } from "../engine/town.js";
import { hill, mountain } from "../engine/heights.js";
import { longBone } from "./body-inside.js";

const WOOD = C.wood, POST = C.paleposts, SLATE = like(C.teal, "#1f5560"), GHOST = like(C.teal, "#3f8089"), BONE = like(like(C.cream, "#f7ecd2"), { g: 0.12 });
export const ROUND = { at: [0, 0], flat: 11, r: 40 };
export const BENCH = { y: -0.6, z: 1.65 };
/** What stands on the bench, from left to right. */
export const ON_BENCH = { apple: -1.62, carrot: -0.54, water: 0.54, bone: 1.62 };
/* A phone on its side: the doll stands to the left, and what belongs to the moment large to its right: food on a shelf of two boards, the bones in two columns beside their skeleton. */
export const ON_SHELF = { apple: [3.1, 2.65], carrot: [5.1, 2.65], water: [3.1, 0.55], bone: [5.1, 0.55] }, SHELF_Z = 0.9;
export const LYING = { skull: [3.05, 4.1], ribs: [4.6, 4.05], arm: [3.05, 2.35], leg: [4.6, 2.35], hips: [3.05, 0.6], foot: [4.6, 0.35] };
export const POTTY = [1.55, 0, 0.75], MILL = [-1.48, 4.35, -0.25], CANDLE = [1.52, 3.95, -0.25], SLATE_AT = [7.6, 0, -0.3];
/** Where each bone belongs on the slate, and where it lies at first: from the slate's foot. */
export const BONES = {
  skull: { on: [0, 4.15], lies: [-1.55, 0.95], wide: 0.6 }, ribs: { on: [0, 2.98], lies: [1.62, 1.1], wide: 0.6 }, hips: { on: [0, 1.95], lies: [-1.55, 2.3], wide: 0.6 },
  arm: { on: [0.98, 2.72], lies: [-1.6, 3.8], wide: 0.6 }, leg: { on: [0.36, 1.05], lies: [1.65, 3.35], wide: 0.6 }, foot: { on: [0.52, 0.22], lies: [-1.45, 0.02], wide: 0.55 },
};

/* The six, each round its own middle, facing him. */
const PIECE = {
  skull: (p, c) => {
    p.add(ball(0.42, 30), c, [0, 0.08, 0], [0, 0, 0], [1, 0.96, 0.8]).add(box(0.44, 0.24, 0.34, 0.11), c, [0, -0.29, 0.04]);
    if (c === GHOST) return;
    for (const s of [-1, 1]) p.add(ball(0.11, 18), C.ink, [s * 0.16, 0.04, 0.29], [0, 0, 0], [1, 1.1, 0.45]);
    p.add(ball(0.05, 12), C.ink, [0, -0.13, 0.33], [0, 0, 0], [0.9, 1.2, 0.5]);
    for (let i = -2; i <= 2; i++) p.add(box(0.055, 0.1, 0.05, 0.02), C.white, [i * 0.065, -0.27, 0.21]);
  },
  ribs: (p, c) => {
    for (let i = 0; i < 7; i++) p.add(can(0.085, 0.1, 0.035, 14), c, [0, 0.47 - i * 0.155, -0.08]);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const y = 0.42 - i * 0.17, w = [0.45, 0.58, 0.64, 0.62, 0.52][i]; p.add(tube([[s * 0.07, y, -0.08], [s * w * 0.75, y + 0.03, -0.02], [s * w, y - 0.1, 0.06], [s * w * 0.5, y - 0.19, 0.11], [s * 0.07, y - 0.13, 0.12]], 0.04, 0.032, { sides: 8, smooth: 5 }), c); }
    p.add(box(0.11, 0.56, 0.07, 0.03), c, [0, 0.11, 0.12]);
  },
  hips: (p, c) => {
    for (const s of [-1, 1]) {
      const wing = [[0.06, -0.14, 0.05], [0.28, -0.3, 0.09], [0.62, 0.04, 0.12], [0.6, 0.3, 0.14], [0.34, 0.34, 0.12], [0.06, 0.14, 0.08]].map(([a, b, r]) => [a * s, b, r]);
      p.add(plate(s > 0 ? wing : wing.reverse(), 0.12, 0.05, { steps: 2 }), c).add(ball(0.11, 16), c, [s * 0.33, -0.23, 0.02]);
    }
    p.add(box(0.2, 0.36, 0.14, 0.06), c, [0, 0.03, 0.02]);
  },
  arm: (p, c) => {
    longBone(p, [-0.22, 0.75, 0], [0.05, 0.02, 0], 0.085, c); longBone(p, [0.1, 0.0, 0], [0.22, -0.52, 0], 0.052, c); longBone(p, [-0.03, -0.02, 0], [0.1, -0.53, 0], 0.048, c);
    for (let i = 0; i < 4; i++) longBone(p, [0.15 + i * 0.045, -0.6, 0], [0.08 + i * 0.085, -0.86, 0.02], 0.024, c);
    p.add(ball(0.085, 14), c, [0.17, -0.57, 0], [0, 0, 0], [1.3, 0.8, 0.8]);
  },
  leg: (p, c) => {
    longBone(p, [-0.1, 0.82, 0], [0.04, 0.0, 0], 0.11, c); p.add(ball(0.1, 16), c, [0.04, 0, 0.11], [0, 0, 0], [1, 1.1, 0.7]);
    longBone(p, [0.03, -0.04, 0], [0.09, -0.72, 0], 0.08, c); longBone(p, [0.18, -0.12, -0.03], [0.2, -0.7, -0.03], 0.042, c);
  },
  foot: (p, c) => {
    p.add(ball(0.15, 18), c, [-0.14, 0.05, 0], [0, 0, 0], [1.2, 0.9, 0.9]);
    for (let i = 0; i < 5; i++) longBone(p, [-0.02, 0.1 - i * 0.055, 0.02], [0.34 - i * 0.02, 0.05 - i * 0.075, 0.04], 0.028, c);
  },
};
const piece = (name, paint) => { const p = new Part(); PIECE[name](p, paint); return p; };
export function bonesShapes() {
  return Object.fromEntries(Object.keys(BONES).map((k) => [k, new Part().thing({ name: "Bone", how: "press" }, (p) => PIECE[k](p, BONE)).build([0, 0, 0], 0.5)]));
}

export function gardenShapes() {
  const land = new Scenery(null, { flat: ROUND.flat, round: ROUND.r, middle: ROUND.at, hills: (x, z) => (z > 0.95 ? -1 : 0) }), r = chance(31);
  const tint = (x, z) => 1 + 0.1 * Math.sin(x * 0.55 + z * 0.3) * Math.sin(x * 0.21 - z * 0.62);
  land.ground({ x: [-34, 34], z: [-28, 0.9], cell: 1.05, paint: C.grass, tint }).ground({ x: [-24, 24], z: [1.0, 14], cell: 1, paint: C.grass, tint });
  land.path([[-28, -5], [-12, -4.2], [-3, -5], [6, -4.3], [15, -5], [28, -4.4]], 1.6, { paint: C.sand, y: 0.03 });
  // The edge the garden stands on: rounded stones.
  const wall = new Part(), tones = [like(C.stone, "#e6cda2"), like(C.stone, "#d2b386"), like(C.stone, "#efdcb8")];
  for (let i = 0; i < 29; i++) { const x = -15.6 + i * 1.08; wall.add(box(1.05, 0.47, 0.26, 0.11), tones[i % 3], [x, -0.27, 0.93]).add(box(1.05, 0.47, 0.26, 0.11), tones[(i + 1) % 3], [x + 0.54, -0.74, 0.96]); }
  wall.add(box(32, 0.11, 0.3, 0.05), C.leaf2, [0, -0.02, 0.88]);
  land.add(wall, [0, 0], { lean: 0, name: "Rock", how: "press" });
  // A round rug under its feet, and the low bench in front.
  const rug = new Part();
  [[1.45, C.orange], [1.18, C.cream], [0.9, C.teal], [0.55, C.cream]].forEach(([rad, paint], i) => rug.add(lathe([[0, 0], [rad, 0, 0.012], [rad - 0.02, 0.03, 0.012], [0, 0.03]], 40), paint, [0, i * 0.011, 0], [0, 0, 0], [1, 1, 0.58]));
  land.add(rug, [0, 0.1], { lean: 0, name: "Rug", how: "press" });
  // The two stands beside its head.
  for (const [x, y, z] of [MILL, CANDLE]) {
    const s = new Part().add(can(0.055, y - 0.1, 0.02, 12), POST, [0, (y - 0.1) / 2, 0]).add(lathe([[0, 0], [0.3, 0, 0.04], [0.14, 0.14, 0.05], [0, 0.16]], 20), WOOD);
    if (y === CANDLE[1]) s.add(lathe([[0, 0], [0.28, 0.02, 0.03], [0.31, 0.11, 0.03], [0.25, 0.09, 0.02], [0, 0.08]], 24), C.brass, [0, y - 0.14, 0]).add(can(0.11, 0.46, 0.04, 20), C.cream, [0, y + 0.19, 0]).add(tube([[0, y + 0.4, 0], [0.01, y + 0.5, 0]], 0.014, 0.012, { sides: 6, smooth: 1 }), C.ink);
    land.add(s, [x, z], { lean: 0, name: y === CANDLE[1] ? "Lamp" : "Windmill", how: "press" });
  }
  surroundings(land, r);
  return { ...land.shapes({ shade: 0.35, thin: 0.006 }), slate: slateShape(), bench: benchShape(), shelf: shelfShape() }; // Thinned also where no other worker makes it.
}
/* The bench in front, and lying down the shelf instead: shapes of their own, so that one can stand for the other. */
function benchShape() {
  const p = new Part("Bench").add(box(4.6, 0.13, 0.72, 0.055), WOOD, [0, BENCH.y - 0.065, BENCH.z]);
  for (const x of [-2, 0, 2]) p.add(box(0.2, 0.34, 0.5, 0.07), POST, [x, BENCH.y - 0.28, BENCH.z]);
  return p.build([0, 0, 0], 0.4);
}
function shelfShape() {
  const p = new Part("Bench");
  for (const y of [0.55, 2.65]) p.add(box(4.2, 0.13, 0.72, 0.055), WOOD, [4.1, y - 0.065, SHELF_Z]);
  for (const x of [2.15, 6.05]) p.add(box(0.14, 2.95, 0.14, 0.05), POST, [x, 1.3, SHELF_Z - 0.28]);
  return p.build([0, 0, 0], 0.4);
}
/** The slate of bones: a shape of a child, faint, for the six to lie on. A shape of its own, so that it is not drawn while he does not look that way. */
function slateShape() {
  const slate = new Part();
  slate.add(plate(rect(4.3, 4.9, 0.4), 0.16, 0.06), SLATE, [0, 2.4, -0.2]).add(plate(rect(4.55, 5.15, 0.5), 0.1, 0.045), WOOD, [0, 2.4, -0.29]);
  for (const x of [-1.6, 1.6]) slate.add(can(0.09, 0.7, 0.03, 12), POST, [x, -0.1, -0.25]);
  coarse(0.55);
  for (const [name, b] of Object.entries(BONES)) {
    slate.join(piece(name, GHOST), [b.on[0], b.on[1], -0.1], [0, 0, 0], [1.02, 1.02, 0.1]);
    if (name === "arm" || name === "leg" || name === "foot") slate.join(piece(name, GHOST), [-b.on[0], b.on[1], -0.1], [0, 0, 0], [-1.02, 1.02, 0.1]);
  }
  coarse(1);
  return slate.build([0, 0, 0], 0.4);
}
function surroundings(land, r) {
  // The garden round about, quiet behind the doll.
  for (const x of [-7.6, -5.8, -4, 4.2, 6]) land.add(fence({ seed: Math.round(x + 20) }), [x, -3.4], { size: 0.9 });
  [[-6.2, -2.6, 1.15, "apple"], [5, -7.5, 1.2, "apple"], [11.6, -1.8, 1.1, "round"], [-13, -6, 1.2, "pine"], [8, -9, 1.1, "pine"], [-3.8, -11, 1.1, "pine"]].forEach(([x, z, k, kind], i) => land.add(tree({ kind, seed: i + 3, far: z < -5 }), [x, z], { size: k }));
  for (const [x, z, k] of [[-3, -2.6, 0.95], [3.1, -2.9, 0.85]]) land.add(bush({ seed: Math.round(x + 30) }), [x, z], { size: k });
  [[-7, -13.5, 1], [6.5, -13, 4], [13, -12, 2]].forEach(([x, z, seed]) => land.add(house({ seed, far: true }), [x, z], { size: 0.8, lean: 0 }));
  for (const [x, z, rad, high, woods] of [[-14, -18, 6.5, 3, 5], [-2, -22, 8, 3.4, 6], [10, -19, 6.5, 3.2, 5], [21, -15, 6, 2.6, 4]]) land.add(hill({ seed: Math.round(x + 40), r: rad, high, woods, far: true }), [x, z], { lean: 0 });
  for (const [x, z, rad, high] of [[-18, -26, 8, 7], [14, -27, 9, 8]]) land.add(mountain({ seed: Math.round(x + 50), r: rad, high, snow: false, far: true }), [x, z], { lean: 0 });
  for (const [seed, color, n, z0, z1, wide] of [[1, "red", 8, 1.15, 1.25, 11], [2, "yellow", 6, 3.4, 6.5, 8], [3, "pink", 6, -2.4, -1.6, 9]]) for (let i = 0; i < n; i++) { const x = -wide + ((i + r() * 0.8) / n) * 2 * wide; if (z0 < 0 || Math.abs(x) > 3.2 || z0 > 3) land.add(flower({ seed, color }), [x, z0 + r() * (z1 - z0)], { size: 0.8 }); }
  for (let i = 0; i < 24; i++) { const x = -15 + r() * 30, front = i % 3; land.add(tuft({ seed: i % 4 }), [x, front ? 3.4 + r() * 6 : -3 + r() * 2.4], { size: 0.7 + r() * 0.5, turn: r() * 6, lean: 0 }); }
  for (const [x, z, k] of [[-5.6, 3.9, 0.45], [4.9, 3.6, 0.5], [2.6, 5.3, 0.35]]) land.add(stone({ seed: Math.round(x + 9) }), [x, z], { size: k });
}

/* ---------- what he can take and give ---------- */
/** Each stands on its own foot. */
export const carrot = () => new Part("Carrot")
  .add(lathe([[0, 0], [0.07, 0.04, 0.05], [0.16, 0.45, 0.1], [0.19, 0.64, 0.08], [0, 0.69]], 20), C.orange, [0.3, 0.2, 0], [0, 0, 66])
  .add(tube([[-0.31, 0.47, 0], [-0.42, 0.62, 0.02], [-0.45, 0.72, 0.03]], 0.05, 0.02, { sides: 8 }), C.leaf).add(tube([[-0.31, 0.47, 0], [-0.47, 0.54, -0.02], [-0.58, 0.55, -0.03]], 0.045, 0.02, { sides: 8 }), C.leaf2);
export const toyBone = () => { const p = new Part("Bone"); p.add(tube([[-0.24, 0.17, 0], [0.24, 0.3, 0]], 0.085, 0.085, { sides: 12, smooth: 1 }), BONE); for (const s of [-1, 1]) for (const k of [-1, 1]) p.add(ball(0.125, 16), BONE, [s * 0.27, 0.235 + s * 0.075 + k * 0.095, 0]); return p; };
export const potty = () => new Part("Tub")
  .add(lathe([[0, 0.02], [0.3, 0.02, 0.05], [0.42, 0.42, 0.1], [0.34, 0.42, 0.03], [0.26, 0.14, 0.08], [0, 0.11]], 30), C.mint).add(ring(0.47, 0.33, 0.09, 0.042, 34), like(C.mint, "#bff0dc"), [0, 0.44, 0])
  .add(tube([[0.38, 0.33, 0], [0.62, 0.36, 0], [0.56, 0.16, 0], [0.33, 0.12, 0]], 0.055, 0.055, { sides: 10, smooth: 6 }), C.mint);
/** A glass of water, on its foot. */
export const water = () => new Part("Water")
  .add(lathe([[0, 0], [0.22, 0, 0.03], [0.27, 0.55, 0.02], [0.245, 0.55, 0.012], [0.2, 0.06, 0.03], [0, 0.06]], 26), like(C.white, "#d8f4ff"))
  .add(lathe([[0, 0], [0.205, 0, 0.02], [0.245, 0.42, 0.015], [0, 0.42]], 26), like(like(C.blue, "#3fa9f0"), { g: 0.12 }), [0, 0.065, 0], [0, 0, 0], [1.02, 1, 1.02])
  .add(tube([[0.05, 0.1, 0.1], [0.2, 0.72, 0.1], [0.32, 0.8, 0.1]], 0.028, 0.028, { sides: 8, smooth: 3 }), C.red);
/** The wheel of the little windmill, round its hub. */
export const rotor = () => {
  const p = new Part("Windmill"), sail = [[0.05, 0.02, 0.02], [0.52, 0.05, 0.05], [0.46, 0.34, 0.14], [0.14, 0.12, 0.05]];
  [C.red, C.yellow, C.blue, C.leaf].forEach((paint, i) => p.add(plate(sail, 0.05, 0.018, { steps: 2 }), paint, [0, 0, 0.02], [0, 0, i * 90]));
  return p.add(ball(0.09, 16), C.cream, [0, 0, 0.06]);
};
export const flame = () => new Part("Lamp").add(lathe([[0, 0], [0.085, 0.07, 0.07], [0.055, 0.2, 0.08], [0, 0.33]], 16), like(like(C.lamp, "#ffb52e"), { g: 1 })).add(lathe([[0, 0.02], [0.045, 0.07, 0.04], [0, 0.18]], 12), like(like(C.lamp, "#fff0a8"), { g: 1 }), [0, 0, 0.05]);
/** The little flag he sets where he thinks it will be. */
export const flag = () => new Part("Flag").add(can(0.025, 0.7, 0.01, 10), C.cream, [0, 0.35, 0]).add(plate([[0, 0, 0.02], [0.44, 0.15, 0.05], [0, 0.32, 0.02]], 0.05, 0.018), C.yellow, [0.02, 0.4, 0]).add(plate(star(0.085, 0.045, 0.012), 0.05, 0.018), C.orange, [0.15, 0.56, 0.02]).add(ball(0.06, 12), C.orange, [0, 0, 0]);
/** One bright bead of what runs through it. */
export const bead = () => new Part().add(ball(1, 8), like(C.white, { g: 0.55 }));
