/* The robots' hall: a round-roofed workshop with a half open roller door, and on a turntable before it a small truck that unfolds into a robot.
   Hinges and slides only: his legs stand on the turntable inside the box; the box rides up them, the head rises, the arms swing, the chest plate turns. */
import { C } from "../engine/colors.js";
import { Part, ball, box, can, lathe, plate, rect, ring, tube } from "../engine/shape.js";
import { AXIS } from "../engine/rig.js";
import { Spring, clamp, ease } from "../engine/move.js";
import { Quaternion, Vector3 } from "../engine/three.js";

const TAU = Math.PI * 2, SIDE = [0, 0, 90], OUT = [90, 0, 0], LR = [-1, 1];
const { orange: O, cream: K, navy: N, iron: I, steel: S, brass: B, teal: T, yellow: Y, rubber: U } = C;
const R = 1.55, H = 1.35, TZ = 0.98; // The barrel's radius, where its curve begins, where the turntable stands.
const around = (n, f, to = TAU) => { for (let i = 0; i < n; i++) { const a = (i / n) * to; f(Math.sin(a), Math.cos(a), (a * 180) / Math.PI, i); } };
const arch = (r, from) => { const a0 = Math.asin(Math.max(0, from - H) / r), out = from < H ? [[-r, from], [r, from]] : []; for (let i = 0; i <= 18; i++) { const a = a0 + ((Math.PI - 2 * a0) * i) / 18; out.push([r * Math.cos(a), H + r * Math.sin(a)]); } return out; };
// Short words. b a box (sharp only when small), c a can, g a ring, t a pipe, f a flat plate with round corners.
function kit(plain = 0.19) {
  const p = new Part();
  return {
    p,
    b: (m, w, h, d, x, y, z, turn) => { const [lo, mid] = [w, h, d].sort((a, b) => a - b); const r = Math.min(0.045, lo * 0.3); return p.add(mid < plain ? box(w, h, d, r, 0) : plate(rect(w, h, r * 1.2), d, r, { steps: 1, rim: 1 }), m, [x, y, z], turn); },
    c: (m, r, h, x, y, z, turn, seg = r < 0.06 ? 8 : r < 0.13 ? 10 : 12) => p.add(can(r, h, r < 0.07 || h < 0.04 ? 0 : 0.02, seg), m, [x, y, z], turn),
    g: (m, r, inner, h, x, y, z, turn, seg = r < 0.13 ? 10 : 14) => p.add(ring(r, inner, h, 0.008, seg), m, [x, y, z], turn),
    t: (m, points, r, sides = 6, smooth = 0) => p.add(tube(points, r, r, { sides, smooth }), m),
    f: (m, w, h, round, d, x, y, z, turn) => p.add(plate(rect(w, h, round), d, 0.008, { steps: 1, back: false }), m, [x, y, z], turn),
  };
}

function hall() {
  const { p, b, c, g, t, f } = kit(), half = (m, r, inner, d, z, seg = 16) => p.add(ring(r, inner, d, 0.012, seg, 0.5, 0.25), m, [0, H, z], OUT);
  // The concrete plate, its yellow and navy edge, a socket for the turntable.
  p.add(lathe([[0, -0.4], [2.1, -0.4], [2.15, 0.02, 0.06], [2.08, 0.1, 0.05], [0, 0.1]], 32), C.stone);
  for (let i = 0; i < 12; i++) p.add(ring(2.04, 1.9, 0.02, 0, 2, 0.75 / 12, i / 12), i % 2 ? N : Y, [0, 0.105, 0], [0, 0, 0], 1, true);
  g(I, 0.8, 0.73, 0.06, 0, 0.12, TZ, [0, 0, 0], 26);
  // The barrel: orange sheet, seams, cream ribs with their bolts, down the walls to the ground.
  half(O, R, R - 0.09, 1.5, -0.6, 24);
  for (const s of LR) {
    b(O, 0.1, 1.27, 1.5, s * 1.5, 0.72, -0.6); b(N, 0.13, 0.13, 1.52, s * 1.515, 0.16, -0.6);
    g(B, 0.23, 0.15, 0.09, s * R, 1.02, -0.72, SIDE, 16); c(C.warm, 0.17, 0.03, s * 1.545, 1.02, -0.72, SIDE); b(B, 0.04, 0.34, 0.035, s * 1.57, 1.02, -0.72);
  }
  for (const z of [-1.29, -0.83, -0.37]) {
    half(K, R + 0.05, R - 0.02, 0.1, z);
    for (const s of LR) b(K, 0.075, 1.26, 0.1, s * 1.562, 0.72, z);
    around(6, (x, y) => b(I, 0.045, 0.045, 0.045, y * 1.605, H + x * 1.605, z), Math.PI);
  }
  // The navy arch in front, on two feet, bolted.
  half(N, R + 0.1, R - 0.14, 0.2, 0.15, 22); half(K, R - 0.02, R - 0.07, 0.035, 0.25, 16);
  around(12, (x, y) => b(S, 0.06, 0.06, 0.04, y * 1.6, H + x * 1.6, 0.26), Math.PI);
  for (const s of LR) {
    b(N, 0.26, 1.27, 0.2, s * 1.52, 0.73, 0.15); b(I, 0.34, 0.14, 0.28, s * 1.52, 0.17, 0.16);
    for (const y of [0.4, 1.18]) b(S, 0.06, 0.06, 0.04, s * 1.53, y, 0.26);
    // A warning lamp on each side, in a cage.
    c(S, 0.13, 0.07, s * 1.5, 1.52, 0.28, OUT, 18); p.add(ball(0.095, 10), C.amber, [s * 1.5, 1.52, 0.32]);
    b(I, 0.21, 0.03, 0.03, s * 1.5, 1.52, 0.41); b(I, 0.03, 0.21, 0.03, s * 1.5, 1.52, 0.41);
    // Beside the door: a panel with a switch, and the rail it runs in.
    b(O, 0.28, 1.75, 0.08, s * 1.26, 0.975, 0.07); b(S, 0.08, 1.68, 0.12, s * 1.13, 0.93, 0.04);
    f(K, 0.13, 0.24, 0.04, 0.03, s * 1.27, 0.86, 0.115); c(C.go, 0.045, 0.04, s * 1.27, 0.85 - s * 0.06, 0.135, OUT, 10);
  }
  // Over the door: the roll, a wall with a round window, two lamps.
  c(N, 0.13, 2.38, 0, 1.8, 0.09, SIDE, 14);
  for (const s of LR) c(B, 0.16, 0.09, s * 1.2, 1.8, 0.09, SIDE, 16);
  p.add(plate(arch(1.44, 1.82), 0.08, 0.012, { back: false }), K, [0, 0, 0.07]);
  g(T, 0.27, 0.19, 0.09, 0, 2.2, 0.13, OUT, 22); c(C.warm, 0.2, 0.03, 0, 2.2, 0.11, OUT, 18);
  b(T, 0.4, 0.035, 0.035, 0, 2.2, 0.14); b(T, 0.035, 0.4, 0.035, 0, 2.2, 0.14);
  for (const s of LR) {
    t(I, [[s * 0.68, 2.18, 0.1], [s * 0.68, 2.3, 0.22], [s * 0.68, 2.23, 0.33]], 0.022, 6, 2);
    p.add(lathe([[0.02, 0.07], [0.12, 0, 0.008], [0.15, 0, 0.01], [0.06, 0.1, 0.03], [0.02, 0.11]], 12, 1, 1), N, [s * 0.68, 2.14, 0.33]).add(ball(0.065, 10), C.lamp, [s * 0.68, 2.15, 0.33]);
  }
  // The cogs' axle, out of the arch's crown.
  c(I, 0.1, 0.2, 0, 2.93, 0.24, OUT); b(I, 0.34, 0.14, 0.12, 0, 2.93, 0.21);
  // The chimney and its cap.
  c(C.brushed, 0.14, 1, -0.95, 2.95, -0.85, [0, 0, 0], 16); g(N, 0.21, 0.12, 0.1, -0.95, 2.62, -0.85); c(B, 0.165, 0.08, -0.95, 3.4, -0.85);
  for (const s of LR) b(I, 0.035, 0.22, 0.05, -0.95 + s * 0.12, 3.52, -0.85);
  p.add(lathe([[0, 0], [0.26, 0, 0.02], [0.24, 0.05, 0.02], [0, 0.17]], 20, 1, 1), N, [-0.95, 3.6, -0.85]);
  // The back: a door with a porthole, a vent, two pipes up to the roof.
  p.add(plate(arch(R - 0.02, 0.1), 0.1, 0.012), O, [0, 0, -1.3]).add(plate(rect(0.72, 1.12, 0.3), 0.05, 0.015, { back: false }), T, [0, 0.67, -1.37], [0, 180, 0]);
  g(B, 0.17, 0.11, 0.06, 0, 0.92, -1.39, OUT); c(C.warm, 0.12, 0.02, 0, 0.92, -1.388, OUT); p.add(ball(0.04, 8), B, [0.22, 0.65, -1.4]);
  g(K, 0.38, 0.3, 0.08, 0, 2.05, -1.37, OUT, 20); c(C.hole, 0.31, 0.02, 0, 2.05, -1.36, OUT, 16);
  for (let i = -2; i <= 2; i++) b(S, 0.62 - Math.abs(i) * 0.09, 0.06, 0.04, 0, 2.05 + i * 0.11, -1.385, [25, 0, 0]);
  for (const [x, top, m] of [[-0.85, 2.3, T], [0.85, 1.9, N]]) {
    t(m, [[x, 0.1, -1.43], [x, top, -1.43], [x, top + 0.22, -1.25]], 0.08, 8, 2);
    g(B, 0.115, 0.07, 0.07, x, top - 0.2, -1.43);
  }
  // Inside: a dark wall and his spanners.
  p.add(plate(arch(1.4, 0.12), 0.04, 0, { rim: 0, back: false }), C.ink, [0, 0, -1.235], [0, 0, 0], 1, true);
  f(C.plank, 0.8, 0.5, 0.05, 0.05, -0.6, 0.85, -1.2);
  for (const x of [-0.84, -0.6, -0.36]) { b(S, 0.06, 0.3, 0.035, x, 0.82, -1.165); b(S, 0.12, 0.09, 0.035, x, 0.99, -1.165); }
  // A red toolbox, and a spanner he left out.
  b(C.red, 0.5, 0.27, 0.27, -1.48, 0.235, 0.72); b(C.dark, 0.52, 0.09, 0.29, -1.48, 0.39, 0.72);
  t(S, [[-1.62, 0.42, 0.72], [-1.59, 0.54, 0.72], [-1.37, 0.54, 0.72], [-1.34, 0.42, 0.72]], 0.025);
  for (const s of LR) b(B, 0.06, 0.09, 0.03, -1.48 + s * 0.14, 0.34, 0.868);
  // A tyre leaning on the left wall.
  const w = kit();
  w.p.add(lathe([[0.19, -0.09], [0.29, -0.11, 0.03], [0.35, -0.07, 0.03], [0.35, 0.07, 0.03], [0.29, 0.11, 0.03], [0.19, 0.09]], 14, 1, 1), U, [0, 0, 0], SIDE);
  w.c(S, 0.2, 0.1, 0, 0, 0, SIDE, 18); w.c(N, 0.08, 0.16, 0, 0, 0, SIDE, 12);
  around(10, (x, z, a) => w.b(U, 0.18, 0.045, 0.07, 0, z * 0.345, x * 0.345, [a, 0, 0]));
  p.join(w.p, [-1.75, 0.46, -0.38], [0, 0, -13]);
  // The arm's foot with its hose into the wall, and the stand with the piece it works on.
  t(N, [[1.83, 0.3, 0.07], [1.76, 0.15, -0.22], [1.56, 0.34, -0.46]], 0.045, 6, 2);
  c(I, 0.21, 0.12, 1.83, 0.16, 0.2, [0, 0, 0], 20); c(N, 0.14, 0.5, 1.83, 0.4, 0.2, [0, 0, 0], 16);
  around(6, (x, z) => b(S, 0.05, 0.04, 0.05, 1.83 + x * 0.17, 0.235, 0.2 + z * 0.17));
  c(I, 0.17, 0.08, 1.36, 0.13, 1.08); c(S, 0.06, 0.6, 1.36, 0.43, 1.08, [0, 0, 0], 10); c(C.plank, 0.23, 0.08, 1.36, 0.73, 1.08, [0, 0, 0], 22);
  b(K, 0.2, 0.13, 0.15, 1.36, 0.825, 1.08, [0, 30, 0]); c(T, 0.055, 0.14, 1.36, 0.94, 1.08); p.add(plate(teeth(0.09, 8), 0.05, 0.002, { rim: 1, back: false, steps: 1 }), B, [1.24, 0.785, 1.2], [-90, 0, 0]);
  return p;
}
function door() { // Eight slats and a heavy bottom bar.
  const { p, b, f, t } = kit();
  for (let i = 0; i < 8; i++) f(C.brushed, 2.2, 0.138, 0.035, 0.05, 0, 1.03 + i * 0.14, -0.01);
  b(N, 2.2, 0.11, 0.09, 0, 0.95, 0);
  for (let i = 0; i < 9; i++) b(Y, 0.09, 0.07, 0.02, -0.96 + i * 0.24, 0.95, 0.045, [0, 0, -30]);
  t(S, [[-0.14, 0.94, 0.04], [-0.1, 0.87, 0.07], [0.1, 0.87, 0.07], [0.14, 0.94, 0.04]], 0.02);
  return p;
}
const teeth = (r, n) => [...Array(n * 4)].map((_, i) => { const a = ((Math.floor(i / 4) + [0, 0.2, 0.5, 0.7][i % 4]) / n) * TAU, k = i % 4 === 1 || i % 4 === 2 ? r : r * 0.82; return [Math.cos(a) * k, Math.sin(a) * k, 0.03 * r]; });
const HOLE = [...Array(12)].map((_, i) => [Math.cos((i / 12) * TAU) * 0.042, Math.sin((i / 12) * TAU) * 0.042]);
function cogs() { // A big steel cog and a brass one on the same axle. It looks the same every twelfth of a turn.
  const p = new Part(), add = (shape, m, at, turn) => p.add(shape, m, at, turn, 1, true);
  add(plate(teeth(0.52, 12), 0.11, 0.01, { rim: 1, steps: 1 }), S, [0, 2.93, 0.36]); add(plate(teeth(0.29, 12), 0.1, 0.006, { rim: 1, back: false, steps: 1 }), B, [0, 2.93, 0.46], [0, 0, 15]);
  around(12, (x, y) => add(plate(HOLE, 0.02, 0, { rim: 0, back: false, steps: 1 }), C.hole, [x * 0.355, 2.93 + y * 0.355, 0.412]));
  add(can(0.11, 0.08, 0.025, 24), N, [0, 2.93, 0.53], OUT); add(can(0.055, 0.05, 0.015, 12), S, [0, 2.93, 0.58], OUT);
  return p;
}
function arm() { // Its turret and upper arm, with the ram that holds it.
  const { p, b, c, t } = kit();
  c(Y, 0.17, 0.18, 1.83, 0.73, 0.2, [0, 0, 0], 20); c(I, 0.12, 0.3, 1.83, 0.86, 0.2, SIDE, 16);
  p.add(tube([[1.83, 0.86, 0.2], [1.86, 2, 0.34]], 0.1, 0.085, { sides: 14, smooth: 0 }), Y);
  t(N, [[1.83, 0.82, 0.37], [1.85, 1.3, 0.43]], 0.045); t(S, [[1.85, 1.3, 0.43], [1.86, 1.75, 0.41]], 0.028);
  b(I, 0.08, 0.08, 0.14, 1.86, 1.75, 0.36); b(I, 0.08, 0.08, 0.18, 1.83, 0.82, 0.3);
  return p;
}
function fore() { // Forearm, wrist and a two-fingered grip.
  const { p, c, t } = kit();
  c(N, 0.12, 0.28, 1.86, 2, 0.34, SIDE, 18); c(S, 0.055, 0.32, 1.86, 2, 0.34, SIDE, 12);
  p.add(tube([[1.86, 2, 0.34], [1.52, 1.52, 0.88]], 0.083, 0.062, { sides: 14, smooth: 0 }), Y).add(ball(0.095, 14), I, [1.52, 1.52, 0.88]);
  t(S, [[1.52, 1.52, 0.88], [1.44, 1.34, 1]], 0.065, 12);
  for (const s of LR) t(I, [[1.44 + s * 0.04, 1.34, 1], [1.4 + s * 0.14, 1.23, 1.05], [1.38 + s * 0.06, 1.1, 1.08]], 0.033, 8, 2);
  return p;
}
function base() { // The turntable, and his legs standing on it.
  const { p, b, c, g, t } = kit(0.07);
  c(C.brushed, 0.71, 0.11, 0, 0.145, TZ, [0, 0, 0], 30); g(N, 0.722, 0.66, 0.05, 0, 0.175, TZ, [0, 0, 0], 30);
  around(12, (x, z, a) => b(Y, 0.14, 0.02, 0.055, x * 0.69, 0.202, TZ + z * 0.69, [0, a, 0]));
  around(8, (x, z) => b(I, 0.045, 0.025, 0.045, x * 0.58, 0.205, TZ + z * 0.58));
  for (const s of LR) {
    const x = s * 0.175;
    b(O, 0.24, 0.13, 0.5, x, 0.265, TZ + 0.11); b(K, 0.25, 0.08, 0.13, x, 0.245, TZ + 0.31);
    c(S, 0.065, 0.1, x, 0.36, TZ); b(T, 0.19, 0.27, 0.22, x, 0.5, TZ); c(K, 0.08, 0.05, x, 0.58, TZ + 0.11, OUT); c(I, 0.07, 0.22, x, 0.63, TZ, SIDE);
    b(N, 0.13, 0.29, 0.14, x, 0.77, TZ); t(S, [[x, 0.42, TZ - 0.13], [x, 0.86, TZ - 0.09]], 0.028);
  }
  return p;
}
function body() { // The box: a little truck when folded, his chest when he stands.
  const { p, b, c, f } = kit(0.07), y = 0.65;
  p.add(box(0.74, 0.66, 0.8, 0.11, 2), T, [0, y, TZ]).add(box(0.755, 0.08, 0.815, 0.03, 1), K, [0, 0.69, TZ]);
  f(K, 0.54, 0.19, 0.07, 0.035, 0, 0.84, TZ + 0.4); f(C.glass, 0.46, 0.125, 0.05, 0.02, 0, 0.84, TZ + 0.425); b(K, 0.025, 0.13, 0.015, 0, 0.84, TZ + 0.44);
  p.add(plate(rect(0.56, 0.48, 0.09), 0.03, 0.01, { holes: [[[-0.24, -0.21], [-0.24, 0.21], [0.24, 0.21], [0.24, -0.21]]], steps: 1, back: false }), K, [0, 0.982, TZ], [-90, 0, 0]); b(C.ink, 0.48, 0.012, 0.42, 0, 0.978, TZ);
  for (const x of [-0.17, 0, 0.17]) p.add(ball(0.035, 8), C.amber, [x, 0.985, TZ + 0.285]);
  for (const s of LR) {
    c(I, 0.075, 0.17, s * 0.4, 0.8, TZ + 0.1, SIDE); p.add(ball(0.045, 10), C.lamp, [s * 0.29, 0.72, TZ + 0.385]);
    for (let i = 0; i < 3; i++) b(C.ink, 0.02, 0.035, 0.24, s * 0.372, 0.5 + i * 0.065, TZ - 0.03);
    for (const z of [TZ - 0.26, TZ + 0.26]) {
      const x = s * 0.4;
      p.add(lathe([[0.08, -0.06], [0.15, -0.066, 0.035], [0.15, 0.066, 0.035], [0.08, 0.06]], 14, 1, 1), U, [x, 0.35, z], SIDE);
      c(S, 0.085, 0.1, x, 0.35, z, SIDE); c(O, 0.035, 0.155, x, 0.35, z, SIDE);
      around(8, (u, v, a) => b(U, 0.11, 0.025, 0.04, x, 0.35 + v * 0.147, z + u * 0.147, [a, 0, 0]));
      p.add(ring(0.195, 0.165, 0.11, 0.008, 6, 0.5, 0), O, [s * 0.39, 0.35, z], SIDE);
    }
    c(S, 0.045, 0.42, s * 0.23, 0.77, TZ - 0.425, [0, 0, 0], 10); c(I, 0.055, 0.06, s * 0.23, 0.99, TZ - 0.425, [0, 0, 0], 10);
    c(C.stop, 0.038, 0.035, s * 0.25, 0.45, TZ - 0.4, OUT, 10);
  }
  f(N, 0.3, 0.26, 0.05, 0.025, 0, 0.69, TZ - 0.405, [0, 180, 0]);
  return p;
}
function arms() { // Folded they lie along his sides, pointing back.
  const { p, b, c } = kit(0.07), y = 0.8, z = TZ + 0.1;
  for (const s of LR) {
    const x = s * 0.515;
    c(O, 0.1, 0.11, x, y, z, SIDE, 18); c(S, 0.04, 0.03, s * 0.575, y, z, SIDE, 8);
    b(T, 0.1, 0.12, 0.2, x, y, z - 0.13); c(S, 0.07, 0.13, x, y, z - 0.25, SIDE);
    b(K, 0.125, 0.15, 0.2, x, y, z - 0.36); b(O, 0.13, 0.155, 0.035, x, y, z - 0.43);
    b(N, 0.13, 0.14, 0.12, x, y, z - 0.52);
    for (const d of [-0.04, 0.04]) b(I, 0.135, 0.05, 0.08, x, y + d, z - 0.57);
  }
  return p;
}
function head() {
  const { p, b, c, f } = kit(0.07), y = 0.8;
  c(S, 0.1, 0.24, 0, 0.65, TZ); p.add(box(0.46, 0.3, 0.4, 0.11, 2), T, [0, y, TZ]);
  f(K, 0.37, 0.23, 0.09, 0.04, 0, y - 0.01, TZ + 0.205); f(C.ink, 0.3, 0.13, 0.06, 0.015, 0, y + 0.015, TZ + 0.232);
  for (const s of LR) {
    c(C.glow, 0.043, 0.016, s * 0.074, y + 0.018, TZ + 0.243, OUT);
    c(O, 0.085, 0.08, s * 0.24, y, TZ, SIDE, 16); c(S, 0.04, 0.04, s * 0.285, y, TZ, SIDE, 10);
  }
  b(O, 0.11, 0.035, 0.02, 0, y - 0.085, TZ + 0.23); b(O, 0.1, 0.05, 0.34, 0, y + 0.152, TZ);
  c(S, 0.02, 0.09, 0, y + 0.21, TZ - 0.1, [0, 0, 0], 8); p.add(ball(0.042, 10), C.stop, [0, y + 0.26, TZ - 0.1]);
  return p;
}
function chest() { // One side is the truck's grill, the other his shining heart.
  const { p, b, c, g } = kit(0.07), y = 0.49, z = TZ + 0.41;
  p.add(plate(rect(0.5, 0.27, 0.06), 0.055, 0.014), O, [0, y, z]);
  for (let i = -1; i <= 1; i++) b(S, 0.28, 0.04, 0.03, 0, y + i * 0.07, z + 0.035);
  for (const s of LR) { g(S, 0.06, 0.038, 0.035, s * 0.19, y, z + 0.035, OUT, 14); c(C.lamp, 0.042, 0.03, s * 0.19, y, z + 0.03, OUT, 12); b(K, 0.09, 0.14, 0.02, s * 0.185, y, z - 0.035); }
  g(B, 0.105, 0.065, 0.04, 0, y, z - 0.04, OUT, 20); c(C.glow, 0.07, 0.035, 0, y, z - 0.038, OUT, 18);
  return p;
}

export default {
  id: "workshop", name: "Robots",
  spec: () => ({
    pulls: { lift: { stiff: 2.1, calm: 0.55 }, head: { stiff: 2.2, calm: 0.45 }, arms: { stiff: 1.8, calm: 0.55 }, up: { stiff: 1.8, calm: 0.5 }, chest: { stiff: 1.8, calm: 0.6 }, door: { stiff: 1.5, calm: 0.36 } },
    nodes: {
      hall: { part: hall() },
      door: { from: [0, 0.95, 0], part: door(), moves: [{ by: "door", go: [0, 0.47, 0] }] },
      cog: { from: [0, 2.93, 0.36], part: cogs(), axis: "z" },
      arm: { from: [1.83, 0.86, 0.2], part: arm() },
      fore: { up: "arm", from: [1.86, 2, 0.34], part: fore() },
      base: { from: [0, 0.14, TZ], part: base(), axis: "y" },
      body: { up: "base", from: [0, 0.35, TZ], part: body(), moves: [{ by: "lift", go: [0, 0.44, 0] }] },
      arms: { up: "body", from: [0, 0.8, TZ + 0.1], part: arms(), moves: [{ by: "arms", turn: ["x", -90] }, { by: "up", turn: ["x", -165] }] },
      head: { up: "body", from: [0, 0.65, TZ], part: head(), moves: [{ by: "head", go: [0, 0.36, 0] }] },
      chest: { up: "body", from: [0, 0.49, TZ + 0.41], part: chest(), moves: [{ by: "chest", turn: ["x", 180] }] },
    },
  }),
  live(rig, k) {
    const { base: table, body: trunk, head: skull, door: gate, arm: upper, fore: lower } = rig.nodes;
    const turn = new Spring(0, 0.62, 0.86), give = new Spring(0, 4, 0.3), dip = new Spring(0, 3.2, 0.35), look = new Spring(0, 1.3, 0.55), Q = new Quaternion();
    table.shift = new Vector3(); trunk.shift = new Vector3();
    let time = 0, go = -1, next = 0, shut = -1, wave = -1, speed = 0.9, glance = 1, smoke = 0.5, flash = 0.4, side = 1, wriggle = -1, fidget = 2;
    const stamp = () => { give.kick(-1.2); dip.kick(-1.8); k.play("thud", { gain: 0.45 }); for (const s of LR) k.puff([s * 0.18, 0.24, TZ + 0.34], 3, { size: 0.13, wide: 1.1 }); };
    // The show, moment by moment: it stands up, stretches, stamps, and is a truck again.
    const SHOW = [
      [0.2, () => { rig.to("lift", 1).to("chest", 1); k.play("clank", { gain: 0.55 }); }],
      [0.45, () => rig.to("arms", 1)],
      [0.62, () => rig.to("head", 1)],
      [1.02, () => { rig.to("up", 1); k.play("tada", { gain: 0.5 }); }],
      [1.5, stamp], [1.78, stamp],
      [1.98, () => rig.to("up", 0)],
      [2.2, () => rig.to("head", 0).to("arms", 0)],
      [2.4, () => { rig.to("lift", 0).to("chest", 0); k.play("clink", { gain: 0.55 }); }],
    ];
    return {
      touch(node) {
        const own = node === "door" || node === "cog" || node === "arm" || node === "fore";
        if (node === "door") { shut = 0; rig.to("door", 1).kick("door", 2); k.play("roll", { gain: 0.45 }); }
        else if (node === "cog") { speed = Math.min(14, speed + 7); k.play("ratchet", { gain: 0.5 }); }
        else if (own) { wave = wave < 0 ? 0 : wave > 1 ? 0.35 : wave; k.play("servo", { gain: 0.35, rate: 1.3 }); }
        if (go < 0) { go = 0; next = 0; dip.kick(-1.3); if (!k.calm) turn.to += TAU; k.play("servo", { gain: 0.5 }); }
        else if (!own) { dip.kick(-1.2); give.kick(-0.6); look.kick(5); k.play("clink", { gain: 0.4, rate: 1.3 }); }
      },
      step(dt, near) {
        time += dt;
        if (go >= 0) {
          go += dt;
          while (next < SHOW.length && go >= SHOW[next][0]) SHOW[next++][1]();
          if (go > 2.85) go = -1;
        }
        if (shut >= 0 && (shut += dt) > 0.75) { shut = -1; rig.to("door", 0); k.play("clack", { gain: 0.4 }); }
        gate.scale.y = 1 - 0.32 * clamp(rig.t.door.x, 0, 1.15);
        // The cogs run on; a touch sends them spinning.
        speed += ((near > 0.3 ? 0.9 : 0.1) - speed) * (1 - Math.exp(-dt * 1.2)); rig.nodes.cog.spin = (rig.nodes.cog.spin + speed * dt) % (TAU / 12);
        // The arm works in little bursts, or waves.
        let lift = 0, sway = 0, round = 0;
        if (wave >= 0) { wave += dt; const e = Math.sin(Math.PI * clamp(wave / 1.8)) ** 0.6; lift = -1.15 * e; sway = 0.5 * e * Math.sin(wave * 11); round = -0.2 * e; if (wave > 1.8) wave = -1; }
        else if (near > 0.35) {
          const at = time % 3.4, up = ease.inOut(clamp((at - 1.35) / 0.35)) * ease.inOut(clamp((3.3 - at) / 0.35));
          lift = -0.68 * up; round = -0.3 * up; sway = 0.16 * up * Math.sin(at * 7);
          if (at < 1.2) { lift += 0.075 * Math.abs(Math.sin(at * 13)) * Math.sin((Math.PI * at) / 1.2); if (!k.calm && Math.random() < dt * 4) k.spark([1.36, 1.02, 1.08], 2, { color: "#ffd35a", size: 0.035, fast: 0.6 }); }
        }
        lower.pose.setFromAxisAngle(AXIS.x, lift).multiply(Q.setFromAxisAngle(AXIS.z, sway)); upper.pose.setFromAxisAngle(AXIS.y, round);
        // The little one looks about; folded, it gives a wriggle and blinks its lamps.
        if (go >= 0) look.to = 0; else if ((glance -= dt) < 0) { glance = 1 + Math.random() * 2; look.to = near > 0.35 ? (Math.random() - 0.5) * 0.55 : 0; }
        if (go < 0 && near > 0.5 && !k.calm && (fidget -= dt) < 0) { fidget = 2.2 + Math.random() * 2.5; wriggle = 0; dip.kick(0.7); for (const s of LR) k.spark([s * 0.29, 0.73, TZ + 0.45], 3, { color: "#fff0a8", size: 0.04, fast: 0.4 }); }
        if (wriggle >= 0 && (wriggle += dt) > 0.7) wriggle = -1;
        look.step(dt); skull.pose.setFromAxisAngle(AXIS.y, look.x);
        trunk.pose.setFromAxisAngle(AXIS.y, wriggle < 0 ? 0 : 0.13 * Math.sin(wriggle * 18) * (1 - wriggle / 0.7));
        turn.step(dt); table.spin = turn.x; table.shift.y = give.step(dt); trunk.shift.y = dip.step(dt) + (k.calm ? 0 : 0.006 * near * Math.sin(time * 2.3));
        // Smoke from the chimney, and the warning lamps wink in turn.
        if (near > 0.4 && !k.calm) {
          if ((smoke -= dt) < 0) { smoke = 1.1 + Math.random() * 1.4; k.puff([-0.95, 3.82, -0.85], 2, { size: 0.17, wide: 0.3, up: 0.7 }); }
          if ((flash -= dt) < 0) { flash = 0.8; side = -side; k.spark([side * 1.5, 1.52, 0.45], 4, { color: "#ffb020", size: 0.05, fast: 0.5 }); }
        }
        rig.awake = true; rig.step(dt);
      },
    };
  },
};
