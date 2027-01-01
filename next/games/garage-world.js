/* The garage's place: a round play rug with a road on it, a soft wall of tyres, ramps, a pond and a sand pit, the garage house at the back, and hills all round.
   What moves or can be knocked about is a shape of its own. Where things stand is written down in garage-rules.js. */
import { Scenery } from "../engine/scenery.js";
import { Group } from "../engine/three.js";
import { assemble } from "../engine/rig.js";
import { far } from "../engine/far.js";
import { ROBOTS } from "../robots/all.js";
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, cog, lathe, plate, rect, ring, star } from "../engine/shape.js";
import { cloud } from "../engine/life.js";
import { chance, flower, stone, tree, tuft } from "../engine/nature.js";
import { hill, mountain } from "../engine/heights.js";
import { house, windmill } from "../engine/town.js";
import { CARS, HALF, BALL, POND, RAMP, RAMPS, SAND, FIELD } from "./garage-rules.js";

const PI = Math.PI, RUG = 21.4;
export const WORLD = import.meta.url;
/** The garage house: where it stands, how wide and high its door is. */
export const HOUSE = { at: [0, -19.4], wide: 6.2, high: 4.6, front: 1.75 };

function garage() {
  const p = new Part("Garage"), wall = C.plaster, W = HOUSE.wide / 2;
  p.add(box(10.4, 5.6, 0.5, 0.2, 1), wall, [0, 2.8, -1.7]);
  p.add(plate(rect(HOUSE.wide, HOUSE.high, 0.2), 0.1, 0.03, { back: false }), C.hole, [0, HOUSE.high / 2, -1.42]);
  for (const s of [-1, 1]) {
    p.add(box(2.1, 5.6, 3.4, 0.4, 2), wall, [s * (W + 1.05), 2.8, 0]);
    p.add(box(2.4, 0.6, 3.7, 0.22, 1), C.stone, [s * (W + 1.05), 0.3, 0]);
    p.add(ball(0.34, 10), C.warm, [s * (W + 0.55), 3.9, 1.95]).add(can(0.2, 0.3, 0.035, 8), C.navy, [s * (W + 0.55), 4.3, 1.9]);
    p.add(ring(0.62, 0.34, 0.42, 0.035, 14), C.rubber, [s * (W + 1.3), 1.2, 1.9], [90, 0, 0]).add(can(0.34, 0.2, 0.035, 12), C.brass, [s * (W + 1.3), 1.2, 1.9], [90, 0, 0]);
  }
  p.add(box(10.4, 1.3, 3.7, 0.4, 2), wall, [0, HOUSE.high + 0.65, 0]);
  p.add(plate([[-5.9, 0, 0.3], [5.9, 0, 0.3], [0, 2.5, 0.9]], 4.3, 0.3), C.red, [0, 5.9, 0]);
  p.add(can(1.05, 0.2, 0.035, 20), C.cream, [0, 6.85, 2.2], [90, 0, 0]);
  p.add(cog(0.74, 8, 0.22, 0.2, 0.05), C.teal, [0, 6.85, 2.34]);
  for (let i = 0; i < 9; i++) p.add(plate([[-0.34, 0, 0.05], [0.34, 0, 0.05], [0, -0.66, 0.05]], 0.07, 0.025), { ...[C.red, C.yellow, C.teal, C.blue][i % 4], sway: 0.35 }, [(i - 4) * 0.78, HOUSE.high - 0.04, 1.93]);
  return p;
}

function ramp() {
  const p = new Part("Road"), L = RAMP.long / 2, a = (Math.atan2(RAMP.high, RAMP.long) * 180) / PI;
  // It rises toward +x.
  p.add(plate([[-L, 0, 0.04], [L, 0, 0.14], [L, RAMP.high, 0.16]], RAMP.half * 2, 0.14), C.yellow);
  for (let i = 0; i < 3; i++) {
    const x = -1.3 + i * 1.25, y = (RAMP.high * (x + L)) / RAMP.long + 0.02;
    for (const s of [-1, 1]) p.add(box(0.34, 0.06, 1.5, 0.03), C.red, [x + 0.22, y, s * 0.55], [0, s * 34, a]);
  }
  for (const s of [-1, 1]) p.add(box(Math.hypot(RAMP.long, RAMP.high), 0.16, 0.24, 0.07), C.navy, [0, RAMP.high / 2 + 0.05, s * (RAMP.half - 0.14)], [0, 0, a]);
  return p;
}

/** A robot's parts with what nobody can see left out: two robots on the field must cost no more than one elsewhere. Runs in the other worker. */
export async function thin(id) {
  const spec = (await ROBOTS[id]()).default, made = new Map(), out = {};
  for (const [name, o] of Object.entries(assemble(spec, {}, new Group()))) if (o.body) { const g = o.body.geometry; out[name] = made.get(g) || made.set(g, far([[g]], 0.006)).get(g); }
  return out;
}

/** The land: everything that stands still. Runs in the other worker. */
export function land() {
  const r = chance(31), high = (x, z) => { const d = Math.hypot(x, z + 2), t = Math.min(1, Math.max(0, (d - 26) / 9)); return t * t * (3 - 2 * t) * (2.2 + 1.3 * Math.sin(x * 0.17 + 1) * Math.cos(z * 0.21)); };
  const land = new Scenery(null, { flat: 23, round: 50, middle: [0, -2], hills: high });
  const at = (a, d) => [Math.sin(a) * d, Math.cos(a) * d];
  land.ground({ x: [-46, 46], z: [-52, 30], cell: 2.3, paint: C.grass, tint: (x, _, z) => 1 + 0.08 * Math.sin(x * 0.31 + z * 0.2) + 0.05 * Math.sin(x * 0.9) * Math.sin(z * 0.8) });
  // The rug, in rounds of cloth, and the roll at its edge.
  const rug = (rr, y, hex, name) => land.add(new Part("Rug").add(lathe([[0, -0.02], [rr, -0.02], [rr, y, 0.02], [0, y]], 48), like(C.linen, hex)), [0, 0], { turn: 0, lean: 0, name });
  rug(RUG, 0.035, "#e9b873"); rug(17.9, 0.05, "#8fc77a"); rug(12.7, 0.065, "#f3d9a0"); rug(3.4, 0.08, "#e99a62");
  land.add(new Part("Rug").add(ring(RUG + 0.35, RUG - 0.25, 0.36, 0.035, 56), C.felt), [0, 0], { turn: 0, lean: 0 });
  // The road goes round.
  const round = [...Array(24)].map((_, i) => at((i / 24) * PI * 2, 15.3));
  land.path(round, 3.4, { paint: C.road, kerb: C.cream, y: 0.09, sides: 3, closed: true });
  for (let i = 0; i < 30; i++) { const a = (i / 30) * PI * 2; land.path([at(a, 15.3), at(a + 0.08, 15.3)], 0.24, { paint: C.cream, y: 0.11, sides: 1 }); }
  // Where the old cars are parked.
  for (const [x, z, yaw] of CARS) for (const s of [-1, 1]) {
    const c = Math.cos(yaw) * s * 1.45, d = -Math.sin(yaw) * s * 1.45, u = Math.sin(yaw) * 2, v = Math.cos(yaw) * 2;
    land.path([[x + c - u, z + d - v], [x + c + u, z + d + v]], 0.16, { paint: C.cream, y: 0.1, sides: 1 });
  }
  // The pond in its rim of round stones, and the sand pit in its wooden frame.
  land.add(new Part("Water").add(lathe([[0, -0.02], [POND[2], -0.02], [POND[2], 0.12, 0.03], [0, 0.12]], 32), C.shallow).add(lathe([[0, 0.1], [POND[2] * 0.62, 0.1], [POND[2] * 0.62, 0.135, 0.02], [0, 0.135]], 24), C.water), [POND[0], POND[1]], { turn: 0, lean: 0 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; land.add(stone({ seed: i % 3, size: 0.62, moss: false }), [POND[0] + Math.sin(a) * (POND[2] + 0.12), POND[1] + Math.cos(a) * (POND[2] + 0.12)], { turn: i * 1.9, size: 0.85 + ((i * 7) % 5) * 0.08, lean: 0 }); }
  land.add(new Part("Sand").add(lathe([[0, -0.02], [SAND[2], -0.02], [SAND[2], 0.14, 0.035], [0, 0.16]], 24), C.sand).add(ring(SAND[2] + 0.3, SAND[2] - 0.05, 0.4, 0.14, 8), C.plank, [0, 0.1, 0]).add(lathe([[0, 0], [0.75, 0], [0.5, 0.45, 0.2], [0, 0.72]], 12), C.sand, [0.9, 0.1, 0.8]).add(lathe([[0, 0], [0.42, 0], [0.55, 0.62, 0.08], [0.45, 0.66, 0.02], [0, 0.6]], 12), C.red, [-1.1, 0.14, -0.7]), [SAND[0], SAND[1]], { turn: 0, lean: 0 });
  // Ramps.
  for (const [x, z, yaw] of RAMPS) land.add(ramp(), [x, z], { turn: yaw - PI / 2, lean: 0 });
  // The soft wall: tyres all round, red and cream, open where the garage stands.
  const tyre = (paint) => new Part("Tyre").add(ring(1.16, 0.56, 0.72, 0.035, 8), paint, [0, 0.33, 0]);
  const wall = [...Array(34)].map((_, i) => (i / 34) * PI * 2).filter((a) => !(Math.cos(a) < 0 && Math.abs(Math.sin(a)) < 0.27));
  for (const k of [0, 1]) { const mine = wall.filter((_, i) => i % 2 === k); land.many(tyre([C.red, C.cream][k]), mine.length, (i) => [...at(mine[i], FIELD + 2), 1, 0], { cast: false }); }
  // The garage house at the back.
  land.add(garage(), HOUSE.at, { turn: 0, lean: 0 });
  // Round about: trees, bushes, houses, a windmill, hills and far mountains. Nothing tall stands near him in front.
  for (const [a, d, k] of [[2.2, 37, 1], [2.75, 40, 2], [3.6, 39, 3], [4.15, 37, 4], [4.85, 36, 5]]) land.add(hill({ seed: k, r: 7.5, high: 3.4 + (k % 3), woods: 5, far: true, stripes: k % 3 === 0 }), at(a, d), { name: "Hill", lean: 0 });
  for (const [a, k] of [[2.55, 1], [3.14, 2], [3.75, 3]]) land.add(mountain({ seed: k, r: 9, high: 10 + k, far: true }), [Math.sin(a) * 52, Math.cos(a) * 46], { name: "Mountain", lean: 0, y: -1 });
  for (let i = 0; i < 11; i++) {
    const a = 1.25 + (i / 10) * 3.8 + r.in(-0.05, 0.05), d = 25.5 + r.in(0, 6) + (Math.abs(a - PI) < 0.3 ? 4 : 0);
    land.add(tree({ kind: ["round", "fir", "apple", "tall", "blossom", "birch"][i % 6], seed: i, far: true }), at(a, d), { name: "Tree", turn: r() * 6.3, size: r.in(0.95, 1.35) });
  }
  for (const [a, d, k] of [[2.62, 27.5, 1], [3.66, 28, 4], [4.5, 27, 2]]) land.add(house({ seed: k, far: true }), at(a, d), { turn: a + PI, name: "House", size: 1.25, lean: 0 });
  const mill = windmill({ far: true }), MILL = at(1.95, 27);
  land.add(mill.still, MILL, { turn: 1.95 + PI, name: "Windmill", lean: 0, size: 1.3 });
  land.many(tuft({ seed: 1 }), 34, (i) => [...at(i * 2.39996, 22.9 + ((i * 0.618) % 1) * 4.5), 1 + ((i * 3) % 4) * 0.12, i], { cast: false });
  land.many(flower({ seed: 2, kind: "daisy" }), 11, (i) => [...at(i * 1.93 + 0.3, 23 + ((i * 0.381) % 1) * 2.6), 1.3, i], { cast: false });

  const shapes = land.shapes({ shade: 0.4 }), one = (p, shade = 0.5, from) => p.build(from || [0, 0, 0], shade);
  const door = new Part("Door"), n = 6, step = HOUSE.high / n;
  for (let i = 0; i < n; i++) door.add(box(HOUSE.wide + 0.1, step - 0.03, 0.22, 0.09, 1), i % 2 ? C.teal : C.deepteal, [0, -step * (i + 0.5), 0]);
  door.add(box(1.1, 0.2, 0.18, 0.08), C.brass, [0, -HOUSE.high + 0.45, 0.16]);
  shapes.door = one(door, 0.2);
  shapes.sails = one(mill.sails, 0.2);
  const s = 1.3, hub = mill.at, turn = 1.95 + PI;
  shapes.hub = { at: [MILL[0] + Math.sin(turn) * hub[2] * s, high(...MILL) + hub[1] * s, MILL[1] + Math.cos(turn) * hub[2] * s], turn, size: s };
  shapes.block = one(new Part("Brick").add(box(HALF * 1.96, HALF * 1.96, HALF * 1.96, 0.24, 1), C.tint).add(can(0.36, 0.14, 0.035, 10), C.tint, [0, HALF * 0.98, 0]));
  const body = new Part("Car"), trim = new Part("Car");
  body.add(box(1.95, 0.72, 3.45, 0.34, 2), C.tint, [0, 0.8, 0]).add(box(1.68, 0.8, 1.7, 0.38, 2), C.tint, [0, 1.36, -0.25]);
  trim.add(box(1.73, 0.38, 1.75, 0.18, 1), C.glass, [0, 1.46, -0.25]);
  for (const sx of [-1, 1]) {
    for (const z of [-1.1, 1.15]) trim.add(can(0.46, 0.36, 0.035, 14), C.rubber, [sx * 0.92, 0.46, z], [0, 0, 90]).add(can(0.2, 0.4, 0.03, 8), C.steel, [sx * 0.93, 0.46, z], [0, 0, 90]);
    trim.add(can(0.19, 0.14, 0.035, 10), C.lamp, [sx * 0.55, 0.9, 1.7], [90, 0, 0]).add(can(0.13, 0.12, 0.035, 8), C.stop, [sx * 0.62, 0.9, -1.71], [90, 0, 0]);
  }
  for (const z of [-1.76, 1.76]) trim.add(box(1.8, 0.22, 0.2, 0.09, 1), C.steel, [0, 0.6, z]);
  shapes.car = one(body); shapes.trim = one(trim);
  shapes.ball = one(new Part("Ball").add(ball(BALL, 18), C.white).add(ring(BALL + 0.012, BALL * 0.8, 0.62, 0.02, 14), C.red).add(can(0.44, BALL * 2 + 0.05, 0.03, 12), C.yellow));
  shapes.star = one(new Part("Star").add(plate(star(0.95, 0.5, 0.17), 0.46, 0.18, { steps: 2, rim: 1 }), C.gold), 0.3);
  shapes.cloud = one(cloud({ seed: 3, wide: 3.6 }), 0.3);
  shapes.mark = one(new Part().add(ring(2.5, 2.2, 0.06, 0.025, 48), like(C.gold, { g: 0.7 })), 0);
  return shapes;
}
