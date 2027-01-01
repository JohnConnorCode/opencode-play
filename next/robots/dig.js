/* Dig: a digger, and a robot. Written down as the digger stands: front toward +z, his left at +x, tracks on y = 0.
   As a robot: the two tracks are his legs, the house is his chest, the digging arm is his right arm,
   and the box behind the cab is his left arm. His head sits in the cab: he looks out, and rises through the roof. */
import { Part, ball, bend, box, brick, can, disc, lathe, plate, rect, ring, star, taper } from "../engine/shape.js";
import { Color, Vector3 } from "../engine/three.js";

export const PAINT = {
  yellow: { c: "#ffbd0f", r: 0.3 }, deep: { c: "#e89b00", r: 0.36 }, cream: { c: "#fff0d4", r: 0.34 }, navy: { c: "#22304e", r: 0.44 }, ink: { c: "#141b2c", r: 0.6 }, teal: { c: "#0fb5a5", r: 0.3 },
  steel: { c: "#c3cad4", r: 0.28, m: 0.95 }, iron: { c: "#6d7788", r: 0.38, m: 0.9 }, rubber: { c: "#232732", r: 0.85 },
  lamp: { c: "#fff3cf", r: 0.2, g: 1 }, amber: { c: "#ff9d1f", r: 0.22, g: 0.75 }, red: { c: "#ff2f24", r: 0.25, g: 0.7 }, tongue: { c: "#ff6f55", r: 0.4 }, glass: { c: "#1c4a55", r: 0.06 }, hole: { c: "#0b1020", r: 0.8 },
};
const P = PAINT, ALONG_X = [0, 0, -90], ALONG_Z = [90, 0, 0];

// A short can lying left to right, or front to back.
const axle = (p, r, long, paint, at, b = 0.025, seg = 24) => p.add(can(r, long, b, seg), paint, at, ALONG_X);
const hazard = (long, high, n, d = 0.024) => {
  const p = new Part().add(box(long, high, d, 0.008), P.ink), w = long / n;
  for (let i = 0; i < n; i++) p.add(plate([[-w * 0.44, -high * 0.4], [w * 0.06, -high * 0.4], [w * 0.44, high * 0.4], [-w * 0.06, high * 0.4]], 0.012, 0, { rim: 0, back: false, steps: 1 }), P.yellow, [(i + 0.5) * w - long / 2, 0, d / 2 + 0.002], [0, 0, 0], 1, true);
  return p;
};
const bolts = (p, list, turn = [0, 0, 0], r = 0.02, paint = P.steel) => { const b = brick(r * 1.7, 0.026, r * 1.7); for (const at of list) p.add(b, paint, at, turn, 1, true); return p; };
const vents = (w, high, n) => { const p = new Part().add(plate(rect(w, high, 0.05), 0.02, 0.008, { back: false }), P.ink); for (let i = 0; i < n; i++) p.add(box(w * 0.82, (high / n) * 0.42, 0.034, 0.012), P.iron, [0, ((i + 0.5) / n - 0.5) * high * 0.88, 0.012], [24, 0, 0], 1, true); return p; };

// ---------- the house: his chest ----------
const HX = 0.44, HZ = 0.2; // The middle of the cab, where his head sits.
const STARS = [-0.36, 0, 0.36].map((x) => [x, 1.09, 0.81]);

function house() {
  const p = new Part();
  // The turntable, and the rail his hips slide along.
  p.add(can(0.4, 0.12, 0.03, 32), P.navy, [0, 0.8, -0.2]); p.add(ring(0.425, 0.35, 0.045, 0.015, 32), P.steel, [0, 0.82, -0.2]);
  for (let i = 0; i < 12; i++) p.add(brick(0.05, 0.05, 0.05), P.iron, [Math.sin((i * Math.PI) / 6) * 0.405, 0.775, -0.2 + Math.cos((i * Math.PI) / 6) * 0.405], [0, i * 30, 0], 1, true);
  p.add(box(0.44, 0.24, 0.92, 0.06), P.iron, [0, 0.64, -0.3]);
  p.add(box(2.0, 0.46, 1.84, 0.13, 3), P.yellow, [0, 1.09, -0.16]);
  p.add(plate([[-1.0, 0.86, 0.02], [1.0, 0.86, 0.02], [0.98, 1.52, 0.4], [-0.98, 1.52, 0.4]], 0.5, 0.11, { steps: 5, rim: 3 }), P.navy, [0, 1.11, 0], [-90, 0, 0]);
  p.join(hazard(1.24, 0.13, 9), [0, 1.11, -1.52], [0, 180, 0]);
  for (const s of [-1, 1]) {
    p.add(can(0.07, 0.035, 0.012, 18), P.red, [s * 0.78, 1.14, -1.485], [90, s * -20, 0]);
    p.add(box(0.035, 0.085, 1.56, 0.015), P.teal, [s * 1.0, 1.17, -0.14]);
    bolts(p, [-0.72, -0.28, 0.18, 0.6].map((z) => [s * 1.0, 0.96, z]), ALONG_X);
  }
  // The front: three holes for his stars, two lamps, a striped lip.
  p.add(plate(rect(1.2, 0.4, 0.09), 0.035, 0.014), P.cream, [0, 1.09, 0.762]);
  for (const [x, y] of STARS) { p.add(plate(star(0.16, 0.092, 0.03), 0.05, 0.016), P.navy, [x, y, 0.782]); p.add(plate(star(0.118, 0.068, 0.02), 0.016, 0.005, { back: false }), P.hole, [x, y, 0.808]); }
  for (const s of [-1, 1]) {
    p.add(lathe([[0.08, 0], [0.155, 0, 0.02], [0.155, 0.06, 0.025], [0.118, 0.072, 0.01], [0.108, 0.02]], 24), P.steel, [s * 0.79, 1.09, 0.75], ALONG_Z);
    p.add(lathe([[0.112, 0.02], [0.066, 0.058, 0.04], [0, 0.064]], 20), P.lamp, [s * 0.79, 1.09, 0.755], ALONG_Z);
  }
  p.join(hazard(1.7, 0.09, 12), [0, 0.875, 0.762]);
  for (const x of [-0.07, 0.95]) for (const z of [-0.3, 0.7]) p.add(box(0.11, 0.88, 0.11, 0.045), P.yellow, [x, 1.73, z]);
  p.add(box(1.14, 0.14, 1.12, 0.05), P.yellow, [HX, 1.36, HZ]);
  p.add(box(0.94, 0.02, 0.92, 0.006), P.ink, [HX, 1.431, HZ]);
  p.add(box(0.98, 0.78, 0.055, 0.02), P.navy, [HX, 1.77, -0.33]);
  p.add(plate(rect(0.82, 0.46, 0.12), 0.024, 0.01, { back: false }), P.yellow, [HX, 1.83, -0.37], [0, 180, 0]); p.add(plate(rect(0.56, 0.25, 0.08), 0.016, 0.006, { back: false }), P.glass, [HX, 1.86, -0.385], [0, 180, 0]);
  bolts(p, [-0.34, 0.34].flatMap((x) => [1.67, 1.99].map((y) => [HX + x, y, -0.382])), ALONG_Z, 0.02, P.navy);
  for (const x of [-0.07, 0.95]) p.add(box(0.07, 0.07, 0.92, 0.025), P.yellow, [x, 1.47, HZ]);
  const hole = disc(0.5, 32).reverse();
  p.add(plate([[-0.6, -0.58, 0.16], [0.6, -0.58, 0.16], [0.6, 0.58, 0.16], [-0.6, 0.58, 0.16]], 0.13, 0.04, { holes: [hole] }), P.yellow, [HX, 2.195, HZ], [-90, 0, 0]);
  p.add(box(0.86, 0.05, 0.05, 0.02), P.ink, [HX, 2.13, 0.755]);
  for (const x of [0.02, 0.86]) p.add(box(0.14, 0.07, 0.04, 0.018), P.lamp, [x, 2.195, 0.79]);
  p.add(box(0.035, 0.035, 0.3, 0.014), P.steel, [1.045, 1.53, 0.3]); for (const z of [0.17, 0.43]) p.add(box(0.06, 0.03, 0.03, 0.008), P.steel, [1.02, 1.53, z]); // A grab handle.
  // In his chest once the head is up.
  p.add(ring(0.2, 0.15, 0.05, 0.016, 24), P.steel, [HX - 0.14, 1.78, -0.29], ALONG_Z);
  p.add(lathe([[0.152, 0], [0.09, 0.04, 0.05], [0, 0.046]], 24), { c: "#35e0cc", r: 0.15, g: 0.65 }, [HX - 0.14, 1.78, -0.305], ALONG_Z);
  [P.amber, P.red, P.lamp].forEach((c, i) => p.add(can(0.045, 0.04, 0.012, 12), c, [HX + 0.24, 1.94 - i * 0.16, -0.29], ALONG_Z));
  // Right of the cab: the engine box, its light and pipe.
  p.add(box(0.76, 0.72, 0.86, 0.17, 3), P.yellow, [-0.57, 1.63, 0.05]);
  p.add(lathe([[0.1, 0], [0.22, 0, 0.02], [0.22, 0.05, 0.02], [0.17, 0.065, 0.01], [0.155, 0.02]], 30), P.steel, [-0.57, 1.74, 0.465], ALONG_Z);
  p.add(lathe([[0.16, 0.02], [0.1, 0.066, 0.06], [0, 0.074]], 26), { c: "#35e0cc", r: 0.15, g: 0.65 }, [-0.57, 1.74, 0.47], ALONG_Z);
  p.join(vents(0.56, 0.36, 4), [-0.955, 1.65, 0.05], [0, -90, 0]);
  p.add(box(0.5, 0.035, 0.52, 0.014), P.navy, [-0.57, 1.99, 0.05]); bolts(p, [-0.77, -0.37].flatMap((x) => [-0.14, 0.24].map((z) => [x, 2.015, z])));
  p.add(box(1.44, 0.6, 0.72, 0.16, 3), P.yellow, [-0.23, 1.57, -0.73]);
  p.join(vents(0.92, 0.32, 4), [-0.34, 1.6, -1.095], [0, 180, 0]);
  p.join(vents(0.46, 0.3, 4), [-0.955, 1.6, -0.73], [0, -90, 0]);
  for (let i = 0; i < 4; i++) p.add(box(0.7, 0.03, 0.06, 0.012), P.ink, [-0.17, 1.872, -0.95 + i * 0.13], [0, 0, 0], 1, true);
  p.add(can(0.13, 0.08, 0.025, 20), P.iron, [-0.74, 1.9, -0.8]); p.add(can(0.09, 0.42, 0.02, 20), P.steel, [-0.74, 2.11, -0.8]);
  p.add(ring(0.112, 0.07, 0.11, 0.02, 20), P.navy, [-0.74, 2.33, -0.8]);
  p.add(box(0.16, 0.66, 0.26, 0.05), P.navy, [0.5, 1.63, -0.53]); axle(p, 0.12, 0.2, P.iron, [0.52, 2.04, -0.52]);
  p.add(box(0.46, 0.22, 0.34, 0.07), P.navy, [-0.76, 1.39, 0.57]); p.add(box(0.34, 0.04, 0.06, 0.015), P.teal, [-0.76, 1.39, 0.745]);
  // The socket for the digging arm's pin, on his right side.
  p.add(box(0.22, 0.3, 0.3, 0.07), P.navy, [-0.93, SY - 0.05, SZ + OUT]);
  // The sleeve his neck comes out of.
  p.add(ring(0.25, 0.19, 0.42, 0.02, 24), P.navy, [HX, 1.26, HZ]);
  return p;
}
const houseGlass = () => {
  const p = new Part();
  p.add(plate(rect(0.94, 0.72, 0.09), 0.022, 0.008), P.glass, [HX, 1.78, 0.715]);
  for (const x of [-0.08, 0.96]) p.add(plate(rect(0.92, 0.7, 0.09), 0.018, 0.006), P.glass, [x, 1.78, HZ], [0, 90, 0]);
  return p;
};

// ---------- his neck: a lid and a column above it, both leave the cab ----------
function lid() {
  const p = new Part().add(can(0.49, 0.07, 0.025, 36), P.navy, [HX, 1.365, HZ]);
  p.add(box(0.66, 0.03, 0.14, 0.012), P.steel, [HX - 0.14, 1.405, HZ]);
  bolts(p, [[0.34, 0.2], [0.2, 0.36], [0.2, -0.36]].map(([x, z]) => [HX + x, 1.405, HZ + z]));
  return p;
}
function column() {
  const p = new Part().add(can(0.15, 0.5, 0.015, 16), P.ink, [HX, 1.22, HZ]);
  for (let i = 0; i < 5; i++) p.add(ring(0.21, 0.14, 0.072, 0.03, 18), i % 2 ? P.teal : P.cream, [HX, 1.03 + i * 0.095, HZ]);
  return p;
}

// ---------- the head ----------
const Y = 1.85;
function head() {
  const p = new Part(), at = (x, y, z) => [HX + x, y, HZ + z];
  p.add(can(0.2, 0.12, 0.025, 24), P.teal, at(0, 1.455, 0));
  p.add(box(0.86, 0.74, 0.66, 0.28, 3), P.navy, at(0, Y, -0.03));
  const curve = ([x, y, z]) => [x, y, z - x * x * 0.3];
  p.add(bend(plate(rect(0.74, 0.57, 0.25), 0.1, 0.042, { steps: 5, rim: 2 }), curve), P.cream, at(0, Y - 0.04, 0.285));
  for (const s of [-1, 1]) {
    // Round goggles, as wide as half his face.
    p.add(ring(0.158, 0.11, 0.07, 0.022, 28), P.teal, at(s * 0.166, 1.895, 0.347), [90, s * 7, 0]);
    p.add(can(0.118, 0.03, 0.006, 24), P.ink, at(s * 0.166, 1.895, 0.335), [90, s * 7, 0]);
    p.add(plate(disc(0.034, 12), 0.014, 0.004, { back: false }), P.tongue, at(s * 0.275, 1.69, 0.316), [0, s * 16, 0]);
    axle(p, 0.15, 0.09, P.yellow, at(s * 0.425, 1.85, -0.03)); axle(p, 0.075, 0.06, P.steel, at(s * 0.46, 1.85, -0.03), 0.02, 14);
  }
  const grin = [[-0.15, 0.035, 0.02], ...[...Array(9)].map((_, i) => { const a = Math.PI + (i / 8) * Math.PI; return [Math.cos(a) * 0.15, 0.035 + Math.sin(a) * 0.118]; }), [0.15, 0.035, 0.02]];
  p.add(plate(grin, 0.03, 0.01), P.ink, at(0, 1.685, 0.328));
  p.add(box(0.2, 0.03, 0.016, 0.008), P.cream, at(0, 1.705, 0.346));
  p.add(plate([[-0.062, -0.018, 0.02], [0.062, -0.018, 0.02], [0.04, 0.02, 0.03], [-0.04, 0.02, 0.03]], 0.016, 0.006, { back: false }), P.tongue, at(0, 1.618, 0.341));
  // His helmet is the digger's roof hatch, with the beacon.
  p.add(lathe([[0, 2.07], [0.425, 2.07, 0.035], [0.45, 2.21, 0.02], [0, 2.21]], 28), P.deep, at(0, 0, -0.02), [0, 0, 0], [1, 1, 0.83]);
  p.add(lathe([[0, 2.2], [0.525, 2.2, 0.024], [0.525, 2.268, 0.028], [0.455, 2.282, 0.02], [0.44, 2.37, 0.13], [0.3, 2.475, 0.14], [0, 2.5]], 36), P.yellow, at(0, 0, 0));
  p.add(ring(0.465, 0.42, 0.045, 0.012, 32), P.teal, at(0, 2.305, 0));
  p.add(bend(box(0.13, 0.04, 0.72, 0.018), ([x, y, z]) => [x, y - z * z * 0.66, z]), P.cream, at(0, 2.504, 0));
  p.add(can(0.125, 0.06, 0.018, 18), P.navy, at(0, 2.52, 0));
  p.add(lathe([[0, 2.53], [0.098, 2.53, 0.01], [0.092, 2.62, 0.07], [0.05, 2.665, 0.05], [0, 2.67]], 18), P.amber, at(0, 0, 0));
  return p;
}
const EYE = (s) => [HX + s * 0.171, 1.895, HZ + 0.392];
const eye = (s) => new Part().add(plate(disc(0.083, 24), 0.02, 0.006, { back: false }), { c: "#9dffe8", r: 0.2, g: 1 }, EYE(s)).add(plate(disc(0.024, 10), 0.01, 0, { rim: 0, back: false }), { c: "#ffffff", r: 0.1, g: 1 }, [EYE(s)[0] + 0.028, EYE(s)[1] + 0.032, EYE(s)[2] + 0.013], [0, 0, 0], 1, true);

// ---------- the tracks: his legs, in two halves. The back axle is his hip ----------
const TX = 0.72, TY = 0.32, FRONT = 0.52, KNEE = -0.07, BACK = -0.66; // Across, axle height, front axle, knee, back axle.

/* One half of a track: its plates, the belt under them, the frame inside and the fender on top. way 1: from the knee forward, -1: from the knee back. */
function half(way) {
  const p = new Part(), axleZ = way > 0 ? FRONT : BACK, straight = Math.abs(axleZ - KNEE), R = 0.276, arc = Math.PI * R, total = straight * 2 + arc, n = 12, pitch = total / n;
  const plateBox = box(0.52, 0.044, pitch * 0.86, 0.016), grip = brick(0.52, 0.03, 0.055);
  for (let i = 0; i < n; i++) {
    const s = (i + 0.5) * pitch;
    let y, z, a; // a: how far round, 0 under, PI on top.
    if (s < straight) { a = 0; y = TY - R; z = KNEE + way * s; }
    else if (s < straight + arc) { a = (s - straight) / R; y = TY - R * Math.cos(a); z = axleZ + way * R * Math.sin(a); }
    else { a = Math.PI; y = TY + R; z = axleZ - way * (s - straight - arc); }
    const turn = [(-way * a * 180) / Math.PI, 0, 0], out = 0.029;
    p.add(plateBox, P.rubber, [TX, y, z], turn);
    p.add(grip, P.iron, [TX, y - out * Math.cos(a), z + way * out * Math.sin(a)], turn, 1, true);
  }
  const mid = (axleZ + KNEE) / 2;
  for (const y of [TY - 0.242, TY + 0.242]) p.add(box(0.42, 0.035, straight, 0, 0), P.ink, [TX, y, mid]);
  p.add(ring(0.255, 0.2, 0.42, 0.012, 14, 0.5, way > 0 ? -0.25 : 0.25), P.ink, [TX, TY, axleZ], ALONG_X);
  p.add(box(0.38, 0.34, straight + 0.02, 0.07), P.yellow, [TX - 0.02, TY, mid]);
  for (const x of [TX - 0.25, TX + 0.2]) axle(p, 0.14, 0.05, P.navy, [x, TY, axleZ], 0.012, 18);
  p.add(box(0.58, 0.11, straight - 0.02, 0.05, 3), P.yellow, [TX, 0.69, mid]);
  return p;
}
// Road wheels under the frame, on the outer side.
const rollers = (p, zs) => { for (const z of zs) { axle(p, 0.1, 0.07, P.iron, [TX + 0.19, 0.19, z], 0.022, 14); axle(p, 0.046, 0.04, P.cream, [TX + 0.235, 0.19, z], 0.012, 8); } };

function thigh() { // The back half.
  const p = new Part().join(half(-1));
  const mid = (BACK + KNEE) / 2;
  rollers(p, [mid + 0.02]);
  p.add(box(0.05, 0.13, 0.4, 0.022), P.cream, [TX + 0.17, 0.41, mid]);
  p.add(box(0.3, 0.03, 0.4, 0.012), P.cream, [TX, 0.748, mid - 0.02]);
  bolts(p, [-0.11, 0.11].flatMap((x) => [mid - 0.17, mid + 0.13].map((z) => [TX + x, 0.766, z])), [0, 0, 0], 0.022, P.navy);
  // A drum across the knee: bending opens no hole.
  axle(p, 0.19, 0.48, P.navy, [TX, TY, KNEE], 0.04, 24);
  axle(p, 0.13, 0.06, P.teal, [TX + 0.245, TY, KNEE], 0.02, 20); axle(p, 0.05, 0.04, P.steel, [TX + 0.28, TY, KNEE], 0.014, 10);
  axle(p, 0.17, 0.16, P.iron, [TX - 0.27, TY, BACK], 0.03); // The hip.
  return p;
}
function shin() { // The front half.
  const p = new Part().join(half(1));
  const mid = (FRONT + KNEE) / 2;
  rollers(p, [mid]);
  p.add(box(0.44, 0.07, 0.2, 0.032), P.teal, [TX, 0.745, KNEE + 0.13]); // His knee pad.
  p.join(hazard(0.46, 0.14, 4, 0.02), [TX, 0.745, FRONT - 0.14], [-90, 0, 0]);
  p.join(hazard(0.4, 0.1, 4), [TX + 0.18, 0.41, mid], [0, 90, 0]);
  return p;
}
const FZ = FRONT + 0.32; // The track's front end: a blade, then his foot.
// A digger's boot: heel, sole, sloping instep, and an ankle that stays in the leg.
function foot() {
  const p = new Part(), boot = [[0.04, 0.2, 0.05], [0.04, -0.07, 0.09], [0.36, -0.1, 0.1], [0.5, 0.04, 0.05], [0.76, 0.09, 0.07], [0.76, 0.2, 0.02]];
  p.add(plate(boot, 0.78, 0.05), P.yellow, [TX, 0, FZ], [0, 90, 90]);
  p.add(box(0.94, 0.8, 0.12, 0.05), P.navy, [TX, 0.42, FZ + 0.23]);
  p.add(box(0.82, 0.64, 0.03, 0.012), P.yellow, [TX, 0.42, FZ + 0.29]); p.join(hazard(0.74, 0.18, 5, 0.012), [TX, 0.3, FZ + 0.305]); // Under his sole: on the digger the face of the blade.
  p.add(can(0.21, 0.36, 0.035, 16), P.teal, [TX, 0.24, FZ - 0.2], ALONG_Z); // The ankle, and its bolt right through.
  axle(p, 0.14, 0.86, P.navy, [TX, 0.22, FZ + 0.03], 0.03, 16); axle(p, 0.06, 0.9, P.steel, [TX, 0.22, FZ + 0.03], 0.02, 10);
  return p;
}
const toe = () => { const p = new Part().add(box(0.9, 0.24, 0.14, 0.05), P.steel, [TX, 0.68, FZ + 0.17]), tooth = lathe([[0, 0], [0.09, 0, 0.015], [0.06, 0.13, 0.03], [0, 0.22]], 10, 1, 1); for (const i of [-1, 0, 1]) p.add(tooth, P.cream, [TX + i * 0.3, 0.78, FZ + 0.18]); return p; };

// End wheels, facing +x: smooth in front, toothed behind.
function sprocket(teeth) {
  const p = new Part();
  p.add(lathe([[0, -0.05], [0.2, -0.05, 0.02], [0.2, 0.05, 0.02], [0.15, 0.06, 0.012], [0.13, 0.035], [0, 0.035]], 22), teeth ? P.iron : P.steel, [0.23, 0, 0], ALONG_X);
  if (teeth) for (let i = 0; i < 10; i++) p.add(taper(brick(0.08, 0.09, 0.066), 0.09, 0.8, 0.6), P.iron, [0.23, Math.cos((i / 10) * Math.PI * 2) * 0.21, Math.sin((i / 10) * Math.PI * 2) * 0.21], [i * 36, 0, 0]);
  else p.add(ring(0.232, 0.19, 0.08, 0.02, 22), P.rubber, [0.23, 0, 0], ALONG_X);
  axle(p, 0.09, 0.07, P.yellow, [0.29, 0, 0], 0.022, 20); axle(p, 0.038, 0.04, P.cream, [0.33, 0, 0], 0.012, 12);
  for (let i = 0; i < 5; i++) p.add(brick(0.02, 0.032, 0.032), P.ink, [0.268, Math.cos((i / 5) * Math.PI * 2) * 0.122, Math.sin((i / 5) * Math.PI * 2) * 0.122], [(i * 360) / 5, 0, 0], 1, true);
  return p;
}

// ---------- the hips: the axle between the tracks ----------
function hips() {
  const p = new Part();
  axle(p, 0.125, 0.98, P.steel, [0, TY, BACK]);
  p.add(box(0.72, 0.32, 0.46, 0.11, 3), P.navy, [0, TY + 0.01, BACK]);
  p.add(box(0.32, 0.24, 0.34, 0.05), P.iron, [0, 0.54, BACK + 0.04]);
  p.add(plate(rect(0.4, 0.22, 0.08), 0.035, 0.012), P.yellow, [0, TY, BACK + 0.24]);
  p.add(plate(rect(0.18, 0.09, 0.035), 0.02, 0.008), P.teal, [0, TY, BACK + 0.262]);
  for (const x of [-0.28, 0.28]) p.add(can(0.05, 0.03, 0.01, 12), P.lamp, [x, TY + 0.02, BACK + 0.235], ALONG_Z);
  return p;
}

// ---------- his left arm: a box behind the cab ----------
const SY = 2.07, SZ = -0.52, OUT = 0.36, LX = 0.8, SHOULDER = 1.4, EZ = -1.38, EY = SY - 0.2; // His shoulder, and his elbow behind it.
function upper() {
  const p = new Part(), mid = (SZ + EZ) / 2;
  p.add(box(0.42, 0.36, SZ - EZ + 0.14, 0.13, 3), P.yellow, [LX, SY, mid - 0.01]);
  axle(p, 0.19, 0.44, P.navy, [LX, SY, SZ], 0.045, 24); axle(p, 0.215, 0.09, P.yellow, [LX + 0.23, SY, SZ], 0.04); axle(p, 0.1, 0.05, P.teal, [LX + 0.285, SY, SZ], 0.018, 18); axle(p, 0.042, 0.03, P.steel, [LX + 0.315, SY, SZ], 0.01, 10);
  axle(p, 0.115, 0.36, P.navy, [LX - 0.22, SY, SZ], 0.02, 18); axle(p, 0.135, 0.06, P.steel, [LX - 0.25, SY, SZ], 0.015, 18); // The pin it rides out on.
  p.add(box(0.445, 0.09, 0.28, 0.03), P.cream, [LX, SY, mid - 0.04]);
  p.add(box(0.14, 0.2, 0.16, 0.04), P.iron, [LX, SY - 0.11, EZ]);
  axle(p, 0.075, 0.4, P.iron, [LX, EY, EZ], 0.02, 20);
  return p;
}
function fore() {
  const p = new Part(), y = EY - 0.22, long = 0.74;
  p.add(box(0.48, 0.47, long, 0.13, 3), P.yellow, [LX, y, EZ + long / 2 - 0.03]);
  p.join(vents(0.46, 0.24, 3), [LX + 0.242, y, EZ + 0.36], [0, 90, 0]);
  p.add(box(0.505, 0.495, 0.1, 0.04), P.navy, [LX, y, EZ + long - 0.06]);
  axle(p, 0.12, 0.5, P.navy, [LX, EY - 0.03, EZ + 0.02], 0.03); axle(p, 0.06, 0.025, P.teal, [LX + 0.26, EY - 0.03, EZ + 0.02], 0.008, 12);
  return p;
}
// The hand slides out of the forearm.
const WZ = EZ + 0.34;
function palm() {
  const p = new Part();
  p.add(can(0.115, 0.36, 0.02, 20), P.steel, [LX, EY - 0.22, WZ - 0.11], ALONG_Z);
  p.add(box(0.26, 0.43, 0.24, 0.085), P.navy, [LX, EY - 0.22, WZ + 0.09]);
  p.add(box(0.05, 0.27, 0.15, 0.022), P.yellow, [LX + 0.14, EY - 0.22, WZ + 0.09]);
  return p;
}
function fingers() {
  const p = new Part();
  for (let i = 0; i < 3; i++) p.add(box(0.15, 0.128, 0.21, 0.048), P.iron, [LX + 0.045, EY - 0.22 + (i - 1) * 0.143, WZ + 0.295]).add(box(0.12, 0.12, 0.1, 0.04), P.iron, [LX - 0.005, EY - 0.22 + (i - 1) * 0.143, WZ + 0.385], [0, -28, 0]);
  return p;
}
const thumb = () => new Part().add(box(0.14, 0.15, 0.17, 0.052), P.iron, [LX - 0.13, EY - 0.075, WZ + 0.17], [0, 12, 0]).add(box(0.11, 0.135, 0.12, 0.042), P.iron, [LX - 0.11, EY - 0.075, WZ + 0.295], [0, 34, 0]);

// ---------- his right arm: the digging arm ----------
const AX = -0.86, A = [AX, 1.5, 0.86], UP = 30, DOWN = 85, BOOM = 1.1, STICK = 0.95; // Pinned at A: boom UP degrees up, stick DOWN down.
const rad = (d) => (d * Math.PI) / 180;
const B = [AX, A[1] + BOOM * Math.sin(rad(UP)), A[2] + BOOM * Math.cos(rad(UP))], C = [AX, B[1] - STICK * Math.sin(rad(DOWN)), B[2] + STICK * Math.cos(rad(DOWN))];
// The carriage that takes the arm to his shoulder.
function swing() {
  const p = new Part();
  axle(p, 0.11, 0.36, P.navy, [AX + 0.17, A[1], A[2]], 0.02, 18);
  p.add(ring(0.3, 0.215, 0.42, 0.035, 26, 0.34, 0.2), P.yellow, A, [0, 0, 90]);
  p.add(ring(0.312, 0.29, 0.09, 0.012, 22, 0.31, 0.215), P.teal, A, [0, 0, 90]);
  return p;
}
function boom() { // Along +z from the shoulder.
  const p = new Part();
  p.add(taper(box(0.38, BOOM, 0.37, 0.11, 3), BOOM, 0.88, 0.8), P.yellow, [0, 0, BOOM / 2], ALONG_Z);
  axle(p, 0.21, 0.48, P.navy, [0, 0, 0], 0.045, 24); axle(p, 0.11, 0.05, P.steel, [-0.255, 0, 0], 0.018, 18); axle(p, 0.047, 0.03, P.teal, [-0.285, 0, 0], 0.01, 10);
  axle(p, 0.17, 0.46, P.navy, [0, 0, BOOM], 0.04); axle(p, 0.08, 0.05, P.steel, [-0.245, 0, BOOM], 0.016, 14);
  p.add(box(0.12, 0.09, 0.14, 0.03), P.navy, [0, 0.19, 0.2]);
  p.add(can(0.072, 0.46, 0.022, 20), P.navy, [0, 0.262, 0.41], ALONG_Z); p.add(ring(0.086, 0.06, 0.05, 0.014, 20), P.steel, [0, 0.262, 0.63], ALONG_Z);
  p.add(can(0.043, 0.44, 0.012, 16), P.steel, [0, 0.232, 0.83], [95, 0, 0]);
  p.add(box(0.11, 0.1, 0.11, 0.03), P.iron, [0, 0.182, BOOM - 0.06]);
  for (const x of [-0.19, 0.19]) p.add(box(0.014, 0.085, 0.56, 0.007), P.teal, [x * 0.94, -0.02, 0.56]);
  p.join(hazard(0.5, 0.09, 4), [0, -0.172, 0.56], [90, 0, 90]);
  return p;
}
function stick() { // Along +z from the elbow.
  const p = new Part();
  p.add(taper(box(0.32, STICK, 0.33, 0.1, 3), STICK, 0.84, 0.72), P.yellow, [0, 0, STICK / 2], ALONG_Z);
  axle(p, 0.135, 0.4, P.iron, [0, 0, 0], 0.03, 20);
  axle(p, 0.13, 0.38, P.navy, [0, 0, STICK], 0.03, 20);
  p.add(box(0.1, 0.08, 0.12, 0.025), P.navy, [0, 0.165, 0.14]);
  p.add(can(0.062, 0.34, 0.018, 18), P.navy, [0, 0.215, 0.32], ALONG_Z); p.add(ring(0.074, 0.05, 0.045, 0.012, 18), P.steel, [0, 0.215, 0.49], ALONG_Z);
  p.add(can(0.036, 0.4, 0.01, 14), P.steel, [0, 0.188, 0.67], [97, 0, 0]);
  p.add(box(0.09, 0.09, 0.1, 0.025), P.iron, [0, 0.132, STICK - 0.08]);
  p.add(box(0.3, 0.31, 0.12, 0.05), P.cream, [0, 0, 0.56]);
  return p;
}
/* The bucket, hanging from its pin, its mouth toward the machine. Its side is drawn as z across, y up. */
const WIDE = 0.6;
const BACKLINE = [[0.1, 0.06], [0.25, -0.12], [0.31, -0.32], [0.27, -0.52], [0.15, -0.66], [-0.04, -0.74], [-0.3, -0.75]];
function bucket() {
  const p = new Part(), [, cy, cz] = C, side = [0, -90, 0];
  const inner = BACKLINE.map(([z, y]) => [z - (z + 0.06) * 0.17, y - (y + 0.38) * 0.17]).reverse();
  p.add(plate([...BACKLINE.map(([z, y]) => [z, y]).reverse(), ...inner.reverse()].reverse(), WIDE - 0.04, 0.014, { steps: 2, rim: 1 }), P.yellow, C, side);
  const cheek = [...BACKLINE, [-0.3, -0.69], [-0.17, -0.4, 0.1], [-0.08, -0.04, 0.05], [0, 0.09, 0.06]].reverse();
  for (const x of [-1, 1]) {
    p.add(plate(cheek, 0.05, 0.018), P.yellow, [AX + x * (WIDE / 2 - 0.01), cy, cz], side);
    p.add(plate([[-0.3, -0.75], [-0.04, -0.74], [0.02, -0.65], [-0.28, -0.63]], 0.02, 0.006), P.navy, [AX + x * (WIDE / 2 + 0.022), cy, cz], side);
    bolts(p, [[AX + x * (WIDE / 2 + 0.036), cy - 0.69, cz - 0.2], [AX + x * (WIDE / 2 + 0.036), cy - 0.69, cz - 0.07]], ALONG_X);
  }
  axle(p, 0.082, WIDE + 0.18, P.steel, C, 0.02, 20);
  p.join(hazard(WIDE - 0.06, 0.1, 5), [AX, cy - 0.33, cz + 0.315], [2, 0, 0]);
  p.add(box(WIDE + 0.02, 0.07, 0.12, 0.022), P.navy, [AX, cy - 0.742, cz - 0.28], [2, 0, 0]);
  for (let i = 0; i < 4; i++) p.add(taper(box(0.085, 0.19, 0.06, 0.018), 0.19, 0.4, 0.45), P.cream, [AX + (i - 1.5) * 0.15, cy - 0.748, cz - 0.415], [-90, 0, 0]);
  return p;
}
/* His two claws, one on each side of the bucket. They lie up along the stick until he is a robot; then they hang under it,
   and close toward each other around what he holds, like the fingers and thumb of the other hand. side -1: the outer one, his fingers. */
const claw = (side) => [AX + side * 0.385, C[1], C[2]];
function grab(side) {
  const p = new Part(), [x, y, z] = claw(side);
  p.add(plate([[0.065, -0.03, 0.04], [0.06, 0.33, 0.1], [-0.035, 0.58, 0.08], [-0.23, 0.69, 0.025], [-0.13, 0.5, 0.06], [-0.095, 0.3, 0.1], [-0.095, -0.03, 0.04]], 0.11, 0.03), P.iron, [x, y, z], [0, -90, 0]);
  axle(p, 0.085, 0.13, P.teal, [x, y, z], 0.02, 16); axle(p, 0.032, 0.02, P.steel, [x + side * 0.074, y, z], 0.006, 10);
  return p;
}

// ---------- joints and moves ----------
const mv = (by, a, b, how) => ({ by, at: [a, b], ...how });
// A little too far and back, just before the end.
const over = (by, go) => [mv(by, 0.74, 0.9, { go }), mv(by, 0.9, 1, { go: go.map((v) => -v) })];
const past = (by, deg) => [mv(by, 0.74, 0.9, { turn: ["x", deg] }), mv(by, 0.9, 1, { turn: ["x", -deg] })];
const leg = (L, s) => {
  const like = (name) => (s > 0 ? {} : { like: name + "L" }), mine = (name, part) => (s > 0 ? { part: part() } : like(name));
  return {
    ["hip" + L]: { up: "hips", from: [s * TX, TY, BACK], ...mine("hip", thigh), moves: [mv("legs", 0.18, 0.78, { turn: ["x", 90] }), ...past("legs", 7)] },
    ["knee" + L]: { up: "hip" + L, from: [s * TX, TY, KNEE], ...mine("knee", shin) },
    ["foot" + L]: { up: "knee" + L, from: [s * TX, TY, FZ], ...mine("foot", foot) },
    ["toe" + L]: { up: "foot" + L, from: [s * TX, TY, FZ + 0.06], ...mine("toe", toe), moves: [mv("legs", 0.8, 1, { go: [0, 0.24, 0] })] },
    ["wheel1" + L]: { up: "knee" + L, from: [s * TX, TY, FRONT], own: FRONTWHEEL, back: s < 0, wheel: true },
    ["wheel2" + L]: { up: "hip" + L, from: [s * TX, TY, BACK], own: BACKWHEEL, back: s < 0, wheel: true },
  };
};
const FRONTWHEEL = sprocket(false), BACKWHEEL = sprocket(true); // The toothed one drives, at the back.

// A trick is like body's acts: a new one ends it.
async function show(body, film, act) {
  const run = (body.run = {}), on = () => body.run === run, stop = () => { if (!on()) throw run; };
  const go = async (s, p, o) => { stop(); body.pose(p, o); await film.wait(s); stop(); };
  const play = async (s, f) => { stop(); await film.play(s, (t) => on() && f(t), (t) => t); stop(); };
  body.busy = true;
  try { await act(go, play); body.pose(); return true; } catch (e) { if (e !== run) throw e; return false; } finally { body.r.whirl = body.r.shove.x = body.r.shove.z = 0; if (on()) body.busy = false; }
}
const EARTH = ["#8a5a33", "#a8713f", "#6e4526"].map((c) => new Color(c));
// Clods of earth from at, flying up and toward (x, z).
const clods = (bits, at, x, z, n) => { for (let i = 0; i < n; i++) bits?.add({ kind: "drop", p: at.clone(), v: new Vector3(x + Math.random() * 2 - 1, 2.6 + Math.random() * 3, z + Math.random() * 2 - 1), pull: 9, life: 0.7 + Math.random() * 0.5, big: 0.07 + Math.random() * 0.1, c: EARTH[i % 3] }); };

export const tricks = {
  // Three big bites of earth, thrown over his shoulder.
  hole: (body, { sound, film, stage, bits }) => show(body, film, async (go, play) => {
    const r = body.r, mouth = () => r.nodes.handR.getWorldPosition(new Vector3()), ground = () => mouth().setY(0.15);
    for (let i = 0; i < 3; i++) {
      await go(0.34, { squat: 0.85, lean: [15, -3], head: [-20, 24], armR: [24, 12, 0, -62], armL: [-20, 24, 0, 40], grip: [0, 0] }, { stiff: 1.5 });
      sound.play("dig", { rate: 1 + i * 0.06 }); stage.jolt(0.5); bits?.puff(ground(), 7, { color: "#b98a5c", size: 0.3, wide: 1.8 });
      await go(0.24, { squat: 0.95, lean: [17, -3], head: [-20, 26], armR: [8, 12, 0, -74], armL: [-20, 24, 0, 40], grip: [0, 1] }, { stiff: 1.8 });
      body.pose({ squat: 0.1, lean: [-8, 4], head: [-30, -16], armR: [112, 56, 0, 30], armL: [10, 30, 0, 50], grip: [0, 0] }, { stiff: 1.9 });
      let thrown = false;
      await play(0.4, (t) => { if (!thrown && t > 0.45) { thrown = true; sound.play("shovel"); clods(bits, mouth(), -2.2, -0.6, 22); } });
    }
    body.jump(3.8);
    await go(0.5, { armL: [-10, 140, 0, 20], armR: [-10, 140, 0, 20], head: [0, -14] }, { stiff: 1.6 });
    sound.play("thud"); stage.jolt(0.6); await go(0.2, { squat: 0.25 });
  }),
  // Twice round on his tracks, arms flying, then a wobble.
  whirl: (body, { sound, film, stage, bits }) => show(body, film, async (go, play) => {
    const r = body.r, dust = () => { for (const L of ["L", "R"]) bits?.puff(r.nodes["foot" + L].getWorldPosition(new Vector3()).setY(0.12), 4, { color: "#d9b88f", size: 0.28, wide: 2 }); };
    await go(0.3, { squat: 0.6, armL: [40, 20, 0, 50], armR: [40, 20, 0, 50], head: [0, 12] }, { stiff: 1.4 });
    sound.play("spin-up"); body.pose({ squat: 0.25, armL: [0, 86, 0, 10], armR: [0, 80, 0, 24], head: [0, -10], legL: [0, 8], legR: [0, 8] }, { stiff: 1.6 });
    let last = 0;
    await play(2.4, (t) => {
      const k = t * t * t * (t * (t * 6 - 15) + 10); r.whirl = k * Math.PI * 4;
      if (Math.floor(t * 9) !== last) { last = Math.floor(t * 9); dust(); if (last % 3 === 1) sound.play("whoosh", { gain: 0.5 }); }
    });
    r.whirl = 0; sound.play("clunk"); stage.jolt(0.5);
    await go(0.3, { squat: 0.4, lean: [0, 8], head: [16, 0, -14], armL: [20, 50, 0, 40], armR: [-10, 30, 0, 40] });
    await go(0.3, { lean: [0, -5], head: [-10, 0, 8] });
  }),
};

// Where the extras go, as he stands as a digger.
export const wear = {
  hat: [HX, 2.42, HZ],
  siren: [{ node: "body", at: [HX + 0.46, 2.27, -0.25] }, { node: "body", at: [HX - 0.46, 2.27, -0.25] }],
  spots: [
    ...[["body", [1.005, 1.02, 0.3], [1, 0, 0], 1.3], ["foot", [TX + 0.4, 0.36, FZ + 0.07], [1, 0, 0], 1], ["knee", [TX, 0.748, 0.2], [0, 1, 0], 1], ["hip", [TX, 0.77, -0.36], [0, 1, 0], 1]].flatMap(([n, [x, y, z], out, k]) => [1, -1].map((s) => [n === "body" ? n : n + (s > 0 ? "L" : "R"), [x * s, y, z], [out[0] * s, out[1], out[2]], k])),
    ["shoulderL", [LX + 0.212, SY, -0.82], [1, 0, 0], 1.1], ["elbowL", [LX + 0.242, EY - 0.2, -0.82], [1, 0, 0], 1.2], ["body", [-0.956, 1.87, 0.05], [-1, 0, 0], 1], ["body", [0, 1.37, -1.3], [0, 1, 0], 1.6],
  ],
};

export default {
  id: "dig", size: [1.35, 2.7, 5.45], /* half as wide as he is, folded and standing; and how tall */ word: "dig", gifts: ["siren", "paint", "fist", "gold"], coat: [PAINT.yellow.c, PAINT.deep.c],
  lines: { star: "A star for Dig!", hot: "Dig is hot!", siren: "Dig has a siren!" },
  tricks, wear,
  // The end of his change: down with the shovel, and then high over his head.
  finale: (body, { sound, film }) => show(body, film, async (go) => {
    sound.play("shovel"); await go(0.35, { squat: 0.45, lean: [10, 0], armR: [30, 12, 0, -60], armL: [-20, 24, 0, 40], head: [0, 16] }, { stiff: 1.6 });
    sound.play("dig"); await go(1.1, { armR: [112, 56, 0, 30], armL: [-10, 140, 0, 20], head: [0, -16] }, { stiff: 1.6 });
  }),
  // To stay in the picture: a lower head on the digger, and a small hop.
  idle(r, body) {
    (r.nodes.neck1.shift ||= new Vector3()).y = -0.6 * r.t.head * (1 - r.t.legs ** 3);
    if (body.air < 0.12 && body.up > 4.6 && body.up < 5.5) body.up = 2.2;
  },
  pulls: ["legs", "armL", "armR", "head"], stand: "legs", mid: [0.36, -0.3],
  // The feel of each pull (hands.js).
  feel: {
    legs: { out: [0, -1], far: 0.4, heavy: [[0, 0.45, 2], [0.45, 0.8, 1.4]], clicks: [0.45, 0.78], end: ["stomp", 1, 1.1] },
    armL: { far: 0.34, heavy: [[0.34, 0.68, 1.35]], clicks: [0.26, 0.68], end: ["lock", 0.8, 0.35] }, armR: { far: 0.36, heavy: [[0.42, 0.95, 1.45]], clicks: [0.2, 0.46], end: ["lock", 0.8, 0.4] },
    head: { out: [0, -1], far: 0.2, stuck: 0.3, end: ["pop", 0.8, 0.2] },
  },
  // Where he can grab. r: how big.
  grips: [
    { node: "head", at: [HX, 1.9, HZ + 0.4], r: 0.6, pull: "head", limb: "head" },
    { node: "body", at: [0, 1.09, 0.8], r: 0.65, pull: "legs" }, { node: "body", at: [1.0, 1.1, -0.1], r: 0.55, pull: "legs" },
    { node: "elbowL", at: [LX, EY - 0.22, EZ + 0.4], r: 0.55, pull: "armL", limb: "armL" }, { node: "handL", at: [LX, EY - 0.22, WZ + 0.2], r: 0.45, pull: "armL", limb: "armL", only: "robot" },
    { node: "elbowR", at: [AX, (B[1] + C[1]) / 2, (B[2] + C[2]) / 2], r: 0.5, pull: "armR", limb: "armR" }, { node: "handR", at: [AX, C[1] - 0.45, C[2]], r: 0.55, pull: "armR", limb: "armR" },
    ...["L", "R"].flatMap((L, i) => { const x = i ? -TX : TX; return [
      { node: "knee" + L, at: [x, 0.6, KNEE + 0.3], r: 0.55, pull: "legs", limb: "leg" + L }, { node: "foot" + L, at: [x, 0.3, FZ + 0.1], r: 0.5, pull: "legs", limb: "leg" + L },
    ]; }),
  ],
  nodes: {
    body: { from: [0, 0.84, -0.16], part: house(), glass: houseGlass() },
    neck1: { up: "body", from: [HX, 1.36, HZ], part: lid(), moves: [mv("head", 0, 0.55, { go: [0, 0.835, 0] })] },
    neck: { up: "neck1", from: [HX, 1.22, HZ], part: column(), moves: [mv("head", 0.3, 0.66, { go: [0, 0.45, 0] }), mv("head", 0.66, 0.96, { go: [-HX, 0, 0] })] },
    head: { up: "neck", from: [HX, 1.45, HZ], part: head(), moves: [mv("head", 0.3, 0.66, { go: [0, 0.04, 0] }), ...over("head", [0, 0.11, 0])] },
    eyeL: { up: "head", from: EYE(1), part: eye(1) },
    eyeR: { up: "head", from: EYE(-1), part: eye(-1) },
    hips: { up: "body", from: [0, TY, BACK], part: hips(), moves: [mv("legs", 0, 0.45, { go: [0, 0.1, -0.2 - BACK] })] },
    ...leg("L", 1), ...leg("R", -1),
    shoulderL: { up: "body", from: [LX, SY, SZ], part: upper(), moves: [mv("armL", 0, 0.26, { go: [SHOULDER - LX, 0, 0] }), mv("armL", 0.2, 0.44, { go: [0, 0, OUT] }), mv("armL", 0.34, 0.68, { turn: ["x", -90] })] },
    elbowL: { up: "shoulderL", from: [LX, EY, EZ], part: fore(), moves: [mv("armL", 0.48, 0.92, { turn: ["x", 145] }), ...past("armL", 9)] },
    handL: { up: "elbowL", from: [LX, EY - 0.22, WZ], part: palm(), moves: [mv("armL", 0.78, 0.96, { go: [0, 0, 0.39] })] },
    fingersL: { up: "handL", from: [LX + 0.04, EY - 0.22, WZ + 0.17], part: fingers(), moves: [mv("armL", 0.9, 1, { turn: ["y", 12] })] },
    thumbL: { up: "handL", from: [LX - 0.09, EY - 0.1, WZ + 0.1], part: thumb(), moves: [mv("armL", 0.9, 1, { turn: ["y", -14] })] },
    swingR: { up: "body", from: A, part: swing(), moves: [mv("armR", 0, 0.2, { go: [-1.31 - AX, 0, 0] }), mv("armR", 0.17, 0.46, { go: [0, SY - A[1], SZ + OUT - A[2]] })] },
    shoulderR: { up: "swingR", from: A, part: new Part().join(boom(), A, [-UP, 0, 0]), moves: [mv("armR", 0.4, 0.82, { turn: ["x", UP + 90] }), mv("armR", 0.4, 0.82, { turn: ["y", -12] }), mv("legs", 0.1, 0.6, { turn: ["y", 12] }), ...past("armR", 7)] },
    elbowR: { up: "shoulderR", from: B, part: new Part().join(stick(), B, [DOWN, 0, 0]), moves: [mv("armR", 0.56, 0.95, { turn: ["x", -(UP + 90 + DOWN - 30)] })] },
    handR: { up: "elbowR", from: C, part: bucket(), moves: [mv("armR", 0.6, 0.96, { turn: ["x", -13] })] },
    fingersR: { up: "handR", from: claw(-1), part: grab(-1), moves: [mv("armR", 0.8, 1, { turn: ["x", -118] })] },
    thumbR: { up: "handR", from: claw(1), part: grab(1), moves: [mv("armR", 0.8, 1, { turn: ["x", -118] })] },
  },
  stars: { node: "body", size: 0.118, at: STARS.map(([x, y]) => [x, y, 0.84]) },
  feet: [
    ...["L", "R"].flatMap((L, i) => { const x = i ? -TX : TX; return [
      { node: "wheel1" + L, at: [x, TY, FRONT], r: 0.32 }, { node: "wheel2" + L, at: [x, TY, BACK], r: 0.32 },
      ...[0.08, 0.78].map((y) => ({ node: "foot" + L, at: [x, y, FZ + 0.29] })), { node: "toe" + L, at: [x, 0.96, FZ + 0.2] },
    ]; }),
    { node: "handR", at: [AX, C[1] - 0.78, C[2] - 0.5] }, { node: "handR", at: [AX, C[1] - 0.75, C[2] - 0.04] }, { node: "handR", at: [AX, C[1] - 0.45, C[2] + 0.31] },
  ],
};
