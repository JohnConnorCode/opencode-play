/* Stands there: a stone quay with cargo, bollards and gulls; the open sea; across it a harbour town with a pier, boats and a great crane, a green headland, hills, snow mountains; a lighthouse on its rock. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, plate, ring, sheet, tube } from "../engine/shape.js";
import { flower, stone, tree } from "../engine/nature.js";
import { hill, mountain } from "../engine/heights.js";
import { barrel, boat, crate, house, lighthouse, rope, tower } from "../engine/town.js";
import { clamp, mix } from "../engine/move.js";
import { QUAY } from "./ship-rules.js";

/** The quay's front edge. */
export const EDGE = 2.05;
const Z = [90, 0, 0], WARM = like(C.stone, "#e2c79c"), WARM2 = like(C.stone, "#d0b083"), WALL = like(C.stone, "#b59a76"), ROPE = like(C.sand, "#d0a15c");

/** A gull, standing or flying, beak toward +x. Its wings are apart (wing()). */
export function gull(p = new Part("Seagull"), at = [0, 0, 0], size = 1) {
  const q = new Part("Seagull");
  q.add(ball(0.13), C.white, [0, 0, 0], [0, 0, 0], [1.6, 0.9, 0.9]).add(ball(0.085), C.white, [0.19, 0.08, 0]).add(lathe([[0.028, 0], [0, 0.12]]), C.orange, [0.26, 0.07, 0], [0, 0, -90]).add(plate([[-0.14, -0.07, 0.02], [0.06, 0, 0.01], [-0.14, 0.07, 0.02]], 0.02, 0.006, { steps: 1, rim: 1 }), C.steel, [-0.22, 0.02, 0], Z);
  for (const s of [-1, 1]) q.add(ball(0.019), C.ink, [0.23, 0.11, s * 0.07], [0, 0, 0], 1, true).add(can(0.012, 0.09, 0), C.orange, [0.02, -0.13, s * 0.04]);
  return p.join(q, at, [0, 0, 0], size);
}
export const wing = () => new Part("Seagull").add(plate([[-0.1, 0, 0.02], [0.1, 0, 0.02], [0.02, 0.46, 0.06], [-0.08, 0.42, 0.04]], 0.028, 0.01, { steps: 2, rim: 1 }), C.white, [0, 0, 0], Z).add(plate([[-0.07, 0.34, 0.02], [0.02, 0.34, 0.02], [0.01, 0.47, 0.03], [-0.07, 0.44, 0.03]], 0.034, 0.008, { steps: 1, rim: 1 }), C.iron, [0, 0.002, 0], Z);
export function bollard(p, x, y, z) {
  p.thing({ name: "Rope" }, () => {
    p.add(can(0.21, 0.07, 0.02), C.iron, [x, y + 0.035, z]).add(lathe([[0, 0], [0.13, 0, 0.02], [0.1, 0.22, 0.04], [0.17, 0.3, 0.05], [0.14, 0.38, 0.05], [0, 0.4]]), C.orange, [x, y + 0.04, z]).add(ring(0.16, 0.1, 0.11, 0.045), ROPE, [x, y + 0.15, z]);
    for (const a of [-1, 1]) p.add(ball(0.025), C.steel, [x + a * 0.15, y + 0.08, z + 0.1]);
  });
}

/* Under his feet: flagstones, the coping with its yellow line, the wall with fenders and a ladder; and what a harbour leaves lying at its sides. */
function quay() {
  const p = new Part(), Y = QUAY;
  p.thing({ name: "Road" }, () => {
    p.add(box(40, 1.4, 10, 0, 0), WALL, [0, Y - 0.72, EDGE + 5.12]);
    for (let j = 0, z = EDGE + 0.56; z < 11; j++, z += 1.04) for (let x = -13 + (j % 2) * 0.8; x < 13; x += 1.62) p.add(box(1.57, 0.08, 0.99, 0.025), (j * 3 + Math.round(x * 2)) % 5 ? WARM : WARM2, [x, Y - 0.045 + ((j * 7 + Math.round(x * 5)) % 3) * 0.003, z + 0.02]);
    for (let x = -13; x < 13; x += 1.21) p.add(box(1.17, 0.22, 0.4, 0.025), C.cream, [x, Y - 0.085, EDGE + 0.17]).add(box(1.17, 0.5, 0.1, 0.025), WARM2, [x, Y - 0.48, EDGE]);
    p.add(box(26, 0.02, 0.1, 0, 0), C.yellow, [0, Y + 0.028, EDGE + 0.33]);
    for (let x = -9.6; x <= 9.6; x += 2.74) p.add(ring(0.27, 0.12, 0.15, 0.04), C.rubber, [x, Y - 0.34, EDGE - 0.07], Z).add(box(0.05, 0.2, 0.05, 0, 0), C.iron, [x, Y - 0.1, EDGE - 0.05]);
  });
  p.thing({ name: "Ladder" }, () => {
    for (const s of [-1, 1]) p.add(can(0.03, 0.9, 0.008), C.iron, [-5 + s * 0.17, Y - 0.2, EDGE - 0.12]).add(ball(0.04), C.yellow, [-5 + s * 0.17, Y + 0.26, EDGE - 0.12]);
    for (let y = -0.5; y < 0.2; y += 0.2) p.add(can(0.022, 0.34, 0), C.iron, [-5, Y + y + 0.1, EDGE - 0.12], [0, 0, 90]);
  });
  for (const x of [-6.3, 6.5, 10.4]) bollard(p, x, Y, EDGE + 0.22);
  // Cargo at the sides, never among the containers.
  p.join(crate({ size: 0.8, seed: 0 }), [-7.4, Y, 4.1], [0, 18, 0]).join(crate({ size: 0.6, seed: 2 }), [-7.35, Y + 0.8, 4.15], [0, -14, 0]).join(crate({ size: 0.65, seed: 1 }), [-8.5, Y, 4.7], [0, 40, 0]).join(barrel({ size: 0.75 }), [-6.6, Y, 3.2]);
  p.join(barrel({ size: 0.75, color: "teal" }), [7.3, Y, 3.4]).join(crate({ size: 0.75, seed: 3 }), [8.8, Y, 5], [0, -24, 0]);
  p.join(rope({ r: 0.34 }), [-5.7, Y, 2.8]);
  for (const [x, z] of [[-9.6, 3.4], [9.8, 3.2]]) {
    p.add(box(0.52, 0.3, 0.34, 0.025), C.plank, [x, Y + 0.14, z]).add(box(0.56, 0.06, 0.38, 0.025), C.teal, [x, Y + 0.3, z]);
    for (let i = 0; i < 2; i++) p.join(flower({ seed: i + x, size: 0.95, kind: i % 2 ? "daisy" : "tulip" }), [x + (i - 0.5) * 0.22, Y + 0.32, z + (i % 2) * 0.1], [0, i * 90, 0]);
  }
  gull(p, [-6.3, Y + 0.6, EDGE + 0.22], 1.1);
  return p;
}

/* The open water, to the horizon; foam at the quay's wall and along the town's. */
function sea(p) {
  const foam = (x, z) => Math.max(clamp(1 - (EDGE + 0.05 - z) / 0.55), (x > 0.3 && z > -10.4) ? clamp(1 - (z + 10) / 0.7) : 0);
  p.thing({ name: "Water" }, () => p.add(sheet(22, 18, (u, v) => { const k = u * 2 - 1; return [Math.sign(k) * Math.abs(k) ** 1.35 * 46, 0, EDGE + 0.05 - 48 * v ** 1.5]; }), { ...C.water, sway: (x, _, z) => foam(x, z) }));
}

/* The great crane of the far quay: what of it stands still. Its trolley runs along the arm (ship-world.js). */
export const CRANE = { x: 4.1, z: -10.35, y: 3.2, from: 1.3, to: 3.5 };
function greatCrane(p) {
  const { x, z, y } = CRANE, foot = 0.35;
  p.thing({ name: "Crane" }, () => {
    for (const s of [-1, 1]) for (const d of [-1, 1]) p.add(tube([[x + s * 0.55, foot, z + d * 0.4], [x + s * 0.24, y - 0.15, z + d * 0.18]], 0.07, 0.055, { smooth: 0 }), C.yellow).add(box(0.22, 0.14, 0.22, 0.03, 1), C.navy, [x + s * 0.55, foot + 0.07, z + d * 0.4]);
    for (const d of [-1, 1]) for (let i = 0; i < 3; i++) {
      const a = i / 3, b = (i + 1) / 3, at = (k, s) => [x + s * mix(0.55, 0.24, k), mix(foot, y - 0.15, k), z + d * mix(0.4, 0.18, k)];
      p.add(tube([at(a, i % 2 ? 1 : -1), at(b, i % 2 ? -1 : 1)], 0.028, 0.028, { smooth: 0 }), C.yellow).add(tube([at(b, -1), at(b, 1)], 0.028, 0.028, { smooth: 0 }), C.yellow);
    }
    p.add(box(0.72, 0.5, 0.55, 0.1, 2), C.red, [x + 0.05, y + 0.1, z]).add(box(0.4, 0.24, 0.05, 0.03, 1), C.glass, [x - 0.08, y + 0.14, z + 0.29]).add(box(0.8, 0.08, 0.63, 0.03, 1), C.cream, [x + 0.05, y + 0.39, z]);
    // The long arm out over the water, a shorter one with its weight behind.
    const end = CRANE.from - 0.25;
    for (const d of [-0.16, 0.16]) p.add(tube([[end, y, z + d], [x + 1.2, y, z + d]], 0.045, 0.045, { smooth: 0 }), C.yellow).add(tube([[end, y + 0.28, z + d], [x - 0.2, y + 0.3, z + d]], 0.03, 0.03, { smooth: 0 }), C.yellow);
    for (let i = 0, u = end; u < x - 0.5; i++, u += 0.36) p.add(tube([[u, y + (i % 2 ? 0.28 : 0), z + 0.16], [u + 0.36, y + (i % 2 ? 0 : 0.28), z + 0.16]], 0.022, 0.022, { smooth: 0 }), C.yellow);
    p.add(box(0.45, 0.42, 0.5, 0.06, 1), C.navy, [x + 1.15, y - 0.12, z]).add(can(0.05, 1.15, 0.01), C.yellow, [x, y + 0.9, z]).add(ball(0.09), C.red, [x, y + 1.5, z]);
    for (const [u, v] of [[end + 0.15, y + 0.28], [x + 1.1, y]]) p.add(tube([[x, y + 1.42, z], [u, v, z]], 0.012, 0.012, { smooth: 0 }), C.iron);
  });
}
/* Across the water: the town on its own quay, a pier with boats, the headland, hills and mountains. */
function town() {
  const p = new Part();
  sea(p);
  p.thing({ name: "Road" }, () => {
    p.add(box(30, 0.55, 5.4, 0.08, 2), WARM2, [15.4, 0.07, -12.7]).add(box(30, 0.1, 0.3, 0.03, 1), C.cream, [15.4, 0.35, -10.08]).add(box(28, 0.5, 2.6, 0.1, 2), C.grass, [16.6, 0.36, -13.8]);
  });
  [[3.05, -11.4, 0.55, 1, 1], [5.6, -11.3, 0.5, 2, 2], [6.9, -10.9, 0.52, 3, 1], [10.4, -11, 0.56, 5, 1], [12.6, -11.2, 0.62, 6, 2], [15.4, -11, 0.6, 1, 1]].forEach(([x, z, s, seed, floors]) => p.join(house({ seed, floors, far: true }), [x, 0.33, z], [0, (seed % 3 - 1) * 9, 0], s * 0.74));
  [[4.4, -13.4, 0.56, 0], [7.6, -13.2, 0.52, 2], [11.4, -13.3, 0.58, 3]].forEach(([x, z, s, seed]) => p.join(house({ seed, floors: 2, far: true }), [x, 0.6, z], [0, (seed - 2) * 6, 0], s * 0.66));
  p.join(tower({ seed: 0, far: true }), [9.4, 0.6, -13.1], [0, -12, 0], 0.46);
  [[0.95, -12.4, 0.75], [5.9, -13.6, 0.9], [13.6, -13, 0.95]].forEach(([x, z, s], i) => p.join(tree({ kind: ["round", "fir", "tall"][i % 3], seed: i + 2, far: true }), [x, 0.6, z], [0, i * 80, 0], s * 0.7));
  greatCrane(p);
  // The pier and what lies at it.
  p.thing({ name: "Bridge" }, () => {
    for (let z = -10.05; z < -7.9; z += 0.2) p.add(box(0.85, 0.07, 0.17, 0.025), (Math.round(z * 10) % 3) ? C.wood : C.plank, [1.55, 0.3, z]);
    for (const x of [1.18, 1.92]) for (const z of [-9.4, -8.7, -8]) p.add(can(0.07, 0.62, 0.02), C.darkwood, [x, 0.12, z]);
  });
  p.join(barrel({ size: 0.34 }), [1.33, 0.34, -9.5]).join(crate({ size: 0.34, seed: 1 }), [1.8, 0.34, -9.1], [0, 30, 0]);
  p.join(boat({ color: "red", size: 0.62 }), [0.5, 0.1, -8.7], [0, 100, 0]).join(boat({ color: "teal", sail: false, size: 0.6 }), [5.6, 0.1, -9.3], [0, 90, 0]);
  // A sail far out on the open sea.
  p.join(boat({ color: "red", size: 1.5 }), [-2.4, 0.3, -21], [0, 80, 0]);
  // The headland on the left, a house and trees on it.
  p.join(hill({ seed: 4, r: 4.6, high: 1.1, woods: 0, far: true }), [-10.6, -0.05, -11.5], [0, 0, 0], [1.3, 1, 0.8]);
  p.join(house({ seed: 2, floors: 1, far: true }), [-8.6, 0.55, -10.9], [0, 24, 0], 0.55).join(house({ seed: 5, floors: 2, far: true }), [-11.4, 0.85, -11.8], [0, 10, 0], 0.55);
  [[-7.2, 0.45, -11.4, 0.8], [-9.9, 0.8, -12.2, 0.95], [-13.2, 0.7, -11.2, 0.9]].forEach(([x, y, z, s], i) => p.join(tree({ kind: ["fir", "round", "fir", "tall"][i], seed: i, far: true }), [x, y, z], [0, i * 70, 0], s * 0.75));
  for (const [x, z, s] of [[-6.2, -10.4, 1.2], [-7.1, -9.9, 0.8], [-15, -10, 1.1]]) p.join(stone({ seed: -x, size: s, moss: true }), [x, -0.12, z], [0, x * 60, 0]);
  [[2, 4.5, -15.5, 3.2, 1.4], [5, -8.5, -14.8, 4.5, 2.1], [3, 15, -13.8, 4.5, 2.1]].forEach(([seed, x, z, r, high]) => p.join(hill({ seed, r, high, woods: 5, far: true }), [x, -0.1, z]));
  [[1, -3.5, -19, 5, 4.8], [2, 0.8, -20, 4.5, 3.4], [3, -15, -16, 5, 4.2]].forEach(([seed, x, z, r, high]) => p.join(mountain({ seed, r, high, snow: true, far: true }), [x, -0.4, z]));
  return p;
}

/* The lighthouse on its rock: where it stands is the screen's business (ship.js: layout). Its lamp is 2.45 high. */
export const LIGHT = 0.52;
function rock() {
  const p = new Part();
  [[0, 0, 0.95], [-0.7, 0.3, 0.6], [0.75, 0.2, 0.65], [0.35, 0.55, 0.45]].forEach(([x, z, s], i) => p.join(stone({ seed: i + 3, size: s }), [x, -0.12, z], [0, x * 70 + i * 40, 0]));
  return p.join(lighthouse({ far: true }), [0, 0.34, 0], [0, 0, 0], LIGHT);
}

/** Everything that stands still, as finished shapes. */
export const land = () => ({ far: town().build([0, 0, 0], 0.3), quay: quay().build([0, 0, 0], 0.45), rock: rock().build([0, 0, 0], 0.5) });
