/* Gus: a big rig, and a robot. Written down as the truck stands: front toward +z, his left at +x, wheels on y = 0.
   As a robot: the cab is his chest, the frame behind it his legs, the two boxes behind the cab his arms.
   His head sits in the cab the whole time: his eyes shine through the windshield. */
import { Part, ball, bend, box, can, disc, lathe, plate, rect, ring, star, taper } from "../engine/shape.js";
import { Vector3 } from "../engine/three.js";

export const PAINT = {
  orange: { c: "#f4661b", r: 0.3 }, deep: { c: "#d94a10", r: 0.34 }, cream: { c: "#fff0d4", r: 0.34 }, navy: { c: "#22304e", r: 0.46 }, ink: { c: "#141b2c", r: 0.6 }, yellow: { c: "#ffc02a", r: 0.36 },
  steel: { c: "#c3cad4", r: 0.28, m: 0.95 }, iron: { c: "#6d7788", r: 0.38, m: 0.9 }, rubber: { c: "#1c1f27", r: 0.92 },
  lamp: { c: "#fff3cf", r: 0.2, g: 1 }, amber: { c: "#ff9d1f", r: 0.25, g: 0.7 }, red: { c: "#ff2f24", r: 0.25, g: 0.7 }, glass: { c: "#17364a", r: 0.06 }, hole: { c: "#0b1020", r: 0.8 },
};
const P = PAINT, SIDE = [0, 0, -90];

// A wheel, its axle along x, its face toward +x.
export function wheel(r = 0.4, w = 0.32) {
  const p = new Part(), h = w / 2;
  p.add(lathe([[0.24, -h + 0.03], [0.27, -h, 0.02], [r - 0.05, -h, 0.05], [r - 0.018, -h * 0.55, 0.03], [r - 0.018, h * 0.55, 0.03], [r - 0.05, h, 0.05], [0.27, h, 0.02], [0.24, h - 0.03]], 30, 1, 1), P.rubber, [0, 0, 0], SIDE);
  const lug = box(0.056, 0.032, w * 0.42, 0, 0);
  for (let i = 0; i < 22; i++) for (const s of [-1, 1]) { const a = ((i + (s > 0 ? 0.5 : 0)) / 22) * Math.PI * 2; p.add(lug, P.rubber, [s * w * 0.24, Math.cos(a) * (r - 0.012), Math.sin(a) * (r - 0.012)], [(a * 180) / Math.PI, 90, 0], 1, true); }
  p.add(lathe([[0, -h * 0.2], [0.2, -h * 0.2], [0.235, h * 0.62, 0.015], [0.262, h * 0.86, 0.012], [0.25, h * 0.9, 0.008], [0.215, h * 0.6, 0.02], [0.17, h * 0.3, 0.03], [0, h * 0.3]], 26, 1, 1), P.steel, [0, 0, 0], SIDE);
  p.add(can(0.105, 0.09, 0.03, 18), P.orange, [h * 0.42, 0, 0], SIDE);
  p.add(can(0.05, 0.05, 0.02, 12), P.cream, [h * 0.42 + 0.06, 0, 0], SIDE);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; p.add(box(0.05, 0.036, 0.036, 0, 0), P.iron, [h * 0.36, Math.cos(a) * 0.15, Math.sin(a) * 0.15], [(a * 180) / Math.PI, 0, 0], 1, true); }
  return p;
}
// Yellow and black, for edges that move.
const hazard = (long, high, d = 0.03, n = 6) => { const p = new Part().add(box(long, high, d, 0, 0), P.ink), w = long / n; for (let i = 0; i < n; i++) p.add(plate([[-w * 0.42, -high * 0.42], [w * 0.08, -high * 0.42], [w * 0.42, high * 0.42], [-w * 0.08, high * 0.42]], 0.02, 0, { rim: 0, back: false, steps: 1 }), P.yellow, [(i + 0.5) * w - long / 2, 0, d / 2], [0, 0, 0], 1, true); return p; };
const bolts = (p, list, r = 0.022, turn = [90, 0, 0], paint = P.iron) => { const b = box(r * 1.7, 0.03, r * 1.7, 0, 0); for (const at of list) p.add(b, paint, at, turn, 1, true); return p; };

// ---------- the cab: his chest ----------
function cab() {
  const p = new Part();
  p.add(box(1.72, 0.1, 1.16, 0.03), P.ink, [0, 1.02, 0.76]); // The floor, over the hollow where the legs go.
  p.add(box(1.8, 1.44, 0.1, 0.04), P.navy, [0, 1.3, 0.16]);
  // His back: on the truck it is the wall behind the driver. Two vents, a spine, and the round plug where he gets his power.
  for (const s of [-1, 1]) {
    p.add(plate(rect(0.56, 0.98, 0.1), 0.045, 0.015), P.orange, [s * 0.53, 1.4, 0.105], [0, 180, 0]);
    p.add(plate(rect(0.44, 0.82, 0.06), 0.02, 0.006, { back: false }), P.ink, [s * 0.53, 1.42, 0.082], [0, 180, 0]);
    for (let i = 0; i < 6; i++) p.add(box(0.42, 0.055, 0.03, 0.012, 1), P.steel, [s * 0.53, 1.09 + i * 0.132, 0.078], [22, 0, 0]);
    p.add(plate(rect(0.56, 0.16, 0.05), 0.04, 0.012), P.cream, [s * 0.53, 0.77, 0.105], [0, 180, 0]);
    p.add(can(0.05, 0.03, 0.01, 16), P.red, [s * 0.68, 0.77, 0.08], [90, 0, 0]);
  }
  for (let i = 0; i < 7; i++) p.add(box(0.3, 0.11, 0.05, 0.03, 1), i % 2 ? P.steel : P.iron, [0, 1.92 - i * 0.135, 0.1]);
  p.add(ring(0.17, 0.1, 0.05, 0.015, 26), P.steel, [0, 0.86, 0.1], [90, 0, 0]); p.add(can(0.1, 0.03, 0.01, 22), P.amber, [0, 0.86, 0.095], [90, 0, 0]);
  // The front: a panel, a grill of steel bars, three holes for his stars, lamps, a bumper.
  p.add(box(1.9, 0.72, 0.22, 0.09, 3), P.orange, [0, 0.88, 1.3]);
  p.add(plate(rect(1.02, 0.25, 0.05), 0.04, 0.015), P.ink, [0, 0.735, 1.405]);
  for (let i = 0; i < 4; i++) p.add(box(0.98, 0.034, 0.05, 0.015, 1), P.steel, [0, 0.645 + i * 0.06, 1.43]);
  for (const x of [-0.36, 0, 0.36]) { p.add(plate(star(0.158, 0.09, 0.03), 0.06, 0.018), P.steel, [x, 1.045, 1.405]); p.add(plate(star(0.118, 0.066, 0.02), 0.02, 0.006, { back: false }), P.hole, [x, 1.045, 1.432]); }
  for (const s of [-1, 1]) {
    p.add(lathe([[0.1, 0], [0.2, 0, 0.02], [0.2, 0.075, 0.03], [0.155, 0.085, 0.01], [0.145, 0.03]], 28), P.steel, [s * 0.725, 0.86, 1.39], [90, 0, 0]);
    p.add(lathe([[0, 0.05], [0.09, 0.044, 0.05], [0.147, 0.02]].reverse().map(([x, y, r]) => [x, y, r]), 24), P.lamp, [s * 0.725, 0.86, 1.42], [90, 0, 0]);
    p.add(box(0.27, 0.07, 0.05, 0.02, 1), P.amber, [s * 0.725, 0.615, 1.41]);
  }
  p.add(box(2.0, 0.2, 0.3, 0.085, 3), P.cream, [0, 0.5, 1.42]);
  p.add(box(0.72, 0.13, 0.05, 0.03, 1), P.navy, [0, 0.505, 1.565]);
  for (const s of [-1, 1]) { p.add(ring(0.06, 0.03, 0.05, 0.015, 16), P.deep, [s * 0.52, 0.5, 1.59], [90, 0, 0]); p.add(can(0.065, 0.04, 0.015, 18), P.lamp, [s * 0.76, 0.5, 1.575], [90, 0, 0]); }
  // The frame around the windshield, a little visor over it.
  for (const s of [-1, 1]) p.add(bend(box(0.15, 0.82, 0.17, 0.055), ([x, y, z]) => [x, y, z - (y + 0.41) * 0.09]), P.orange, [s * 0.865, 1.6, 1.32]);
  p.add(box(1.86, 0.1, 0.12, 0.04), P.orange, [0, 1.235, 1.34]);
  p.add(bend(box(1.78, 0.055, 0.26, 0.025), ([x, y, z]) => [x, y - x * x * 0.03 - Math.max(0, z) * 0.35, z]), P.cream, [0, 2.0, 1.36]);
  for (const s of [-1, 1]) p.add(box(0.62, 0.02, 0.02, 0, 0), P.ink, [s * 0.36, 1.3, 1.385], [0, 0, s * -9]);
  p.add(box(1.5, 0.09, 0.1, 0.03, 1), P.ink, [0, 1.3, 1.25]); for (let i = 0; i < 5; i++) p.add(can(0.028, 0.03, 0.008, 12), i % 2 ? P.amber : { c: "#36d6c3", r: 0.3, g: 0.8 }, [-0.24 + i * 0.12, 1.345, 1.25]);
  // The roof, open in the middle: the head comes through.
  p.add(plate([[-0.95, -0.6, 0.1], [0.95, -0.6, 0.1], [0.95, 0.6, 0.12], [-0.95, 0.6, 0.12]], 0.13, 0.045, { holes: [[[-0.6, -0.52, 0.1], [-0.6, 0.52, 0.1], [0.6, 0.52, 0.1], [0.6, -0.52, 0.1]]] }), P.orange, [0, 2.035, 0.7], [-90, 0, 0]);
  p.add(ring(0.045, 0.02, 0.05, 0.01, 14), P.steel, [-0.74, 2.12, 0.5]); p.add(ring(0.045, 0.02, 0.05, 0.01, 14), P.steel, [0.74, 2.12, 0.5]);
  // Both sides: a wheel arch, a door with a window, vents behind it.
  const arch = [...Array(13)].map((_, i) => { const a = Math.PI - (i / 12) * Math.PI; return [-0.1 + Math.cos(a) * 0.49, 0.42 + Math.sin(a) * 0.49]; });
  const side = plate([[-0.62, 0.5, 0.05], ...arch.filter(([, y]) => y > 0.5), [0.64, 0.5, 0.05], [0.64, 1.22, 0.03], [-0.62, 1.22, 0.03]], 0.1, 0.03);
  const door = plate([[-0.56, 0.96, 0.05], [0.36, 0.96, 0.05], [0.36, 1.94, 0.09], [-0.44, 1.94, 0.12]], 0.07, 0.022, { holes: [[[-0.42, 1.27, 0.07], [-0.36, 1.83, 0.1], [0.27, 1.83, 0.08], [0.27, 1.27, 0.07]]] });
  for (const s of [-1, 1]) {
    const t = [0, 90, 0], at = (x, y, z) => [s * x, y, z], face = s > 0 ? 1 : [1, 1, -1];
    p.add(side, P.orange, at(0.9, 0, 0.75), t, face);
    p.add(door, P.orange, at(0.925, 0, 0.75), t, face);
    p.add(box(0.05, 0.075, 0.8, 0.02, 1), P.cream, at(0.955, 1.13, 0.86));
    p.add(box(0.09, 0.74, 0.3, 0.04), P.orange, at(0.9, 1.58, 0.255));
    for (let i = 0; i < 4; i++) p.add(box(0.03, 0.035, 0.19, 0.012, 1), P.ink, at(0.95, 1.46 + i * 0.085, 0.255), [0, 0, s * -18], 1, true);
    p.add(box(0.035, 0.035, 0.15, 0.015, 1), P.steel, at(0.975, 1.215, 0.52));
    p.add(ring(0.545, 0.48, 0.12, 0.025, 22, 0.52, -0.01), P.navy, at(0.92, 0.42, 0.85), [0, 0, 90]); // The rim over the wheel.
    p.add(box(0.05, 0.04, 0.1, 0.015, 1), P.iron, at(1.0, 1.74, 1.3)); p.add(box(0.05, 0.36, 0.2, 0.045), P.navy, at(1.065, 1.62, 1.33)); p.add(box(0.15, 0.3, 0.012, 0.005, 1), P.steel, at(1.065, 1.62, 1.225), [0, 0, 0], [0.3, 1, 1]);
    // The tank under the door, and a step.
    p.add(can(0.17, 0.44, 0.05, 24), P.steel, at(0.75, 0.68, -0.2), [90, 0, 0]);
    for (const z of [-0.32, -0.08]) p.add(ring(0.182, 0.16, 0.035, 0.01, 24), P.navy, at(0.75, 0.68, z), [90, 0, 0]);
    p.add(box(0.3, 0.1, 0.5, 0.03), P.navy, at(0.72, 0.89, -0.17));
  }
  return p;
}
const cabGlass = () => {
  const p = new Part();
  p.add(bend(plate(rect(1.62, 0.72, 0.07), 0.03, 0.01), ([x, y, z]) => [x, y, z - (y + 0.36) * 0.09 - x * x * 0.03]), P.glass, [0, 1.6, 1.36]);
  for (const s of [-1, 1]) p.add(plate(rect(0.66, 0.58, 0.07), 0.02, 0.006), P.glass, [s * 0.915, 1.55, 0.8], [0, 90, 0]);
  return p;
};

// ---------- the head ----------
function head() {
  const p = new Part(), at = 0.72;
  p.add(can(0.24, 0.3, 0.03, 24), P.iron, [0, 1.2, at]); for (const y of [1.12, 1.2, 1.28]) p.add(ring(0.27, 0.2, 0.045, 0.02, 24), P.navy, [0, y, at]);
  p.add(box(1.02, 0.07, 0.92, 0.03), P.navy, [0, 1.19, at - 0.0]); // Closes the roof when he is up.
  p.add(box(0.86, 0.66, 0.7, 0.2, 3), P.navy, [0, 1.62, at - 0.03]);
  p.add(bend(plate(rect(0.78, 0.6, 0.2), 0.14, 0.05), ([x, y, z]) => [x, y, z - x * x * 0.18]), P.cream, [0, 1.58, at + 0.31]);
  p.add(bend(plate(rect(0.68, 0.3, 0.14), 0.05, 0.02), ([x, y, z]) => [x, y, z - x * x * 0.18]), P.ink, [0, 1.655, at + 0.385]);
  p.add(ring(0.16, 0.128, 0.05, 0.012, 14, 0.36, -0.18), P.navy, [0, 1.56, at + 0.375], [90, 0, 0]); // He smiles.
  for (const s of [-1, 1]) {
    p.add(can(0.15, 0.1, 0.035, 24), P.orange, [s * 0.45, 1.6, at], SIDE); p.add(can(0.09, 0.05, 0.02, 20), P.steel, [s * 0.5, 1.6, at], SIDE);
  }
  // The helmet: on the truck it is the fairing on the roof.
  p.add(taper(box(0.98, 0.42, 0.94, 0.17, 3), 0.42, 0.8, 0.82, -0.05), P.orange, [0, 2.06, at - 0.01]);
  p.add(bend(box(0.92, 0.07, 0.24, 0.03), ([x, y, z]) => [x, y, z - x * x * 0.3]), P.deep, [0, 1.885, at + 0.4]);
  p.add(taper(box(0.2, 0.45, 0.96, 0.08), 0.45, 0.9, 0.83, -0.05), P.cream, [0, 2.065, at - 0.01]);
  for (const x of [-0.27, 0, 0.27]) p.add(box(0.13, 0.075, 0.07, 0.03), P.amber, [x, 2.13, at + 0.425 - (x ? 0.012 : 0)], [-18, 0, 0]);
  return p;
}
const eye = () => new Part().add(plate(disc(0.082, 22), 0.02, 0.006, { back: false }), { c: "#8df4ff", r: 0.2, g: 1 }, [0, 0, 0]);

// ---------- arms: the two boxes behind the cab ----------
function shoulder(s) {
  const p = new Part(), at = (x, y, z) => [s * x, y, z];
  p.add(taper(box(0.42, 0.42, 0.84, 0.12, 3), 0.42, 0.94, 0.94), P.orange, at(0.25, 1.83, -0.36));
  p.add(box(0.435, 0.07, 0.5, 0.025), P.cream, at(0.25, 1.86, -0.36));
  p.add(can(0.13, 0.24, 0.03, 24), P.iron, at(0.46, 1.8, -0.36), SIDE);
  p.add(box(0.3, 0.6, 0.44, 0.08), P.navy, at(0.25, 1.36, -0.36));
  p.add(box(0.33, 0.12, 0.47, 0.04), P.iron, at(0.25, 1.5, -0.36)); p.add(box(0.33, 0.05, 0.47, 0.02), P.steel, at(0.25, 1.36, -0.36));
  p.add(can(0.15, 0.36, 0.04, 24), P.iron, at(0.25, 1.1, -0.36), SIDE); p.add(can(0.09, 0.4, 0.02, 20), P.orange, at(0.25, 1.1, -0.36), SIDE);
  return p;
}
function forearm(s) {
  const p = new Part(), at = (x, y, z) => [s * x, y, z];
  p.add(taper(box(0.44, 0.94, 0.78, 0.1, 3), 0.94, 1, 1), P.orange, at(0.7, 1.58, -0.37));
  p.add(box(0.03, 0.075, 0.72, 0.014, 1), P.cream, at(0.925, 1.215, -0.37)); // The stripe runs on from the door.
  p.add(plate(rect(0.44, 0.3, 0.08), 0.03, 0.012), P.navy, at(0.918, 1.72, -0.37), [0, 90, 0]);
  p.add(plate(rect(0.36, 0.22, 0.06), 0.02, 0.008), P.glass, at(0.932, 1.72, -0.37), [0, 90, 0]);
  for (let i = 0; i < 3; i++) p.add(box(0.03, 0.03, 0.5, 0.01, 1), P.ink, at(0.915, 1.36 + i * 0.075, -0.37), [0, 0, 0], 1, true);
  p.add(plate(rect(0.32, 0.72, 0.05), 0.03, 0.01), P.navy, at(0.7, 1.58, -0.765), [0, 180, 0]); // Seen from behind the truck, and on the front of his arm.
  p.add(can(0.075, 0.5, 0.03, 18), P.steel, at(0.62, 1.58, -0.79)); p.add(can(0.05, 0.5, 0.02, 18), P.yellow, at(0.78, 1.58, -0.785));
  p.add(ring(0.19, 0.13, 0.06, 0.02, 24), P.iron, at(0.7, 2.045, -0.37));
  bolts(p, [at(0.925, 1.98, -0.68), at(0.925, 1.98, -0.06), at(0.925, 1.52 + 0.4, -0.68)], 0.02, SIDE);
  return p;
}
function hand(s) { // Points up here, down when the arm is out.
  const p = new Part(), at = (x, y, z) => [s * x, y, z];
  p.add(can(0.11, 0.3, 0.02, 20), P.iron, at(0.7, 1.55, -0.37));
  p.add(box(0.3, 0.22, 0.42, 0.07), P.navy, at(0.7, 1.73, -0.37));
  p.add(box(0.05, 0.14, 0.32, 0.02), P.orange, at(0.855, 1.73, -0.37));
  return p;
}
function fingers(s) {
  const p = new Part(), at = (x, y, z) => [s * x, y, z];
  for (let i = 0; i < 3; i++) p.add(box(0.13, 0.2, 0.118, 0.04), P.iron, at(0.785, 1.91, -0.37 + (i - 1) * 0.138));
  return p;
}
const thumb = (s) => new Part().add(box(0.11, 0.17, 0.13, 0.04), P.iron, [s * 0.585, 1.89, -0.37]);
const pipe = (s) => new Part().add(can(0.062, 0.94, 0.02, 20), P.steel, [s * 0.25, 2.1, -0.6]).add(lathe([[0.062, 0], [0.085, 0.04, 0.02], [0.085, 0.16, 0.02], [0.06, 0.2, 0.01], [0.05, 0.12]], 20), P.steel, [s * 0.25, 2.5, -0.6]).add(ring(0.085, 0.05, 0.3, 0.02, 20), P.iron, [s * 0.25, 2.24, -0.6]).add(box(0.12, 0.1, 0.12, 0.03), P.iron, [s * 0.25, 1.7, -0.6]);

// ---------- legs: the frame behind the cab ----------
const hipBlock = () => new Part().add(box(0.9, 0.34, 0.42, 0.08), P.iron, [0, 0.72, -0.02]).add(can(0.17, 1.12, 0.03, 24), P.steel, [0, 0.68, -0.02], SIDE).add(box(0.34, 0.3, 0.46, 0.06), P.orange, [0, 0.7, -0.02]);
function thigh(s) {
  const p = new Part(), at = (x, y, z) => [s * x, y, z];
  p.add(can(0.27, 0.46, 0.05, 28), P.navy, at(0.33, 0.68, -0.02), SIDE); p.add(can(0.15, 0.52, 0.03, 24), P.steel, at(0.33, 0.68, -0.02), SIDE);
  p.add(box(0.44, 0.44, 0.78, 0.09), P.cream, at(0.32, 0.67, -0.46));
  p.add(box(0.3, 0.06, 0.5, 0.025), P.orange, at(0.32, 0.44, -0.45)); p.add(box(0.46, 0.46, 0.09, 0.03), P.navy, at(0.32, 0.67, -0.74));
  p.add(box(0.88, 0.09, 0.3, 0.03), P.iron, at(0.5, 0.92, -0.72)); p.join(hazard(0.3, 0.075, 0.03, 4), at(0.945, 0.92, -0.72), [0, s * 90, 0]);
  p.add(can(0.2, 0.44, 0.04, 26), P.iron, at(0.32, 0.4, -1.0), SIDE);
  return p;
}
function shin(s) {
  const p = new Part(), at = (x, y, z) => [s * x, y, z];
  p.add(can(0.12, 0.5, 0.02, 22), P.steel, at(0.33, 0.4, -1.0), SIDE);
  p.add(box(0.36, 0.17, 0.34, 0.07), P.orange, at(0.32, 0.23, -1.0)); // The knee cap.
  p.add(box(0.5, 0.5, 1.02, 0.1, 3), P.orange, at(0.32, 0.67, -1.66));
  p.add(box(0.36, 0.05, 0.62, 0.022), P.cream, at(0.32, 0.415, -1.62)); for (let i = 0; i < 3; i++) p.add(box(0.24, 0.03, 0.05, 0.012, 1), P.ink, at(0.32, 0.392, -1.46 - i * 0.12), [0, 0, 0], 1, true);
  p.add(box(0.52, 0.52, 0.08, 0.03), P.navy, at(0.32, 0.67, -2.0));
  p.add(box(0.88, 0.09, 0.92, 0.03), P.iron, at(0.5, 0.92, -1.64)); p.join(hazard(0.88, 0.075, 0.03, 11), at(0.945, 0.92, -1.64), [0, s * 90, 0]);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) p.add(box(0.1, 0.016, 0.03, 0, 0), P.steel, at(0.2 + j * 0.2, 0.968, -1.28 - i * 0.18), [0, (i + j) % 2 ? 45 : -45, 0], 1, true);
  p.add(ring(0.5, 0.45, 0.33, 0.02, 20, 0.3, 0.1), P.navy, at(0.765, 0.4, -1.84), [0, 0, 90]); // Over the last wheel.
  p.add(can(0.09, 0.3, 0.03, 20), P.steel, at(0.66, 0.4, -1.42), SIDE);
  p.add(box(0.04, 0.05, 0.09, 0.015, 1), P.amber, at(0.95, 0.83, -1.42));
  return p;
}
function foot(s) { // The back end of the truck: a wide bumper with the lights. His sole looks backward.
  const p = new Part(), at = (x, y, z) => [s * x, y, z];
  p.add(box(0.9, 0.5, 0.24, 0.09, 3), P.navy, at(0.5, 0.7, -2.16));
  p.add(box(0.84, 0.44, 0.05, 0.025), P.ink, at(0.5, 0.7, -2.275)); for (let i = 0; i < 4; i++) p.add(box(0.74, 0.03, 0.02, 0.008, 1), P.iron, at(0.5, 0.56 + i * 0.09, -2.3), [0, 0, 0], 1, true);
  p.add(can(0.07, 0.04, 0.015, 20), P.red, at(0.78, 0.84, -2.29), [90, 0, 0]); p.add(can(0.07, 0.04, 0.015, 20), P.amber, at(0.6, 0.84, -2.29), [90, 0, 0]);
  return p;
}
const toe = (s) => new Part().add(taper(box(0.86, 0.34, 0.27, 0.1, 3), 0.34, 1, 1), P.orange, [s * 0.5, 0.29, -2.145]).add(box(0.5, 0.05, 0.29, 0.02), P.cream, [s * 0.5, 0.2, -2.145]);

// Everything there is left and right. The right side is the mirror picture of the left one, so it is made only once.
const WHEEL = wheel(), both = (name, up, from, part, moves, more = {}) => [1, -1].map((s) => {
  const L = s > 0 ? "L" : "R", turn = (m) => ({ ...m, by: m.by === "arm" ? "arm" + L : m.by, ...(m.turn && m.turn[0] !== "x" ? { turn: [m.turn[0], m.turn[1] * s] } : {}), ...(m.go ? { go: [m.go[0] * s, m.go[1], m.go[2]] } : {}) });
  return [name + L, { up: /^(body|hips)$/.test(up) ? up : up + L, from: [from[0] * s, from[1], from[2]], ...(part === WHEEL ? { own: WHEEL, back: s < 0, wheel: true } : s > 0 ? { part: part(1) } : { like: name + "L" }), moves: moves?.map(turn), ...more }];
});
const sides = [
  both("swing", "body", [0.95, 1.5, 0.07], pipe, [{ by: "arm", at: [0, 0.62], turn: ["y", -180] }, { by: "arm", at: [0.74, 1], go: [-0.36, 0, 0.2] }]),
  both("shoulder", "swing", [0.25, 1.8, -0.36], shoulder),
  both("elbow", "shoulder", [0.46, 1.1, -0.36], forearm, [{ by: "arm", at: [0.3, 0.86], turn: ["z", -180] }]),
  both("hand", "elbow", [0.7, 1.73, -0.37], hand, [{ by: "arm", at: [0.8, 1], go: [0, 0.44, 0] }]),
  both("fingers", "hand", [0.785, 1.82, -0.37], fingers, [{ by: "arm", at: [0.86, 1], turn: ["z", 16] }]),
  both("thumb", "hand", [0.6, 1.81, -0.37], thumb, [{ by: "arm", at: [0.86, 1], turn: ["z", -14] }]),
  both("hip", "hips", [0.33, 0.68, -0.02], thigh, [{ by: "legs", at: [0.16, 0.98], turn: ["x", -90] }]),
  both("knee", "hip", [0.32, 0.4, -1.0], shin),
  both("foot", "knee", [0.32, 0.68, -2.06], foot),
  both("toe", "foot", [0.5, 0.3, -2.145], toe, [{ by: "legs", at: [0.8, 1], go: [0, -0.2, 0] }]),
  both("wheel1", "body", [0.78, 0.4, 0.85], WHEEL, [{ by: "legs", at: [0.55, 0.9], go: [0, 0.2, 0] }], { steer: true }),
  both("wheel2", "knee", [0.77, 0.4, -1.0], WHEEL),
  both("wheel3", "knee", [0.77, 0.4, -1.84], WHEEL),
].flat();

const BIG = 1.12, EYE = (s) => [s * 0.165 * BIG, 1.25 + 0.41 * BIG, 0.72 + 0.412 * BIG];
export default {
  id: "gus", size: [1.09, 2.36, 5.48], /* half as wide as he is, folded and standing; and how tall */ word: "rig", gifts: ["siren", "paint", "jet", "fist", "gold"], coat: [PAINT.orange.c, PAINT.deep.c],
  lines: { star: "A star for Gus!", hot: "Gus is hot!", siren: "Gus has a siren!", fly: "Gus can fly!" },
  pulls: ["legs", "armL", "armR", "head"], stand: "legs", mid: [-0.38, 0.78],
  // The end of his change: the horn, and he shows his muscles.
  finale: (body, { sound }) => { sound.play("horn", { gain: 0.6 }); return body.act("muscles"); },
  // To stay in the picture: while he is still a truck his head comes up less high, his hands slide out only until they touch the road, and his cheer is a small hop.
  idle(r, body) {
    for (const L of ["L", "R"]) (r.nodes["hand" + L].shift ||= new Vector3()).y = -0.28 * Math.max(0, r.t["arm" + L] * 5 - 4) * (1 - r.t.legs);
    (r.nodes.head.shift ||= new Vector3()).y = -0.4 * r.t.head * (1 - r.t.legs ** 3);
    if (body.air < 0.12 && body.up > 4.6 && body.up < 5.5) body.up = 1.8;
  },
  // How each pull feels in his hand (hands.js). Legs: the whole truck hangs on them, so heavy at first, easier from the middle, two clicks for the knees. Arms: light, stiff where the forearm folds down. Head: stuck, then it jumps out.
  feel: {
    legs: { out: [0, -1], far: 0.4, heavy: [[0, 0.42, 2], [0.42, 0.82, 1.4]], clicks: [0.36, 0.7], end: ["stomp", 1, 1.1] },
    armL: { far: 0.34, heavy: [[0.3, 0.86, 1.35]], clicks: [0.3, 0.62], end: ["lock", 0.8, 0.35] }, armR: { far: 0.34, heavy: [[0.3, 0.86, 1.35]], clicks: [0.3, 0.62], end: ["lock", 0.8, 0.35] },
    head: { out: [0, -1], far: 0.2, stuck: 0.3, end: ["pop", 0.8, 0.2] },
  },
  // Where he can take hold of him. r: how big that spot is.
  grips: [
    { node: "head", at: [0, 2.1, 0.75], r: 0.62, pull: "head", limb: "head" },
    { node: "body", at: [0, 0.98, 1.4], r: 0.75, pull: "legs" }, { node: "body", at: [0, 1.6, 1.3], r: 0.5, pull: "legs" },
    ...["L", "R"].flatMap((L, i) => { const s = i ? -1 : 1; return [
      { node: "elbow" + L, at: [s * 0.72, 1.6, -0.37], r: 0.55, pull: "arm" + L, limb: "arm" + L }, { node: "hand" + L, at: [s * 0.72, 1.85, -0.37], r: 0.5, pull: "arm" + L, limb: "arm" + L, only: "robot" },
      { node: "knee" + L, at: [s * 0.5, 0.75, -1.4], r: 0.6, pull: "legs", limb: "leg" + L }, { node: "foot" + L, at: [s * 0.5, 0.45, -2.15], r: 0.55, pull: "legs", limb: "leg" + L },
    ]; }),
  ],
  nodes: {
    body: { from: [0, 0.68, 0.7], part: cab(), glass: cabGlass() },
    head: { up: "body", from: [0, 1.25, 0.72], part: new Part().join(head(), [0, 1.25 - 1.25 * BIG, 0.72 - 0.72 * BIG], [0, 0, 0], BIG), moves: [{ by: "head", at: [0.05, 0.9], go: [0, 0.9, 0] }] },
    eyeL: { up: "head", from: EYE(1), part: new Part().join(eye(), EYE(1), [0, 0, 0], BIG) },
    eyeR: { up: "head", from: EYE(-1), part: new Part().join(eye(), EYE(-1), [0, 0, 0], BIG) },
    hips: { up: "body", from: [0, 0.68, -0.02], part: hipBlock(), moves: [{ by: "legs", at: [0.22, 0.94], go: [0, -0.16, 0.74] }] },
    ...Object.fromEntries(sides.filter(([n]) => n.endsWith("L"))), ...Object.fromEntries(sides.filter(([n]) => n.endsWith("R"))),
  },
  stars: { node: "body", size: 0.118, at: [-0.36, 0, 0.36].map((x) => [x, 1.045, 1.45]) },
  feet: [
    ...["L", "R"].flatMap((L, i) => { const s = i ? -1 : 1; return [{ node: "wheel1" + L, at: [s * 0.78, 0.4, 0.85], r: 0.4 }, { node: "wheel2" + L, at: [s * 0.77, 0.4, -1.0], r: 0.4 }, { node: "wheel3" + L, at: [s * 0.77, 0.4, -1.84], r: 0.4 }, { node: "foot" + L, at: [s * 0.5, 0.94, -2.3] }, { node: "foot" + L, at: [s * 0.5, 0.42, -2.3] }, { node: "toe" + L, at: [s * 0.5, 0.13, -2.28] }]; }),
  ],
};
