/* The robot workshop: a warm round hall, its big arched gate open to his little world. A round plate in the floor carries the robot and turns him.
   Cogs turn, the needles move, lamps swing, a mouse looks out of its hole, the grinding stone throws sparks, a little sweeper goes round.
   Sounds: "ratchet" (small dry clicks), "beep" (the sweeper), "servo" (the yellow arm), "chain", "squeak" (the mouse), "hum" (the quiet air of the hall). */
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Euler, Group, Matrix4, Mesh, Quaternion, Vector3 } from "../engine/three.js";
import { Part, ball, bend, box, can, coarse, cog, lathe, plate, rect, ring, star, taper, tube } from "../engine/shape.js";
import { C, like } from "../engine/colors.js";
import { Spring, clamp } from "../engine/move.js";
import { unlit } from "../engine/paint.js";
import { Many } from "../engine/many.js";
import { Scenery } from "../engine/scenery.js";
import { bake, prebake } from "../engine/forge.js";
import { Sky, byHour } from "../engine/sky.js";
import { cloud } from "../engine/life.js";
import { flower, tree } from "../engine/nature.js";
import { hill } from "../engine/heights.js";
import { house } from "../engine/town.js";

const U = [0, 0, 0], DOOR = -2.9, WALL = -6.2, HALF = 2.75, SPRING = 3.3, SIDE = [0, 0, -90], LOW = -0.07, TAU = Math.PI * 2;
// The hall is deeper in colour than the robot: he is what shines.
const WALLS = like(C.deepteal, { r: 0.62 }), SEAM = like(C.deepteal, "#085052"), BAND = like(C.navy, { r: 0.6 }), RAIL = like(C.cream, "#c9b48c"), FLOOR = ["#b7a283", "#ae9a7c", "#bda98a"].map((c) => like(C.stone, c)), GROOVE = like(C.stone, "#80705a"), BOARD = like(C.plank, "#cf8a43"), BEAM = like(C.navy, "#1a2540"), SKY = like(C.sky, { g: 0.55 });

// ---------- the hall that stands still ----------
/** Points round the gate, from the floor on the left, over the top, down to the floor on the right. */
const arch = (grow = 0, n = 16) => { const r = HALF + grow; return [[DOOR - r, 0], ...[...Array(n + 1)].map((_, i) => [DOOR - Math.cos((i / n) * Math.PI) * r, SPRING + Math.sin((i / n) * Math.PI) * r]), [DOOR + r, 0]]; };
const over = (x) => (Math.abs(x - DOOR) < HALF ? SPRING + Math.sqrt(HALF * HALF - (x - DOOR) ** 2) : 0);
const pane = (w, h) => [[-w, 0], [w, 0], ...[...Array(9)].map((_, i) => [Math.cos((i / 8) * Math.PI) * w, h + Math.sin((i / 8) * Math.PI) * w])];
const flat = (p, shape, paint, at, turn) => p.add(shape, paint, at, turn, 1, true);

function shell() {
  const p = new Part(), tile = box(2.94, 0.04, 2.94, 0, 0);
  flat(p, box(34, 0.04, 22.4, 0, 0), GROOVE, [7.6, -0.06, 5]);
  for (let i = 0; i < 11; i++) for (let j = 0; j < 7; j++) flat(p, tile, FLOOR[(i * 5 + j * 7) % 3], [-7.9 + i * 3, -0.034, -4.7 + j * 3]);
  for (let i = 0; i < 4; i++) flat(p, plate(rect(0.16, 0.62, 0.05), 0.02, 0.004, { back: false }), C.yellow, [DOOR * (0.52 + i * 0.16), -0.017, -3.3 - i * 0.82], [-90, 0, 0]);
  // Behind: one wall with the round gate cut out of it.
  const way = arch().slice(1, -1), outline = [[-9.6, -0.05], [DOOR - HALF, -0.05], ...way, [DOOR + HALF, -0.05], [23, -0.05], [23, 11], [-9.6, 11]].map(([x, y]) => [x, y, 0.004]);
  flat(p, plate(outline, 0.3, 0, { steps: 1, rim: 0, back: false }), WALLS, [0, 0, WALL - 0.15]);
  for (let x = -8.6; x < 23; x += 1.15) { const low = Math.max(1.1, over(x) + 0.4); flat(p, box(0.05, 10.8 - low, 0.02, 0, 0), SEAM, [x, (10.8 + low) / 2, WALL + 0.005]); }
  for (const [a, b] of [[-9.2, DOOR - HALF - 0.5], [DOOR + HALF + 0.5, 23]]) { flat(p, box(b - a, 1.0, 0.06, 0, 0), BAND, [(a + b) / 2, 0.5, WALL + 0.02]); p.add(box(b - a, 0.14, 0.14, 0.04, 1), RAIL, [(a + b) / 2, 1.07, WALL + 0.06]); }
  // Under the round roof: a great beam with its bows, and the rail of the crane.
  p.add(box(33, 0.5, 0.4, 0.08), BEAM, [7, 8.55, WALL + 0.2]); p.add(box(33, 0.16, 0.22, 0.04), C.yellow, [7, 8.2, WALL + 0.34]);
  for (let x = -8; x < 22; x += 3.7) p.add(bend(box(3.2, 0.3, 0.24, 0.05, 2), ([u, v, w]) => [u, v - u * u * 0.3, w]), BEAM, [x + 1.85, 9.95, WALL + 0.15]);
  p.add(box(0.36, 0.3, 20, 0.05), C.yellow, [1.95, 8.76, 3.6]);
  // On his left: the long wall with two arched windows to the meadow.
  const long = [[-16, -0.05], [6.2, -0.05], [6.2, 11], [-16, 11]].map(([x, y]) => [x, y, 0.004]), hole = (u) => pane(1.2, 1.9).map(([x, y]) => [x + u, y + 1.9, 0.004]).reverse();
  flat(p, plate(long, 0.24, 0, { steps: 1, rim: 0, back: false, holes: [hole(3.1), hole(-0.9)] }), like(WALLS, "#0a5f60"), [-9.32, 0, 0], [0, 90, 0]);
  flat(p, box(0.06, 1.0, 22, 0, 0), BAND, [-9.18, 0.5, 4.8]); p.add(box(0.14, 0.14, 22, 0.04, 1), RAIL, [-9.14, 1.07, 4.8]);
  return p;
}

const spanner = () => plate([[-0.09, -0.62, 0.07], [0.09, -0.62, 0.07], [0.075, 0.36, 0.1], [0.24, 0.52, 0.06], [0.24, 0.78, 0.06], [0.1, 0.86, 0.03], [0.09, 0.6, 0.05], [-0.09, 0.6, 0.05], [-0.1, 0.86, 0.03], [-0.24, 0.78, 0.06], [-0.24, 0.52, 0.06], [-0.075, 0.36, 0.1]], 0.09, 0.022, { steps: 1, back: false });
const tyre = () => lathe([[0.3, -0.16], [0.34, -0.19, 0.04], [0.5, -0.19, 0.08], [0.56, -0.08, 0.04], [0.56, 0.08, 0.04], [0.5, 0.19, 0.08], [0.34, 0.19, 0.04], [0.3, 0.16]], 18, 1, 1);

/** Everything with a name: what he touches sways or hops and is called. */
function stuff() {
  const p = new Part(), z = WALL + 0.2, T = tyre(), thing = (name, how, build) => p.thing({ name, how }, build);
  const barrel = (x, dz, paint) => thing("Barrel", "sway", () => { p.add(can(0.42, 1.2, 0.05, 18), paint, [x, 0.6, z + dz]); p.add(ring(0.445, 0.41, 0.06, 0.02, 18), paint, [x, 0.8, z + dz]); p.add(ring(0.42, 0.36, 0.07, 0.015, 18), C.iron, [x, 1.2, z + dz]); });
  const crate = (x, y, w, h, paint, dz = 0.55, d = 0.8) => thing("Box", "hop", () => p.add(box(w, h, d, 0.07, 1), paint, [x, y + h / 2, z + dz]).add(box(w * 0.5, 0.07, 0.04, 0.02, 1), C.navy, [x, y + h * 0.72, z + dz + d / 2 + 0.02]));
  // The steel arch of the gate, with its little lamps.
  const rim = arch(0.2, 14).map(([x, y]) => [x, y, WALL + 0.08]), n = rim.length;
  thing("Gate", "press", () => { p.add(tube(rim.slice(1, n - 1), 0.3, 0.3, { sides: 8, smooth: 1 }), C.iron); for (let i = 2; i < n - 2; i += 2) p.add(ball(0.13, 8), C.warm, [rim[i][0], rim[i][1], WALL + 0.42], U, 1, true); });
  for (const side of [-1, 1]) thing("Gate", "press", () => { const x = DOOR + side * (HALF + 0.29); p.add(box(0.56, SPRING, 0.6, 0.1), C.iron, [x, SPRING / 2, WALL + 0.08]); for (let i = 0; i < 4; i++) p.add(box(0.5, 0.2, 0.02, 0, 0), C.yellow, [x, 0.5 + i * 0.5, WALL + 0.39], [0, 0, side * 24]); });
  // A clock over the gate.
  thing("Clock", "hop", () => { const at = [DOOR, 7.2, WALL + 0.2]; p.add(can(0.6, 0.18, 0.04, 30), C.brass, at, [90, 0, 0]).add(can(0.49, 0.04, 0.01, 30), C.cream, [at[0], at[1], at[2] + 0.1], [90, 0, 0]); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; p.add(box(0.04, i % 3 ? 0.07 : 0.13, 0.02, 0, 0), C.ink, [DOOR + Math.sin(a) * 0.4, 7.2 + Math.cos(a) * 0.4, at[2] + 0.125], [0, 0, (-a * 180) / Math.PI], 1, true); } });
  // High windows, with the sky in them.
  for (const x of [-7.15, 1.35]) thing("Window", "press", () => { p.add(can(0.5, 0.04, 0, 24), SKY, [x, 7.05, WALL + 0.03], [90, 0, 0], 1, true).add(ring(0.62, 0.48, 0.14, 0.04, 24), RAIL, [x, 7.05, WALL + 0.07], [90, 0, 0]).add(box(0.06, 0.96, 0.05, 0.01, 1), RAIL, [x, 7.05, WALL + 0.07]).add(box(0.96, 0.06, 0.05, 0.01, 1), RAIL, [x, 7.05, WALL + 0.07]); });
  // The two windows on the left: their frames.
  for (const at of [-3.1, 0.9]) thing("Window", "press", () => { const line = pane(1.2, 1.9).map(([x, y]) => [-9.14, y + 1.9, at - x]); p.add(tube(line, 0.11, 0.11, { sides: 6, smooth: 0, closed: true }), RAIL).add(box(0.08, 3.1, 0.08, 0.02, 1), RAIL, [-9.18, 3.45, at]).add(box(0.08, 0.08, 2.4, 0.02, 1), RAIL, [-9.18, 3.8, at]); });
  // Left of the gate: spanners on a warm board, a shelf, barrels, a chain.
  thing("Spanner", "swing", () => p.add(spanner(), C.steel, [-7.0, 4.55, z + 0.1], [0, 0, 6])); thing("Spanner", "swing", () => p.add(spanner(), C.yellow, [-6.48, 4.62, z + 0.1], [0, 0, -5], 0.74));
  flat(p, plate(rect(1.14, 2.0, 0.14), 0.1, 0.03, { back: false }), BOARD, [-6.76, 4.45, z - 0.14]);
  p.add(box(1.2, 0.12, 0.7, 0.03, 1), BOARD, [-6.87, 2.6, z + 0.15]); crate(-7.17, 2.66, 0.5, 0.5, C.orange, 0.15, 0.55); crate(-6.6, 2.66, 0.52, 0.42, C.yellow, 0.15, 0.55);
  barrel(-7.9, 0.75, C.yellow); barrel(-7.02, 0.6, C.teal); barrel(-7.5, 1.55, C.orange);
  thing("Crane", "swing", () => { for (let i = 0; i < 9; i++) p.add(ring(0.14, 0.085, 0.05, 0.012, 8), C.steel, [-7.85, 7.9 - i * 0.28, z + 0.3], [90, i % 2 ? 70 : 0, 0], 1, true); p.add(box(0.3, 0.26, 0.2, 0.06), C.yellow, [-7.85, 5.4, z + 0.3]).add(tube([[-7.85, 5.27, z + 0.3], [-7.85, 4.95, z + 0.3], [-7.68, 4.85, z + 0.3], [-7.6, 5.05, z + 0.3]], 0.055, 0.03, { sides: 6, smooth: 3 }), C.steel); });
  thing("Pipe", "press", () => p.add(tube([[-9.2, 6.05, z + 0.05], [-6.5, 6.05, z + 0.05], [-6, 6.3, z + 0.05], [-5.8, 8.3, z + 0.05]], 0.16, 0.16, { sides: 8, smooth: 3 }), C.copper).add(ring(0.24, 0.1, 0.12, 0.03, 12), C.brass, [-7.6, 6.05, z + 0.05], SIDE));
  // Right of the gate: a narrow shelf with wheels and a box of springs, over the mouse's hole.
  for (const x of [0.52, 1.74]) p.add(box(0.09, 5.36, 0.09, 0.02, 1), BEAM, [x, 2.68, z + 0.45]);
  for (const y of [1.35, 2.85, 4.25]) p.add(box(1.34, 0.1, 0.74, 0.03, 1), BOARD, [1.13, y, z + 0.18]);
  thing("Wheel", "hop", () => { for (const x of [0.82, 1.45]) p.add(T, C.rubber, [x, 1.74, z + 0.18], [90, 0, 0], 0.56).add(can(0.18, 0.22, 0.03, 16), C.steel, [x, 1.74, z + 0.18], [90, 0, 0]); });
  thing("Box", "hop", () => { p.add(box(0.95, 0.46, 0.6, 0.07, 1), C.teal, [1.13, 3.13, z + 0.18]); for (const x of [0.95, 1.35]) for (let i = 0; i < 3; i++) p.add(ring(0.11, 0.07, 0.04, 0.012, 10), C.steel, [x, 3.4 + i * 0.075, z + 0.2], [i * 5, 0, 8], 1, true); });
  thing("Bell", "swing", () => p.add(box(0.5, 0.08, 0.08, 0.02, 1), C.iron, [1.13, 5.28, z + 0.2]).add(lathe([[0, 0.24], [0.14, 0.2, 0.08], [0.18, -0.06, 0.08], [0.29, -0.22, 0.02], [0.24, -0.25], [0, -0.2]], 18), C.brass, [1.13, 4.98, z + 0.25]).add(ball(0.07, 8), C.iron, [1.13, 4.7, z + 0.25]));
  flat(p, plate(pane(0.3, 0.12), 0.04, 0, { back: false, rim: 0 }), C.hole, [0.86, 0, WALL + 0.07]);
  // The workbench, and over it the tools on their board.
  p.add(box(3.5, 0.18, 1.15, 0.05), C.wood, [4.15, 1.46, z + 0.55]); for (const x of [2.55, 5.75]) p.add(box(0.2, 1.4, 0.9, 0.04, 1), BEAM, [x, 0.7, z + 0.55]);
  thing("Bench", "press", () => { p.add(box(0.55, 0.34, 0.5, 0.07), C.teal, [2.85, 1.72, z + 0.75]).add(box(0.16, 0.34, 0.56, 0.04, 1), C.iron, [2.62, 2.0, z + 0.75]).add(box(0.16, 0.34, 0.56, 0.04, 1), C.iron, [3.02, 2.0, z + 0.75]).add(can(0.05, 0.9, 0.01, 8), C.steel, [3.3, 1.78, z + 0.75], SIDE).add(ball(0.09, 8), C.steel, [3.75, 1.78, z + 0.75]); });
  crate(4.95, 1.55, 0.8, 0.45, C.orange, 0.55, 0.65);
  flat(p, plate(rect(3.6, 2.35, 0.18), 0.12, 0.035, { back: false }), BOARD, [4.15, 3.5, z - 0.12]);
  thing("Spanner", "swing", () => p.add(spanner(), C.steel, [2.85, 3.45, z + 0.04], [0, 0, 7])); thing("Spanner", "swing", () => p.add(spanner(), C.teal, [3.4, 3.38, z + 0.04], [0, 0, -4], 0.76));
  thing("Hammer", "swing", () => p.add(box(0.13, 1.1, 0.12, 0.05), C.darkwood, [4.04, 3.28, z + 0.06]).add(box(0.66, 0.3, 0.26, 0.07), C.iron, [4.04, 3.92, z + 0.08]));
  thing("Drill", "swing", () => p.add(box(0.8, 0.42, 0.3, 0.12), C.yellow, [5.42, 3.75, z + 0.1]).add(box(0.24, 0.62, 0.22, 0.07), C.navy, [5.6, 3.3, z + 0.1], [0, 0, 14]).add(can(0.1, 0.2, 0.02, 12), C.iron, [4.92, 3.75, z + 0.1], SIDE).add(can(0.035, 0.4, 0, 6), C.steel, [4.64, 3.75, z + 0.1], SIDE));
  // The grinding stone on its stand.
  thing("Wheel", "press", () => p.add(box(0.5, 0.12, 0.6, 0.04, 1), C.navy, [1.95, 0.06, z + 1.2]).add(box(0.16, 1.2, 0.16, 0.04, 1), C.navy, [1.95, 0.7, z + 1.2]).add(box(0.34, 0.34, 0.46, 0.08), C.teal, [1.95, 1.42, z + 1.2]).add(can(0.36, 0.16, 0.04, 22), C.stone, [2.28, 1.45, z + 1.2], SIDE).add(can(0.1, 0.22, 0.02, 10), C.iron, [2.28, 1.45, z + 1.2], SIDE));
  // The red trolley on its castors.
  thing("Box", "press", () => { p.add(box(1.35, 1.1, 0.72, 0.1), C.red, [4.0, 0.83, z + 2.1]).add(box(1.45, 0.1, 0.82, 0.04), C.navy, [4.0, 1.42, z + 2.1]); for (let i = 0; i < 3; i++) p.add(box(0.6, 0.06, 0.06, 0.02, 1), C.steel, [4.0, 0.56 + i * 0.33, z + 2.48]); for (const x of [-0.52, 0.52]) for (const d of [-0.25, 0.25]) p.add(can(0.14, 0.12, 0.03, 12), C.rubber, [4.0 + x, 0.14, z + 2.1 + d], [90, 0, 0]); p.add(can(0.04, 0.7, 0.01, 8), C.steel, [3.2, 1.25, z + 2.1], [90, 0, 0]); });
  // The tank with its dial.
  thing("Tank", "press", () => { p.add(lathe([[0, 0], [0.52, 0.02, 0.2], [0.52, 1.9, 0.2], [0, 1.94]], 20), C.teal, [6.55, 0.3, z + 0.55]); for (const x of [-0.3, 0.3]) p.add(box(0.14, 0.34, 0.5, 0.03, 1), C.navy, [6.55 + x, 0.17, z + 0.55]); p.add(can(0.34, 0.1, 0.02, 22), C.brass, [6.55, 1.62, z + 1.08], [90, 0, 0]).add(can(0.27, 0.03, 0.01, 22), C.cream, [6.55, 1.62, z + 1.14], [90, 0, 0]).add(tube([[6.55, 2.2, z + 0.55], [6.55, 2.6, z + 0.55], [6.9, 2.75, z + 0.2], [7, 3, z]], 0.09, 0.09, { sides: 6, smooth: 3 }), C.copper); });
  // Far right: a ladder and a tall rack with what is still to be built.
  thing("Ladder", "sway", () => { for (const s of [-1, 1]) p.add(box(0.12, 4.6, 0.16, 0.04), C.wood, [9.2 + s * 0.38, 2.3, z + 0.5], [-8, 0, 0]); for (let i = 0; i < 8; i++) p.add(can(0.05, 0.76, 0.01, 8), C.darkwood, [9.2, 0.5 + i * 0.52, z + 0.755 - i * 0.073], SIDE); });
  for (const x of [10.4, 13.4, 16.4]) p.add(box(0.16, 5.2, 0.16, 0.03, 1), BEAM, [x, 2.6, z + 1.0]);
  for (const y of [0.5, 2.1, 3.7]) p.add(box(6.3, 0.14, 1.2, 0.04), C.wood, [13.4, y, z + 0.55]);
  for (const [x, y, w, h, c] of [[11.2, 0.57, 1.1, 0.9, C.teal], [12.6, 0.57, 0.9, 1.15, C.yellow], [14.5, 0.57, 1.3, 0.8, C.orange], [11.1, 2.17, 0.8, 1, C.orange], [12.4, 2.17, 1.1, 0.7, C.cream], [15, 2.17, 1.4, 1.05, C.teal], [11.3, 3.77, 1.2, 0.8, C.yellow], [14.4, 3.77, 1, 0.95, C.red]]) crate(x, y, w, h, c);
  // The bench along his left.
  thing("Bench", "press", () => { p.add(box(1.5, 0.16, 4.4, 0.05), C.wood, [-8.3, 1.36, -1.2]); for (const dz of [-3.1, 0.7]) for (const x of [-8.85, -7.75]) p.add(box(0.2, 1.3, 0.2, 0.04, 1), BEAM, [x, 0.65, dz]); });
  thing("Box", "hop", () => p.add(box(0.7, 0.42, 0.9, 0.06), C.yellow, [-8.3, 1.65, 0.35]));
  thing("Wheel", "hop", () => p.add(T, C.rubber, [-8.3, 1.63, -1.7]).add(can(0.3, 0.24, 0.03, 16), C.steel, [-8.3, 1.63, -1.7]));
  return p;
}

// ---------- what he sees through the gate and the windows ----------
function outside(land) {
  land.ground({ x: [-52, 32], z: [-62, WALL - 0.3], cell: 3.4, paint: C.grass, tint: (x, z) => 1 + 0.1 * Math.sin(x * 0.5) * Math.sin(z * 0.4) });
  land.ground({ x: [-52, -9.45], z: [WALL - 0.3, 22], cell: 3.5, paint: C.grass });
  land.path([[DOOR, WALL - 0.25], [-3.1, -9.5], [-3.5, -13.4], [-3.4, -18], [-1.4, -23], [1.5, -29], [1, -40]], 2.5, { paint: C.sand, kerb: C.cream });
  for (const [x, z, k, kind, seed] of [[-7.4, -12.5, 1, "round", 1], [1.5, -12.2, 1.1, "apple", 2], [-9.6, -19, 1.5, "fir", 3], [4.2, -20, 1.6, "fir", 4], [-6.8, -25, 1.3, "fir", 5], [-14.5, -3, 1.3, "fir", 7]]) land.add(tree({ kind, seed, far: true }), [x, z], { size: k, lean: 0 });
  land.add(house({ seed: 4, far: true }), [-10.5, -30], { turn: 0.5, size: 1.1 }); land.add(house({ seed: 7, far: true }), [7.5, -28], { turn: -0.6 });
  for (const [x, z, s] of [[-5.9, -8.6, 2], [-5, -9.6, 0], [-0.9, -10.4, 1], [-5.6, -10.8, 2], [-0.4, -8.6, 3], [-11.4, 1.6, 4]]) land.add(flower({ seed: s }), [x, z], { size: 1.3 });
  for (const [x, z, r, high, seed, woods] of [[-21, -40, 13, 4.2, 1, 4], [0, -50, 17, 5.4, 2, 4], [20, -40, 13, 4, 3, 3], [-34, -14, 11, 4.4, 4, 2], [-30, 10, 9, 3.4, 5, 0]]) land.floor.join(hill({ seed, r, high, woods, far: true }), [x, LOW, z]);
}

/** Made beside the page (forge.js). */
export function build() {
  // All of it stands at the wall or far off: fewer steps round are enough.
  const land = new Scenery(null, { flat: 40, hills: () => LOW }), was = coarse(0.25); outside(land);
  coarse(0.5); const hall = shell(); hall.pieces.push(...land.floor.pieces, ...land.things.pieces); // The hall and what is seen from it, in one.
  coarse(0.3); const things = stuff().build(); coarse(was);
  return { hall: hall.build([0, 0, 0], 0.3), stuff: things };
}
export const ahead = () => prebake(import.meta.url, "build");

// ---------- what moves ----------
// The round plate. What the wheels and feet stand on is flat: the steel rim and its lamps are outside of them.
function table() {
  const p = new Part();
  p.add(can(2.5, 0.08, 0.008, 48), C.iron, [0, -0.045, 0]);
  for (let i = 0; i < 32; i++) flat(p, ring(2.42, 2.16, 0.006, 0, 3, 1 / 32, i / 32), i % 2 ? C.yellow : C.ink, [0, -0.005, 0]);
  flat(p, ring(1.5, 1.42, 0.006, 0, 48), C.steel, [0, -0.005, 0]);
  for (let r = 0; r < 3; r++) for (let i = 0, n = 14 + r * 8; i < n; i++) { const a = ((i + r / 2) / n) * TAU, d = 0.95 + r * 0.42 + (r > 0 ? 0.3 : 0); flat(p, box(0.16, 0.006, 0.045, 0, 0), C.steel, [Math.sin(a) * d, -0.004, Math.cos(a) * d], [0, (a * 180) / Math.PI + (i % 2 ? 45 : -45), 0]); }
  flat(p, plate(star(0.52, 0.29, 0.06), 0.006, 0, { back: false, rim: 0 }), C.yellow, [0, -0.004, 0], [-90, 0, 0]);
  p.add(ring(2.76, 2.5, 0.09, 0.025, 56), C.steel, [0, -0.012, 0]);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; p.add(can(0.085, 0.07, 0.03, 12), C.warm, [Math.sin(a) * 2.63, 0.045, Math.cos(a) * 2.63], U, 1, true); }
  return p;
}
// The hook of the crane. It swings a little by itself.
const hook = () => new Part("Crane").add(can(0.022, 3.3, 0, 6), C.ink, [-0.09, 1.65, 0]).add(can(0.022, 3.3, 0, 6), C.ink, [0.09, 1.65, 0]).add(box(0.5, 0.42, 0.34, 0.09), C.yellow, [0, -0.1, 0]).add(can(0.15, 0.4, 0.03, 16), C.iron, [0, -0.08, 0], [90, 0, 0]).add(can(0.06, 0.2, 0.02, 10), C.steel, [0, -0.38, 0]).add(bend(box(0.09, 1, 0.11, 0.035, 3), ([x, y, z]) => { const a = (y + 0.5) * 4.3 - 1.2, r = 0.2 + x; return [Math.cos(a) * -r, Math.sin(a) * r, z]; }), C.steel, [0, -0.66, 0]);
// The yellow arm that watches him.
const armShape = () => new Part("Crane").join(base()).join(lower(), [0, 1.05, 0], [-17, 0, 0]).join(upper(), [0, 2.53, -0.45], [69, 0, 0]);
const base = () => new Part().add(can(0.62, 0.22, 0.05, 24), C.navy, [0, 0.11, 0]).add(can(0.46, 0.42, 0.06, 22), C.yellow, [0, 0.4, 0]).add(box(0.62, 0.52, 0.46, 0.1), C.yellow, [0, 0.76, 0]);
const lower = () => new Part().add(taper(box(0.34, 1.7, 0.42, 0.12, 2), 1.7, 0.86, 0.8), C.yellow, [0, 0.72, 0]).add(can(0.27, 0.5, 0.05, 20), C.iron, [0, 0, 0], SIDE).add(can(0.045, 1.2, 0.01, 8), C.steel, [0, 0.8, 0.26]).add(box(0.36, 0.1, 0.44, 0.03, 1), C.navy, [0, 0.72, 0]);
const upper = () => new Part().add(can(0.24, 0.52, 0.05, 20), C.iron, [0, 0, 0], SIDE).add(taper(box(0.3, 1.35, 0.34, 0.1, 2), 1.35, 0.7, 0.7), C.yellow, [0, 0.62, 0]).add(can(0.15, 0.24, 0.03, 16), C.navy, [0, 1.36, 0]).add(ball(0.13, 12), C.glow, [0, 1.12, 0.15]).add(box(0.36, 0.1, 0.18, 0.04, 1), C.iron, [0, 1.5, 0]).pair(box(0.08, 0.34, 0.16, 0.035, 1), C.steel, [0.14, 1.68, 0], [0, 0, 10]);
// The sweeper: a round little robot that keeps the floor clean, and has all the time in the world.
const sweeper = () => new Part().add(can(0.27, 0.13, 0.05, 22), C.teal, [0, 0.12, 0]).add(ball(0.2, 16), C.cream, [0, 0.19, 0], U, [1, 0.75, 1]).add(plate(rect(0.24, 0.1, 0.05), 0.04, 0.015), C.ink, [0, 0.25, 0.165], [-18, 0, 0]).pair(can(0.022, 0.02, 0.005, 8), C.glow, [0.055, 0.255, 0.19], [72, 0, 0]).add(can(0.01, 0.18, 0, 6), C.iron, [0, 0.42, -0.04]).add(ball(0.035, 8), C.amber, [0, 0.52, -0.04]).add(ring(0.3, 0.24, 0.05, 0.01, 22), C.yellow, [0, 0.05, 0]);
const mouse = () => { const fur = like(C.stone, "#9aa0ad"); return new Part("Mouse").add(ball(0.19, 12), fur, [0, 0.17, -0.12], U, [1, 0.9, 1.3]).add(ball(0.14, 12), fur, [0, 0.24, 0.12]).pair(can(0.08, 0.03, 0.012, 12), C.pink, [0.11, 0.37, 0.1], [90, 0, 0]).pair(ball(0.028, 8), C.ink, [0.06, 0.27, 0.235]).add(ball(0.032, 8), C.pink, [0, 0.2, 0.26]); };
// A lamp on its rod: it hangs from the point [0, 0, 0].
const lamp = () => new Part().add(can(0.022, 2.4, 0, 6), C.ink, [0, -1.2, 0]).add(can(0.1, 0.16, 0.03, 12), C.steel, [0, -2.42, 0]).add(lathe([[0.62, -0.32], [0.66, -0.3, 0.02], [0.5, -0.06, 0.1], [0.12, 0.09, 0.04], [0, 0.1]], 22), C.orange, [0, -2.56, 0]).add(lathe([[0, -0.36], [0.3, -0.33, 0.1], [0.55, -0.22]], 18), C.lamp, [0, -2.56, 0], U, 1, true);
const LAMPS = [[-6.6, 8.5, -4.3], [3.7, 7.1, -5.2], [10.4, 8.4, -4]];
const COGS = [[1.14, 5.95, WALL + 0.28, 0.4, 1, C.yellow], [7.45, 3.55, WALL + 0.18, 0.76, -0.6, C.steel], [8.33, 2.66, WALL + 0.16, 0.46, 1, C.orange]];
// The clock's long and short hand, and the needle of the tank: [x, y, z, long, wide, colour]
const HANDS = [[DOOR, 7.2, WALL + 0.34, 0.39, 0.6, C.ink], [DOOR, 7.2, WALL + 0.36, 0.27, 0.8, C.red], [6.55, 1.62, WALL + 1.38, 0.23, 0.4, C.red]];
/** Two soft beams of light from the high windows: each face laid from both sides, so that no paint of their own is needed. */
function shafts() {
  const pos = [], col = [], idx = [], c = new Color("#ffe3a8");
  for (const [x, to] of [[-7.15, -8.4], [1.35, 3.4]]) { const n = pos.length / 3; for (const [px, py, pz, k] of [[x - 0.4, 7.2, WALL + 0.2, 0.11], [x + 0.4, 6.9, WALL + 0.2, 0.11], [to + 1.2, 0, WALL + 2.4, 0], [to - 0.4, 0, WALL + 2.4, 0]]) { pos.push(px, py, pz); col.push(c.r * k, c.g * k, c.b * k); } idx.push(n, n + 2, n + 1, n, n + 3, n + 2, n, n + 1, n + 2, n, n + 2, n + 3); }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("color", new BufferAttribute(new Float32Array(col), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(pos.length), 3)); g.setIndex(idx); return g;
}

const M = new Matrix4(), Q = new Quaternion(), E = new Euler(), S = new Vector3(), V = new Vector3();

export default async (stage) => {
  const made = await bake(import.meta.url, "build"), group = new Group(), paint = stage.paint.solid;
  const put = (geometry, { at = [0, 0, 0], cast = false, take = true, name, deaf, to = group } = {}) => { const m = new Mesh(geometry, paint); m.position.set(...at); m.castShadow = cast; m.receiveShadow = take; if (name) m.userData.name = name; if (deaf) m.userData.deaf = true; to.add(m); return m; };
  const part = (p, o) => put(p.build(), o);
  const many = (geometry, list, { cast = false, name, deaf } = {}) => { const m = new Many(geometry, paint, list.length); m.castShadow = cast; m.frustumCulled = false; if (name) m.userData.name = name; if (deaf) m.userData.deaf = true; group.add(m); return m; };
  const set = (m, i, x, y, z, rz = 0, sx = 1, sy = sx, sz = sx, rx = 0) => m.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, 0, rz, "YXZ")), S.set(sx, sy, sz)));
  put(made.hall); put(made.stuff, { cast: true });
  const was = coarse(0.35); // Small on the screen, or far: fewer steps round are enough.
  const turn = put(table().build([0, 0, 0], 0), { deaf: true });
  const cogs = many(cog(1, 9, 0.26, 0.24, 0.03), COGS, { name: "Cog", cast: true }), hands = many(new Part().add(box(0.11, 1, 0.04, 0.02, 1), C.tint, [0, 0.4, 0]).add(ball(0.09, 8), C.tint).build([0, 0, 0], 0), HANDS, { deaf: true });
  const lamps = many(lamp().build(), LAMPS, { name: "Lamp" }), sparks = many(new Part().add(box(0.035, 0.035, 0.16, 0, 0), C.amber).build([0, 0, 0], 0), Array(14).fill(0), { deaf: true });
  COGS.forEach((c, i) => cogs.setColorAt(i, new Color(c[5].c))); HANDS.forEach((h, i) => hands.setColorAt(i, new Color(h[5].c)));
  coarse(0.2); const clouds = many(cloud({ seed: 3, wide: 3.6 }).build([0, 0, 0], 0.3), [0, 1], { name: "Cloud" }); coarse(0.35);
  const crane = part(hook(), { at: [1.95, 8.6, -1.5], cast: true }); crane.geometry.translate(0, -3.2, 0);
  const arm = put(armShape().build(), { at: [-5.6, 0, -3.4], cast: true, name: "Crane" }); delete arm.geometry.things;
  const dot = part(sweeper(), { cast: true }), peek = part(mouse(), { at: [0.86, 0, WALL - 0.45] });
  const light = new Mesh(shafts(), unlit({ transparent: true, blending: AdditiveBlending, depthWrite: false })); light.userData.deaf = true; group.add(light); coarse(was);

  const look = new Spring(0.5, 0.7, 0.8), high = new Spring(8.6, 0.6, 0.9), swing = new Spring(0, 0.45, 0.06), spin = new Spring(0, 1.1, 0.35), side = new Spring(1, 1.2, 0.8), v = new Vector3();
  const rock = LAMPS.map(() => new Spring(0, 0.55, 0.05)), angle = COGS.map(() => 0), push = COGS.map(() => 0);
  let working = false, way = 0, nextLook = 1, fast = 0, dir = 1, shy = 0, out = 0, grind = 3, shape = 0;
  const place = {
    group, turn, arm, dot, crane, name: "workshop",
    floor: { size: 5.5, high: () => 0, grip: 1 }, air: { loop: "hum", gain: 0.12 },
    light: { sky: ["#6fb7e8", "#f7dfb2"], ground: "#c59a63", sun: ["#fff0d8", 3.1, [0.6, 1.05, 0.8]], lamps: [[[-6, 8, 5], 3.4, 8], [[8, 6, 5], 2.6, 6], [[-4, 3, -9], 6, 2.6]], shade: 5.4 },
    /** The yellow arm looks at something for a while. */
    watch(p) { v.copy(p).sub(arm.position); look.to = Math.atan2(v.x, v.z); nextLook = 4; },
    /** While he works it is still beside him: no sparks, no mouse, no sun in the gate, the hook drawn up. And the lamps keep their name, for it may be a word to read. */
    quiet(on) { working = on; lamps.userData.name = on ? undefined : "Lamp"; },
    step(dt, time) {
      if (place.sky && shape !== stage.wide / stage.high) { shape = stage.wide / stage.high; place.sky.place(); }
      for (let i = 0; i < 2; i++) set(clouds, i, ((i * 23 + 8 + time * (0.22 + i * 0.05)) % 50) - 30, 4.3 + i * 0.8, -23 - (i % 2) * 4, 0, 0.55 + i * 0.1);
      COGS.forEach(([x, y, z, r, k], i) => { push[i] *= Math.exp(-dt * 1.2); angle[i] += dt * k * (0.35 + push[i]); set(cogs, i, x, y, z, angle[i], r, r, 1); });
      HANDS.forEach(([x, y, z, long, wide], i) => set(hands, i, x, y, z, i === 0 ? -time * 0.21 : i === 1 ? -1.9 - time * 0.0175 : -0.5 + Math.sin(time * 0.8) * 0.55 + Math.sin(time * 5.3) * 0.05, wide, long, 1));
      LAMPS.forEach(([x, y, z], i) => set(lamps, i, x, y, z, Math.sin(time * 0.8 + i * 2.1) * 0.025 + rock[i].step(dt)));
      clouds.instanceMatrix.needsUpdate = cogs.instanceMatrix.needsUpdate = hands.instanceMatrix.needsUpdate = lamps.instanceMatrix.needsUpdate = true;
      // The grinding stone throws sparks now and then.
      if ((grind -= dt) < -0.9) grind = 4 + (Math.sin(time * 3.1) + 1) * 2;
      sparks.visible = !working && grind < 0; light.visible = !working; if (place.sky?.sun) place.sky.sun.visible = !working; if (sparks.visible) { for (let i = 0; i < 14; i++) { const t = (time * 2.6 + i * 0.173) % 1, a = (i * 2.4) % 1.3; set(sparks, i, 2.28 + Math.sin(i * 5) * 0.09 + t * Math.sin(i * 3) * 0.3, 1.5 + t * (0.6 + a * 0.6) - t * t * 1.6, WALL + 1.75 + t * 0.7, 0, 1 - t, 1 - t, 1.4 - t, t * 1.6 - a * 0.6); } sparks.instanceMatrix.needsUpdate = true; }
      // The mouse looks out, and in again.
      shy = Math.max(0, shy - dt); const want = !shy && time % 9 > 4.5 ? 1 : 0; out += (want - out) * Math.min(1, dt * (shy ? 14 : 3.5));
      peek.position.z = WALL - 0.45 + out * 0.75; peek.rotation.y = Math.sin(time * 1.7) * 0.5 * out; peek.visible = !working && out > 0.02;
      if ((nextLook -= dt) < 0) { const r = Math.sin(time * 1.7) * 0.5 + Math.sin(time * 0.61) * 0.5; look.to = 0.75 + r * 0.5; nextLook = 2.2 + Math.abs(r) * 2; }
      arm.rotation.y = look.step(dt); high.to = working ? 15 : 8.6; crane.position.y = high.step(dt);
      if (Math.abs(swing.v) < 0.02 && Math.abs(swing.x) < 0.02) swing.kick(0.1);
      crane.rotation.z = swing.step(dt); crane.rotation.x = Math.sin(time * 0.5) * 0.012;
      // Round the plate, never in a hurry; when he touches it, it runs.
      fast = Math.max(0, fast - dt);
      // While he works, it keeps out of the picture's front: quickly to the back, and there up and down.
      const ahead = (a) => place.clear && Math.cos(a - 0.45) > 0; if (ahead(way)) dir = Math.sin(way - 0.45) < 0 ? -1 : 1; else if (ahead(way + dir * 0.12)) dir = -dir;
      way += dir * dt * (ahead(way) ? 1.5 : 0.16 + fast * 0.5);
      const r = 3.55 + Math.sin(way * 3) * 0.12; dot.position.set(Math.sin(way) * r, 0, Math.cos(way) * r); side.to = dir; dot.rotation.y = way + side.step(dt) * (Math.PI / 2) + Math.sin(time * 1.3) * 0.12 + spin.step(dt); dot.position.y = Math.abs(Math.sin(time * 9)) * 0.03 * clamp(fast);
    },
    toys: [],
  };
  if (stage.camera) { coarse(0.2); place.sky = new Sky(stage, group, byHour(new Date().getHours()), { from: -10, to: 16, sun: [0.3, 0.09] }); coarse(was); }
  const toy = (name, at, r, tap, push = () => {}) => ({ name, at, r, tap, push });
  place.toys = [
    toy("sweeper", dot.position, 0.35, () => { spin.kick(16); fast = 2.2; place.sing?.("beep"); }, () => { spin.kick(8); fast = 3; place.sing?.("beep"); }),
    toy("arm", new Vector3(-5.6, 1.9, -3.4), 0.7, () => { look.kick(8); nextLook = 1.1; place.sing?.("servo"); }),
    toy("hook", new Vector3(1.95, 5, -1.5), 0.5, () => { swing.kick(1.6); place.sing?.("chain"); }),
    ...COGS.map(([x, y, z], i) => toy("cog", new Vector3(x, y, z), 0.5, () => { push[i] = 9; place.sing?.("ratchet"); })),
    ...LAMPS.map(([x, y, z], i) => toy("lamp", new Vector3(x, y - 2.6, z), 0.6, () => { rock[i].kick(1.3); place.sing?.("clunk"); })),
    toy("mouse", new Vector3(0.86, 0.25, WALL + 0.25), 0.4, () => { shy = 3; place.sing?.("squeak"); }),
  ];
  place.step(0, 0);
  return place;
};
