/* The tall crooked house with its lift. A blind is one hinged part: it flips up into an awning and swings the lodger out. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, clockwise, lathe, lump, plate, rect, ring, tube } from "../engine/shape.js";
import { Spring } from "../engine/move.js";
import { Vector3 } from "../engine/three.js";

const Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1), FLAT = [90, 0, 0], SIDE = [0, 0, 90];
const CX = -0.3, BASE = [0.1, 1.14, 1.98, 2.82, 3.62], TILT = [0, 1.4, -1.1, 1.5], W = 0.66, H = 0.52;
const WIN = [[0.42, 0.62], [0.04, 0.46], [-0.03, 0.46], [0.02, 0.46]]; // Each window on its floor: x, y.
const WALL = [C.plaster, like(C.plaster, "#f58a68"), like(C.plaster, "#45b3a6"), like(C.plaster, "#ffc54a")];
const BLIND = [C.teal, C.cream, C.orange, C.red];
const UP = 2.64, LX = 1.12, WX = 1.42, WY = 4.05, WZ = -0.12, R = 0.305; // The lift: how far it goes, where it runs, its wheel.
const at = (i, x, y, z = 0) => { const a = (TILT[i] * Math.PI) / 180; return [CX + x * Math.cos(a) - y * Math.sin(a), BASE[i] + x * Math.sin(a) + y * Math.cos(a), z]; };
const green = like(C.leaf, { sway: 0.25 }), green2 = like(C.leaf2, { sway: 0.4 }), bloom = [C.pink, C.yellow, C.white, C.red];
const S = (w, h, d, r = 0.02) => plate(rect(w, h, r), d, Math.min(r * 0.6, d * 0.3), { steps: 1, rim: 1 }); // A small soft slab.
const T = (w, h, d) => box(w, h, d, 0, 0); // What is too thin to show an edge.
const petal = lathe([[0.058, -0.01], [0.04, 0.032], [0, 0.045]], 6);
const bud = (p, x, y, z, i) => p.add(petal, bloom[i % 4], [x, y, z], [62, i * 40, 0]);
const leaves = (p, r, x, y, z, i, flat = 0.6) => p.add(lump(r, { seg: 8, lumps: 7, seed: i }), i % 2 ? green : green2, [x, y, z], [0, 0, 0], [1, 1, flat]);
const arch = (w, h) => [[-w, 0, 0.01], [w, 0, 0.01], ...[0, 1, 2, 3, 4, 5, 6].map((i) => [Math.cos((i / 6) * Math.PI) * w, h + Math.sin((i / 6) * Math.PI) * w, 0.04])];
const pipe = (p, paint, points, r, sides = 8) => p.add(tube(points, r, r, { sides, smooth: 0 }), paint);

function floor(p, i) {
  const h = BASE[i + 1] - BASE[i], [x, y] = WIN[i], low = y - H / 2;
  p.add(box(2, h, 1.4, 0.055), WALL[i], [0, h / 2, -0.25]);
  if (i) p.add(S(2.1, 1.5, 0.09, 0.05), C.cream, [0, 0, -0.25], FLAT);
  // Stones or shutters.
  for (const s of [-1, 1]) if (!i) for (const j of [0, 1]) p.add(S(j ? 0.14 : 0.2, 0.15, 0.06, 0.03), C.cream, [s * (j ? 0.92 : 0.89), j ? h - 0.17 : 0.18, 0.45]);
    else { p.add(S(0.19, 0.6, 0.05, 0.08), BLIND[i], [x + s * 0.52, y, 0.465]); for (const u of [-0.13, 0.13]) p.add(T(0.13, 0.05, 0.035), C.cream, [x + s * 0.52, y + u, 0.49]); }
  // The window, its drapes, sill and flowers.
  p.add(box(W, H, 0.03, 0, 0), C.warm, [x, y, 0.455]).add(box(0.035, H, 0.03, 0, 0), C.cream, [x, y, 0.485]);
  for (const s of [-1, 1]) p.add(plate([[-0.08, -H / 2], [0.01, -H / 2], [-0.045, -0.08, 0.05], [0.09, H / 2], [-0.08, H / 2]], 0.035, 0, { rim: 0, back: false, steps: 1 }), C.felt, [x + s * (W / 2 - 0.08), y, 0.485], [0, 0, 0], [-s, 1, 1]);
  p.add(plate(rect(W + 0.14, H + 0.14, 0.09), 0.1, 0.02, { steps: 1, holes: [clockwise(rect(W, H, 0.05))] }), C.cream, [x, y, 0.5]);
  p.add(S(W + 0.22, 0.2, 0.05, 0.03), C.cream, [x, low - 0.04, 0.53], FLAT).add(S(W, 0.09, 0.13, 0.035), C.wood, [x, low - 0.165, 0.59]);
  for (const s of [-1, 1]) p.add(T(0.05, 0.1, 0.16), C.iron, [x + s * 0.24, low - 0.11, 0.51]);
  for (let j = 0; j < 3; j++) bud(p, x - 0.22 + j * 0.22, low - 0.1 + (j % 2) * 0.012, 0.63, i + j);
  leaves(p, 0.09, x + (i % 2 ? 0.16 : -0.16), low - 0.13, 0.61, i);
  // The lift's door; side and back windows.
  p.add(S(0.36, 0.6, 0.06, 0.12), BLIND[i], [1.01, 0.37, -0.05], [0, 90, 0]);
  if (!i) return void p.add(S(0.5, 0.7, 0.06, 0.2), C.wood, [0.35, 0.36, -0.96]).add(T(0.04, 0.09, 0.05), C.brass, [0.21, 0.36, -1]);
  p.add(ring(0.2, 0.13, 0.08, 0.025, 11), C.cream, [-1.01, 0.45, -0.25], SIDE).add(can(0.15, 0.03, 0, 10), C.warm, [-1, 0.45, -0.25], SIDE);
  for (const [h2, d] of [[0.04, 0.28], [0.28, 0.04]]) p.add(T(0.035, h2, d), C.cream, [-1.025, 0.45, -0.25]);
  const bx = i % 2 ? 0.35 : -0.35;
  p.add(T(0.34, 0.42, 0.03), C.warm, [bx, 0.46, -0.955]).add(plate(rect(0.44, 0.52, 0.12), 0.07, 0.018, { steps: 1, holes: [clockwise(rect(0.32, 0.4, 0.09))] }), C.cream, [bx, 0.46, -0.97], [0, 180, 0]).add(T(0.035, 0.4, 0.03), C.cream, [bx, 0.46, -0.975]).add(T(0.5, 0.06, 0.13), C.cream, [bx, 0.19, -0.99]);
}

function roof(p) {
  const RW = 1.1, RH = 0.98, a = (Math.atan2(RH, RW) * 180) / Math.PI, L = Math.hypot(RW, RH);
  p.add(plate([[-1, 0, 0.02], [1, 0, 0.02], [0, 0.89, 0.03]], 1.4, 0.03, { steps: 1, rim: 1 }), C.plaster, [0, 0, -0.25]);
  p.add(plate([[0, -0.13, 0.02], [0.15, 0.03, 0.09], [0.08, 0.12, 0.06], [0, 0.05], [-0.08, 0.12, 0.06], [-0.15, 0.03, 0.09]], 0.05, 0.015, { steps: 1, rim: 1, back: false }), C.red, [0, 0.36, -0.97], [0, 180, 0]);
  // Lapped tiles.
  const w = 1.6 / 8, edge = [];
  for (let i = 0; i < 8; i++) { const u = i * w - 0.8; edge.push([u, 0.1], [u + 0.012, 0, 0.07], [u + w - 0.012, 0, 0.07]); }
  const row = plate([...edge, [0.8, 0.1], [0.8, 0.29], [-0.8, 0.29]], 0.04, 0, { rim: 0, back: false, steps: 1 });
  const slope = new Part().add(T(1.56, L, 0.05), C.dark, [-0.035, L / 2, 0], [0, 90, 0]);
  for (let k = 0; k < 6; k++) slope.join(new Part().add(row, k % 2 ? C.deep : C.red, [0, 0, 0], [0, 90, 0]), [0.012, k * 0.242 - 0.05, k % 2 ? 0.012 : -0.012], [0, 0, 5]);
  p.join(slope, [RW, 0, -0.25], [0, 0, 90 - a]).join(slope, [-RW, 0, -0.25], [0, 180, 90 - a]);
  for (const s of [-1, 1]) {
    for (const z of [0.55, -1.05]) p.add(S(L + 0.06, 0.1, 0.07, 0.035), C.cream, [s * (RW / 2 + 0.015), RH / 2 + 0.02, z], [0, 0, -s * a]);
    pipe(p, C.iron, [[s * 1.13, 0, -1.04], [s * 1.13, 0, 0.54]], 0.045, 6);
  }
  pipe(p, C.dark, [[0, 1.01, -1.1], [0, 1.01, 0.6]], 0.065, 10);
  for (const z of [-1.12, 0.62]) p.add(ball(0.085, 8), C.brass, [0, 1.01, z]);
  // The attic window.
  p.add(ring(0.22, 0.15, 0.09, 0.03, 13), C.cream, [0, 0.36, 0.46], FLAT).add(can(0.17, 0.03, 0, 14), C.warm, [0, 0.36, 0.45], FLAT);
  p.add(T(0.035, 0.32, 0.035), C.cream, [0, 0.36, 0.475]).add(T(0.32, 0.035, 0.035), C.cream, [0, 0.36, 0.475]);
  // Chimney and flag pole.
  p.add(box(0.27, 0.66, 0.27, 0.025), C.brick, [0.46, 0.72, -0.55]).add(box(0.35, 0.08, 0.35, 0.03), C.slate, [0.46, 1.07, -0.55]).add(ring(0.095, 0.05, 0.17, 0.02, 9), C.copper, [0.46, 1.19, -0.55]);
  p.add(T(0.29, 0.03, 0.29), C.plaster, [0.46, 0.84, -0.55]);
  p.add(can(0.022, 0.42, 0.01, 8), C.steel, [0, 1.25, 0.5]).add(ball(0.04, 6), C.gold, [0, 1.48, 0.5]);
}

function house() {
  const p = new Part(), d = -0.76;
  p.add(lathe([[2.06, -0.4], [2.12, 0.02, 0.07], [2.03, 0.1, 0.06], [0, 0.1]], 40), C.slate);
  p.add(lathe([[2.01, 0.08], [1.98, 0.13, 0.03], [1.46, 0.13, 0.03], [1.42, 0.08]], 22, 0.56, 1), C.grass, [0, 0, 0], [0, 79, 0]);
  const stone = lathe([[0.12, 0], [0.09, 0.04], [0, 0.048]], 6);
  let n = 0;
  const cobble = (x, z) => p.add(stone, n % 3 ? C.stone : C.plaster, [x, 0.095, z], [0, ++n * 47, 0], [1.05, 1, 0.82]);
  for (let j = 0; j < 5; j++) for (let x = -1.75 + (j % 2) * 0.14; x < 1.8; x += 0.37) { const z = 0.66 + j * 0.25; if (Math.hypot(x, z) < 1.93 && !(x > 0.66 && x < 1.6 && z > 0.9) && !(x > -1.1 && x < -0.42 && z < 0.8)) cobble(x, z); }
  for (let j = 0; j < 2; j++) cobble(0.95 + j * 0.45, -0.5 + j * 0.3);
  // Pickets round the back, and bushes.
  const rail = [];
  for (let i = 0; i <= 9; i++) { const a = 105 + i * 16.5, x = Math.sin((a * Math.PI) / 180) * 1.93, z = Math.cos((a * Math.PI) / 180) * 1.93; p.add(S(0.1, 0.3, 0.045, 0.045), C.white, [x, 0.25, z], [0, a, 0]); rail.push([x, 0.3, z]); }
  pipe(p, C.white, rail, 0.022, 5);
  for (const [x, z] of [[-1.7, -0.3], [-1.4, -1], [1.2, -1.25]]) leaves(p, 0.21, x, 0.23, z, Math.round(x * 3 + 9), 1);
  // The lamp post and the bench.
  const lx = -1.68, lz = 0.66;
  p.add(can(0.11, 0.09, 0.03, 10), C.iron, [lx, 0.14, lz]).add(can(0.035, 1.12, 0.01, 8), C.iron, [lx, 0.7, lz]).add(can(0.1, 0.05, 0.015, 12), C.iron, [lx, 1.27, lz]).add(can(0.085, 0.18, 0.03, 12), C.lamp, [lx, 1.38, lz]).add(lathe([[0.15, 0], [0.04, 0.1, 0.03], [0, 0.12]], 14), C.iron, [lx, 1.46, lz]).add(ball(0.035, 6), C.brass, [lx, 1.59, lz]);
  for (const z of [1.1, 1.2]) p.add(T(0.6, 0.085, 0.04), C.wood, [-1.28, 0.3, z], FLAT);
  for (const y of [0.45, 0.56]) p.add(T(0.6, 0.085, 0.04), C.wood, [-1.28, y, 1.03]);
  for (const x of [-1.55, -1.01]) p.add(T(0.045, 0.2, 0.22), C.iron, [x, 0.19, 1.14]).add(T(0.045, 0.52, 0.04), C.iron, [x, 0.35, 1.005]);
  // The flower bed.
  p.add(lathe([[0.27, 0], [0.34, 0.02, 0.03], [0.33, 0.11, 0.035], [0.26, 0.09], [0, 0.09]], 18, 1, 1), C.brick, [1.12, 0.09, 1.2], [0, 0, 0], [1.25, 1, 0.8]);
  for (let i = 0; i < 5; i++) { const a = i * 2.4, r = 0.11 * Math.sqrt(i); bud(p, 1.12 + Math.cos(a) * r * 1.25, 0.25 + (i % 3) * 0.025, 1.2 + Math.sin(a) * r * 0.8, i); }
  leaves(p, 0.2, 1.12, 0.17, 1.2, 2, 0.75);
  // The four floors, each a little crooked, and the roof.
  for (let i = 0; i < 4; i++) { const f = new Part(); floor(f, i); p.join(f, [CX, BASE[i], 0], [0, 0, TILT[i]]); }
  const top = new Part(); roof(top); p.join(top, at(3, 0, 0.8), [0, 0, TILT[3]]);
  // The red door, steps and bell bracket.
  p.add(box(0.66, 0.09, 0.32, 0.03), C.stone, [d, 0.135, 0.6]).add(box(0.56, 0.09, 0.18, 0.03), C.stone, [d, 0.21, 0.53]);
  p.add(plate(arch(0.31, 0.53), 0.09, 0.026, { steps: 1 }), C.cream, [d, 0.22, 0.465]).add(plate(arch(0.23, 0.53), 0.08, 0.022, { steps: 1 }), C.red, [d, 0.25, 0.5]);
  for (const s of [-1, 1]) p.add(S(0.14, 0.28, 0.035, 0.04), C.dark, [d + s * 0.095, 0.47, 0.535]).add(T(0.1, 0.04, 0.03), C.iron, [d - 0.17, 0.5 + s * 0.22, 0.54]);
  p.add(ring(0.095, 0.06, 0.05, 0.016, 14), C.brass, [d, 0.82, 0.545], FLAT).add(can(0.07, 0.02, 0, 12), C.warm, [d, 0.82, 0.54], FLAT).add(ball(0.04, 6), C.brass, [d + 0.15, 0.63, 0.56]);
  p.add(T(0.04, 0.035, 0.17), C.iron, [-0.37, 1.03, 0.52]).add(T(0.09, 0.09, 0.04), C.iron, [-0.37, 1.02, 0.46]);
  // Ivy up the left corner, and the rain pipe.
  for (let i = 0; i < 3; i++) leaves(p, 0.19 - i * 0.03, -1.3 + (i % 2) * 0.07, 0.22 + i * 0.3, 0.44, i);
  pipe(p, C.iron, [[-1.43, 3.6, 0.28], [-1.35, 3.4, 0.28], [-1.35, 0.3, 0.28], [-1.47, 0.16, 0.34]], 0.038);
  for (const y of [0.9, 2.1, 3.1]) p.add(ring(0.058, 0.03, 0.05, 0.012, 7), C.brass, [-1.35, y, 0.28]);
  // The lift: rails, a lamp a floor, the rope, the beam.
  for (const x of [LX - 0.31, LX + 0.31]) p.add(can(0.03, 3.74, 0.01, 10), C.steel, [x, 1.95, 0.18]).add(can(0.075, 0.08, 0.025, 12), C.iron, [x, 0.13, 0.18]).add(ball(0.05, 6), C.brass, [x, 3.84, 0.18]);
  p.add(T(0.62, 0.05, 0.05), C.iron, [LX, 3.8, 0.18]);
  for (let i = 0; i < 4; i++) {
    const y = BASE[i] + 0.55;
    p.add(T(0.19, 0.045, 0.05), C.iron, [0.73, y + 0.2, 0.18]).add(can(0.055, 0.07, 0, 9), C.brass, [1.48, y, 0.18], SIDE).add(ball(0.072, 8), C.lamp, [1.55, y, 0.18]);
  }
  const loop = [];
  for (const [y, from] of [[WY, 1], [0.42, 0]]) for (let i = 0; i <= 6; i++) { const a = Math.PI * (from - i / 6); loop.push([WX + Math.cos(a) * R, y + Math.sin(a) * R, WZ]); }
  p.add(tube(loop, 0.022, 0.022, { sides: 5, smooth: 0, closed: true }), C.plank);
  p.add(ring(0.29, 0.23, 0.06, 0.018, 12), C.iron, [WX, 0.42, WZ], FLAT).add(T(0.5, 0.045, 0.035), C.iron, [WX, 0.42, WZ]).add(can(0.055, 0.12, 0.02, 10), C.brass, [WX, 0.42, WZ], FLAT).add(T(0.09, 0.36, 0.05), C.iron, [WX, 0.24, WZ - 0.07]);
  p.add(box(1.4, 0.12, 0.1, 0.028), C.beam, [0.85, WY, -0.26]).add(can(0.04, 0.24, 0.012, 10), C.steel, [WX, WY, -0.17], FLAT);
  pipe(p, C.iron, [[0.62, 3.45, -0.27], [1.22, 4, -0.27]], 0.038);
  return p;
}

function cage() {
  const p = new Part(), z = 0.17;
  p.add(box(0.56, 0.08, 0.52, 0.03), C.brass, [LX, 0.2, z]).add(box(0.58, 0.075, 0.54, 0.03), C.brass, [LX, 0.91, z]);
  p.add(lathe([[0.24, 0], [0.19, 0.085, 0.07], [0.04, 0.13, 0.03], [0, 0.135]], 16, 1, 1), C.red, [LX, 0.94, z]).add(ball(0.04, 6), C.gold, [LX, 1.085, z]);
  for (const s of [-1, 1]) {
    for (const f of [-0.06, 0.4]) p.add(can(0.027, 0.68, 0.008, 8), C.brass, [LX + s * 0.25, 0.56, f]);
    p.add(T(0.43, 0.27, 0.03), C.glass, [LX + s * 0.25, 0.37, z], [0, 90, 0]).add(T(0.47, 0.04, 0.045), C.brass, [LX + s * 0.25, 0.52, z], [0, 90, 0]);
    for (const y of [0.3, 0.84]) p.add(T(0.07, 0.1, 0.09), C.iron, [LX + s * 0.275, y, 0.18]);
  }
  p.add(T(0.5, 0.64, 0.03), C.glass, [LX, 0.56, -0.055]);
  for (const [x, y, h] of [[-0.09, 0.64, 0.26], [-0.01, 0.61, 0.15]]) p.add(T(0.035, h, 0.012), C.white, [LX + x, y, -0.038], [0, 0, -35]);
  p.add(T(0.5, 0.04, 0.04), C.brass, [LX, 0.45, 0.4]);
  for (let i = 1; i < 4; i++) p.add(can(0.02, 0.22, 0, 6), C.brass, [LX - 0.25 + i * 0.125, 0.33, 0.4]);
  // A lamp, and the luggage that rides along.
  p.add(ball(0.055, 6), C.warm, [LX, 0.85, z]).add(box(0.22, 0.16, 0.11, 0.035), C.red, [LX + 0.07, 0.32, 0.1]).add(ring(0.05, 0.028, 0.03, 0.01, 10), C.ink, [LX + 0.07, 0.41, 0.1], FLAT).add(T(0.235, 0.025, 0.12), C.cream, [LX + 0.07, 0.32, 0.1]);
  p.add(tube([[LX, 1, z], [LX, 1.11, 0.04], [LX - 0.005, 1, -0.12]], 0.026, 0.026, { sides: 6, smooth: 4 }), C.brass).add(T(0.075, 0.11, 0.075), C.iron, [LX - 0.005, 0.98, -0.12]);
  return p;
}

function wheel() {
  const p = new Part();
  for (const s of [-1, 1]) p.add(ring(0.36, 0.265, 0.035, 0.014, 16), C.red, [WX, WY, WZ + s * 0.045], FLAT);
  p.add(ring(0.285, 0.245, 0.07, 0.008, 16), C.dark, [WX, WY, WZ], FLAT);
  for (let i = 0; i < 3; i++) p.add(S(0.53, 0.055, 0.045), C.cream, [WX, WY, WZ + 0.02], [0, 0, i * 60]);
  p.add(can(0.085, 0.16, 0.03, 14), C.brass, [WX, WY, WZ + 0.01], FLAT).add(ball(0.045, 8), C.gold, [WX, WY, WZ + 0.095]);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.5; p.add(ball(0.022, 6), C.gold, [WX + Math.cos(a) * 0.315, WY + Math.sin(a) * 0.315, WZ + 0.066]); }
  return p;
}

function weight() {
  const p = new Part(), x = WX + R;
  p.add(box(0.23, 0.36, 0.19, 0.05), C.iron, [x, 3.53, WZ]).add(ring(0.055, 0.03, 0.035, 0.012, 10), C.steel, [x, 3.74, WZ], FLAT);
  for (const y of [3.42, 3.64]) p.add(T(0.25, 0.045, 0.21), C.brass, [x, y, WZ]);
  p.add(can(0.05, 0.03, 0.01, 10), C.red, [x, 3.53, WZ + 0.095], FLAT);
  return p;
}

// Who lives there, face to +z: a chick, a pig, a bear, a frog.
function who(i) {
  const p = new Part(), skin = [C.yellow, C.pink, C.brown, C.green][i], frog = i === 3;
  p.add(ball(0.19, 14), skin).add(ball(0.17, 10), skin, [0, -0.18, -0.03], [0, 0, 0], [1.25, 0.75, 0.9]);
  for (const s of [-1, 1]) {
    const x = s * (frog ? 0.09 : 0.075), y = frog ? 0.165 : 0.055, z = frog ? 0.16 : 0.17;
    p.add(ball(0.06, 6), skin, [s * 0.2, -0.22, 0.09]).add(ball(0.036, 6), C.ink, [x, y, z]).add(ball(0.013, 6), C.white, [x + 0.011, y + 0.013, z + 0.031]);
    if (i === 1) p.add(lathe([[0.065, 0], [0.04, 0.08, 0.03], [0, 0.11]], 10, 1, 1), skin, [s * 0.11, 0.13, 0.02], [15, 0, -s * 30]).add(ball(0.018, 6), C.dark, [s * 0.027, -0.035, 0.248]);
    if (i === 2) p.add(ball(0.075, 10), skin, [s * 0.135, 0.15, 0]).add(ball(0.045, 8), C.skin, [s * 0.135, 0.15, 0.048]);
    if (frog) p.add(ball(0.08, 10), skin, [s * 0.09, 0.14, 0.07]).add(ball(0.06, 10), C.white, [s * 0.09, 0.16, 0.11]);
  }
  if (i === 0) {
    p.add(lathe([[0.065, 0], [0.04, 0.06, 0.02], [0, 0.09]], 10, 1, 1), C.orange, [0, -0.02, 0.17], FLAT, [1.2, 1, 0.75]);
    for (const s of [-1, 0, 1]) p.add(tube([[0, 0.17, 0.02], [s * 0.04, 0.23, 0.03], [s * 0.075, 0.245, 0.02]], 0.022, 0.016, { sides: 6, smooth: 3 }), skin);
  }
  if (i === 1) p.add(can(0.078, 0.07, 0.025, 12), like(C.pink, "#ff6b8a"), [0, -0.035, 0.205], FLAT);
  if (i === 2) p.add(ball(0.09, 10), C.skin, [0, -0.045, 0.14], [0, 0, 0], [1, 0.8, 0.9]).add(ball(0.032, 8), C.ink, [0, -0.015, 0.222]).add(ring(0.17, 0.1, 0.06, 0.025, 12), C.teal, [0, -0.155, 0]);
  if (frog) p.add(tube([[-0.09, -0.02, 0.17], [0, -0.065, 0.19], [0.09, -0.02, 0.17]], 0.017, 0.017, { sides: 6, smooth: 3 }), C.dark).add(ball(0.1, 10), C.cream, [0, -0.2, 0.09], [0, 0, 0], [1, 0.8, 0.55]);
  return p;
}

// One blind with its lodger, about its hinge.
const hinge = (i) => at(i, WIN[i][0], WIN[i][1] + H / 2 + 0.065, 0.585);
function blind(i) {
  const p = new Part(), heart = clockwise([[0, -0.085], [0.095, 0.01, 0.06], [0.055, 0.075, 0.04], [0, 0.035], [-0.055, 0.075, 0.04], [-0.095, 0.01, 0.06]]);
  p.add(plate(rect(W + 0.05, 0.44, 0.07), 0.045, 0.008, { steps: 1, rim: 1, holes: [heart] }), BLIND[i], [0, -0.235, 0]);
  for (const y of [-0.07, -0.125, -0.345, -0.4]) p.add(T(W - 0.09, 0.035, 0.03), BLIND[i], [0, y, 0.022]);
  for (const s of [-1, 1]) p.add(T(0.045, 0.4, 0.03), C.brass, [s * 0.3, -0.235, 0.022]).add(can(0.03, 0.11, 0.008, 8), C.brass, [s * 0.2, -0.012, 0], SIDE);
  p.add(ball(0.035, 6), C.gold, [0, -0.465, 0.02]);
  p.join(who(i), [0, -0.17, -0.38], [95, 0, 0]); // Face down inside till the flip.
  return new Part().join(p, hinge(i), [0, 0, TILT[i]]);
}

const bell = () => new Part()
  .add(lathe([[0.082, -0.13], [0.058, -0.1, 0.025], [0.048, -0.035, 0.035], [0, -0.012]], 14, 1, 1), C.brass, [-0.37, 1.035, 0.58])
  .add(ball(0.027, 6), C.gold, [-0.37, 0.9, 0.58]).add(tube([[-0.37, 1.02, 0.58], [-0.37, 0.72, 0.58]], 0.018, 0.018, { sides: 6, smooth: 0 }), C.plank).add(ball(0.04, 6), C.red, [-0.37, 0.71, 0.58]);
const flag = () => new Part().add(plate([[0, -0.12], [0.38, -0.01, 0.02], [0, 0.12]], 0.035, 0.008, { steps: 1 }), like(C.yellow, { s: "leaf", sway: (x) => Math.max(0, x - CX + 0.08) * 1.6 }), at(3, 0.01, 2.09, 0.5)).add(can(0.035, 0.26, 0.01, 8), C.red, at(3, 0, 2.09, 0.5));

export default {
  id: "house", name: "House",
  spec: () => ({
    pulls: { up: { stiff: 1.3, calm: 0.75 }, w0: { stiff: 1.6 }, w1: { stiff: 1.6 }, w2: { stiff: 1.6 }, w3: { stiff: 1.6 } },
    nodes: {
      house: { part: house() },
      cage: { from: [LX, 1.08, 0.1], part: cage(), moves: [{ by: "up", go: [0, UP, 0] }] },
      weight: { from: [WX + R, 3.74, WZ], part: weight(), moves: [{ by: "up", go: [0, -UP, 0] }] },
      wheel: { from: [WX, WY, WZ], part: wheel(), axis: "z" },
      ...Object.fromEntries([0, 1, 2, 3].map((i) => ["w" + i, { from: hinge(i), part: blind(i), moves: [{ by: "w" + i, turn: ["x", -95] }] }])),
      bell: { from: [-0.37, 1.035, 0.58], part: bell() },
      flag: { from: at(3, 0, 2.09, 0.5), part: flag() },
    },
  }),
  live(rig, k) {
    const { nodes } = rig, OPEN = [0.15, 0.65, 1.05, 1.45], VOICE = ["peep", "squeak", "boing", "frog"], smoke = at(3, 0.46, 2.12, -0.55);
    const rock = new Spring(0, 1.2, 0.1), ring = new Spring(0, 2.2, 0.09), hold = [0, 0, 0, 0], open = [false, false, false, false];
    const spin = new Spring(0, 0.55, 0.85), whirl = (turns) => { if (spin.to - spin.x < 14) spin.to += turns * Math.PI * 2; };
    let time = 0, go = -1, angle = 0, puffs = 1, peek = 1.5, gust = 0;
    const set = (i, v) => { if (open[i] === v) return; open[i] = v; rig.t["w" + i].calm = v ? 0.4 : 0.8; rig.to("w" + i, v ? 1 : 0); };
    const bob = (v) => { for (let i = 0; i < 4; i++) if (open[i]) rig.kick("w" + i, i % 2 ? v : -v); };
    const passed = (s, from) => go >= s && from < s;
    return {
      touch(node) {
        const w = /^w(\d)$/.exec(node || "");
        if (w) { const i = +w[1]; hold[i] = 1.8; if (open[i]) rig.kick("w" + i, 2.5); else set(i, true); k.play(VOICE[i], { gain: 0.45 }); }
        else if (node === "cage" || node === "weight") { rock.kick(node === "cage" ? 0.9 : -0.6); rig.kick("up", node === "cage" ? 0.5 : -0.4); k.play("clank", { gain: 0.4 }); }
        else if (node === "wheel") { whirl(2); k.play("ratchet", { gain: 0.45 }); }
        else { ring.kick(5); k.play("ding", { gain: 0.6 }); if (node === "flag") gust = 1; }
        if (go >= 0) { bob(1.8); spin.kick(4); rock.kick(0.25); return; }
        go = 0; ring.kick(3); whirl(1); rig.kick("up", -0.45); // A dip.
      },
      step(dt, near) {
        time += dt; const from = go, calm = k.calm ? 0.2 : 1;
        if (go >= 0) {
          go += dt; peek = 4.5;
          for (let i = 1; i < 4; i++) {
            if (passed(OPEN[i] - 0.34, from)) rig.to("up", i / 3);
            if (passed(OPEN[i], from)) { k.play("ding", { gain: 0.5, rate: [1, 1.19, 1.41, 1.68][i] }); rock.kick(0.2); }
          }
          if (passed(1.7, from)) { k.puff(smoke, 7, { size: 0.24, wide: 0.5, up: 1.1 }); k.spark(smoke, 8, { color: "#ffd45a", size: 0.07, fast: 1.2 }); k.play("pop", { gain: 0.45 }); bob(2.2); gust = 1; }
          if (passed(2.15, from)) { rig.to("up", 0); k.play("whirr", { gain: 0.3 }); }
          if (passed(2.85, from)) { rock.kick(0.4); ring.kick(1); k.play("clunk", { gain: 0.35 }); }
          if (go > 3) go = -1;
        }
        for (let i = 0; i < 4; i++) { hold[i] = Math.max(0, hold[i] - dt); set(i, hold[i] > 0 || (go >= OPEN[i] && go < 2.2)); if (open[i]) rig.t["w" + i].to = 1 + 0.07 * Math.sin(time * 9 + i * 2) * calm; }
        // Somebody peeps.
        if (go < 0 && (peek -= dt) < 0) { peek = 1.4 + Math.random() * 2.6; if (near > 0.3) rig.kick("w" + Math.floor(Math.random() * 4), 0.55 * calm); }
        spin.step(dt);
        const turned = (-rig.t.up.x * UP) / R - spin.x + 0.12 * Math.sin(time * 0.8) * near * calm; // The rope turns it.
        rig.spin("wheel", turned - angle); angle = turned;
        rock.step(dt); ring.step(dt); gust *= Math.exp(-dt * 2.2);
        nodes.cage.pose.setFromAxisAngle(Z, (rock.x * 0.12 + 0.014 * Math.sin(time * 1.3) * (0.3 + near * 0.7)) * calm);
        nodes.weight.pose.setFromAxisAngle(Z, -rock.x * 0.05 * calm);
        nodes.bell.pose.setFromAxisAngle(Z, ring.x * 0.55);
        nodes.flag.pose.setFromAxisAngle(Y, (0.06 * Math.sin(time * 2.2) + 0.025 * Math.sin(time * 4.9 + 1) + 0.6 * gust * Math.sin(time * 9)) * (0.25 + 0.75 * near) * calm);
        if (go < 0 && near > 0.35 && (puffs -= dt) < 0) { puffs = 0.9 + Math.random() * 1.3; k.puff(smoke, 1, { size: 0.15, wide: 0.15, up: 0.6 }); }
        rig.awake = true;
        rig.step(dt);
      },
    };
  },
};
