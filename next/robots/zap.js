/* Zap: a red and gold jet, and a dragon. Written down as the jet stands: nose toward +z, his left at +x, wheels on y = 0.
   As a dragon the fuselage stands on end (nose up, belly to the front), the nose turns forward again and is his head, the two engines are his legs,
   the two pods under the wings his arms, the broad wings hang down his back as a cape, and the tail boom with its spade is his tail. */
import { Part, ball, bend, box, brick, can, disc, lathe, plate, rect, ring, star } from "../engine/shape.js";
import { BufferAttribute, BufferGeometry, Color, Euler, Quaternion, Vector3 } from "../engine/three.js";

export const PAINT = {
  main: { c: "#e8322a", r: 0.26 }, deep: { c: "#b51e22", r: 0.32 }, gold: { c: "#ffbe1e", r: 0.22, m: 0.55 }, sun: { c: "#ffd54a", r: 0.34 }, cream: { c: "#fff0d4", r: 0.34 }, navy: { c: "#22304e", r: 0.46 }, ink: { c: "#141b2c", r: 0.6 },
  steel: { c: "#d3dae4", r: 0.18, m: 0.95 }, iron: { c: "#6d7788", r: 0.38, m: 0.9 }, rubber: { c: "#20242e", r: 0.9 }, tongue: { c: "#ff6a5c", r: 0.45 }, glass: { c: "#3f86a8", r: 0.04, m: 0.4 },
  fire: { c: "#ffa21f", r: 0.3, g: 1 }, lamp: { c: "#fff3cf", r: 0.2, g: 1 }, green: { c: "#35d07f", r: 0.25, g: 0.7 }, red: { c: "#ff2f24", r: 0.25, g: 0.7 }, eye: { c: "#9dfbff", r: 0.2, g: 1 }, white: { c: "#ffffff", r: 0.1, g: 1 },
};
const P = PAINT, ALONG_X = [0, 0, -90], ALONG_Z = [90, 0, 0], BACKWARD = [-90, 0, 0];
const axle = (p, r, long, paint, at, b = 0.02, seg = 16) => p.add(can(r, long, b, seg), paint, at, ALONG_X);
const horn = (r, h, seg = 12) => lathe([[0, 0], [r, 0, 0.014], [r * 0.62, h * 0.6, 0.05], [0, h]], seg, 1, 1);
// A round bar from one point to another.
function rod(p, r, a, b, paint, seg = 8) {
  const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), long = d.length(), e = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.normalize()));
  p.add(can(r, long + r, r * 0.3, seg), paint, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [e.x, e.y, e.z].map((v) => (v * 180) / Math.PI));
}
const frillX = (x) => -x * 0.66; // How far back along the frill.
const claw = (p, r, h, at, turn, paint = P.cream) => p.add(horn(r, h, 8), paint, at, turn);

// ---------- wheels ----------
function wheel() {
  const p = new Part();
  axle(p, 0.22, 0.17, P.rubber, [0, 0, 0], 0.075, 22); axle(p, 0.12, 0.19, P.steel, [0, 0, 0], 0.025); axle(p, 0.055, 0.23, P.gold, [0, 0, 0], 0.015, 12);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; p.add(brick(0.2, 0.035, 0.035), P.iron, [0, Math.cos(a) * 0.085, Math.sin(a) * 0.085], [(a * 180) / Math.PI, 0, 0], 1, true); }
  return p;
}
const WHEEL = wheel();

// ---------- the fuselage: his body, fat and round ----------
const Y = 1.25, STARS = [-0.27, 0, 0.27].map((x) => [x, 0.4, 0.42]);
// The head is written down small and built big: H takes a place on the small head to where it really is.
const HY = 1.45, HZ = 1.3, K = 1.18, H = ([x, y, z]) => [x * K, HY + (y - 1.05) * K, HZ + (z - 1.25) * K];
// How thick he is along the fuselage.
const THICK = [[-1, 0.42], [-0.72, 0.62], [-0.2, 0.81], [0.32, 0.82], [0.8, 0.68], [1.15, 0.44]];
const thick = (z) => { const i = Math.max(1, THICK.findIndex(([at]) => at >= z)), [a, r] = THICK[i - 1], [b, q] = THICK[i] || THICK[i - 1]; return r + (q - r) * Math.min(1, Math.max(0, (z - a) / (b - a || 1))); };
const WIDE = [1.1, 1, 1]; // Wider than high.
function fuselage() {
  const p = new Part();
  p.add(lathe([[0, -1], [0.42, -1, 0.1], [0.62, -0.72, 0.25], [0.81, -0.2, 0.4], [0.82, 0.32, 0.4], [0.68, 0.8, 0.3], [0.44, 1.15, 0.12], [0, 1.15]], 36, 1, 3), P.main, [0, Y, 0], ALONG_Z, WIDE);
  // Gold bands round him, front and back.
  for (const z of [0.84, -0.62]) p.add(ring(thick(z) + 0.03, thick(z) - 0.07, 0.1, 0.025, 36), P.gold, [0, Y, z], ALONG_Z, WIDE);
  // His belly: cream, with the gold ridges a dragon has there, the glowing heart, and the board for his stars.
  // The lathe starts at the middle of his belly, so it is turned to lie evenly on both sides before it is widened.
  const c = Math.cos(-0.91), k = Math.sin(-0.91), belly = lathe([[0.64, -0.71], [0.828, -0.2, 0.4], [0.838, 0.32, 0.4], [0.7, 0.8, 0.3], [0.52, 1.07]], 14, 0.29, 3);
  p.add(bend(belly, ([x, y, z]) => [x * c + z * k, y, z * c - x * k]), P.cream, [0, Y, 0], ALONG_Z, WIDE);
  for (const z of [-0.46, -0.26, 0.66]) p.add(ring(thick(z) + 0.052, thick(z) - 0.02, 0.06, 0.02, 14, 0.27, -0.135), P.gold, [0, Y, z], ALONG_Z, WIDE);
  p.add(ring(0.24, 0.17, 0.09, 0.025, 28), P.gold, [0, 0.43, 0]);
  p.add(can(0.18, 0.08, 0.03, 26), P.fire, [0, 0.41, 0]); p.add(can(0.085, 0.05, 0.02, 16), P.lamp, [0, 0.37, 0]);
  for (const [x, y, z] of STARS) { p.add(plate(star(0.125, 0.072, 0.024), 0.04, 0.012), P.navy, [x, y + 0.01, z], ALONG_Z); p.add(plate(star(0.09, 0.052, 0.016), 0.012, 0.004, { back: false }), P.ink, [x, y - 0.012, z], ALONG_Z); }
  // The stub the nose wheels sit on. They go up into him when he stands, and it stays as a button.
  p.add(can(0.075, 0.16, 0.03, 14), P.gold, [0, 0.52, 0.82]);
  // His back: a ridge of gold spikes, the roots of the wings, a lamp.
  for (let i = 0; i < 4; i++) { const z = 0.66 - i * 0.36; p.add(horn(0.14, 0.36 - Math.abs(i - 1) * 0.04), P.gold, [0, Y + thick(z) - 0.05, z], [-30, 0, 0], [0.5, 1, 1]); }
  for (const s of [-1, 1]) {
    p.add(box(0.34, 0.36, 0.9, 0.13), P.deep, [s * 0.46, 1.9, -0.06]);
    axle(p, 0.11, 0.1, P.gold, [s * 0.64, 1.93, -0.05]);
    // The rail the arm pod rides out on, and the struts that hold the engines.
    axle(p, 0.11, 0.5, P.iron, [s * 0.88, AY, 0.32]);
    p.add(box(0.3, 0.3, 0.4, 0.09), P.navy, [s * 0.5, 0.95, -0.56]);
  }
  p.add(can(0.08, 0.08, 0.032, 14), P.red, [0, Y + 0.72, -0.66]);
  axle(p, 0.2, 0.62, P.iron, [0, Y, -0.98]);
  // His neck waits inside his head, and shows when he stands.
  p.add(can(0.22, 0.98, 0.04, 20), P.deep, [0, HY, 1.41], ALONG_Z);
  for (let i = 0; i < 4; i++) p.add(ring(0.29, 0.2, 0.1, 0.03, 22), P.gold, [0, HY, 1.24 + i * 0.18], ALONG_Z);
  return p;
}

// ---------- the nose: his head ----------
function skull() {
  const p = new Part(), y = 1.05;
  p.add(ball(0.3, 18), P.deep, [0, y, 1.25]); // The joint on top of his neck.
  p.add(box(0.92, 0.74, 0.84, 0.3, 3), P.main, [0, y + 0.08, 1.48]);
  p.add(bend(box(0.72, 0.4, 0.74, 0.18, 3), ([x, y, z]) => { const k = Math.max(0, z / 0.37); return [x * (1 - 0.24 * k * k), y * (1 - 0.2 * k * k) - 0.02 * k, z]; }), P.main, [0, y - 0.01, 2.08]);
  p.add(bend(box(0.18, 0.06, 0.66, 0.026, 1), ([x, y, z]) => [x, y - 0.11 * Math.max(0, z / 0.33) ** 2, z]), P.gold, [0, y + 0.19, 2.05]);
  p.add(horn(0.09, 0.22), P.sun, [0, y + 0.08, 2.36], [34, 0, 0]); // The horn on his nose.
  // The canopy: his crest of glass in a gold frame.
  p.add(ball(1, 20), P.glass, [0, y + 0.44, 1.4], [0, 0, 0], [0.2, 0.17, 0.34]);
  p.add(ring(1, 0.8, 0.16, 0.05, 26), P.gold, [0, y + 0.45, 1.4], [0, 0, 0], [0.25, 0.3, 0.4]);
  for (const s of [-1, 1]) {
    p.add(ball(0.07, 10), P.ink, [s * 0.13, y + 0.12, 2.39], [0, 0, 0], [1, 0.75, 0.8]);
    p.add(ring(0.185, 0.135, 0.07, 0.02, 24), P.cream, [s * 0.235, y + 0.27, 1.9], ALONG_Z);
    p.add(can(0.145, 0.03, 0.006, 22), P.ink, [s * 0.235, y + 0.27, 1.9], ALONG_Z);
    p.add(bend(box(0.32, 0.09, 0.15, 0.038, 1), ([x, y, z]) => [x, y - x * x * 1.8, z]), P.gold, [s * 0.25, y + 0.49, 1.86], [0, 0, s * -12]);
    // Two long horns that sweep back, seen from behind and from above.
    p.add(bend(horn(0.15, 0.95, 14), ([x, y, z]) => [x, y, z + y * y * 0.3]), P.sun, [s * 0.33, y + 0.33, 1.28], [-70, s * -10, s * -24]);
    p.add(ring(0.17, 0.09, 0.09, 0.025, 16), P.cream, [s * 0.34, y + 0.35, 1.23], [-70, 0, s * -24]);
    // A frill at each cheek.
    const frill = [[0, -0.22, 0.02], [0, 0.24, 0.02], [-0.56, 0.42, 0.02], [-0.36, 0.11, 0.02], [-0.62, -0.04, 0.02], [-0.32, -0.12, 0.02], [-0.46, -0.34, 0.02]];
    p.add(plate(frill, 0.06, 0.02), P.sun, [s * 0.45, y + 0.02, 1.5], [0, -90 - s * 30, 0]);
    for (const [bx, by] of [[0.73, 0.42], [0.79, -0.04]]) rod(p, 0.032, [s * 0.45, y + 0.02, 1.5], [s * (0.45 + Math.sin(0.52) * -frillX(bx)), y + 0.02 + by, 1.5 + Math.cos(0.52) * frillX(bx)], P.deep);
    axle(p, 0.15, 0.08, P.gold, [s * 0.47, y - 0.08, 1.45], 0.025, 20); axle(p, 0.06, 0.05, P.steel, [s * 0.515, y - 0.08, 1.45], 0.012, 12);
  }
  // Teeth and the roof of his mouth.
  for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.1; claw(p, 0.048, 0.14, [x, y - 0.18, 2.38 - x * x * 1.2], [180, 0, 0]); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) claw(p, 0.046, 0.13, [s * (0.27 + i * 0.022), y - 0.17, 2.27 - i * 0.14], [180, 0, 0]);
  p.add(box(0.54, 0.06, 0.66, 0.025, 1), P.tongue, [0, y - 0.18, 1.98]);
  return p;
}
const head = () => new Part().join(skull(), H([0, 0, 0]), [0, 0, 0], K);
const EYE = (s) => H([s * 0.235, 1.32, 1.925]);
const eye = (s) => new Part().add(plate(disc(0.132, 24), 0.022, 0.007, { back: false }), P.eye, EYE(s)).add(plate(disc(0.066, 12), 0.008, 0, { rim: 0, back: false }), P.ink, [EYE(s)[0] - 0.005, EYE(s)[1] - 0.007, EYE(s)[2] + 0.011], [0, 0, 0], 1, true).add(plate(disc(0.045, 10), 0.012, 0, { rim: 0, back: false }), P.white, [EYE(s)[0] + 0.045, EYE(s)[1] + 0.052, EYE(s)[2] + 0.018], [0, 0, 0], 1, true);
function jaw() {
  const p = new Part(), y = 0.75;
  p.add(bend(box(0.68, 0.18, 0.92, 0.08, 3), ([x, y, z]) => { const k = Math.max(0, z / 0.46); return [x * (1 - 0.28 * k * k), y, z]; }), P.gold, [0, y, 1.9]);
  p.add(box(0.48, 0.04, 0.7, 0.016, 1), P.tongue, [0, y + 0.09, 1.93]);
  p.add(plate(rect(0.22, 0.44, 0.11), 0.03, 0.012), P.tongue, [0, y + 0.115, 2.02], BACKWARD);
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.11; claw(p, 0.044, 0.12, [x, y + 0.07, 2.32 - x * x * 1.2], [0, 0, 0]); }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) claw(p, 0.042, 0.12, [s * (0.27 + i * 0.022), y + 0.07, 2.15 - i * 0.14], [0, 0, 0]);
  p.add(horn(0.1, 0.26), P.sun, [0, y - 0.04, 2.02], [140, 0, 0], [0.6, 1, 1]); // A little beard.
  return new Part().join(p, H([0, 0, 0]), [0, 0, 0], K);
}

// ---------- the two engines: his legs, big and round ----------
const EX = 0.68, EH = 0.9, WX = 1.04;
function thigh(s) {
  const p = new Part(), x = s * EX;
  p.add(lathe([[0, -1.2], [0.29, -1.2, 0.04], [0.375, -0.86, 0.16], [0.36, -0.48, 0.07], [0.27, -0.4, 0.04], [0, -0.4]], 28, 1, 2), P.main, [x, EH, 0], ALONG_Z);
  p.add(ring(0.34, 0.22, 0.11, 0.035, 26), P.gold, [x, EH, -0.43], ALONG_Z); p.add(can(0.23, 0.04, 0.012, 22), P.ink, [x, EH, -0.43], ALONG_Z);
  p.add(can(0.09, 0.07, 0.03, 14), P.gold, [x, EH, -0.39], ALONG_Z);
  axle(p, 0.18, 0.1, P.navy, [x + s * 0.34, EH, -0.6], 0.03, 20); axle(p, 0.085, 0.05, P.gold, [x + s * 0.4, EH, -0.6], 0.015, 14);
  p.add(box(0.06, 0.09, 0.4, 0.027, 1), P.gold, [x + s * 0.365, EH, -0.92]);
  p.add(ring(0.32, 0.24, 0.09, 0.025, 24), P.gold, [x, EH, -1.15], ALONG_Z);
  p.add(box(0.36, 0.14, 0.3, 0.06), P.sun, [x, EH - 0.34, -1.16]); // His knee.
  return p;
}
function shin(s) {
  const p = new Part(), x = s * EX;
  p.add(can(0.25, 0.5, 0.02, 18), P.deep, [x, EH, -1.12], ALONG_Z); p.add(ring(0.28, 0.2, 0.07, 0.02, 22), P.gold, [x, EH, -1.06], ALONG_Z);
  p.add(lathe([[0, -1.7], [0.27, -1.7, 0.03], [0.35, -1.42, 0.14], [0.32, -1.22, 0.05], [0, -1.22]], 28, 1, 2), P.main, [x, EH, 0], ALONG_Z);
  axle(p, 0.21, 0.56, P.navy, [x, EH, -1.22], 0.07, 20); axle(p, 0.1, 0.6, P.gold, [x, EH, -1.22], 0.02, 14);
  return p;
}
// A main wheel on its leg. Standing up, it folds away inside the calf and lies there along the leg.
function gear(s) {
  const p = new Part();
  p.add(box(0.1, 0.56, 0.14, 0.035, 1), P.steel, [s * (WX - 0.14), 0.48, -1.36]);
  p.add(box(0.14, 0.13, 0.22, 0.04, 1), P.navy, [s * (WX - 0.14), 0.75, -1.36]);
  p.join(WHEEL, [s * WX, 0.22, -1.36]);
  return p;
}
function foot(s) { // The nozzle, with three claws.
  const p = new Part(), x = s * EX;
  p.add(can(0.22, 0.34, 0.02, 16), P.iron, [x, EH, -1.68], ALONG_Z); p.add(ring(0.25, 0.18, 0.07, 0.02, 20), P.gold, [x, EH, -1.73], ALONG_Z);
  p.add(lathe([[0.2, -2.04], [0.33, -2.04, 0.025], [0.27, -1.86, 0.05], [0.29, -1.72, 0.03], [0.17, -1.72]], 28, 1, 2), P.iron, [x, EH, 0], ALONG_Z);
  p.add(ring(0.34, 0.24, 0.07, 0.022, 26), P.gold, [x, EH, -2.02], ALONG_Z);
  p.add(can(0.21, 0.04, 0.012, 20), P.fire, [x, EH, -1.99], ALONG_Z);
  p.add(box(0.5, 0.15, 0.32, 0.07), P.gold, [x, EH - 0.29, -1.9]);
  for (let i = -1; i <= 1; i++) { p.add(box(0.15, 0.22, 0.18, 0.06, 1), P.deep, [x + i * 0.18, EH - 0.43, -1.95]); claw(p, 0.08, 0.22, [x + i * 0.18, EH - 0.5, -1.96], [180, 0, 0]); }
  return p;
}
// The flame, hidden in the nozzle until he flies.
const flame = (s) => new Part().add(horn(0.15, 0.2, 14), P.fire, [s * EX, EH, -1.76], BACKWARD).add(horn(0.08, 0.215, 10), P.lamp, [s * EX, EH, -1.76], BACKWARD);

// ---------- the pods under the wings: his arms ----------
const AX = 1.14, AY = 1.25, SZ = 0.3, EZ = -0.12, WZ = -0.54;
function upper(s) {
  const p = new Part(), x = s * AX;
  p.add(box(0.39, 0.43, 0.62, 0.18, 3), P.main, [x, AY, 0.2]);
  p.add(ring(0.2, 0.13, 0.08, 0.025, 22), P.gold, [x, AY, 0.5], ALONG_Z); p.add(can(0.135, 0.03, 0.008, 18), P.ink, [x, AY, 0.495], ALONG_Z);
  axle(p, 0.13, 0.06, P.gold, [x + s * 0.2, AY, SZ], 0.02, 20);
  axle(p, 0.09, 0.3, P.iron, [x, AY, EZ]);
  return p;
}
function fore(s) {
  const p = new Part(), x = s * AX;
  p.add(box(0.34, 0.37, 0.42, 0.155, 3), P.gold, [x, AY, -0.32]);
  p.add(box(0.39, 0.42, 0.11, 0.045), P.deep, [x, AY, -0.49]);
  axle(p, 0.06, 0.31, P.navy, [x, AY, EZ - 0.04], 0.018, 12);
  p.add(box(0.03, 0.09, 0.22, 0.012, 1), P.cream, [x + s * 0.173, AY, -0.29]);
  return p;
}
const palm = (s) => new Part().add(can(0.075, 0.2, 0.02, 14), P.steel, [s * AX, AY, -0.46], ALONG_Z).add(box(0.3, 0.33, 0.19, 0.095), P.main, [s * AX, AY, WZ - 0.04]).join(finger(s * (AX - 0.1), AY, WZ - 0.13));
const finger = (x, y, z) => new Part().add(box(0.12, 0.12, 0.19, 0.052), P.deep, [x, y, z]).add(horn(0.065, 0.24, 10), P.cream, [x, y, z - 0.07], BACKWARD);
const fingers = (s) => new Part().join(finger(s * (AX + 0.04), AY + 0.09, WZ - 0.18)).join(finger(s * (AX + 0.04), AY - 0.09, WZ - 0.17));
const thumb = (s) => null; // His thumb is one piece with the palm: the two parts it saves are his folding wheels.

// ---------- the wings: a dragon's, broad, lifted at the tips so that their yellow is seen from above and from the front ----------
// A place on the wing: x out to the side, z along him. It climbs toward the tip and arches like a sail, so that from the front and from behind a part of it faces whoever looks.
const WY = 2.04, RISE = 0.36, on = ([x, z], lift = 0) => [x, WY + RISE * (x - 0.45) + 0.24 - 0.21 * (z + 0.5) ** 2 + lift, z];
const ROOT = [0.45, 0.82], WRIST = [1.72, 1.02], TIP = [2.8, -0.16], F1 = [2.48, -1.55], F2 = [1.74, -1.98], F3 = [1, -1.9], BACK = [0.45, -1.26];
// The skin between two ribs: a fan from the wrist to an edge that curves in to `dip`. It sags a little between them.
function skin(a, dip, b, nu = 10, nv = 6) {
  const c = [0, 1].map((i) => 2 * dip[i] - (a[i] + b[i]) / 2), pos = [], nor = [], idx = [];
  const at = (u, v) => new Vector3(...on([0, 1].map((i) => WRIST[i] + ((1 - u) ** 2 * a[i] + 2 * u * (1 - u) * c[i] + u * u * b[i] - WRIST[i]) * v), -0.12 * Math.sin(Math.PI * u) * v));
  let turned = false;
  const grid = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, w = Math.max(0.05, v), n = at(u + 0.01, w).sub(at(u - 0.01, w)).cross(at(u, w + 0.01).sub(at(u, w - 0.01))).normalize();
    if (n.y < 0) { n.negate(); turned = true; }
    grid.push([at(u, v), n]);
  }
  for (const side of [1, -1]) {
    const start = pos.length / 3, way = turned === side > 0;
    for (const [p, n] of grid) { pos.push(p.x + n.x * 0.022 * side, p.y + n.y * 0.022 * side, p.z + n.z * 0.022 * side); nor.push(n.x * side, n.y * side, n.z * side); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const p = start + j * (nu + 1) + i, q = p + 1, r = p + nu + 1, t = r + 1; idx.push(...(way ? [p, r, q, q, r, t] : [p, q, r, q, t, r])); }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3)); g.setIndex(idx);
  return g;
}
// A rib follows the arch in three pieces.
const rib = (p, r, a, b, paint) => { const at = (k) => on([0, 1].map((i) => a[i] + ((b[i] - a[i]) * k) / 3)); for (let k = 0; k < 3; k++) rod(p, r, at(k), at(k + 1), paint, r > 0.08 ? 8 : 6); };
function wing() {
  const p = new Part();
  p.add(skin(ROOT, [0.54, -0.2], BACK), P.sun).add(skin(BACK, [0.76, -1.32], F3), P.sun).add(skin(F3, [1.37, -1.46], F2), P.sun);
  rib(p, 0.11, ROOT, WRIST, P.main);
  for (const to of [BACK, F3, F2]) { rib(p, 0.05, WRIST, to, P.deep); if (to !== BACK) p.add(ball(0.065, 8), P.gold, on(to)); }
  rib(p, 0.065, ROOT, BACK, P.deep);
  axle(p, 0.13, 0.2, P.gold, on(ROOT, 0), 0.04);
  p.add(ball(0.15, 14), P.main, on(WRIST));
  claw(p, 0.085, 0.38, on(WRIST, 0.06), [68, 0, -18]);
  p.add(can(0.055, 0.12, 0.028, 10), P.green, on(WRIST, 0.14));
  return p;
}
function wingtip() {
  const p = new Part();
  p.add(skin(F2, [2.05, -1.34], F1), P.sun).add(skin(F1, [2.3, -0.82], TIP), P.sun);
  rib(p, 0.085, WRIST, TIP, P.main); rib(p, 0.048, WRIST, F1, P.deep); rib(p, 0.035, WRIST, F2, P.deep);
  for (const to of [TIP, F1]) p.add(ball(0.085, 10), P.gold, on(to));
  return p;
}

// ---------- the tail, thick, in three pieces, with the spade at its end ----------
const TZ = [-0.95, -1.5, -2.05, -2.5];
function tail(i) {
  const p = new Part(), z0 = TZ[i], z1 = TZ[i + 1], long = z0 - z1, mid = (z0 + z1) / 2, r0 = [0.44, 0.33, 0.23][i], r1 = [0.33, 0.23, 0.14][i];
  p.add(lathe([[0, -long / 2], [r1, -long / 2, 0.07], [r0, long / 2, 0.1], [0, long / 2]], 22, 1, 2), P.main, [0, Y, mid], ALONG_Z);
  p.add(box(r1 * 1.3, 0.08, long - 0.12, 0.035, 1), P.cream, [0, Y - (r0 + r1) / 2 + 0.014, mid], [((Math.atan2(r0 - r1, long) * 180) / Math.PI) * -1, 0, 0]);
  p.add(ring(r0 * 1.08, r0 * 0.7, 0.09, 0.025, 22), P.gold, [0, Y, z0 - 0.03], ALONG_Z);
  p.add(horn(r0 * 0.34, r0 * 0.95), P.gold, [0, Y + (r0 + r1) / 2 - 0.03, mid], [-30, 0, 0], [0.55, 1, 1]);
  if (i === 2) {
    // The spade of a dragon's tail, flat so that it is seen from above, with a fin standing on it.
    const spade = (k) => [[0.13, 2.36, 0.04], [0.72 * k, 2.44, 0.06], [0, 2.44 + 1 * k, 0.08], [-0.72 * k, 2.44, 0.06], [-0.13, 2.36, 0.04]];
    p.add(plate(spade(1), 0.1, 0.035), P.main, [0, Y, 0], BACKWARD);
    p.add(plate(spade(0.62), 0.13, 0.02), P.sun, [0, Y, -0.1], BACKWARD);
    p.add(plate([[0.06, 0, 0.03], [-0.3, 0.46, 0.05], [-0.56, 0.48, 0.03], [-0.5, 0, 0.03]], 0.06, 0.02), P.gold, [0, Y + 0.04, -2.45], [0, -90, 0]);
  }
  return p;
}

// ---------- where everything is, and what moves it ----------
const mv = (by, a, b, how) => ({ by, at: [a, b], ...how });
// A little too far and back again, just before the end: it arrives with its own weight.
const over = (by, axis, deg) => [mv(by, 0.74, 0.9, { turn: [axis, deg] }), mv(by, 0.9, 1, { turn: [axis, -deg] })];
const both = (name, up, from, part, moves, more = {}) => [1, -1].map((s) => {
  const L = s > 0 ? "L" : "R", turn = (m) => ({ ...m, by: m.by === "arm" ? "arm" + L : m.by, ...(m.turn && m.turn[0] !== "x" ? { turn: [m.turn[0], m.turn[1] * s] } : {}), ...(m.go ? { go: [m.go[0] * s, m.go[1], m.go[2]] } : {}) });
  return [name + L, { up: /^(body|hips)$/.test(up) ? up : up + L, from: [from[0] * s, from[1], from[2]], ...(typeof part === "function" ? (s > 0 || part.length ? { part: part(s) } : { like: name + "L" }) : { own: part, back: s < 0, wheel: true }), moves: moves?.map(turn), ...more }];
});
const sides = [
  both("wheel1", "body", [0.13, 0.22, 0.82], WHEEL, [mv("legs", 0.05, 0.4, { go: [0.02, 0.74, 0] })], { steer: true }),
  both("shoulder", "body", [AX, AY, SZ], upper, [mv("arm", 0, 0.35, { go: [0.18, 0, 0] })]),
  both("elbow", "shoulder", [AX, AY, EZ], fore, [mv("arm", 0.3, 0.8, { turn: ["x", -32] }), ...over("arm", "x", -10)]),
  // Legs down and arms still folded: the hands move out of the way of his hips.
  both("hand", "elbow", [AX, AY, WZ], palm, [mv("arm", 0.6, 0.85, { go: [0, 0, -0.14] }), mv("legs", 0.1, 0.5, { go: [0.1, 0, 0] }), mv("arm", 0, 0.35, { go: [-0.1, 0, 0] })]),
  both("fingers", "hand", [AX + 0.04, AY, WZ - 0.1], fingers, [mv("arm", 0.8, 1, { turn: ["y", -15] })]),
  both("thumb", "hand", [AX - 0.09, AY, WZ - 0.08], thumb, [mv("arm", 0.8, 1, { turn: ["y", 22] })]),
  // The wings come down behind him: flat against his back first, then up at the shoulder, and the ends hang.
  both("wing", "body", on(ROOT), wing, [mv("arm", 0.2, 0.75, { turn: ["y", -36] }), mv("arm", 0.2, 0.75, { turn: ["z", -30] }), ...over("arm", "z", 9), mv("legs", 0.05, 0.4, { turn: ["y", 7] }), mv("legs", 0.84, 1, { turn: ["y", -7] })]),
  both("wingtip", "wing", on(WRIST), wingtip, [mv("arm", 0.5, 1, { turn: ["y", 26] })]),
  both("hip", "body", [EX, EH, -0.6], thigh, [mv("legs", 0.2, 0.8, { go: [0.08, 0.1, 0] }), ...over("legs", "x", 6)]),
  both("knee", "hip", [EX, EH, -1.2], shin, [mv("legs", 0.55, 0.9, { go: [0, 0, -0.24] }), mv("legs", 0.3, 0.7, { turn: ["z", 148] })]),
  both("foot", "knee", [EX, EH, -1.68], foot, [mv("legs", 0.72, 1, { go: [0, 0, -0.2] }), mv("legs", 0.3, 0.7, { turn: ["z", -148] })]),
  both("flame", "foot", [EX, EH, -1.76], flame),
  both("wheel2", "knee", [WX, 0.22, -1.36], gear, [mv("legs", 0.12, 0.55, { go: [EX - WX, EH - 0.22, 0] }), mv("legs", 0.12, 0.55, { turn: ["x", 90] })]),
].flat();

const HINGE = [0, HY, HZ];
const Q = new Quaternion(), Q2 = new Quaternion(), UP = new Vector3(0, 1, 0), SIDE = new Vector3(1, 0, 0), FRONT = new Vector3(0, 0, 1);
const turn = (r, name, x, y = 0, z = 0) => r.turn(name, Q.setFromAxisAngle(UP, (y * Math.PI) / 180).multiply(Q2.setFromAxisAngle(FRONT, (z * Math.PI) / 180)).multiply(Q2.setFromAxisAngle(SIDE, (x * Math.PI) / 180)));
// Both wings alike: up is how high the tips are lifted, fore how far they come round him (degrees), open how far the hanging ends come out, 0 to 1.
const wings = (r, up, fore = 0, tip = up, open = 0) => { for (const [L, s] of [["L", 1], ["R", -1]]) { turn(r, "wing" + L, 0, -s * fore, s * up); turn(r, "wingtip" + L, 0, -s * fore * 0.4, s * (tip * 0.7 + open * 62)); } };
const sway = (r, t, far) => { for (let i = 1; i <= 3; i++) turn(r, "tail" + i, 0, Math.sin(t - i * 0.8) * far * (0.6 + i * 0.3)); };
const still = (r) => { for (const n of ["tail1", "tail2", "tail3", "jaw", "wingL", "wingR", "wingtipL", "wingtipR"]) r.nodes[n].pose.identity(); };
// The flames: long when he flies, short while the jet rolls, gone otherwise.
function burn(r, body, time) {
  const spin = r.nodes.wheel1L.spin, rolls = r.t.legs === 0 && Math.abs(spin - (r.spun ?? spin)) > 0.002, flies = body.aloft != null || r.air > 0.05;
  r.spun = spin;
  const flicker = Math.sin(time * 41) * 0.45 + Math.sin(time * 67) * 0.3, long = flies ? 5.8 + flicker * 1.8 : rolls ? 3.3 + flicker : 1, wide = long > 1 ? 1.35 + flicker * 0.16 : 1;
  for (const L of ["L", "R"]) r.nodes["flame" + L].scale.set(wide, wide, long);
}
/* He breathes: wings and tail move, the mouth too. Call it every picture, after body.step. */
function idle(r, body, dt, time) {
  burn(r, body, time);
  if (body.trick) return;
  still(r);
  if (r.t.legs === 0 || r.t.legs > 0.98) sway(r, time * 1.7, 7);
  for (const [L, s] of [["L", 1], ["R", -1]]) if (r.t["arm" + L] === 0 || r.t["arm" + L] > 0.98) { turn(r, "wing" + L, 0, 0, s * Math.sin(time * 1.9) * 3); turn(r, "wingtip" + L, 0, 0, s * Math.sin(time * 1.9 - 0.7) * 3); }
  if (r.t.head > 0.98) turn(r, "jaw", 2 + Math.sin(time * 1.9) * 2);
}
// A trick is like one of body's acts: a new one ends it, and at its end he stands as before.
async function show(body, film, act) {
  const run = (body.run = {}), on = () => body.run === run, stop = () => { if (!on()) throw run; }, r = body.r;
  const go = async (s, p, o) => { stop(); body.pose(p, o); await film.wait(s); stop(); };
  const play = async (s, f) => { stop(); await film.play(s, (t) => on() && f(t), (t) => t); stop(); };
  body.busy = body.trick = true;
  try { await act(go, play); body.pose(); return true; } catch (e) { if (e !== run) throw e; return false; } finally {
    still(r); r.whirl = r.shove.x = r.shove.z = 0; body.aloft = null; body.trick = false; if (on()) body.busy = false;
  }
}
const soft = (t) => t * t * (3 - 2 * t);

export const tricks = {
  // Wings wide, a few strong beats, up, once round in the air, and down on his claws.
  soar: (body, { sound, film, stage, bits }) => show(body, film, async (go, play) => {
    const r = body.r, down = () => { for (const L of ["L", "R"]) bits?.puff(r.nodes["foot" + L].getWorldPosition(new Vector3()).setY(0.15), 8, { size: 0.32, wide: 2.2 }); };
    await go(0.4, { squat: 0.6, armL: [-10, 40, 0, 40], armR: [-10, 40, 0, 40], head: [0, -10] });
    await play(0.4, (t) => wings(r, soft(t) * 34, 0, soft(t) * 34, soft(t)));
    sound.play("flap"); sound.play("jet", { gain: 0.6 }); down();
    body.pose({ armL: [20, 75, 0, 30], armR: [20, 75, 0, 30], legL: [28, 6, 56], legR: [12, 6, 32], head: [0, -6], grip: [0.6, 0.6] });
    let beats = 0;
    await play(3, (t) => {
      const high = Math.min(1, soft(Math.min(1, t * 3.4)), soft(Math.min(1, (1 - t) * 3.4))), a = soft(Math.min(1, Math.max(0, (t - 0.16) / 0.68))) * Math.PI * 2, beat = t * 6;
      body.aloft = Math.max(0.001, high * 2.1 + Math.sin(beat * Math.PI * 2) * 0.12 * high);
      r.shove.x = Math.sin(a) * 1.5; r.shove.z = (Math.cos(a) - 1) * 1.1; r.whirl = Math.sin(a) * 0.55; r.tilt.z = -Math.sin(a) * 0.14;
      wings(r, 8 + Math.cos(beat * Math.PI * 2) * 34, -Math.sin(beat * Math.PI * 2) * 12, 6 + Math.cos(beat * Math.PI * 2 - 0.9) * 38, 1);
      sway(r, t * 14, 12);
      if (Math.floor(beat) > beats && t < 0.86) { beats = Math.floor(beat); sound.play("flap", { gain: 0.8, rate: 0.9 }); }
    });
    body.aloft = null; r.whirl = r.shove.x = r.shove.z = 0; sound.play("thud"); stage.jolt(0.8); down(); body.squat.kick(3.5);
    await play(0.6, (t) => wings(r, 34 * (1 - soft(t)), 0, 34 * (1 - soft(t)), 1 - soft(t)));
    await go(0.3, { squat: 0.2, head: [0, 4] });
  }),
  // A deep breath, and a fire of golden sparks.
  fire: (body, { sound, film, stage, bits }) => show(body, film, async (go, play) => {
    const r = body.r, gold = [new Color("#ffd23c"), new Color("#ff9a1f"), new Color("#fff0a8")].map((c) => c.multiplyScalar(2.2)), at = new Vector3(), way = new Vector3(), q = new Quaternion();
    await go(0.6, { squat: 0.2, head: [0, -30], lean: [-9, 0], armL: [-20, 34, 0, 50], armR: [-20, 34, 0, 50] }, { stiff: 1.2 });
    await play(0.35, (t) => wings(r, soft(t) * 24, 0, soft(t) * 24, soft(t) * 0.6));
    body.pose({ squat: 0.45, head: [0, 6], lean: [7, 0], armL: [20, 56, 0, 30], armR: [20, 56, 0, 30], legL: [0, 12], legR: [0, 12] }, { stiff: 1.6 });
    sound.play("whoosh"); sound.play("sparks", { gain: 0.9 }); stage.jolt(0.6);
    let n = 0;
    await play(1.5, (t) => {
      turn(r, "jaw", Math.min(1, t * 6, (1 - t) * 6) * 34); wings(r, 24 + Math.sin(t * 24) * 5, 0, 24 + Math.sin(t * 24) * 5, 0.6); sway(r, t * 16, 9);
      const h = r.nodes.head; h.localToWorld(at.set(0, -0.14, 1.35)); way.set(0, 0, 1).applyQuaternion(h.getWorldQuaternion(q));
      for (let i = 0; i < 4 && t < 0.86; i++, n++) bits?.add({ kind: "spark", p: at.clone(), v: way.clone().multiplyScalar(5 + Math.random() * 3).add(new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(2.2)), pull: 3.5, drag: 1.2, life: 0.55 + Math.random() * 0.4, big: 0.06 + Math.random() * 0.07, c: gold[n % 3] });
    });
    sound.play("sparkle");
    await play(0.4, (t) => wings(r, 24 * (1 - soft(t)), 0, 24 * (1 - soft(t)), 0.6 * (1 - soft(t))));
    await go(0.4, { squat: 0.15, head: [16, -8, 8], armL: [20, 30, 0, 90], armR: [20, 30, 0, 90] });
  }),
};

// Where the extras go, as he stands as a jet.
export const wear = {
  hat: H([0, 1.67, 1.55]),
  siren: [{ node: "head", at: H([0.36, 1.5, 1.66]) }, { node: "head", at: H([-0.36, 1.5, 1.66]) }],
  spots: [["head", H([0.47, 1.3, 1.62]), [1, 0.1, 0], 1], ["shoulder", [AX + 0.22, AY + 0.02, 0.12], [1, 0, 0], 1.1], ["wing", on([1.15, -0.45], 0.04), [-0.33, 0.94, 0], 1.4], ["knee", [EX + 0.34, EH, -1.5], [1, 0, 0], 1], ["body", [0.89, Y, 0.3], [1, 0, 0], 1.4], ["hip", [EX + 0.37, EH, -0.82], [1, 0, 0], 1]].flatMap(([n, [x, y, z], [a, b, c], k]) => [1, -1].map((s) => [n === "body" || n === "head" ? n : n + (s > 0 ? "L" : "R"), [x * s, y, z], [a * s, b, c], k])),
};

export default {
  id: "zap", size: [2.45, 2.95, 5.47], /* half as wide as he is, folded and standing; and how tall */ word: "jet", gifts: ["siren", "paint", "fist", "gold"], coat: [PAINT.main.c, PAINT.deep.c],
  lines: { star: "A star for Zap!", hot: "Zap is hot!", siren: "Zap has a siren!" },
  pulls: ["legs", "armL", "armR", "head"], stand: "legs", mid: [0.05, -0.05], aside: 1.15, /* So far the left arm stands out while it is still folded and he is on his feet. */
  feel: {
    legs: { out: [0, -1], far: 0.4, heavy: [[0, 0.4, 3], [0.4, 0.9, 2.6]], clicks: [0.34, 0.72], end: ["stomp", 1, 1.1] },
    armL: { far: 0.34, heavy: [[0.2, 0.7, 1.3]], clicks: [0.35, 0.75], end: ["lock", 0.8, 0.35] }, armR: { far: 0.34, heavy: [[0.2, 0.7, 1.3]], clicks: [0.35, 0.75], end: ["lock", 0.8, 0.35] },
    head: { far: 0.24, stuck: 0.25, end: ["pop", 0.8, 0.4] },
  },
  grips: [
    { node: "head", at: H([0, 1.25, 1.75]), r: 0.75, pull: "head", limb: "head" },
    { node: "body", at: [0, 0.5, 0.2], r: 0.75, pull: "legs" }, { node: "body", at: [0, 1.95, 0.3], r: 0.6, pull: "legs" },
    ...["L", "R"].flatMap((L, i) => { const s = i ? -1 : 1; return [
      { node: "elbow" + L, at: [s * AX, AY, -0.3], r: 0.4, pull: "arm" + L, limb: "arm" + L }, { node: "hand" + L, at: [s * AX, AY, WZ - 0.1], r: 0.35, pull: "arm" + L, limb: "arm" + L, only: "robot" },
      { node: "wing" + L, at: on([s * 1.4, -0.6]).map((v, k) => (k === 1 ? on([1.4, -0.6])[1] : v)), r: 0.85, pull: "arm" + L },
      { node: "knee" + L, at: [s * EX, EH, -1.45], r: 0.45, pull: "legs", limb: "leg" + L }, { node: "foot" + L, at: [s * EX, 0.6, -1.95], r: 0.45, pull: "legs", limb: "leg" + L },
    ]; }),
  ],
  nodes: {
    body: { from: [0, Y, -0.3], part: fuselage(), moves: [mv("legs", 0.08, 0.72, { turn: ["x", -90] }), ...over("legs", "x", -6)] },
    // Where the won stars go: a place of its own, turned so that they face the way his belly does.
    chest: { up: "body", from: STARS[1], moves: [mv("legs", -2, -1, { turn: ["x", 90] })] },
    head: { up: "body", from: HINGE, part: head(), moves: [mv("legs", 0.3, 0.75, { go: [0, 0, 0.42] }), mv("head", 0, 0.62, { go: [0, 0, 0.16] }), mv("legs", 0.08, 0.72, { turn: ["x", 90] }), ...over("head", "x", -9)] },
    eyeL: { up: "head", from: EYE(1), part: eye(1) },
    eyeR: { up: "head", from: EYE(-1), part: eye(-1) },
    jaw: { up: "head", from: H([0, 0.85, 1.48]), part: jaw(), moves: [mv("head", -2, -1, { turn: ["x", 9] }), mv("head", 0.72, 1, { turn: ["x", 9] })] },
    ...Object.fromEntries(sides.filter(([n]) => n.endsWith("L"))), ...Object.fromEntries(sides.filter(([n]) => n.endsWith("R"))),
    tail1: { up: "body", from: [0, Y, TZ[0]], part: tail(0), moves: [mv("legs", 0.15, 0.7, { turn: ["x", 60] })] },
    tail2: { up: "tail1", from: [0, Y, TZ[1]], part: tail(1), moves: [mv("legs", 0.25, 0.75, { turn: ["x", 24] })] },
    tail3: { up: "tail2", from: [0, Y, TZ[2]], part: tail(2), moves: [mv("legs", 0.3, 0.8, { turn: ["x", 24] })] },
  },
  stars: { node: "chest", size: 0.092, at: STARS.map(([x, y]) => [x, y, 0.42]) },
  feet: [
    ...["L", "R"].flatMap((L, i) => { const s = i ? -1 : 1; return [
      { node: "wheel1" + L, at: [s * 0.13, 0.22, 0.82], r: 0.22 }, { node: "wheel2" + L, at: [s * WX, 0.22, -1.36], r: 0.22 },
      ...[-1.86, -2.04].map((z) => ({ node: "foot" + L, at: [s * EX, EH - 0.7, z] })), { node: "foot" + L, at: [s * EX, EH + 0.33, -2.04] },
    ]; }),
    { node: "tail3", at: [0, Y, -3.4] }, { node: "head", at: H([0, 0.62, 2.0]) },
  ],
  tricks, idle,
  // The end of his change: his wings spread wide, beat twice and fold again.
  finale: (body, { sound, film }) => show(body, film, async (go, play) => {
    const r = body.r; sound.play("flap"); body.wide = 0.8; /* The picture makes room for his wings. */ body.pose({ armL: [20, 75, 0, 30], armR: [20, 75, 0, 30], head: [0, -14], legL: [0, 10], legR: [0, 10] }, { stiff: 1.6 });
    await play(1.6, (t) => { const k = soft(Math.min(1, t * 3, (1 - t) * 3)), a = k * (30 + Math.sin(t * 22) * 12); wings(r, a, 0, a, k); }).finally(() => (body.wide = 0));
    sound.play("sparkle");
  }),
  wear,
};
