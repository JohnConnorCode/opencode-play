/* The fair on his round world where the coaster stands: the deck and the station with its lamps, a big wheel, a merry-go-round, tents and stalls, a lake with swan boats,
   a windmill, villages, hills and mountains. platform() and fair() make the shapes beside the page; world() sets them up, moves what moves and answers touches.
   Also the two machines that stand there only sometimes: the golden lever and the crane. */
import { Color, Euler, Group, Matrix4, Mesh, Quaternion, Vector3 } from "../engine/three.js";
import { Spring, clamp, mix } from "../engine/move.js";
import { C, like } from "../engine/colors.js";
import { Part, ball, box, brick, can, lathe, plate, rect, ring, sheet, star, tube } from "../engine/shape.js";
import { Scenery, oval, stand } from "../engine/scenery.js";
import { Many } from "../engine/many.js";
import { Sky, byHour } from "../engine/sky.js";
import { bake, prebake } from "../engine/forge.js";
import { bush, fence, flower, stone, tree, tuft } from "../engine/nature.js";
import { hill, mountain } from "../engine/heights.js";
import { barrel, crate, house, rope, tent, windmill } from "../engine/town.js";
import { cloud } from "../engine/life.js";

const PI = Math.PI, TAU = PI * 2, DEG = 180 / PI, V = (...a) => new Vector3(...a);
// The land is level where the fair stands and rolls a little far out.
export const high = (x, z) => { const k = clamp((Math.hypot(x, z + 5) - 27) / 9); return k * k * (1.1 + 0.8 * Math.sin(x * 0.17) * Math.cos(z * 0.21)); };

const HUB = [-4.4, 4.7, -16.5], R = 3.8, RIDE = [3.4, 0, -16], LAKE = { x: 2, z: -24, r: 5 }, TIED = [[-6.3, 0.2, 0.3], [6.4, 0.3, -11]];
const POLES = [[-6.6, 0.2, 4.4], [6.6, 0.2, 4.4], [-8.4, -2.8, 3.6], [8.6, -2.2, 3.6], [-5.6, -10, 4.6], [5.6, -10.5, 4.6]];
const SEATS = [[-8.6, 6.5], [8.8, 5.4], [-14, -6], [-1, -10.6], [6.8, -11]];
const GOLD = like(C.gold, { g: 0.1 }), WOOD = [like(C.plank, { s: "woodz" }), like(C.paleposts, { s: "woodz" })], BLOOM = ["daisy", "tulip", "daisy", "bell"];
// Cloth that the wind moves: its colour set right for the mottling leaves get.
const flying = (paint, x0, long) => { const c = new Color(paint.c); c.r *= 0.97; c.b *= 1.14; return like(paint, { c, s: "leaf", sway: (x) => clamp((x - x0) / long) * 0.9 }); };

// ---------- shapes ----------
// A turned post with a foot and a gold knob.
function post(p, x, z, h, thick = 1) {
  p.add(lathe([[0, 0], [0.22 * thick, 0], [0.22 * thick, 0.14, 0.05], [0.12 * thick, 0.22, 0.04], [0.095 * thick, 0.34], [0.08 * thick, h - 0.2], [0.13 * thick, h - 0.12, 0.03], [0.09 * thick, h, 0.03], [0, h + 0.01]], 10), C.cream, [x, 0, z]);
  for (const y of [0.55, h - 0.42]) p.add(ring(0.12 * thick, 0.07 * thick, 0.09, 0.025, 10), C.teal, [x, y, z]);
  p.add(ball(0.15 * thick, 10), GOLD, [x, h + 0.13 * thick, z]);
}
// A hem of round tongues along a roof's edge.
const tongue = (w) => plate([[-w / 2, 0.07, 0.01], ...[...Array(5)].map((_, i) => { const a = PI + (i / 4) * PI; return [Math.cos(a) * w * 0.48, Math.sin(a) * w * 0.42]; }), [w / 2, 0.07, 0.01]], 0.05, 0.012, { steps: 1, rim: 1 });

/** A bath duck, its beak toward +x, sitting on y = 0. */
function duck(p, seat) {
  p.add(ball(0.34, 12), C.yellow, [0, 0.27, 0], [0, 0, 0], [1.3, 0.82, 0.95]).add(ball(0.22, 12), C.yellow, [0.3, 0.66, 0])
    .add(lathe([[0.1, 0], [0.085, 0.08, 0.04], [0, 0.17]], 9), C.orange, [0.48, 0.63, 0], [0, 0, -90], [0.65, 1, 1.15])
    .add(lathe([[0.15, 0], [0.09, 0.12, 0.05], [0, 0.22]], 10), C.yellow, [-0.36, 0.34, 0], [0, 0, 55]);
  for (const s of [-1, 1]) p.add(ball(0.045), C.navy, [0.45, 0.73, s * 0.12]).add(ball(0.016), C.white, [0.49, 0.745, s * 0.125]).add(ball(0.2, 8), like(C.yellow, C.gold.c), [-0.05, 0.31, s * 0.28], [0, 0, -12], [1.15, 0.62, 0.32]);
  if (seat) p.add(lathe([[0.2, 0], [0.17, 0.09, 0.05], [0, 0.11]], 14), C.red, [-0.08, 0.49, 0], [0, 0, 0], [1.1, 1, 1]);
  return p;
}
function swanBoat() {
  const p = new Part("Boat"), white = like(C.white, { r: 0.3 });
  p.add(lathe([[0, 0], [0.72, 0.02, 0.12], [0.98, 0.34, 0.08], [0.92, 0.45, 0.05], [0.78, 0.4], [0.7, 0.22], [0, 0.2]], 18), white, [0, 0, 0], [0, 0, 0], [1.1, 1, 0.66]);
  p.add(ring(1.0, 0.9, 0.07, 0.025, 18), C.red, [0, 0.3, 0], [0, 0, 0], [1.1, 1, 0.66]);
  p.add(tube([[0.82, 0.3, 0], [1.12, 0.62, 0], [0.96, 0.98, 0], [1.04, 1.24, 0]], 0.17, 0.09, { sides: 8, smooth: 4 }), white).add(ball(0.15, 10), white, [1.1, 1.3, 0], [0, 0, 0], [1.15, 1, 0.95])
    .add(lathe([[0.07, 0], [0.05, 0.1, 0.02], [0, 0.17]], 10), C.orange, [1.22, 1.28, 0], [0, 0, -102]);
  for (const s of [-1, 1]) {
    p.add(ball(0.03), C.navy, [1.18, 1.35, s * 0.11]).add(plate([[-0.55, 0, 0.1], [0.1, -0.2, 0.18], [0.55, 0.05, 0.15], [0.15, 0.24, 0.12], [-0.75, 0.42, 0.04]], 0.1, 0.035, { steps: 5, rim: 1 }), white, [-0.18, 0.5, s * 0.6], [s * -10, 0, 0]);
  }
  return p.add(box(0.5, 0.14, 0.66, 0.05), C.red, [-0.15, 0.36, 0]).add(box(0.14, 0.42, 0.66, 0.05), C.red, [-0.46, 0.56, 0], [0, 0, 10]);
}
// Who watches: a rabbit with both paws up.
function watcher() {
  const p = new Part("Rabbit"), fur = like(C.white, { r: 0.75 });
  p.add(ball(0.34, 9), fur, [0, 0.4, 0], [0, 0, 0], [1, 1.14, 0.9]).add(ball(0.3, 9), fur, [0, 0.95, 0.03]).add(ball(0.17), like(C.cream, { r: 0.75 }), [0, 0.36, 0.2], [0, 0, 0], [1, 1.25, 0.8])
    .add(ball(0.045), C.pink, [0, 0.93, 0.33]).add(tube([[-0.08, 0.85, 0.3], [0, 0.82, 0.32], [0.08, 0.85, 0.3]], 0.014, 0.014, { sides: 4, smooth: 2 }), C.navy).add(ball(0.13), fur, [0, 0.32, -0.32]);
  for (const s of [-1, 1]) {
    p.add(ball(0.045), C.navy, [s * 0.11, 1.03, 0.29]).add(ball(0.016), C.white, [s * 0.1, 1.05, 0.33])
      .add(lathe([[0, 0], [0.075, 0.04, 0.04], [0.1, 0.34, 0.1], [0.05, 0.56, 0.05], [0, 0.58]], 6), fur, [s * 0.13, 1.14, -0.02], [-6, 0, s * -13], [1, 1, 0.6])
      .add(lathe([[0, 0], [0.04, 0.03, 0.02], [0.055, 0.25, 0.05], [0, 0.38]]), C.pink, [s * 0.14, 1.22, 0.035], [-6, 0, s * -13], [1, 1, 0.35])
      .add(tube([[s * 0.24, 0.62, 0.05], [s * 0.42, 0.74, 0.08], [s * 0.5, 0.98, 0.1]], 0.085, 0.07, { sides: 5, smooth: 2 }), fur).add(ball(0.095), fur, [s * 0.5, 1.0, 0.1]).add(ball(0.15), fur, [s * 0.19, 0.09, 0.12], [0, 0, 0], [1, 0.7, 1.35]);
  }
  return p;
}

// The deck he stands his things on, poles with flags, strings of lamps.
function deck(p, lamps) {
  p.thing({ name: "Station" }, () => {
    const plank = box(0.47, 0.18, 3.56, 0.05), nail = can(0.045, 0.03, 0.012);
    for (let i = 0; i < 24; i++) { const x = -5.76 + i * 0.501; p.add(plank, WOOD[i % 2], [x, -0.08, 3.02]); for (const z of [1.45, 4.58]) p.add(nail, C.iron, [x, 0.008, z]); }
    for (const [z, paint] of [[1.12, C.yellow], [4.9, C.navy]]) { p.add(tube([[-6.05, -0.03, z], [6.05, -0.03, z]], 0.11, 0.11, { sides: 12, smooth: 1 }), paint); for (const s of [-1, 1]) p.add(ball(0.11, 12), paint, [s * 6.05, -0.03, z]); }
    for (let x = -5.6; x <= 5.7; x += 1.6) p.add(lathe([[0.13, 0], [0.13, 0.07, 0.035], [0, 0.11]], 10), C.navy, [x, 0.03, 1.12]);
  });
  const STRINGS = [[[-8.4, 3.5, -2.8], [-5.6, 4.5, -10]], [[5.6, 4.5, -10.5], [8.6, 3.5, -2.2]], [[-5.6, 4.5, -10], [5.6, 4.5, -10.5]]];
  for (const [a, b] of STRINGS) {
    const n = Math.ceil(V(...a).distanceTo(V(...b)) / 1.05), at = (t) => [mix(a[0], b[0], t), mix(a[1], b[1], t) - 0.55 * Math.sin(PI * t), mix(a[2], b[2], t)];
    p.thing({ name: "Lamp" }, () => p.add(tube([0, 0.25, 0.5, 0.75, 1].map(at), 0.018, 0.018, { sides: 5, smooth: 5 }), C.navy));
    for (let i = 1; i < n; i++) { const q = at(i / n); lamps.push([q[0], q[1] - 0.11, q[2]]); }
  }
  POLES.forEach((q, i) => i > 1 && pole(p, q, i));
}
function pole(p, [x, z, h], i) {
  p.thing({ name: "Flag", how: "sway" }, () => {
    post(p, x, z, h, 0.85);
    const hue = [C.red, C.yellow, C.orange, C.teal, C.blue, C.yellow][i];
    p.add(plate([[0, -0.34, 0.03], [0.6, -0.17], [1.15, 0, 0.07], [0.6, 0.17], [0, 0.34, 0.03]], 0.04, 0.012), flying(hue, x + 0.1, 1.15), [x + 0.1, h - 0.5, z]);
  });
}

/** The station behind the train: it sinks into the ground when the ride starts. */
function station(lamps) {
  const w = new Part();
  w.thing({ name: "Station" }, () => {
    const panel = plate(rect(0.82, 2.0, 0.24), 0.14, 0.05, { steps: 5, rim: 1, back: false }), inlay = plate(rect(0.54, 1.3, 0.27), 0.07, 0.025, { steps: 5, rim: 1, back: false });
    for (let i = 0; i < 10; i++) { const x = -3.825 + i * 0.85; w.add(panel, i % 2 ? C.teal : C.deep, [x, 1.05, -1.42]).add(inlay, i % 2 ? C.deep : C.teal, [x, 1.08, -1.35]).add(ball(0.05), GOLD, [x, 1.88, -1.33]); }
    w.add(tube([[-4.3, 2.14, -1.42], [4.3, 2.14, -1.42]], 0.11, 0.11, { sides: 12, smooth: 1 }), C.cream).add(tube([[-4.3, 0.42, -1.34], [4.3, 0.42, -1.34]], 0.08, 0.08, { sides: 10, smooth: 1 }), C.navy);
    for (const s of [-1, 1]) w.add(ball(0.13, 12), C.cream, [s * 4.3, 2.14, -1.42]);
    for (let x = -3.4; x <= 3.5; x += 1.7) w.add(ball(0.12, 9), GOLD, [x, 2.34, -1.42]);
    for (const s of [-1, 1]) for (const x of [2.45, 4.75]) post(w, s * x, -1.62, 3.42, 1.1);
  });
  // A striped roof each side, the middle open: curved stripes, a ridge and a hem.
  const hem = tongue(0.44);
  for (const s of [-1, 1]) w.thing({ name: "Roof" }, () => {
    for (let i = 0; i < 6; i++) {
      const x0 = s * 3.6 - 1.32 + i * 0.44, paint = i % 2 ? C.linen : C.orange;
      const bend = (lift, back) => sheet(2, 6, (u, v) => { const q = back ? 1 - v : v; return [x0 + u * 0.44, 2.98 + lift + 0.6 * Math.sin((q * PI) / 2) + 0.05 * Math.sin(u * PI), -0.74 - 1.15 * q]; });
      w.add(bend(0, false), paint).add(bend(-0.07, true), paint).add(hem, paint, [x0 + 0.22, 2.94, -0.74]);
      lamps.push([x0 + 0.22, 2.75, -0.68]);
    }
    w.add(tube([[s * 3.6 - 1.36, 2.98, -0.74], [s * 3.6 + 1.36, 2.98, -0.74]], 0.055, 0.055, { sides: 8, smooth: 1 }), C.navy).add(tube([[s * 3.6 - 1.36, 3.55, -1.9], [s * 3.6 + 1.36, 3.55, -1.9]], 0.09, 0.09, { sides: 10, smooth: 1 }), C.navy);
    for (const x of [-1.36, 1.36]) w.add(ball(0.1, 10), GOLD, [s * 3.6 + x, 3.55, -1.9]).add(ball(0.07, 8), GOLD, [s * 3.6 + x, 2.98, -0.74]);
    w.add(plate(star(0.28, 0.16, 0.05), 0.09, 0.03), C.yellow, [s * 3.6, 3.9, -1.9]);
  });
  const swag = (t) => [-2.3 + 4.6 * t, 3.46 - 0.36 * Math.sin(PI * t), -1.6];
  w.thing({ name: "Lamp" }, () => w.add(tube([0, 0.2, 0.4, 0.6, 0.8, 1].map(swag), 0.02, 0.02, { sides: 5, smooth: 4 }), C.navy));
  for (let i = 1; i < 9; i++) { const q = swag(i / 9); lamps.push([q[0], q[1] - 0.12, q[2]]); }
  // The arm the bell hangs from.
  w.thing({ name: "Bell" }, () => w.add(tube([[2.45, 3.0, -1.6], [2.45, 3.02, -1.36], [2.45, 2.9, -1.3]], 0.045, 0.045, { sides: 8, smooth: 5 }), C.iron));
  POLES.slice(0, 2).forEach((q, i) => pole(w, q, i));
  return w;
}

// The big wheel: what stands, what turns, and one of its cabins.
function wheelFrame(p) {
  const [x, y, z] = HUB;
  p.thing({ name: "Wheel" }, () => {
    for (const side of [-1, 1]) for (const lean of [-1, 1]) p.add(tube([[x + lean * 2.6, 0, z + side * 1.08], [x, y, z + side * 1.08]], 0.17, 0.13, { sides: 8, smooth: 1 }), C.cream).add(lathe([[0, 0], [0.36, 0], [0.36, 0.16, 0.06], [0, 0.22]], 14), C.navy, [x + lean * 2.6, 0, z + side * 1.08]);
    for (const side of [-1, 1]) p.add(tube([[x - 1.45, y * 0.44, z + side * 1.08], [x + 1.45, y * 0.44, z + side * 1.08]], 0.08, 0.08, { sides: 8, smooth: 1 }), C.teal).add(ball(0.24, 14), GOLD, [x, y, z + side * 1.16]);
    p.add(can(0.2, 2.4, 0.04, 14), C.steel, [x, y, z], [90, 0, 0]);
    p.add(box(2.6, 0.3, 2.0, 0.1), C.teal, [x, 0.15, z]).add(box(1.9, 0.14, 1.4, 0.06), C.cream, [x, 0.36, z]);
  });
}
function wheelTurns() {
  const p = new Part("Wheel"), lamp = ball(0.095);
  for (const z of [-0.72, 0.72]) {
    p.add(ring(R + 0.1, R - 0.08, 0.14, 0.04, 30), C.orange, [0, 0, z], [90, 0, 0]).add(ring(R * 0.52 + 0.08, R * 0.52 - 0.05, 0.1, 0.03, 20), C.cream, [0, 0, z], [90, 0, 0]);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; p.add(tube([[0, 0, z], [Math.cos(a) * R, Math.sin(a) * R, z]], 0.06, 0.05, { sides: 6, smooth: 1, caps: false }), C.cream); }
    p.add(lathe([[0, -0.14], [0.55, -0.14, 0.06], [0.55, 0.14, 0.06], [0, 0.14]], 12), C.navy, [0, 0, z], [90, 0, 0]).add(plate(star(0.4, 0.23, 0.07), 0.1, 0.035), C.yellow, [0, 0, z + (z > 0 ? 0.2 : -0.2)]);
  }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; p.add(can(0.05, 1.5, 0), C.steel, [Math.cos(a) * R, Math.sin(a) * R, 0], [90, 0, 0]); }
  for (let i = 0; i < 30; i++) { const a = ((i + 0.5) / 30) * TAU; p.add(lamp, C.warm, [Math.cos(a) * (R + 0.02), Math.sin(a) * (R + 0.02), 0.83]); }
  return p;
}
function cabin() {
  const p = new Part("Wheel"), paint = like(C.white, { r: 0.3 });
  p.add(lathe([[0, -1.08], [0.4, -1.04, 0.1], [0.56, -0.66, 0.05], [0.56, -0.56, 0.03], [0.48, -0.56], [0.42, -0.92], [0, -0.94]], 10), paint).add(ring(0.59, 0.5, 0.07, 0.025, 10), C.cream, [0, -0.6, 0])
    .add(lathe([[0.62, -0.12], [0.58, -0.04, 0.04], [0.26, 0.11, 0.1], [0, 0.13]], 10), paint);
  for (const s of [-1, 1]) p.add(can(0.028, 0.55, 0), C.steel, [s * 0.5, -0.34, 0]);
  return p.add(ball(0.07), C.cream, [0, 0.16, 0]);
}

// The merry-go-round: its floor, and all that goes round.
function ride(p) {
  p.thing({ name: "Tent" }, () => p.add(lathe([[0, 0], [2.4, 0], [2.4, 0.2, 0.07], [2.2, 0.3, 0.05], [0, 0.32]], 24), C.teal, RIDE).add(ring(2.44, 2.3, 0.1, 0.035, 24), C.cream, [RIDE[0], 0.2, RIDE[2]]));
}
function rotor() {
  const p = new Part("Tent"), n = 12, hem = tongue(1.2);
  p.add(lathe([[0, 0.3], [0.5, 0.3, 0.05], [0.42, 0.55], [0.34, 2.75], [0.46, 2.9], [0, 2.9]], 14), C.cream);
  for (const y of [0.62, 1.55, 2.5]) p.add(ring(0.48, 0.34, 0.14, 0.05, 12), GOLD, [0, y, 0]);
  for (let i = 0; i < n; i++) {
    const paint = i % 2 ? C.linen : C.red, turn = [0, (i / n) * 360, 0], a = ((i + 0.5) / n) * TAU;
    p.add(lathe([[2.4, 2.72], [1.35, 3.3, 0.5], [0.06, 3.86]], 3, 1 / n, 1), paint, [0, 0, 0], turn).add(lathe([[0.3, 2.86], [2.4, 2.66]], 3, 1 / n, 1), C.cream, [0, 0, 0], turn);
    p.add(hem, i % 2 ? C.red : C.linen, [Math.sin(a) * 2.33, 2.65, Math.cos(a) * 2.33], [0, a * DEG, 0]).add(ball(0.09), C.warm, [Math.sin((i / n) * TAU) * 2.42, 2.72, Math.cos((i / n) * TAU) * 2.42]);
  }
  p.add(ring(2.45, 2.3, 0.12, 0.04, 24), C.navy, [0, 2.7, 0]).add(ball(0.2, 14), GOLD, [0, 3.98, 0]).add(can(0.03, 0.6, 0, 8), C.steel, [0, 4.3, 0]).add(plate([[0, -0.14, 0.01], [0.55, 0, 0.04], [0, 0.14, 0.01]], 0.04, 0.012), C.yellow, [0.02, 4.45, 0]);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; p.add(can(0.04, 2.45, 0, 8), C.brass, [Math.sin(a) * 1.65, 1.5, Math.cos(a) * 1.65]); }
  return p;
}

// All around: the big things near by throw shadows, the small and the far do not.
function around(near, far) {
  const put = (to, part, x, z, turn = 0, size = 1, y = high(x, z)) => to.join(part, [x, y, z], [0, turn, 0], size), face = (x, z) => Math.atan2(-x, -5 - z) * DEG;
  put(near, tent({ color: "red" }), -13.6, -9.4, 30, 1.9);
  put(near, tent({ color: "teal" }), 12.4, -15.5, -22, 2.1);
  put(near, house({ seed: 1, shop: "apple", floors: 1, far: true }), -12.2, 6.8, 70);
  put(near, house({ seed: 4, shop: "toy", floors: 1, far: true }), 17.8, -3.6, -48);
  for (const s of [-1, 1]) put(far, fence({ seed: s > 0 ? 1 : 0, long: 2.6 }), s * 7.9, -1.9);
  put(far, barrel({ color: "red" }), -6.9, 3.4, 20); put(far, barrel({}), -7.5, 2.7, 70, 0.85); put(far, crate({ seed: 0 }), 6.9, 3.2, 24); put(far, crate({ seed: 1, size: 0.55 }), 7.5, 2.5, -10); put(far, rope({ r: 0.4 }), -6.7, 4.9);
  for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, x = s * (2.9 + ((i * 0.618) % 1) * 5), z = 5.35 + ((i * 0.377) % 1) * 1.5; put(far, i % 3 === 2 ? tuft({ seed: i, size: 1.6 }) : flower({ seed: i, kind: BLOOM[i % 4], size: 0.9 }), x, z, i * 70); }
  for (const [i, [x, z]] of [[-7.6, -2.6], [11.4, -3]].entries()) put(far, bush({ seed: i, size: 1.1 }), x, z, i * 50);

  // Mountains behind everything, hills with their woods, a field.
  put(far, mountain({ seed: 1, r: 8.5, high: 11.5, woods: 9 }), 7.5, -38);
  put(far, mountain({ seed: 2, r: 7, high: 8.5, far: true }), -17, -41);
  put(far, mountain({ seed: 3, r: 1.4, high: 3, far: true }), 8.5, -6.7); // The one the rail runs round.
  for (const [i, [x, z, r, h, o]] of [[-9, -29.5, 5.5, 2.2, { woods: 2 }], [-21, -30, 8, 2.8, { stripes: true, woods: 2 }], [22, -31, 9, 3.2, { woods: 2 }], [29, -11, 7.5, 2.6, {}], [-29, -11, 8, 3, {}], [-2, -44, 11, 3, { woods: 2 }]].entries()) put(far, hill({ seed: i + 1, r, high: h, far: true, woods: 4, ...o }), x, z, 0, 1, 0);
  const mill = windmill();
  far.join(mill.still, [-8.4, 1.9, -28.4], [0, 14, 0], 1.25);
  for (const [i, [x, z]] of [[12.5, -25.5], [16.4, -22.5], [18, -28], [-15.6, -25.5]].entries()) put(far, house({ seed: i + 2, far: true }), x, z, face(x, z), 1.05);
  const KIND = ["round", "tall", "round", "birch", "fir", "blossom", "apple"];
  for (const [i, [x, z]] of [[-17, -8.5], [-15.5, -14], [-12, -19], [-6.5, -25], [14.4, -11.5], [15.5, -18], [10.4, -23], [20, -6], [-19, -4], [-18, 6], [18, 7]].entries()) put(far, tree({ kind: KIND[i % 7], seed: i, far: true }), x, z, i * 47, 1.05 + ((i * 0.618) % 1) * 0.5);
  for (let i = 0; i < 5; i++) { const a = i * 1.25 + 0.2, rad = LAKE.r * 1.14; put(far, stone({ seed: i, size: 0.8 + (i % 3) * 0.25, moss: i % 2 === 0 }), LAKE.x + Math.sin(a) * rad, LAKE.z + Math.cos(a) * rad, i * 80); }
  for (let i = 0; i < 12; i++) { const x = -23 + ((i * 0.618) % 1) * 46, z = -18 + ((i * 0.377) % 1) * 30; if ((Math.abs(x) < 8.5 && z > -2.4 && z < 7) || Math.hypot(x - LAKE.x, z - LAKE.z) < 6.2 || Math.hypot(x - RIDE[0], z - RIDE[2]) < 3 || Math.abs(x - HUB[0]) < 3.4 && Math.abs(z - HUB[2]) < 1.8) continue; put(far, tuft({ seed: i, size: 1.7 }), x, z, i * 30); }
  return [-8.4 + Math.sin(14 / DEG) * mill.at[2] * 1.25, 1.9 + mill.at[1] * 1.25, -28.4 + Math.cos(14 / DEG) * mill.at[2] * 1.25, mill.sails];
}

function ground() {
  const land = new Scenery(null, { hills: high });
  land.ground({ x: [-48, 48], z: [-52, 15], cell: 1.8, paint: C.grass, tint: (x, z) => 1 + 0.1 * Math.sin(x * 0.33 + z * 0.12) * Math.sin(z * 0.41 - x * 0.07) + 0.045 * Math.sin(x * 1.15) * Math.sin(z * 1.35) });
  // Sand under the fair, and ways to what there is to see.
  const floor = (cx, cz, rx, rz, y) => land.floor.add(sheet(40, 1, (u, v) => { const a = u * TAU, k = (1 - v * 0.999) * (1 + 0.035 * Math.sin(a * 5 + 1) + 0.03 * Math.sin(a * 3)); return [cx + Math.sin(a) * rx * k, y, cz + Math.cos(a) * rz * k]; }), C.sand);
  floor(0, 1.6, 10.4, 6.2, 0.016); floor(HUB[0], HUB[2], 3.4, 2.4, 0.018); floor(RIDE[0], RIDE[2], 3.3, 3.3, 0.02);
  land.path([[-6, -1], [-7, -7], [-4.8, -12], [HUB[0], HUB[2] + 1.6]], 1.3, { paint: C.sand, sides: 2 }).path([[6, -1], [4.6, -7], [RIDE[0], RIDE[2] + 2.6]], 1.3, { paint: C.sand, sides: 2 }).path([[-9, 1], [-12, -3], [-14, -9]], 1.1, { paint: C.sand, sides: 2 });
  land.path(oval(LAKE.x, LAKE.z, LAKE.r * 1.06, LAKE.r * 1.06, 14), 0.95, { paint: C.sand, closed: true, y: 0.07, sides: 2 });
  land.water(LAKE, { y: 0.045, rings: 4 });
  return land.floor.build([0, 0, 0], 0);
}

const solidly = (part, shade = 0) => part.build([0, 0, 0], shade);
/** Every shape of the fair, made beside the page. */
// Make the station first. A cold visit need not wait for the hills, village and other rides.
export function platform() {
  const floor = new Part(), lamps = [], roof = [];
  deck(floor, lamps);
  return { land: ground(), what: solidly(floor, 0.7), wall: solidly(station(roof), 0.5), lamps, roof };
}
export function fair() {
  const near = new Part(), far = new Part();
  wheelFrame(near); ride(near);
  const [hx, hy, hz, sails] = around(near, far);
  return {
    near: solidly(near, 0.7), far: solidly(far), hub: [hx, hy, hz], sails: solidly(sails, 0.3),
    wheel: solidly(wheelTurns()), cabin: solidly(cabin(), 0.4), rotor: solidly(rotor(), 0.4), duck: solidly(duck(new Part("Duck"), true), 0.4), boat: solidly(swanBoat(), 0.4), rabbit: solidly(watcher(), 0.4),
    balloon: solidly(new Part("Balloon").add(lathe([[0, -0.34], [0.07, -0.33], [0.035, -0.29], [0.21, -0.19, 0.15], [0.31, 0.07, 0.2], [0.19, 0.33, 0.16], [0, 0.37]], 11), like(C.white, { r: 0.15 })).add(can(0.01, 1.5, 0), C.linen, [0, -1.08, 0])),
    bulb: solidly(new Part("Lamp").add(ball(0.11), like(C.tint, { r: 0.2, g: 0.75 }))),
    cloud: solidly(cloud({ seed: 3, wide: 3.6 }), 0.3),
    bell: solidly(new Part("Bell").add(lathe([[0, -0.02], [0.3, -0.34, 0.04], [0.33, -0.44, 0.03], [0.2, -0.42], [0.18, -0.2], [0, -0.05]], 14), GOLD).add(ball(0.09, 8), C.navy, [0, -0.45, 0]).add(ring(0.08, 0.05, 0.05, 0.015, 8), C.steel, [0, 0.03, 0], [90, 0, 0])),
  };
}

/** The fair made while he is still at home. */
export const ahead = () => Promise.all(["platform", "fair"].map((name) => prebake(import.meta.url, name)));

// ---------- the place ----------
const M = new Matrix4(), Q = new Quaternion(), E = new Euler(), S = new Vector3(), A = new Vector3(), tint = new Color();
const set = (mesh, i, x, y, z, rx = 0, ry = 0, rz = 0, size = 1) => { mesh.setMatrixAt(i, M.compose(A.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.setScalar(size))); mesh.instanceMatrix.needsUpdate = true; };
const HUES = [C.red.c, C.gold.c, C.teal.c, C.blue.c, C.orange.c], LIGHTS = [C.yellow.c, C.orange.c, C.cream.c, C.mint.c].map((c) => new Color(c));
export async function world(stage) {
  const base = await bake(import.meta.url, "platform"), paint = stage.paint.solid, group = new Group(), toys = [];
  stand(stage, base, group);
  const put = (g, { up = group, cast = false, at } = {}) => { const m = new Mesh(g, paint); m.castShadow = cast; m.receiveShadow = true; if (at) m.position.set(...at); up.add(m); return m; };
  const many = (g, n, hue, cast = false) => { const m = new Many(g, paint, n); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; for (let i = 0; i < n; i++) m.setColorAt(i, tint.set(hue ? hue(i) : "#ffffff")); group.add(m); return m; };
  const wall = put(base.wall, { cast: true }), train = V(0, -99, 0);
  const day = byHour(10), sky = new Sky(stage, group, day, { from: -12, to: 15, sun: [0.3, 0.06] });
  let animate;
  async function finish() {
    const s = await bake(import.meta.url, "fair");
    if (stage.place?.group !== group) return;
    const { lamps: strings, roof } = base;
    put(s.near, { cast: true }); put(s.far);
    const bell = put(s.bell, { up: wall, at: [2.45, 2.85, -1.3] }), ding = new Spring(0, 1.3, 0.1);
    const wheel = put(s.wheel, { at: HUB }), cabins = many(s.cabin, 6, (i) => HUES[i % 5]), spin = new Spring(0, 0.7, 0.35);
    const rotor = put(s.rotor, { at: RIDE }), riders = many(s.duck, 5), whirl = new Spring(0, 0.6, 0.4);
    const sails = put(s.sails, { at: s.hub }), gust = new Spring(0, 0.7, 0.35);
    sails.rotation.order = "YXZ"; sails.rotation.y = 14 / DEG; sails.scale.setScalar(1.25);
    const boats = many(s.boat, 2, (i) => [C.white.c, C.foam.c][i]), rocked = [0, 1].map(() => new Spring(0, 1.4, 0.25));
    const rabbits = many(s.rabbit, SEATS.length, (i) => [C.cream.c, C.skin.c, C.stone.c][i % 3]), glad = SEATS.map(() => new Spring(0, 1.6, 0.6)), jump = SEATS.map(() => new Spring(0, 2.4, 0.3));
    const balloons = many(s.balloon, 6, (i) => HUES[(i + 1) % 5]), up = [...Array(6)].map(() => new Spring(0, 0.8, 0.35)), BUNCH = [[0, 0, 0], [0.34, 0.25, -0.2], [-0.32, 0.3, 0.1], [0.04, 0.62, -0.1]];
    const lamps = strings.length, bulbs = many(s.bulb, lamps + roof.length);
    const CLOUDS = [[-17, 10.5, -44, 1.3], [3, 13.5, -52, 1.75], [19, 10, -40, 1.15]], clouds = many(s.cloud, 3), drift = CLOUDS.map(() => new Spring(0, 1, 0.3));

    let time = 0, seen = "";
    const balloonAt = (i) => { const [x, y, z] = TIED[(i / 3) | 0], [a, b, c] = BUNCH[i % 3]; return [x + a + Math.sin(time * 1.3 + i * 2) * 0.08, y + 1.9 + b + up[i].x + (i < 3 ? wall.position.y : 0), z + c]; };
    const boatAt = (i) => { const a = time * 0.16 + (i / 2) * TAU; return [LAKE.x + Math.sin(a) * 3.1, 0.06 + 0.035 * Math.sin(time * 1.9 + i * 2), LAKE.z + Math.cos(a) * 3.1, a]; };
    const cloudAt = (j) => { const [x, y, z] = CLOUDS[j]; return [x + drift[j].x + Math.sin(time * 0.03 + j * 2) * 6, y, z]; };
    animate = (dt, t) => {
      time = t;
      // The lamps of the roof run after one another, those on the strings twinkle.
      const beat = Math.floor(t * 6);
      for (let i = 0; i < lamps + roof.length; i++) {
        const on = i >= lamps, [x, y, z] = on ? roof[i - lamps] : strings[i];
        set(bulbs, i, x, y + (on ? wall.position.y : 0), z, 0, 0, 0, on ? 0.85 : 1);
        bulbs.setColorAt(i, tint.copy(LIGHTS[i % 4]).multiplyScalar(on ? ((i + beat) % 3 ? 0.55 : 1.45) : 0.8 + 0.45 * Math.max(0, Math.sin(t * 2.4 + i * 1.7))));
      }
      bulbs.instanceColor.needsUpdate = true;
      for (let i = 0; i < 6; i++) { up[i].step(dt); const [x, y, z] = balloonAt(i); set(balloons, i, x, y, z, 0, 0, Math.sin(t * 1.1 + i) * 0.08 - BUNCH[i % 3][0] * 0.2); }
      bell.rotation.z = ding.step(dt);
      wheel.rotation.z += dt * (0.2 + spin.step(dt));
      for (let i = 0; i < 6; i++) { const a = wheel.rotation.z + (i / 6) * TAU; set(cabins, i, HUB[0] + Math.cos(a) * R, HUB[1] + Math.sin(a) * R, HUB[2], 0, 0, Math.sin(t * 1.4 + i) * 0.07); }
      rotor.rotation.y += dt * (0.5 + whirl.step(dt));
      for (let i = 0; i < 5; i++) { const a = rotor.rotation.y + (i / 5) * TAU; set(riders, i, RIDE[0] + Math.sin(a) * 1.65, 0.8 + 0.22 * Math.sin(t * 2.2 + i * 2.1), RIDE[2] + Math.cos(a) * 1.65, 0, a, 0, 1.05); }
      sails.rotation.z -= dt * (0.55 + gust.step(dt));
      for (let i = 0; i < 2; i++) { const lean = rocked[i].step(dt), [x, y, z, a] = boatAt(i); set(boats, i, x, y, z, lean, a, 0.03 * Math.sin(t * 1.5 + i), 1.1); }
      for (let j = 0; j < 3; j++) { drift[j].step(dt); const [x, y, z] = cloudAt(j); set(clouds, j, x, y, z, 0, 0, 0, CLOUDS[j][3]); }
      SEATS.forEach(([x, z], i) => {
        glad[i].to = Math.hypot(train.x - x, train.z - z) < 11 ? 1 : 0;
        const g = clamp(glad[i].step(dt), 0, 1.2), hop = g * Math.abs(Math.sin(t * 7 + i)) * 0.35 + Math.max(0, jump[i].step(dt));
        set(rabbits, i, x, high(x, z) + hop, z, 0, -x * 0.03 + g * 0.25 * Math.sin(t * 5 + i), g * 0.12 * Math.sin(t * 9 + i), 1.15);
      });
      if (t && seen !== stage.wide + " " + stage.high) { seen = stage.wide + " " + stage.high; sky.place(stage.wide < stage.high ? [0.3, 0.05] : [0.2, 0.11]); }
    };
    animate(0.001, stage.time);
    // What moves here answers in its own way; everything that stands answers by itself (answer.js).
    for (let i = 0; i < 6; i++) toys.push({ name: "balloon", at: () => V(...balloonAt(i)), sound: "boing", rate: 1 + (i % 4) * 0.12, tap: () => up[i].kick(5) });
    toys.push({ name: "bell", at: () => V(2.45, 2.55 + wall.position.y, -1.3), sound: "bell", tap: () => ding.kick(5) });
    SEATS.forEach(([x, z], i) => toys.push({ name: "rabbit", at: () => V(x, high(x, z) + 0.9, z), sound: "yip", rate: 1.1 + (i % 5) * 0.1, tap: () => { jump[i].kick(6); glad[i].kick(9); } }));
    toys.push({ name: "wheel", at: () => V(...HUB), sound: "ratchet", tap: () => spin.kick(5) });
    toys.push({ name: "duck", at: () => V(RIDE[0], 1.2, RIDE[2] + 1.65), sound: "quack", tap: () => whirl.kick(6) });
    toys.push({ name: "windmill", at: () => V(...s.hub), sound: "flap", tap: () => gust.kick(9) });
    for (let i = 0; i < 2; i++) toys.push({ name: "boat", at: () => { const [x, y, z] = boatAt(i); return V(x, y + 0.6, z); }, sound: "splash", tap: () => rocked[i].kick(4) });
    CLOUDS.forEach((_, j) => toys.push({ name: "cloud", at: () => V(...cloudAt(j)), sound: "puff", tap: () => drift[j].kick(5) }));
  }
  return {
    group, step: (dt, t) => animate?.(dt, t), finish, toys, wall, train, sky,
    round: { at: [0, -5], flat: 16, r: 40 },
    light: { ...day.light, sun: ["#fff0d2", 2.9, [0.42, 0.8, 0.62]], shade: 11 },
  };
}

/** The golden lever: a navy foot with a teal cheek on each side, and the handle that leans back until he pulls it. */
export function lever(solid) {
  const group = new Group(), foot = new Part("Station"), arm = new Part("Station");
  foot.add(box(1.7, 0.24, 1.2, 0.09), C.navy, [0, 0.12, 0]).add(box(1.2, 0.36, 0.86, 0.14), C.teal, [0, 0.36, 0]);
  for (const s of [-1, 1]) { foot.add(plate([[-0.34, -0.3, 0.1], [0.34, -0.3, 0.1], [0.2, 0.32, 0.18], [-0.2, 0.32, 0.18]], 0.18, 0.06), C.teal, [s * 0.34, 0.68, 0], [0, 90, 0]).add(can(0.15, 0.1, 0.035, 16), C.steel, [s * 0.47, 0.72, 0], [0, 0, 90]).add(ball(0.07, 10), C.yellow, [s * 0.68, 0.26, 0.45]).add(ball(0.07, 10), C.yellow, [s * 0.68, 0.26, -0.45]); }
  foot.add(plate(star(0.2, 0.11, 0.03), 0.06, 0.02), C.yellow, [0, 0.38, 0.45]);
  arm.add(can(0.17, 0.44, 0.04, 14), C.steel, [0, 0, 0], [0, 0, 90]).add(can(0.1, 0.9, 0.02, 14), C.gold, [0, 0.47, 0]).add(ring(0.17, 0.09, 0.14, 0.03, 18), C.gold, [0, 0.8, 0]).add(ball(0.36, 24), C.gold, [0, 1.12, 0]).add(plate(star(0.14, 0.075, 0.022), 0.05, 0.015), C.cream, [0, 1.12, 0.35]);
  for (const p of [foot, arm]) { const m = new Mesh(p.build(), solid); m.castShadow = m.receiveShadow = true; group.add(m); }
  const handle = group.children[1]; handle.position.y = 0.72;
  return { group, arm: handle, knob: () => handle.localToWorld(V(0, 1.12, 0)) };
}

/** The crane that lowers a new piece: a yellow mast, a long arm, a rope and a hook. reach: from the mast to over the piece; top: how high the arm is. */
export function crane(solid, reach, top) {
  const group = new Group(), mast = new Part("Crane"), head = new Part("Crane"), rope_ = new Part("Rope"), hook = new Part("Crane");
  const bar = (p, a, b, r, paint) => p.add(tube([a, b], r, r, { sides: 8, smooth: 1 }), paint);
  mast.add(box(2, 0.4, 2, 0.14), C.navy, [0, 0.2, 0]);
  for (const x of [-0.3, 0.3]) for (const z of [-0.3, 0.3]) bar(mast, [x, 0.3, z], [x, top, z], 0.085, C.yellow);
  for (let y = 0.5; y < top - 0.9; y += 0.9) for (const z of [-0.3, 0.3]) { bar(mast, [-0.3, y, z], [0.3, y + 0.9, z], 0.045, C.orange); bar(mast, [-0.3, y + 0.9, z], [0.3, y + 0.9, z], 0.045, C.orange); }
  head.add(box(reach + 2.4, 0.3, 0.3, 0.12), C.yellow, [reach / 2 - 0.4, 0.15, 0]).add(box(1.1, 0.9, 0.9, 0.3), C.orange, [0, -0.1, 0]).add(box(0.62, 0.36, 0.08, 0.035), C.glass, [0, 0.04, 0.45]).add(box(1, 0.6, 0.6, 0.18), C.navy, [-1.5, 0.05, 0]).add(box(0.7, 0.24, 0.5, 0.11), C.navy, [reach, -0.1, 0]).add(box(0.12, 1.4, 0.12, 0.05), C.yellow, [0, 0.9, 0]).add(ball(0.13, 12), C.stop, [0, 1.68, 0]);
  bar(head, [0, 1.6, 0], [reach, 0.3, 0], 0.04, C.steel); bar(head, [0, 1.6, 0], [-1.6, 0.3, 0], 0.04, C.steel);
  rope_.add(can(0.035, 1, 0, 8), C.navy, [0, -0.5, 0]);
  hook.add(can(0.18, 0.24, 0.07, 18), C.orange).add(ring(0.24, 0.15, 0.1, 0.03, 18, 0.75, 0.1), C.steel, [0, -0.34, 0], [90, 0, 0]);
  const [, h, r, k] = [mast, head, rope_, hook].map((p) => { const x = new Mesh(p.build([0, 0, 0], 0.5), solid); x.castShadow = true; group.add(x); return x; });
  h.position.y = top; h.add(r, k); r.position.x = k.position.x = reach;
  return { group, head: h, /** The hook hangs this far under the arm. */ hang: (y, swing = 0) => { r.scale.y = Math.max(0.1, y); r.rotation.z = swing; k.position.set(reach + Math.sin(swing) * y, -Math.cos(swing) * y, 0); } };
}
