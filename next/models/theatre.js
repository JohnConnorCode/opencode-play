/* The little round open-air theatre: a velvet curtain that gathers to the sides, and somebody who jumps up through the floor. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, box, can, lathe, plate, rect, ring, star, tube } from "../engine/shape.js";
import { Spring, clamp, ease, mix, ramp } from "../engine/move.js";
import { Quaternion, Vector3 } from "../engine/three.js";

const TAU = Math.PI * 2, X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), FLAT = [90, 0, 0], SIDE = [0, 0, 90];
const Q = new Quaternion(), FLOOR = 0.46, GZ = -0.14; // The stage's top, and where the trapdoor is.
const T = (w, h, d) => box(w, h, d, 0, 0); // What is too thin to show an edge.
const S = (w, h, d, r = 0.02) => plate(rect(w, h, r), d, Math.min(r * 0.6, d * 0.3), { steps: 1, rim: 1 });
const line = (p, paint, points, r, sides = 6, smooth = 0) => p.add(tube(points, r, r, { sides, smooth }), paint);
const band = (r, h = 0.035, seg = 12) => can(r, h, 0.012, seg);
const cone = (r, h, seg = 7) => lathe([[r, 0], [r * 0.45, h * 0.6, r * 0.3], [0, h]], seg, 1, 1);
const arc = (r, y, z, n, from = 0, to = Math.PI) => [...Array(n + 1)].map((_, i) => { const a = from + ((to - from) * i) / n; return [Math.cos(a) * r, y + Math.sin(a) * r, z]; });

/* A cloth with true deep folds, from x0 to x1: low and high are its edges, u runs 0…1 across. */
const fold = (u, waves) => Math.sin(u * waves * TAU);
const drape = (x0, x1, low, high, z, deep, waves, seg = 30) => bend(ring(1, 0.9, 1, 0.02, seg, 0.998, 0.501), ([x, y, w]) => {
  const u = (Math.atan2(x, w) + Math.PI) / TAU, v = clamp(y + 0.5), a = low(u);
  return [mix(x0, x1, u), mix(a, high(u), v), z + (Math.hypot(x, w) - 0.95) * 0.45 + fold(u, waves) * deep * (1.25 - 0.5 * v)];
});
// What the draught moves: nothing at the top, most at the hem.
const blow = (paint) => like(paint, { s: "leaf", sway: (x, y) => clamp((2.6 - y) / 2.2) * 0.55 });
const VELVET = blow(C.velvet), FRINGE = blow(C.gold), hem = (u) => 0.53 + 0.022 * fold(u, 5);

function curtain(s) { // s: -1 the left half, 1 the right one.
  const p = new Part(), x0 = s < 0 ? -1.17 : -0.02, x1 = s < 0 ? 0.02 : 1.17, z = s < 0 ? 0.17 : 0.2, deep = 0.07;
  p.add(drape(x0, x1, hem, () => 2.85, z, deep, 5), VELVET);
  const at = (u, y) => [mix(x0, x1, u), y, z + fold(u, 5) * deep * 1.22 + 0.02];
  line(p, FRINGE, [...Array(21)].map((_, i) => at(i / 20, hem(i / 20) + 0.04)), 0.032, 5);
  for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9; p.add(cone(0.038, 0.11, 6), FRINGE, at(u, hem(u) + 0.04), [180, 0, 0]); }
  const edge = s < 0 ? 0.99 : 0.01;
  line(p, FRINGE, [0.56, 1.7, 2.8].map((y) => at(edge, y)), 0.028, 5);
  return p;
}

function ground() {
  const p = new Part();
  p.add(lathe([[2.08, -0.4], [2.15, 0, 0.07], [2.06, 0.09, 0.05], [0, 0.09]], 40), C.stone);
  p.add(lathe([[1.98, 0.04], [1.94, 0.1, 0.02], [0, 0.1]], 36), C.sand);
  // The round stage: boards, a golden lip, little posts round its skirt.
  p.add(lathe([[1.53, 0.08], [1.55, 0.38, 0.03], [1.6, 0.41, 0.02], [1.54, FLOOR, 0.05], [0, FLOOR]], 32), C.plank, [0, 0, -0.25]);
  p.add(lathe([[1.55, 0.365], [1.605, 0.39, 0.02], [1.55, 0.415]], 32, 1, 1), C.gold, [0, 0, -0.25]).add(lathe([[1.54, 0.09], [1.59, 0.13, 0.02], [1.54, 0.17]], 32, 1, 1), C.darkwood, [0, 0, -0.25]);
  for (let i = -5; i <= 5; i++) { const x = i * 0.26, h = Math.sqrt(1.5 * 1.5 - x * x); p.add(T(0.035, 0.006, h * 2), C.darkwood, [x, FLOOR + 0.001, -0.25]); }
  for (let i = -3; i <= 3; i++) { const a = i * 0.44; p.add(S(0.09, 0.22, 0.05, 0.035), i % 2 ? C.red : C.cream, [Math.sin(a) * 1.545, 0.25, -0.25 + Math.cos(a) * 1.545], [0, (a * 180) / Math.PI, 0]); }
  // Foot lamps, each in its brass shell.
  const shell = lathe([[0.05, 0], [0.09, 0.07, 0.02], [0.06, 0.065], [0, 0.03]], 7, 1, 1);
  for (let i = -3; i <= 3; i++) { const a = i * 0.24, x = Math.sin(a) * 1.43, z = -0.25 + Math.cos(a) * 1.43; p.add(shell, C.brass, [x, FLOOR - 0.01, z]).add(ball(0.055, 6), i % 2 ? C.warm : C.lamp, [x, FLOOR + 0.07, z]); }
  // The trapdoor.
  p.add(can(0.4, 0.012, 0, 16), C.hole, [0, FLOOR + 0.002, GZ]).add(lathe([[0.45, 0], [0.43, 0.026, 0.01], [0.39, 0.012]], 24, 1, 1), C.brass, [0, FLOOR, GZ]);
  // Four drums to sit on.
  const zig = [...Array(13)].map((_, i) => { const a = (i / 12) * TAU; return [Math.sin(a) * 0.168, i % 2 ? 0.045 : 0.185, Math.cos(a) * 0.168]; });
  [[-1.12, 1.5], [-0.42, 1.72], [0.42, 1.72], [1.12, 1.5]].forEach(([x, z], i) => {
    p.add(can(0.155, 0.2, 0.02, 10), i % 2 ? C.teal : C.red, [x, 0.2, z]).add(band(0.148, 0.03, 10), C.cream, [x, 0.315, z]);
    for (const y of [0.125, 0.29]) p.add(band(0.17, 0.035, 9), C.gold, [x, y, z]);
    p.add(tube(zig, 0.011, 0.011, { sides: 4, smooth: 0, caps: false }), C.cream, [x, 0.092, z]);
  });
  return p;
}

function house() { // The columns, the half-round front, the painted sky.
  const p = ground();
  const column = lathe([[0.19, 0], [0.2, 0.1, 0.03], [0.14, 0.13, 0.02], [0.17, 0.22, 0.05], [0.095, 0.32, 0.03], [0.14, 0.7, 0.2], [0.095, 1.3, 0.1], [0.135, 1.42, 0.04], [0.095, 1.52, 0.02], [0.095, 1.82, 0.04], [0.16, 1.92, 0.02], [0.2, 2.0, 0.02], [0, 2.02]], 14, 1, 1);
  for (const s of [-1, 1]) {
    p.add(column, C.cream, [s * 1.3, FLOOR, 0.25]);
    for (const [y, r] of [[0.12, 0.2], [1.42, 0.145], [1.94, 0.19]]) p.add(band(r, 0.045, 10), C.gold, [s * 1.3, FLOOR + y, 0.25]);
    p.add(S(0.46, 0.09, 0.4, 0.03), C.gold, [s * 1.32, 2.5, 0.25]);
    // The arm a spot lamp sits on.
    line(p, C.iron, [[s * 1.36, 1.72, 0.3], [s * 1.6, 1.74, 0.45], [s * 1.76, 1.82, 0.52]], 0.035, 8);
    p.add(band(0.07, 0.05, 8), C.brass, [s * 1.76, 1.83, 0.52]);
    // A side cloth, from the column back to the sky.
    p.add(drape(-0.4, 0.4, () => 0.47, () => 2.5, 0, 0.045, 3, 12), C.velvet, [s * 1.34, 0, -0.3], [0, 90, 0]);
  }
  const R = 1.56, r = 1.15;
  p.add(plate([...arc(R, 0, 0, 16), ...arc(r, 0, 0, 12).reverse()].map(([x, y]) => [x, y]), 0.28, 0.035, { steps: 1, rim: 1 }), C.red, [0, 2.53, 0.24]);
  line(p, C.gold, arc(R, 2.53, 0.37, 18), 0.055); line(p, C.gold, arc(r + 0.015, 2.53, 0.39, 16), 0.042, 5);
  for (const s of [-1, 1]) p.add(S(0.44, 0.08, 0.34, 0.03), C.gold, [s * 1.355, 2.53, 0.24]);
  // Thirteen bulbs in their sockets.
  const socket = lathe([[0.085, 0], [0.075, 0.035, 0.012], [0.04, 0.03], [0, 0.02]], 6, 1, 1);
  arc(1.36, 2.53, 0.375, 10, 0.19, Math.PI - 0.17).forEach(([x, y, z], i) => p.add(socket, C.brass, [x, y, z], FLAT).add(ball(0.058, 6), i % 2 ? C.warm : C.lamp, [x, y, z + 0.055]));
  // The scalloped cloth that hangs in the arch.
  const x = (u) => mix(-1.13, 1.13, u), lower = (u) => 2.62 - 0.14 * Math.abs(Math.sin(u * 5 * Math.PI));
  p.add(drape(-1.13, 1.13, lower, (u) => Math.max(lower(u) + 0.12, 2.53 + Math.sqrt(Math.max(0, r * r - x(u) * x(u)))), 0.34, 0.035, 7, 36), C.felt);
  line(p, C.gold, [...Array(29)].map((_, i) => [x(i / 28), lower(i / 28) + 0.025, 0.35 + fold(i / 28, 7) * 0.043]), 0.026, 4);
  for (let i = 1; i < 5; i++) p.add(ball(0.055, 6), C.gold, [x(i / 5), 2.63, 0.39]);
  // The big star on top.
  p.add(can(0.07, 0.2, 0.02, 8), C.brass, [0, 4.14, 0.24]).add(plate(star(0.4, 0.2, 0.05), 0.13, 0.045, { steps: 1 }), C.gold, [0, 4.53, 0.24]).add(ball(0.085, 10), C.lamp, [0, 4.53, 0.31]);
  // The sky at the back: a moon, stars, hills in two rows; boards and braces behind.
  const back = [[-1.36, FLOOR], [1.36, FLOOR], ...arc(1.36, 2.25, 0, 14).map(([x, y]) => [x, y])];
  p.add(plate(back, 0.07, 0.015, { steps: 1, rim: 1 }), C.navy, [0, 0, -0.72]).add(plate(back, 0.05, 0.012, { steps: 1, rim: 1 }), C.plank, [0, 0, -0.775]);
  line(p, C.gold, [[-1.36, FLOOR, -0.74], ...arc(1.36, 2.25, -0.74, 12, Math.PI, 0), [1.36, FLOOR, -0.74]], 0.045, 5);
  p.add(plate([...arc(0.26, 0, 0, 8, -1.9, 1.9), [-0.01, 0.13, 0.08], [0.06, 0, 0.1], [-0.01, -0.13, 0.08]].map(([x, y, r]) => [x, y, r > 0.001 ? r : 0.01]), 0.04, 0.006, { steps: 1, rim: 1, back: false }), C.lamp, [0.55, 2.3, -0.67], [0, 0, 20]);
  const spark = plate(star(0.075, 0.033, 0.008), 0.035, 0.008, { steps: 1, back: false });
  for (const [a, b] of [[-0.75, 2.45], [-0.3, 2.05], [-0.95, 1.85], [0.1, 2.6], [0.95, 1.8]]) p.add(spark, C.yellow, [a, b, -0.675]);
  p.add(plate([[-1.33, 0.47], [1.33, 0.47], [1.33, 1.3], [0.9, 1.6, 0.3], [0.35, 1.1, 0.3], [-0.25, 1.75, 0.4], [-0.85, 1.15, 0.3], [-1.33, 1.45]], 0.05, 0.012, { steps: 2, back: false }), C.violet, [0, 0, -0.665]);
  p.add(plate([[-1.32, 0.47], [1.32, 0.47], [1.32, 1.15], [0.75, 0.8, 0.4], [0.2, 1.12, 0.35], [-0.5, 0.75, 0.4], [-1.32, 1.05]], 0.05, 0.012, { steps: 2, back: false }), C.blue, [0, 0, -0.615]);
  for (const s of [-1, 1]) p.add(T(0.1, 2.5, 0.05), C.beam, [0, 1.7, -0.815], [0, 0, s * 42]).add(T(0.1, 2.5, 0.05), C.post, [s * 1.1, 1.71, -0.81]);
  for (const y of [0.75, 2.55]) p.add(T(2.5, 0.11, 0.05), C.wood, [0, y, -0.825]);
  // Where the ropes run in.
  for (const s of [-1, 1]) p.add(S(0.14, 0.24, 0.14, 0.04), C.brass, [s * 1.06, 3.1, 0.44]);
  return p;
}

function ropes() {
  const p = new Part();
  for (const s of [-1, 1]) {
    const x = s * 1.06, z = 0.475;
    line(p, C.gold, [[x, 3.2, z], [x, 1.42, z]], 0.03);
    for (const y of [1.95, 2.45]) p.add(ball(0.046, 6), C.brass, [x, y, z]);
    p.add(ball(0.072, 8), C.gold, [x, 1.4, z]).add(band(0.062, 0.04, 8), C.red, [x, 1.33, z]).add(lathe([[0, 0], [0.11, 0.01, 0.02], [0.05, 0.17, 0.03], [0, 0.19]], 9, 1, 1), C.gold, [x, 1.13, z]);
  }
  return p;
}

function spot(s) { // A lamp in a fork, looking along +z.
  const p = new Part(), x = s * 1.76, y = 2.04, z = 0.52;
  p.add(lathe([[0, -0.14], [0.09, -0.13, 0.05], [0.13, -0.05, 0.03], [0.14, 0.11, 0.02], [0.17, 0.14, 0.02], [0.135, 0.16], [0, 0.15]], 11, 1, 1), C.navy, [x, y, z], FLAT);
  p.add(ring(0.165, 0.115, 0.045, 0.015, 11), C.brass, [x, y, z + 0.15], FLAT).add(can(0.12, 0.02, 0, 11), C.lamp, [x, y, z + 0.145], FLAT);
  line(p, C.brass, [[x - 0.17, y, z], [x - 0.15, y - 0.16, z], [x + 0.15, y - 0.16, z], [x + 0.17, y, z]], 0.022, 6);
  for (const k of [-1, 1]) p.add(can(0.038, 0.06, 0.01, 8), C.brass, [x + k * 0.155, y, z], SIDE);
  p.add(can(0.035, 0.08, 0.01, 8), C.iron, [x, y - 0.19, z]);
  for (let i = 0; i < 2; i++) p.add(band(0.128 - i * 0.008, 0.022, 9), C.iron, [x, y, z - 0.03 - i * 0.04], FLAT);
  return p;
}

// ---------- who comes up ----------
const eyes = (p, x, y, z, r) => { for (const s of [-1, 1]) p.add(ball(r, 9), C.white, [s * x, y, z]).add(ball(r * 0.62, 7), C.ink, [s * x * 0.95, y, z + r * 0.6]).add(ball(r * 0.22, 6), C.white, [s * x * 0.95 + r * 0.22, y + r * 0.25, z + r * 1.16]); };

function dragon() {
  const p = new Part(), z = GZ, G = C.green;
  p.add(ball(0.31, 14), G, [0, 0.83, z], [0, 0, 0], [1, 1.08, 0.94]).add(ball(0.245, 13), C.cream, [0, 0.79, z + 0.14], [0, 0, 0], [0.9, 1.08, 0.7]);
  for (const y of [0.72, 0.88]) line(p, C.yellow, [[-0.14, y, z + 0.29], [0, y - 0.02, z + 0.318], [0.14, y, z + 0.29]], 0.018, 5, 3);
  p.add(ball(0.265, 14), G, [0, 1.31, z + 0.02]).add(ball(0.165, 12), G, [0, 1.23, z + 0.23], [0, 0, 0], [1.15, 0.76, 1]);
  eyes(p, 0.115, 1.43, z + 0.2, 0.092);
  line(p, C.dark, [[-0.12, 1.2, z + 0.37], [0, 1.155, z + 0.39], [0.12, 1.2, z + 0.37]], 0.018, 5, 3);
  for (const s of [-1, 1]) {
    p.add(ball(0.022, 6), C.ink, [s * 0.07, 1.275, z + 0.385]).add(ball(0.04, 6), C.pink, [s * 0.19, 1.26, z + 0.2]);
    p.add(cone(0.06, 0.17), C.cream, [s * 0.14, 1.5, z - 0.02], [-10, 0, -s * 25]).add(cone(0.08, 0.16), G, [s * 0.24, 1.36, z - 0.03], [0, 0, -s * 75]);
    p.add(ball(0.14, 10), G, [s * 0.2, 0.63, z + 0.04]).add(ball(0.11, 10), G, [s * 0.21, 0.53, z + 0.18], [0, 0, 0], [1, 0.65, 1.25]);
    for (const k of [-1, 1]) p.add(ball(0.033, 6), C.cream, [s * 0.21 + k * 0.045, 0.505, z + 0.3]);
    line(p, G, [[s * 0.24, 0.99, z + 0.04], [s * 0.37, 0.9, z + 0.14], [s * 0.34, 0.82, z + 0.25]], 0.065, 6, 2);
  }
  for (const [y, d, a] of [[1.57, -0.06, -15], [1.45, -0.19, -55], [1.0, -0.3, -75], [0.83, -0.32, -90]]) p.add(cone(0.065, 0.13), C.orange, [0, y, z + d], [a, 0, 0]);
  p.add(tube([[0.05, 0.66, z - 0.22], [0.34, 0.54, z - 0.25], [0.47, 0.62, z - 0.08], [0.47, 0.84, z]], 0.11, 0.035, { sides: 7, smooth: 3 }), G).add(cone(0.085, 0.16), C.orange, [0.47, 0.81, z], [15, 0, -5]);
  return p;
}

function wings() {
  const p = new Part(), y = 1.04, z = GZ - 0.3;
  const web = [[0.04, -0.08, 0.02], [0.26, -0.1, 0.03], [0.36, -0.02], [0.48, -0.08, 0.03], [0.55, 0.06], [0.68, 0.05, 0.02], [0.66, 0.34, 0.09], [0.34, 0.36, 0.12], [0.04, 0.1, 0.02]];
  for (const s of [-1, 1]) {
    const flip = s < 0 ? [-1, 1, 1] : [1, 1, 1];
    p.add(plate(web, 0.035, 0.012, { steps: 1, rim: 1 }), C.orange, [0, y, z], [0, 0, 0], flip);
    line(p, C.green, [[s * 0.05, y + 0.08, z], [s * 0.35, y + 0.36, z], [s * 0.66, y + 0.34, z]], 0.035, 6, 2);
    for (const [a, b] of [[0.48, -0.06], [0.27, -0.08]]) line(p, C.yellow, [[s * 0.35, y + 0.35, z + 0.022], [s * a, y + b, z + 0.022]], 0.019, 5);
  }
  return p;
}

function rabbit() {
  const p = new Part(), z = GZ, W = C.white;
  p.add(ball(0.26, 12), W, [0, 0.8, z], [0, 0, 0], [1, 1.12, 0.92]).add(ball(0.235, 12), W, [0, 1.23, z + 0.03]);
  eyes(p, 0.085, 1.29, z + 0.22, 0.055);
  p.add(ball(0.036, 8), C.pink, [0, 1.19, z + 0.27]).add(S(0.07, 0.07, 0.035), W, [0, 1.11, z + 0.25]).add(T(0.008, 0.06, 0.008), C.ink, [0, 1.11, z + 0.27]);
  for (const s of [-1, 1]) {
    p.add(ball(0.085, 8), W, [s * 0.06, 1.15, z + 0.19], [0, 0, 0], [1, 0.8, 0.9]).add(ball(0.04, 6), C.pink, [s * 0.17, 1.19, z + 0.18], [0, 0, 0], [1, 0.7, 0.7]);
    p.add(ball(0.1, 9), W, [s * 0.18, 1.62, z], [0, 0, -s * 15], [0.82, 2.6, 0.6]).add(ball(0.06, 8), C.pink, [s * 0.18, 1.63, z + 0.043], [0, 0, -s * 15], [0.75, 3.1, 0.45]);
    line(p, C.ink, [[s * 0.11, 1.16, z + 0.25], [s * 0.28, 1.17, z + 0.23]], 0.009, 4);
    line(p, W, [[s * 0.2, 0.96, z + 0.05], [s * 0.3, 0.83, z + 0.16], [s * 0.19, 0.78, z + 0.26]], 0.065, 6, 2);
    p.add(ball(0.11, 8), W, [s * 0.15, 0.53, z + 0.14], [0, s * 12, 0], [0.95, 0.65, 1.45]);
    p.add(cone(0.075, 0.13, 6), C.red, [0, 0.99, z + 0.23], [0, 0, s * 90]);
  }
  p.add(ball(0.045, 8), C.red, [0, 0.99, z + 0.24]).add(ball(0.11, 7), W, [0, 0.68, z - 0.24]);
  for (const y of [0.87, 0.76]) p.add(ball(0.026, 6), C.gold, [0, y, z + 0.24]);
  // The black hat.
  p.add(band(0.2, 0.04, 14), C.ink, [0, 1.45, z + 0.02]).add(can(0.125, 0.26, 0.02, 13, 0.14), C.ink, [0, 1.59, z + 0.02]).add(band(0.143, 0.06, 13), C.red, [0, 1.5, z + 0.02]);
  return p;
}

function robot() {
  const p = new Part(), z = GZ;
  p.add(box(0.44, 0.44, 0.32, 0.1, 1), C.teal, [0, 0.86, z]).add(S(0.32, 0.28, 0.05, 0.06), C.cream, [0, 0.86, z + 0.16]).add(can(0.08, 0.1, 0.02, 12), C.iron, [0, 1.11, z]);
  [C.stop, C.amber, C.go].forEach((c, i) => p.add(ball(0.035, 6), c, [-0.085 + i * 0.085, 0.93, z + 0.19]));
  p.add(band(0.065, 0.03), C.brass, [0, 0.81, z + 0.19], FLAT).add(T(0.09, 0.022, 0.015), C.ink, [0, 0.81, z + 0.19], [0, 0, 35]);
  p.add(box(0.5, 0.34, 0.34, 0.12, 1), C.orange, [0, 1.31, z]).add(S(0.38, 0.22, 0.05, 0.08), C.navy, [0, 1.31, z + 0.17]);
  for (const s of [-1, 1]) {
    p.add(band(0.066, 0.035, 9), C.brass, [s * 0.09, 1.33, z + 0.2], FLAT).add(ball(0.044, 8), C.glow, [s * 0.09, 1.33, z + 0.215]);
    p.add(can(0.07, 0.07, 0.02, 9), C.yellow, [s * 0.27, 1.31, z], SIDE);
    line(p, C.steel, [[s * 0.23, 0.97, z], [s * 0.36, 0.89, z + 0.05], [s * 0.34, 0.72, z + 0.16]], 0.045, 6);
    p.add(ball(0.065, 8), C.orange, [s * 0.23, 0.98, z]).add(ring(0.07, 0.035, 0.06, 0.018, 8, 0.75, 0.12), C.iron, [s * 0.34, 0.67, z + 0.18], FLAT);
    p.add(can(0.065, 0.18, 0.015, 10), C.steel, [s * 0.13, 0.6, z]).add(S(0.18, 0.26, 0.1, 0.06), C.navy, [s * 0.13, 0.52, z + 0.03], FLAT);
  }
  p.add(T(0.16, 0.022, 0.012), C.glow, [0, 1.24, z + 0.2]);
  line(p, C.steel, [[0, 1.47, z], [0, 1.6, z]], 0.02, 6); p.add(ball(0.055, 10), C.stop, [0, 1.63, z]).add(band(0.04, 0.03, 8), C.brass, [0, 1.5, z]);
  return p;
}

export default {
  id: "theatre", name: "Theatre",
  spec: () => ({
    pulls: { open: { stiff: 1.1, calm: 0.62 }, rope: { stiff: 2.2, calm: 0.35 }, aim: { stiff: 1.1, calm: 0.55 }, up: { stiff: 1.7, calm: 0.42 }, wing: { stiff: 2, calm: 0.35 } },
    nodes: {
      theatre: { part: house() },
      left: { from: [-1.17, 1.6, 0.17], part: curtain(-1) },
      right: { from: [1.17, 1.6, 0.2], part: curtain(1) },
      ropes: { from: [0, 3.1, 0.475], part: ropes(), moves: [{ by: "rope", go: [0, -0.2, 0] }] },
      spotl: { from: [-1.76, 2.04, 0.52], part: spot(-1) },
      spotr: { from: [1.76, 2.04, 0.52], part: spot(1) },
      dragon: { from: [0, FLOOR, GZ], part: dragon() },
      wings: { up: "dragon", from: [0, 1.04, GZ - 0.3], part: wings() },
      rabbit: { from: [0, FLOOR, GZ], part: rabbit() },
      robot: { from: [0, FLOOR, GZ], part: robot() },
    },
  }),
  live(rig, k) {
    const { nodes, t } = rig, VOICE = { dragon: "dino", rabbit: "squeak", robot: "beep" };
    const sway = new Spring(0, 1.4, 0.16), look = new Spring(0, 1.3, 0.22), hop = new Spring(0, 2.3, 0.18);
    let time = 0, go = -1, shows = 0, who = "dragon", scan = 0, rest = 0, peeking = false;
    for (const n of ["dragon", "rabbit", "robot"]) { nodes[n].visible = false; nodes[n].shift = new Vector3(0, -0.92, 0); nodes[n].scale.setScalar(0.66); }
    nodes.wings.visible = false; // They go wherever the dragon goes.
    const passed = (s, from) => go >= s && from < s;
    // Every second time somebody else: a rabbit, next time a robot.
    const next = () => (shows % 2 ? (shows % 4 === 1 ? "rabbit" : "robot") : "dragon");
    const rise = (to, calm) => { t.up.calm = calm; rig.to("up", to); };
    const start = () => {
      who = next(); shows++; go = 0; peeking = false; rise(0, 0.8);
      for (const n of ["dragon", "rabbit", "robot"]) if (n !== who) nodes[n].visible = false;
      rig.to("open", 1).to("rope", 1).to("aim", 1).kick("open", -0.9);
    };
    return {
      touch(node) {
        rest = 0;
        if (node === "left" || node === "right") { sway.kick(node === "left" ? 1.6 : -1.6); k.play("swish", { gain: 0.45 }); }
        else if (node === "ropes") { rig.kick("rope", 7); k.play("bell", { gain: 0.35, rate: 1.3 }); }
        else if (node === "spotl" || node === "spotr") { look.kick(node === "spotl" ? 5 : -5); k.play("click", { gain: 0.5 }); }
        else if (VOICE[node] && nodes[node].visible) { hop.kick(2.4); k.play(VOICE[node], { gain: 0.45 }); }
        else k.play("tap", { gain: 0.5 });
        if (go >= 0) { hop.kick(1.2); sway.kick(0.6); look.kick(1); rig.kick("rope", 2); return; }
        start(); k.play("drum", { gain: 0.55 });
      },
      step(dt, near) {
        time += dt; const from = go, calm = k.calm ? 0.25 : 1;
        if (go >= 0) {
          go += dt; rest = 0;
          if (passed(0.3, from)) rig.to("rope", 0);
          if (passed(0.7, from)) { nodes[who].visible = true; rise(1, 0.42); k.play("boing", { gain: 0.5 }); k.puff([0, FLOOR + 0.1, GZ + 0.3], 7, { size: 0.16, wide: 0.9, up: 0.5 }); }
          if (passed(1.7, from)) { rig.to("wing", 1); hop.kick(1.6); k.play("tada", { gain: 0.55 }); k.spark([0, 2, 0.1], 26, { color: "#ffd45a", size: 0.09, fast: 2.2 }); }
          if (passed(2.4, from)) { rise(0, 0.8); rig.to("wing", 0); k.play("whoosh", { gain: 0.3 }); }
          if (passed(2.65, from)) rig.to("open", 0).to("aim", 0);
          if (go > 3.1) go = -1;
        } else rest += dt;
        // Left alone, whoever comes next has a look through the curtain.
        const look2 = go < 0 && near > 0.3 && !k.calm && rest % 9 > 7;
        if (look2 !== peeking && go < 0) { peeking = look2; if (look2) { who = next(); nodes[who].visible = true; } rig.to("open", look2 ? 0.22 : 0); rise(look2 ? 0.55 : 0, 0.8); }
        sway.step(dt); look.step(dt); hop.step(dt);
        // Cloth: gathered toward the outer edge, its folds narrow and deep.
        const open = clamp(t.open.x, -0.05, 1.08), breath = 0.008 * Math.sin(time * 1.3) * calm * (1 - open);
        for (const [name, s] of [["left", 1], ["right", -1]]) nodes[name].scale.set(1 - 0.76 * open + breath * s + sway.x * 0.09 * s, 1, 1 + 0.55 * open + Math.abs(sway.x) * 0.3);
        // The lamps look about, and all look to the middle for the show. After it they hold still for a moment.
        if (go < 0) scan += dt * ramp(rest, 3, 5);
        const aim = t.aim.x, idle = (0.25 + 0.75 * near) * calm;
        for (const [name, s] of [["spotl", 1], ["spotr", -1]]) {
          const o = nodes[name], free = s * -0.25 + idle * (0.42 * Math.sin(scan * 0.8 + s) + 0.16 * Math.sin(scan * 2.1 + s * 2));
          o.pose.setFromAxisAngle(Y, mix(free, s * 1.85, aim) + look.x * 0.3 * s).multiply(Q.setFromAxisAngle(X, mix(0.1 + 0.12 * Math.sin(scan * 1.3 + s), 0.32, aim)));
        }
        nodes.ropes.pose.setFromAxisAngle(X, 0.012 * Math.sin(time * 1.1) * idle);
        // Up through the floor, a turn, wings, a bow, and down.
        const o = nodes[who];
        if (o.visible) {
          const up = t.up.x, turn = ease.inOut(ramp(go, 1.05, 1.65)), bow = ease.inOut(ramp(go, 2.0, 2.2)) - ease.inOut(ramp(go, 2.25, 2.45)), small = 0.66 + 0.34 * clamp(up);
          o.shift.y = -0.92 * (1 - Math.max(up, -0.03)) + Math.max(0, hop.x) * 0.3;
          o.scale.set(small * (1 - hop.x * 0.12), small * (1 + hop.x * 0.18), small);
          o.pose.setFromAxisAngle(Y, go < 0 ? 0 : turn * TAU).multiply(Q.setFromAxisAngle(X, bow * 0.45));
          if (!peeking && (go < 0 || go > 2.4) && up < 0.02) o.visible = false;
        }
        const w = t.wing.x;
        nodes.wings.visible = nodes.dragon.visible;
        nodes.wings.scale.set(0.34 + 0.84 * w, 0.8 + 0.2 * w, 1);
        nodes.wings.pose.setFromAxisAngle(X, 0.2 * w * Math.sin(time * 14));
        rig.awake = true;
        rig.step(dt);
      },
    };
  },
};
