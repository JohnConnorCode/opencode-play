/* Rex: a green monster truck, and a tyrannosaur. Written down as the truck stands: front toward +z, his left at +x, wheels on y = 0.
   As a robot: the cab is his chest, the hood his head and the chrome bumper his jaw, the front axle his hips with the big wheels on them,
   the back of the frame his legs with the other wheels at his heels, the load bed his tail.
   New sound: "roar": a big, warm, happy dinosaur roar, round and not sharp, about one second. */
import { Part, ball, bend, box, brick, can, disc, lathe, plate, rect, ring, star, taper } from "../engine/shape.js";
import { Quaternion, Vector3 } from "../engine/three.js";

export const PAINT = {
  main: { c: "#3fae3a", r: 0.3 }, deep: { c: "#278a2c", r: 0.34 }, cream: { c: "#fff0d4", r: 0.34 }, yellow: { c: "#ffc21f", r: 0.32 }, orange: { c: "#ff6f1a", r: 0.32 }, navy: { c: "#22304e", r: 0.46 }, ink: { c: "#141b2c", r: 0.6 },
  steel: { c: "#d3dae4", r: 0.14, m: 0.95 }, iron: { c: "#6d7788", r: 0.38, m: 0.9 }, rubber: { c: "#20242e", r: 0.9 }, tongue: { c: "#ff6a5c", r: 0.45 }, glass: { c: "#1b4257", r: 0.05 },
  lamp: { c: "#fff3cf", r: 0.2, g: 1 }, amber: { c: "#ff9d1f", r: 0.25, g: 0.7 }, red: { c: "#ff2f24", r: 0.25, g: 0.7 }, eye: { c: "#9dfbff", r: 0.2, g: 1 }, white: { c: "#ffffff", r: 0.1, g: 1 },
};
const P = PAINT, ALONG_X = [0, 0, -90], ALONG_Z = [90, 0, 0];
const axle = (p, r, long, paint, at, b = 0.025, seg = 20) => p.add(can(r, long, b, seg), paint, at, ALONG_X);
// A small round tooth or claw, its tip toward +y.
const tooth = (r, h) => lathe([[0, 0], [r, 0, 0.012], [r * 0.62, h * 0.7, 0.04], [0, h]], 10, 1, 1);
// A coil spring along y.
const coil = (p, r, from, long, n, at, turn) => { const q = new Part(); for (let i = 0; i < n; i++) q.add(ring(r, r - 0.05, (long / n) * 0.52, 0.018, 16), P.yellow, [0, from + ((i + 0.5) * long) / n, 0]); p.join(q, at, turn); };
// Flames painted along a side: front at +x of the outline, tongues toward the back.
const FLAME = [[0.5, -0.19, 0.05], [0.52, 0.12, 0.12], [0.3, 0.21, 0.1], [0.04, 0.1, 0.05], [-0.5, 0.2, 0.01], [-0.12, 0.02, 0.04], [-0.42, -0.02, 0.01], [-0.05, -0.08, 0.04], [-0.36, -0.2, 0.01], [0.14, -0.18, 0.05]];
const flames = (p, x, y, z, k, s) => {
  for (const [paint, size, d] of [[P.orange, 1, 0], [P.yellow, 0.62, 0.012]]) {
    const o = FLAME.map(([a, b, r]) => [(a * size + (1 - size) * 0.42) * k, b * size * k, r * size * k]);
    p.add(plate(o, 0.016, 0.004, { rim: 0, back: false }), paint, [x + s * d, y, z], [0, s * 90, 0], [-s, 1, 1]);
  }
};

// ---------- his wheels: huge and knobbly ----------
const R = 0.65, W = 0.48;
function wheel() {
  const p = new Part(), h = W / 2;
  p.add(lathe([[0.34, -h + 0.04], [0.38, -h, 0.03], [R - 0.13, -h, 0.09], [R - 0.07, -h * 0.55, 0.04], [R - 0.07, h * 0.55, 0.04], [R - 0.13, h, 0.09], [0.38, h, 0.03], [0.34, h - 0.04]], 30, 1, 1), P.rubber, [0, 0, 0], ALONG_X);
  const lug = box(0.14, 0.1, 0.25, 0.035, 1);
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, s = i % 2 ? 1 : -1; p.add(lug, P.rubber, [s * 0.11, Math.cos(a) * (R - 0.055), Math.sin(a) * (R - 0.055)], [(a * 180) / Math.PI, s * 24, 0]); }
  p.add(lathe([[0, -h * 0.5], [0.3, -h * 0.5], [0.355, h * 0.7, 0.02], [0.39, h * 0.95, 0.02], [0.35, h, 0.015], [0.3, h * 0.55, 0.03], [0, h * 0.5]], 26, 1, 1), P.steel, [0, 0, 0], ALONG_X);
  axle(p, 0.17, 0.12, P.main, [h * 0.66, 0, 0], 0.04); axle(p, 0.075, 0.1, P.yellow, [h * 0.66 + 0.08, 0, 0], 0.03, 14);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; p.add(brick(0.05, 0.055, 0.055), P.iron, [h * 0.56, Math.cos(a) * 0.235, Math.sin(a) * 0.235], [(a * 180) / Math.PI, 0, 0], 1, true); }
  return p;
}
function little() { // The two little wheels of the bar at the very back.
  const p = new Part();
  axle(p, 0.18, 0.14, P.rubber, [0, 0, 0], 0.06, 20); axle(p, 0.085, 0.16, P.steel, [0, 0, 0], 0.02, 14); axle(p, 0.035, 0.19, P.yellow, [0, 0, 0], 0.01, 10);
  return p;
}
const WHEEL = wheel(), LITTLE = little();
// The back pair rides on a short swing arm, so that standing it sits behind his heels and his legs are seen.
const BACK = 0.55, SWING = new Part().join(WHEEL);
axle(SWING, 0.09, 0.12, P.iron, [-0.3, -BACK, 0], 0.02, 12); SWING.add(box(0.1, BACK, 0.16, 0.035, 1), P.iron, [-0.3, -BACK / 2, 0]);

// ---------- the cab: his chest ----------
const STARS = [-0.36, 0, 0.36].map((x) => [x, 2.17, 0.72]);
function cab() {
  const p = new Part();
  p.add(box(1.48, 1.66, 1.16, 0.26, 3), P.main, [0, 1.95, 0.02]);
  p.add(box(1.5, 0.16, 1.02, 0.06), P.navy, [0, 1.15, 0.02]);
  for (const x of [-0.3, 0.3]) p.add(box(0.14, 0.18, 1.5, 0.04), P.iron, [x, 1.02, 0.05]);
  // His pelvis, wide enough to carry him: the front axle slides back into it, and the thighs hang from the yellow joints at its sides.
  p.add(box(1.08, 0.66, 0.66, 0.26, 3), P.main, [0, 0.8, -0.1]);
  p.add(plate(rect(0.56, 0.36, 0.14), 0.05, 0.018), P.cream, [0, 0.82, 0.23]);
  for (const s of [-1, 1]) axle(p, 0.27, 0.1, P.yellow, [s * 0.54, 0.65, -0.1], 0.03, 24);
  // His belly, hidden behind the hood until his head goes up.
  p.add(plate(rect(0.92, 0.66, 0.2), 0.06, 0.02), P.cream, [0, 1.62, 0.59]);
  for (let i = 0; i < 3; i++) p.add(box(0.8 - i * 0.1, 0.028, 0.02, 0.008, 1), P.yellow, [0, 1.78 - i * 0.18, 0.628]);
  // The board with the three holes for his stars, then the windscreen and the lamps on the roof.
  p.add(plate(rect(1.2, 0.4, 0.14), 0.07, 0.022), P.cream, [0, 2.17, 0.64]);
  for (const [x, y] of STARS) { p.add(plate(star(0.162, 0.094, 0.03), 0.05, 0.016), P.navy, [x, y, 0.69]); p.add(plate(star(0.118, 0.068, 0.02), 0.016, 0.005, { back: false }), P.ink, [x, y, 0.716]); }
  p.add(plate(rect(1.16, 0.3, 0.12), 0.035, 0.012), P.navy, [0, 2.54, 0.603]); p.add(plate(rect(1.04, 0.21, 0.09), 0.02, 0.008, { back: false }), P.glass, [0, 2.54, 0.627]);
  for (const x of [-0.52, -0.18, 0.18, 0.52]) { p.add(can(0.09, 0.08, 0.025, 16), P.navy, [x, 2.77, 0.42], [72, 0, 0]); p.add(can(0.064, 0.03, 0.01, 14), P.lamp, [x, 2.782, 0.47], [72, 0, 0]); }
  p.add(box(1.24, 0.05, 0.07, 0.02, 1), P.steel, [0, 2.72, 0.37]);
  for (const s of [-1, 1]) {
    p.add(plate(rect(0.62, 0.34, 0.12), 0.02, 0.008, { back: false }), P.glass, [s * 0.745, 2.5, 0.06], [0, s * 90, 0]);
    flames(p, s * 0.745, 1.5, 0.02, 1.05, s);
    p.add(box(0.06, 0.04, 0.16, 0.015, 1), P.steel, [s * 0.75, 1.82, -0.25]);
    // The pin his arm rides out on: long enough to reach into the arm however far out and however it is turned.
    axle(p, 0.12, 0.42, P.navy, [s * 0.92, 2.04, 0.3]); axle(p, 0.145, 0.07, P.yellow, [s * 0.83, 2.04, 0.3], 0.012);
  }
  // The collar his neck stands in.
  p.add(can(0.31, 0.14, 0.04, 24), P.navy, [0, 2.8, 0.12]); p.add(ring(0.32, 0.26, 0.05, 0.018, 24), P.yellow, [0, 2.86, 0.12]);
  // His back: a round window, two vents, the hinge of the tail.
  p.add(plate(rect(0.9, 0.34, 0.12), 0.03, 0.01, { back: false }), P.glass, [0, 2.4, -0.562], [0, 180, 0]);
  for (const x of [-0.45, 0.45]) for (let i = 0; i < 3; i++) p.add(box(0.3, 0.05, 0.04, 0.015, 1), P.ink, [x, 1.72 + i * 0.11, -0.565]);
  axle(p, 0.15, 0.7, P.iron, [0, 1.38, -0.55], 0.03);
  return p;
}
// Spikes in a row along z, lying to his left until they stand up.
const spikes = (n, at, long, h) => {
  const p = new Part();
  axle(p, 0.02, 0.02, P.iron, at, 0.004, 8);
  for (let i = 0; i < n; i++) { const z = at[2] + (i / Math.max(1, n - 1) - 0.5) * long; p.add(tooth(0.13, h), P.yellow, [at[0], at[1], z], ALONG_X, [1, 1, 0.8]); p.add(can(0.12, 0.07, 0.02, 12), P.orange, [at[0] + 0.02, at[1], z], ALONG_X, [1, 1, 0.8]); }
  return p;
};

// ---------- the hood: his head; the bumper: his jaw ----------
const HY = 1.53, snout = ([x, y, z]) => { const k = Math.max(0, z / 0.7); return [x * (1 - 0.2 * k * k), y * (1 - 0.12 * k) - 0.04 * k, z]; };
const NECK = [0, 1.1, 0.8];
function head() {
  const p = new Part();
  p.add(bend(box(1.3, 0.62, 1.38, 0.28, 3), snout), P.main, [0, HY, 1.39]);
  p.add(bend(box(0.3, 0.06, 1.1, 0.025, 1), ([x, y, z]) => [x, y - 0.07 * Math.max(0, z / 0.55) ** 2, z]), P.yellow, [0, HY + 0.315, 1.42]);
  for (const s of [-1, 1]) {
    // Nostrils, brows, round eye sockets, cheeks and the hinge of the jaw.
    p.add(ball(0.11, 14), P.main, [s * 0.2, 1.73, 1.95], [0, 0, 0], [1, 0.7, 1]); p.add(ball(0.052, 10), P.ink, [s * 0.205, 1.765, 2.015], [0, 0, 0], [1, 0.8, 0.8]);
    p.add(ball(0.275, 20), P.main, [s * 0.38, 1.9, 1.05]);
    p.add(ring(0.215, 0.16, 0.08, 0.025, 24), P.cream, [s * 0.38, 1.95, 1.29], ALONG_Z);
    p.add(can(0.17, 0.03, 0.006, 22), P.ink, [s * 0.38, 1.95, 1.3], ALONG_Z);
    p.add(bend(box(0.32, 0.07, 0.1, 0.03, 1), ([x, y, z]) => [x, y - x * x * 1.6, z]), P.deep, [s * 0.4, 2.21, 1.22], [0, 0, s * -9]);
    p.add(ball(0.075, 12), P.orange, [s * 0.615, 1.43, 1.5], [0, 0, 0], [0.35, 1, 1]);
    axle(p, 0.15, 0.08, P.yellow, [s * 0.66, 1.36, 0.92]); axle(p, 0.065, 0.05, P.steel, [s * 0.705, 1.36, 0.92], 0.015, 12);
  }
  // Small round teeth along the upper lip.
  const t = tooth(0.058, 0.13);
  for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.14; p.add(t, P.cream, [x, 1.245, 2.02 - x * x * 0.45], [180, 0, 0]); }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) p.add(t, P.cream, [s * (0.49 + i * 0.028), 1.245, 1.83 - i * 0.18], [180, 0, 0]);
  p.add(box(1.0, 0.08, 1.14, 0.03, 1), P.tongue, [0, 1.225, 1.36]); // The roof of his mouth.
  p.add(box(0.56, 0.62, 0.44, 0.16), P.deep, [0, 1.09, 0.8]); // His neck: as he stands, from the collar on his roof up into his head.
  for (let i = 0; i < 3; i++) p.add(box(0.6, 0.06, 0.48, 0.024, 1), P.yellow, [0, 0.9 + i * 0.16, 0.8]);
  return p;
}
const EYE = (s) => [s * 0.38, 1.95, 1.322];
const eye = (s) => new Part().add(plate(disc(0.132, 24), 0.022, 0.007, { back: false }), P.eye, EYE(s)).add(plate(disc(0.044, 10), 0.012, 0, { rim: 0, back: false }), P.white, [EYE(s)[0] + 0.046, EYE(s)[1] + 0.052, EYE(s)[2] + 0.015], [0, 0, 0], 1, true).add(plate(disc(0.064, 12), 0.008, 0, { rim: 0, back: false }), P.ink, [EYE(s)[0] - 0.006, EYE(s)[1] - 0.008, EYE(s)[2] + 0.01], [0, 0, 0], 1, true);
function jaw() {
  const p = new Part(), y = 1.02;
  p.add(bend(box(1.26, 0.23, 1.34, 0.1, 3), ([x, y, z]) => { const k = Math.max(0, z / 0.67); return [x * (1 - 0.2 * k * k), y, z]; }), P.deep, [0, y + 0.01, 1.41]);
  p.add(box(0.94, 0.05, 1.14, 0.022, 1), P.tongue, [0, 1.14, 1.39]);
  p.add(plate(rect(0.34, 0.62, 0.17), 0.04, 0.018), P.tongue, [0, 1.162, 1.56], [-90, 0, 0]);
  const t = tooth(0.052, 0.11);
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.14; p.add(t, P.cream, [x, 1.135, 2.04 - x * x * 0.45]); }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) p.add(t, P.cream, [s * (0.51 + i * 0.028), 1.135, 1.74 - i * 0.18]);
  }
  return p;
}
// The chrome bumper on his chin, on two rails: when his head goes up it slides back under his tummy and is his belt.
function bumper() {
  const p = new Part(), y = 0.98;
  p.add(box(1.14, 0.22, 0.2, 0.09, 2), P.steel, [0, y, 2.08]);
  for (const s of [-1, 1]) {
    p.add(box(0.11, 0.14, 0.5, 0.05, 1), P.steel, [s * 0.565, y - 0.01, 1.8], [0, s * -12, 0]);
    p.add(plate(rect(0.2, 0.1, 0.04), 0.02, 0.008, { back: false }), P.amber, [s * 0.36, y, 2.18]);
    p.add(can(0.045, 1.2, 0.01, 10), P.iron, [s * 0.22, y, 1.4], ALONG_Z);
    p.add(ball(0.075, 12), P.yellow, [s * 0.585, y - 0.01, 2.04]); // The bolts at its corners.
  }
  p.add(plate(rect(0.3, 0.13, 0.05), 0.022, 0.008, { back: false }), P.navy, [0, y, 2.18]);
  p.add(plate(rect(0.18, 0.06, 0.02), 0.012, 0, { rim: 0, back: false }), P.yellow, [0, y, 2.2]);
  return p;
}

// ---------- the front axle: his hips ----------
function hips() {
  const p = new Part();
  axle(p, 0.11, 1.66, P.steel, [0, 0.65, 1.15]);
  p.add(ball(0.21, 18), P.iron, [0, 0.65, 1.15]);
  for (const s of [-1, 1]) {
    axle(p, 0.19, 0.16, P.navy, [s * 0.74, 0.65, 1.15], 0.04);
    axle(p, 0.23, 0.34, P.main, [s * 0.64, 0.65, 1.15], 0.07); // Thick up to the wheel.
  }
  return p;
}

// ---------- his legs: the back of the frame ----------
const LX = 0.45, KZ = -0.65, AZ = -1.15;
function thigh(s) { // A tyrannosaur's haunch.
  const p = new Part(), x = s * LX;
  p.add(box(0.6, 0.72, 0.82, 0.29, 3), P.main, [x, 0.66, -0.44]);
  axle(p, 0.17, 0.06, P.yellow, [x + s * 0.3, 0.68, -0.26], 0.02);
  p.add(box(0.24, 0.08, 0.46, 0.034, 1), P.cream, [x, 0.3, -0.48]);
  p.add(can(0.23, 0.42, 0.04, 18), P.deep, [x, 0.65, -0.95], ALONG_Z);
  coil(p, 0.28, -1.04, 0.2, 2, [x, 0.65, 0], ALONG_Z);
  return p;
}
function shin(s) {
  const p = new Part(), x = s * LX;
  p.add(taper(box(0.56, 0.54, 0.62, 0.19, 3), 0.54, 0.84, 0.84), P.main, [x, 0.65, -0.93], [-90, 0, 0]);
  p.add(box(0.36, 0.1, 0.26, 0.045, 1), P.yellow, [x, 0.36, -0.8]); // His knee.
  p.add(box(0.44, 0.08, 0.1, 0.03, 1), P.navy, [x, 0.65, -0.71]);
  axle(p, 0.11, 0.46, P.iron, [s * 0.68, 0.65, AZ], 0.02, 16); axle(p, 0.19, 0.1, P.navy, [s * 0.69, 0.65, AZ], 0.03);
  return p;
}
function foot(s) { // The back bumper. Its claws point down on the truck, forward when he stands.
  const p = new Part(), x = s * 0.49;
  p.add(can(0.19, 0.56, 0.02, 16), P.iron, [s * LX, 0.65, -1.45], ALONG_Z);
  p.add(can(0.22, 0.09, 0.025, 16), P.yellow, [s * LX, 0.65, -1.55], ALONG_Z);
  p.add(box(0.66, 0.82, 0.17, 0.075), P.steel, [x, 0.6, -1.775]);
  p.add(box(0.62, 0.34, 0.2, 0.07), P.main, [x, 0.37, -1.775]);
  for (const k of [-1, 1]) p.add(can(0.05, 0.02, 0.006, 12), P.red, [x + k * 0.17, 0.9, -1.69], ALONG_Z);
  for (let i = -1; i <= 1; i++) { p.add(box(0.19, 0.17, 0.21, 0.07, 1), P.deep, [x + i * 0.21, 0.26, -1.775]); p.add(tooth(0.085, 0.22), P.cream, [x + i * 0.21, 0.22, -1.775], [180, 0, 0]); }
  return p;
}

// ---------- his arms: the two boxes on the doors ----------
const AX = 0.94, SY = 2.04, SZ = 0.3, EZ = -0.2, EY = 1.88, WZ = 0.12;
function upper(s) {
  const p = new Part(), x = s * AX;
  p.add(box(0.34, 0.4, SZ - EZ + 0.16, 0.15, 3), P.main, [x, SY, (SZ + EZ) / 2 - 0.01]);
  axle(p, 0.19, 0.3, P.navy, [x, SY, SZ], 0.045, 24); axle(p, 0.11, 0.05, P.yellow, [x + s * 0.19, SY, SZ], 0.018);
  p.add(box(0.3, 0.1, 0.18, 0.035, 1), P.yellow, [x, SY, 0.02]);
  p.add(box(0.11, 0.2, 0.13, 0.035, 1), P.iron, [x, SY - 0.1, EZ]); axle(p, 0.07, 0.3, P.iron, [x, EY, EZ], 0.02, 14);
  return p;
}
function fore(s) {
  const p = new Part(), x = s * AX;
  p.add(box(0.38, 0.37, 0.54, 0.15, 3), P.main, [x, EY - 0.17, EZ + 0.23]);
  p.add(box(0.4, 0.39, 0.1, 0.04), P.navy, [x, EY - 0.17, EZ + 0.45]);
  axle(p, 0.09, 0.34, P.navy, [x, EY - 0.02, EZ + 0.02], 0.025, 18); axle(p, 0.045, 0.02, P.yellow, [x + s * 0.175, EY - 0.02, EZ + 0.02], 0.006, 10);
  p.add(box(0.03, 0.09, 0.3, 0.014, 1), P.cream, [x + s * 0.19, EY - 0.17, EZ + 0.22]);
  return p;
}
const HAND = EY - 0.17;
const palm = (s) => new Part().add(can(0.08, 0.3, 0.02, 14), P.steel, [s * AX, HAND, WZ - 0.06], ALONG_Z).add(box(0.3, 0.32, 0.19, 0.09), P.deep, [s * AX, HAND, WZ + 0.11]);
function finger(x, y, z, turn) { // A thick finger with a round claw on it.
  return new Part().add(box(0.13, 0.13, 0.2, 0.055), P.main, [x, y, z], turn).add(tooth(0.058, 0.15), P.cream, [x, y, z + 0.09], [90, 0, 0]);
}
const fingers = (s) => new Part().join(finger(s * AX + s * 0.035, HAND + 0.085, WZ + 0.27)).join(finger(s * AX + s * 0.035, HAND - 0.085, WZ + 0.27));
const thumb = (s) => finger(s * AX - s * 0.13, HAND + 0.04, WZ + 0.2);

// ---------- his tail: the load bed, in three pieces ----------
const TAIL = [[-0.55, 1.38], [-1.25, 1.37], [-1.9, 1.36], [-2.5, 1.34]];
function tail(i) {
  const p = new Part(), [z0, y0] = TAIL[i], z1 = TAIL[i + 1][0], long = z0 - z1, mid = (z0 + z1) / 2, w = [1.1, 0.86, 0.6][i], h = [0.48, 0.4, 0.3][i], k = [0.8, 0.72, 0.5][i];
  p.add(taper(box(w, long + 0.06, h, 0.13, 3), long, k, k), P.main, [0, y0, mid], [-90, 0, 0]);
  p.add(box(w * 0.66, 0.07, long - 0.12, 0.03, 1), P.cream, [0, y0 - h * 0.43, mid], [i === 2 ? -6 : -4, 0, 0]);
  axle(p, h * 0.3, w * 0.74, P.iron, [0, y0, z0 - 0.02], 0.03, 18);
  for (const s of [-1, 1]) flames(p, s * w * 0.452, y0 + 0.01, mid, long * [0.95, 0.85, 0.7][i], s);
  // Low fins that are always up; the big ones on the first piece unfold.
  if (i) for (let n = 0; n < 2; n++) p.add(tooth(0.11 - i * 0.02, 0.24 - i * 0.04), P.yellow, [0, y0 + h * 0.36, mid + (n - 0.5) * long * 0.46], [-18, 0, 0], [0.6, 1, 1]);
  if (i === 2) {
    p.add(ball(0.19, 16), P.yellow, [0, y0, z1 + 0.04]);
    for (const s of [-1, 1]) p.add(box(0.07, 0.5, 0.08, 0.03, 1), P.steel, [s * 0.25, y0 - 0.22, z1 + 0.08], [20, 0, 0]);
    axle(p, 0.035, 0.66, P.steel, [0, 0.93, -2.5], 0.01, 10);
    for (const s of [-1, 1]) p.join(LITTLE, [s * 0.4, 0.93, -2.5], [0, s > 0 ? 0 : 180, 0]);
  }
  return p;
}

// ---------- where everything is, and what moves it ----------
const mv = (by, a, b, how) => ({ by, at: [a, b], ...how });
// A little too far and back again, just before the end: it arrives with its own weight.
const over = (by, deg) => [mv(by, 0.74, 0.9, { turn: ["x", deg] }), mv(by, 0.9, 1, { turn: ["x", -deg] })];
const both = (name, up, from, part, moves, more = {}) => [1, -1].map((s) => {
  const L = s > 0 ? "L" : "R", turn = (m) => ({ ...m, by: m.by === "arm" ? "arm" + L : m.by, ...(m.turn && m.turn[0] !== "x" ? { turn: [m.turn[0], m.turn[1] * s] } : {}), ...(m.go ? { go: [m.go[0] * s, m.go[1], m.go[2]] } : {}) });
  return [name + L, { up: /^(body|hips)$/.test(up) ? up : up + L, from: [from[0] * s, from[1], from[2]], ...(typeof part === "function" ? (s > 0 || !part.length ? (part.length ? { part: part(s) } : {}) : { like: name + "L" }) : { own: part, back: s < 0, wheel: true }), moves: moves?.map(turn), ...more }];
});
const sides = [
  both("wheel1", "hips", [1.05, 0.65, 1.15], WHEEL, [], { steer: true }),
  both("shoulder", "body", [AX, SY, SZ], upper, [mv("arm", 0, 0.3, { go: [0.27, 0, 0] }), mv("arm", 0.25, 0.7, { turn: ["x", -90] })]),
  both("elbow", "shoulder", [AX, EY, EZ], fore, [mv("arm", 0.45, 0.95, { turn: ["x", 80] }), ...over("arm", 11)]),
  both("hand", "elbow", [AX, HAND, WZ], palm, [mv("arm", 0.75, 0.95, { go: [0, 0, 0.3] })]),
  both("fingers", "hand", [AX + 0.035, HAND, WZ + 0.18], fingers, [mv("arm", 0.88, 1, { turn: ["y", 16] })]),
  both("thumb", "hand", [AX - 0.1, HAND, WZ + 0.14], thumb, [mv("arm", 0.88, 1, { turn: ["y", -18] })]),
  both("hip", "body", [LX, 0.65, -0.1], thigh, [mv("legs", 0, 0.66, { turn: ["x", -90] }), ...over("legs", -8)]),
  both("knee", "hip", [LX, 0.65, KZ], shin, [mv("legs", 0.45, 0.82, { go: [0, 0, -0.32] }), ...over("legs", 8)]),
  both("foot", "knee", [LX, 0.65, -1.72], foot, [mv("legs", 0.74, 1, { go: [0, -0.18, 0] })]),
  both("wheel2", "knee", [1.05, 0.65, AZ], SWING, [mv("legs", 0.7, 1, { go: [0, BACK, 0] })]),
].flat();
const Q = new Quaternion(), Q2 = new Quaternion(), UP = new Vector3(0, 1, 0), SIDE = new Vector3(1, 0, 0);
const turn = (robot, name, x, y = 0) => robot.turn(name, Q.setFromAxisAngle(UP, (y * Math.PI) / 180).multiply(Q2.setFromAxisAngle(SIDE, (x * Math.PI) / 180)));
/* His tail swings and his mouth breathes. The tail weighs against the legs: away from a lifted one, up when he crouches.
   Call it every picture, after body.step. */
function idle(robot, body, dt, time) {
  // To stay in the picture: while he is still a truck his head comes up less high, and his cheer is a small hop (he is big).
  const low = robot.t.head * (1 - robot.t.legs ** 3);
  (robot.nodes.head.shift ||= new Vector3()).set(0, -0.6 * low, 0.55 * low);
  if (body.air < 0.12 && body.up > 4.6 && body.up < 5.5) body.up = 2.3;
  if (body.trick) return;
  const on = robot.t.legs > 0.98 ? 1 : 0, bent = (n) => (Math.acos(Math.min(1, Math.abs(robot.nodes[n].pose.w))) * 360) / Math.PI;
  const left = on && bent("hipL"), right = on && bent("hipR"), side = Math.max(-18, Math.min(18, (left - right) * 0.4)), up = Math.min(8, (left + right) * 0.12);
  [1, 2, 3].forEach((i) => (on ? turn(robot, "tail" + i, up + Math.sin(time * 1.9 - i) * 2, side * (0.4 + i * 0.3) + Math.sin(time * 1.3 - i * 0.8) * (4 + i * 2.5)) : robot.nodes["tail" + i].pose.identity()));
  if (robot.t.head > 0.98) turn(robot, "jaw", 3 + Math.sin(time * 1.9) * 3); else robot.nodes.jaw.pose.identity();
}
// A trick is like one of body's acts: a new one ends it, and at its end he stands as before.
async function show(body, film, act) {
  const run = (body.run = {}), on = () => body.run === run, stop = () => { if (!on()) throw run; };
  const go = async (s, p, o) => { stop(); body.pose(p, o); await film.wait(s); stop(); };
  const play = async (s, f) => { stop(); await film.play(s, (t) => on() && f(t), (t) => t); stop(); };
  body.busy = body.trick = true;
  try { await act(go, play); body.pose(); return true; } catch (e) { if (e !== run) throw e; return false; } finally {
    for (const n of ["tail1", "tail2", "tail3", "jaw"]) body.r.nodes[n].pose.identity();
    body.trick = false; if (on()) body.busy = false;
  }
}
const lash = (r, t, big) => { const on = r.t.legs > 0.98 ? 1 : 0; for (let i = 1; i <= 3; i++) turn(r, "tail" + i, -on * big * 0.2, on * Math.sin(t - i * 0.9) * big); };
const dust = (r, bits, n = "footL") => bits?.puff(r.nodes[n].getWorldPosition(new Vector3()).setY(0.1), 7, { size: 0.3, wide: 1.8 });

export const tricks = {
  // A big friendly roar: down first, then chest out, mouth wide, and the ground shakes.
  roar: (body, { sound, film, stage, bits }) => show(body, film, async (go, play) => {
    const r = body.r;
    await go(0.3, { squat: 0.55, head: [0, 22], lean: [8, 0], armL: [-20, 10, 0, 30], armR: [-20, 10, 0, 30] }, { stiff: 1.4 });
    sound.play("roar", { gain: 0.9 }); body.pose({ squat: 0.1, head: [0, -26], lean: [-9, 0], armL: [30, 52, 0, 20], armR: [30, 52, 0, 20], legL: [0, 12], legR: [0, 12], grip: [0, 0] }, { stiff: 1.8 });
    let beat = -1;
    await play(1.5, (t) => {
      turn(r, "jaw", Math.sin(Math.min(1, t * 4) * 1.57) * (38 + Math.sin(t * 60) * 3) * (t > 0.85 ? (1 - t) / 0.15 : 1));
      lash(r, t * 20, 16); r.shove.x = Math.sin(t * 90) * 0.025 * (1 - t);
      if (Math.floor(t * 4) !== beat) { beat = Math.floor(t * 4); stage.jolt(0.9 - beat * 0.15); dust(r, bits, beat % 2 ? "footR" : "footL"); }
    });
    r.shove.x = 0;
    await go(0.35, { squat: 0.3, head: [14, 4, 10], armL: [10, 20, 0, 30], armR: [10, 20, 0, 30] });
  }),
  // A stomping dance, the tail going the other way every time.
  stomp: (body, { sound, film, stage, bits }) => show(body, film, async (go, play) => {
    const r = body.r;
    for (let i = 0; i < 6; i++) {
      const L = i % 2 ? "R" : "L", s = i % 2 ? -1 : 1;
      body.pose({ ["leg" + L]: [42, 8, 70], lean: [3, s * 7], armL: [i % 2 ? 40 : -10, 30, 0, 40], armR: [i % 2 ? -10 : 40, 30, 0, 40], head: [s * 18, -6, s * 8] }, { stiff: 2 });
      await play(0.24, (t) => { lash(r, s * (t * 2 - 1) * 1.5 + 1.8, 24); turn(r, "jaw", t * 14); });
      body.pose({ squat: 0.5, lean: [6, 0], head: [s * 8, 10], armL: [10, 40, 0, 50], armR: [10, 40, 0, 50] }, { stiff: 2.4 });
      await play(0.14, () => {});
      sound.play("stomp", { gain: 0.8, rate: s > 0 ? 1 : 0.9 }); stage.jolt(0.7); body.squat.kick(1.8); dust(r, bits, "foot" + L);
    }
    body.jump(4.5); sound.play("roar", { gain: 0.6, rate: 1.25 });
    await go(0.55, { armL: [20, 100, 0, 20], armR: [20, 100, 0, 20], head: [0, -18] }, { stiff: 1.8 });
    stage.jolt(1); dust(r, bits); dust(r, bits, "footR");
    await go(0.25, { squat: 0.3 });
  }),
};

// Where the extras go, as he stands as a truck.
export const wear = {
  hat: [0, 2.22, 0.68], // Behind the bumps of his eyes, not down over them.
  siren: [{ node: "body", at: [0.56, 2.82, -0.3] }, { node: "body", at: [-0.56, 2.82, -0.3] }],
  spots: [["head", [0.2, 1.84, 1.6], [0, 1, 0.1], 1], ...[["shoulder", [1.115, 2.04, 0.06], [1, 0, 0], 1], ["knee", [0.69, 0.65, -0.9], [1, 0, 0], 1], ["body", [0.745, 2.34, -0.4], [1, 0, 0], 1.4], ["elbow", [1.135, 1.71, 0.02], [1, 0, 0], 1], ["hip", [0.685, 0.6, -0.4], [1, 0, 0], 1.1], ["body", [0.3, 2.8, 0.05], [0, 1, 0], 1.4]].flatMap(([n, [x, y, z], [a, b, c], k]) => [1, -1].map((s) => [n === "body" ? n : n + (s > 0 ? "L" : "R"), [x * s, y, z], [a * s, b, c], k]))].slice(0, 12),
};

export default {
  id: "rex", size: [1.34, 1.45, 5.98], /* half as wide as he is, folded and standing; and how tall */ word: "rex", gifts: ["siren", "paint", "fist", "gold"], coat: [PAINT.main.c, PAINT.deep.c],
  lines: { star: "A star for Rex!", hot: "Rex is hot!", siren: "Rex has a siren!" },
  pulls: ["legs", "armL", "armR", "head"], stand: "legs", mid: [-0.2, -0.15],
  feel: {
    legs: { out: [0, -1], far: 0.4, heavy: [[0, 0.45, 2], [0.45, 0.82, 1.4]], clicks: [0.4, 0.74], end: ["stomp", 1, 1.2] },
    armL: { far: 0.3, heavy: [[0.25, 0.7, 1.3]], clicks: [0.27, 0.7], end: ["lock", 0.8, 0.35] }, armR: { far: 0.3, heavy: [[0.25, 0.7, 1.3]], clicks: [0.27, 0.7], end: ["lock", 0.8, 0.35] },
    head: { out: [0, -1], far: 0.28, stuck: 0.25, end: ["pop", 0.8, 0.5] },
  },
  grips: [
    { node: "head", at: [0, 1.75, 1.55], r: 0.75, pull: "head", limb: "head" },
    { node: "body", at: [0, 2.3, 0.7], r: 0.6, pull: "legs" }, { node: "tail1", at: [0, 1.5, -1.0], r: 0.6, pull: "legs" },
    ...["L", "R"].flatMap((L, i) => { const s = i ? -1 : 1; return [
      { node: "elbow" + L, at: [s * AX, HAND, EZ + 0.25], r: 0.5, pull: "arm" + L, limb: "arm" + L }, { node: "hand" + L, at: [s * AX, HAND, WZ + 0.2], r: 0.4, pull: "arm" + L, limb: "arm" + L, only: "robot" },
      { node: "knee" + L, at: [s * LX, 0.65, -0.95], r: 0.5, pull: "legs", limb: "leg" + L }, { node: "wheel2" + L, at: [s * 1.2, 0.65, AZ], r: 0.65, pull: "legs", limb: "leg" + L },
    ]; }),
  ],
  nodes: {
    body: { from: [0, 0.65, 0], part: cab() },
    spikesA: { up: "body", from: [0, 2.77, -0.26], part: spikes(3, [0, 2.77, -0.26], 0.48, 0.42), moves: [mv("head", 0.3, 0.8, { turn: ["z", 90] })] },
    head: { up: "body", from: NECK, part: head(), moves: [mv("head", 0, 0.7, { go: [0, 2.06, 0] }), mv("head", 0.3, 0.86, { go: [0, 0, -0.62] }), ...over("head", -9)] },
    eyeL: { up: "head", from: EYE(1), part: eye(1) },
    eyeR: { up: "head", from: EYE(-1), part: eye(-1) },
    bumper: { up: "body", from: [0, 0.98, 2.08], part: bumper(), moves: [mv("head", 0.02, 0.6, { go: [0, 0.14, -1.4] })] },
    jaw: { up: "head", from: [0, 1.25, 0.85], part: jaw(), moves: [mv("head", 0.8, 1, { turn: ["x", 11] })] },
    hips: { up: "body", from: [0, 0.65, 1.15], part: hips(), moves: [mv("legs", 0.36, 0.95, { go: [0, 0, -1.85] })] },
    ...Object.fromEntries(sides.filter(([n]) => n.endsWith("L"))), ...Object.fromEntries(sides.filter(([n]) => n.endsWith("R"))),
    tail1: { up: "body", from: [0, TAIL[0][1], TAIL[0][0]], part: tail(0), moves: [mv("legs", 0.4, 0.86, { turn: ["x", -28] })] },
    spikesB: { up: "tail1", from: [0, 1.6, -0.9], part: spikes(2, [0, 1.6, -0.9], 0.34, 0.38), moves: [mv("legs", 0.66, 1, { turn: ["z", 90] })] },
    tail2: { up: "tail1", from: [0, TAIL[1][1], TAIL[1][0]], part: tail(1), moves: [mv("legs", 0.5, 0.93, { turn: ["x", -16] })] },
    tail3: { up: "tail2", from: [0, TAIL[2][1], TAIL[2][0]], part: tail(2), moves: [mv("legs", 0.6, 1, { turn: ["x", 20] })] },
  },
  stars: { node: "body", size: 0.118, at: STARS },
  feet: [
    ...["L", "R"].flatMap((L, i) => { const s = i ? -1 : 1; return [
      { node: "wheel1" + L, at: [s * 1.05, 0.65, 1.15], r: R }, { node: "wheel2" + L, at: [s * 1.05, 0.65, AZ], r: R }, { node: "tail3", at: [s * 0.4, 0.93, -2.5], r: 0.18 },
      ...[0.1, 1.02].map((y) => ({ node: "foot" + L, at: [s * 0.49, y, -1.85] })), { node: "foot" + L, at: [s * 0.49, 0, -1.775] },
    ]; }),
    { node: "tail3", at: [0, 1.34, -2.62], r: 0.19 }, { node: "jaw", at: [0, 0.9, 2.05] },
  ],
  // What only he can do.
  tricks, idle,
  finale: tricks.roar, // The end of his change.
  wear,
};
