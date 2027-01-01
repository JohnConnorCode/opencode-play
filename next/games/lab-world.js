/* The Rolling lab's shapes: the workshop garden (land) and everything he handles (kit). Only shapes and numbers, so that bake() can make them beside the page.
   One unit of the ramps' own measure (lab-rules.js) is SCALE here. The ramps run from his left down to the finish line and on; the blue one behind, the orange one in front. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, plate, ring, sheet, star, tube } from "../engine/shape.js";
import { Scenery } from "../engine/scenery.js";
import { bush, chance, fence, flower, hedge, stone, tree, tuft } from "../engine/nature.js";
import { hill } from "../engine/heights.js";
import { barrel, crate, house, windmill } from "../engine/town.js";
import { cloud } from "../engine/life.js";
import { word } from "../engine/print.js";
import { LINE, RUN } from "./lab-rules.js";

const { sin, cos, abs, PI, max } = Math, TAU = PI * 2;
export const SCALE = 2.2, TOP = -RUN * SCALE, FINISH = LINE * SCALE, LANE = [-1.15, 1.15], WIDE = 1.2, LONG = 6.2, SLOTS = [[2.35, -2.25], [2.35, 2.25], [2.05, 0]];
/** Where what is built at the end of a lane begins, and where the dominoes stand. */
export const END = 2.7, DOMINO = { from: 2.85, step: 0.4, many: 6 };
export const ROUND = { at: [0, -2], flat: 22, r: 40 };
export const MILL = { at: [9.5, -17], size: 1.2 };
const PAINT = [C.blue, C.orange], ICE = like(like(C.foam, "#bfeaff"), { r: 0.06, g: 0.12 });
const built = (part, shade = 0.3) => part.build([0, 0, 0], shade);

// ---------- the garden ----------
export function land() {
  const make = () => new Scenery(null, { flat: ROUND.flat, round: ROUND.r, middle: ROUND.at }), here = make(), far = make(), rnd = chance(43);
  here.ground({ x: [-44, 44], z: [-34, 16], cell: 1.5, paint: C.grass, tint: (x, z) => 1 + 0.07 * sin(x * 0.55) * sin(z * 0.75) });
  // The workshop's floor: boards out in the open, with a navy edge.
  const floor = new Part("Stage");
  for (let i = 0; i < 14; i++) floor.add(box(16.4, 0.06, 0.6, 0.02, 1), i % 2 ? like(C.plank, "#e6b06c") : like(C.plank, "#d99e58"), [-0.4, -0.02, -3.55 + i * 0.61]);
  for (const z of [-3.95, 4.7]) floor.add(box(16.6, 0.12, 0.24, 0.05), C.navy, [-0.4, 0, z]);
  here.floor.join(floor);
  here.path([[7.85, 0.6], [9.3, 0.6], [10.3, -2.4], [8, -7], [3, -10]], 1.7, { paint: C.sand }); // Straight off the edge of the boards: slantwise its end lay on them like a loose sheet.

  // The open shed behind: posts, a roof, the wall with the tools, the bench.
  const shed = new Part("Garage");
  shed.add(box(8.4, 3.2, 0.3, 0.08), like(C.plaster, "#f6d9a6"), [0, 1.6, -0.5]);
  for (const x of [-4.2, 0, 4.2]) shed.add(box(0.26, 3.4, 0.26, 0.07), C.teal, [x, 1.7, 0.55]);
  for (const s of [-1, 1]) shed.add(box(4.9, 0.2, 2.5, 0.07), C.red, [s * 2.3, 3.85, 0], [0, 0, -s * 14]);
  shed.add(box(9, 0.22, 0.2, 0.08), C.cream, [0, 3.3, 0.6]).add(plate([[-4.2, 0, 0.1], [4.2, 0, 0.1], [0, 1.05, 0.2]], 0.24, 0.05), C.cream, [0, 3.35, -0.45]);
  shed.add(ring(0.45, 0.3, 0.12, 0.04), C.navy, [0, 3.85, -0.27], [90, 0, 0]).add(can(0.3, 0.05, 0.02), C.sky, [0, 3.85, -0.3], [90, 0, 0]);
  here.add(shed, [-3.6, -7.2]);
  const tools = new Part("Spanner");
  tools.add(box(3.4, 1.5, 0.1, 0.05), C.deepteal, [0, 0, 0]);
  tools.add(box(0.14, 0.85, 0.08, 0.04), C.steel, [-1.2, 0, 0.1], [0, 0, 20]).add(ring(0.2, 0.09, 0.08, 0.03,undefined, 0.75, 20), C.steel, [-1.36, 0.46, 0.1], [90, 0, 0]);
  tools.add(box(0.13, 0.8, 0.09, 0.04), C.post, [-0.35, -0.05, 0.1]).add(box(0.55, 0.22, 0.16, 0.07), C.iron, [-0.35, 0.42, 0.12]);
  tools.add(ring(0.32, 0.22, 0.1, 0.04), C.orange, [0.5, 0.05, 0.1], [90, 0, 0]).add(plate([[-0.45, -0.1], [0.45, 0.02], [0.45, 0.16], [-0.45, 0.16]], 0.05, 0.015), C.brushed, [1.25, 0.15, 0.1]).add(box(0.22, 0.26, 0.1, 0.05), C.red, [0.78, 0.22, 0.11]);
  here.add(tools, [-4.8, -7.5], { y: 1.85 });
  const bench = new Part("Table");
  bench.add(box(3.6, 0.18, 0.95, 0.06), C.wood, [0, 0.92, 0]);
  for (const x of [-1.6, 1.6]) bench.add(box(0.18, 0.9, 0.7, 0.05), C.navy, [x, 0.45, 0]);
  [[-1.1, C.red], [-0.6, C.yellow], [-0.15, C.mint]].forEach(([x, paint], i) => bench.add(can(0.2, 0.34 + (i % 2) * 0.1, 0.04), paint, [x, 1.19 + (i % 2) * 0.05, 0]).add(can(0.15, 0.06, 0.02), C.cream, [x, 1.39 + (i % 2) * 0.1, 0]));
  bench.add(ring(0.28, 0.14, 0.14, 0.05), C.rubber, [0.9, 1.1, 0]).add(box(0.7, 0.28, 0.45, 0.08), C.blue, [1.35, 1.15, 0]);
  here.add(bench, [-2.4, -6.7]);
  here.add(barrel({ color: "teal", size: 1 }), [-8.6, -5.4]).add(barrel({ color: "red", size: 0.75 }), [-7.7, -5]).add(crate({ size: 0.85, seed: 2 }), [1.6, -6.4], { turn: 0.4 }).add(crate({ size: 0.6, seed: 4 }), [1.6, -6.4], { y: 0.85, turn: -0.3 });

  // The garden: beds, hedge, trees, a fence.
  for (let i = 0; i < 4; i++) here.add(fence({ seed: i + 3 }), [3.2 + i * 1.7, -9.4]);
  here.add(hedge({ seed: 1, long: 3.4 }), [-12, -7.8], { turn: 0.3 });
  for (const [x, z, size, kind] of [[-13.5, -4, 1.4, "apple"], [12, -6.5, 1.5, "round"], [-10.5, -11, 1.5, "blossom"], [14.5, -1.5, 1.3, "fir"], [6.4, -12.5, 1.6, "tall"], [-16, 2, 1.3, "fir"], [15.5, 4.5, 1.2, "apple"]])
    here.add(tree({ kind, seed: Math.round(abs(x)), far: z < -5 || abs(x) > 11 }), [x, z], { size, turn: rnd() * TAU });
  for (const [x, z, size, seed] of [[-10, -3, 1.1, 1], [9.6, -4.4, 1.2, 2], [-9.6, 4.2, 0.85, 5], [9.4, 3.6, 0.8, 3]]) here.add(bush({ seed }), [x, z], { size });
  for (const [x, z, size, seed] of [[10.6, 1.4, 0.8, 1], [-11.4, 0.8, 1, 3], [4.4, -11.4, 0.9, 5]]) here.add(stone({ seed }), [x, z], { size });
  const daisy = flower({ seed: 1, kind: "daisy" }), bell = flower({ seed: 5, kind: "tulip", color: "yellow" }), grass = tuft({ seed: 3 }), plant = (part, x, z, size) => here.floor.join(part, [x, 0, z], [0, rnd() * 360, 0], size);
  for (let i = 0; i < 16; i++) plant(i % 2 ? daisy : bell, 3 + i * 0.55 + rnd() * 0.2, -8.6 - (i % 3) * 0.25, 0.85);
  for (let i = 0; i < 10; i++) plant(i % 2 ? daisy : bell, (i < 5 ? -9.4 : 8.8) - rnd(), -1.5 + (i % 5) * 1.25, 0.8);
  for (let i = 0; i < 24; i++) { const x = ((i * 7.31) % 26) - 13, z = -12 + ((i * 3.77) % 18); plant(grass, x > -9 && x < 8.6 && z > -4.4 && z < 5.2 ? x + (x < 0 ? -10 : 10) : x, z, 0.8 + (i % 3) * 0.2); }

  // Behind: hills, two houses and the windmill on its rise.
  for (const [x, z, r, high, woods, seed] of [[-19, -27, 8, 3.4, 5, 1], [2, -31, 9, 3, 6, 3], [21, -28, 8, 3.6, 5, 2]]) far.add(hill({ seed, r, high, woods, far: true }), [x, z]);
  for (const [x, z, seed, turn] of [[-10, -19, 0, 0.35], [2.5, -20, 2, -0.1], [-6, -21, 1, 0.1]]) far.add(house({ seed, far: true }), [x, z], { turn, size: 0.95 });
  far.add(windmill({ far: true }).still, MILL.at, { size: MILL.size });
  here.floor.join(far.things); // Beyond where shadows are worked out: it lies with the ground.
  const out = here.shapes();
  out.sails = built(windmill({ far: true }).sails); out.cloud = built(cloud({ seed: 2 }));
  return out;
}

// ---------- what he handles ----------
const R = 0.4; // Half as high as what rolls, about.
/** How far each thing's middle is from what it stands on. */
export const HALF = { ball: R, steel: R, rubber: R, beach: 0.46, snow: 0.42, pumpkin: 0.4, wheel: 0.45, brick: 0.22, duck: 0.36, truck: 0.34, robot: 0.42, egg: 0.42, barrel: 0.45 };
/** Where the tower of blocks stands, and how big a block is. */
export const TOWER = 5.6, BLOCK = 0.72;
/** The row of numbers: where it begins, how long it is altogether. */
export const ROW = { from: 0.7, long: 10 };
function things() {
  const out = {}, orb = (paint, r = R) => new Part("Ball").add(ball(r), paint);
  out.ball = orb(like(C.wood, "#d08c46")).add(ring(R + 0.006, R - 0.04, 0.09, 0.02), C.darkwood).add(ring(0.2, 0.13, 0.03, 0.01), C.darkwood, [0, 0, R - 0.02], [90, 0, 0]);
  out.steel = orb(like(like(C.steel, "#dbe2ee"), { r: 0.16 })).add(ball(0.09), C.white, [0.13, 0.19, 0.32]);
  out.rubber = orb(like(C.red, { r: 0.5 })).add(ring(R + 0.01, R - 0.05, 0.14, 0.02), C.cream);
  out.beach = new Part("Ball").add(ball(0.05), C.white, [0, 0, 0.46]);
  { const colours = [C.red, C.white, C.yellow, C.blue, C.white, C.teal], n = colours.length;
    colours.forEach((paint, i) => out.beach.add(sheet(5, 14, (u, v) => { const a = ((i + u) / n) * TAU, b = -PI / 2 + v * PI; return [cos(b) * cos(a) * 0.46, cos(b) * sin(a) * 0.46, -sin(b) * 0.46]; }), paint)); }
  out.snow = new Part("Snow").add(ball(R), C.snow);
  for (let i = 0; i < 12; i++) { const y = 1 - (2 * i + 1) / 12, k = Math.sqrt(1 - y * y), a = i * 2.4; out.snow.add(ball(0.13 + (i % 3) * 0.02), C.snow, [cos(a) * k * 0.33, y * 0.33, sin(a) * k * 0.33]); }
  out.pumpkin = new Part("Pumpkin");
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; out.pumpkin.add(ball(0.27), i % 2 ? C.orange : like(C.orange, "#ff8420"), [cos(a) * 0.17, 0, sin(a) * 0.17], [0, 0, 0], [1, 1.38, 1]); }
  out.pumpkin.add(tube([[0, 0.33, 0], [0.03, 0.47, 0], [0.12, 0.53, 0]], 0.065, 0.04, { sides: 8 }), C.leaf3).add(ball(0.12), C.leaf2, [-0.11, 0.38, 0.05], [0, 0, 25], [1.3, 0.3, 0.8]);
  out.wheel = new Part("Wheel").add(ring(0.45, 0.28, 0.3, 0.1), C.rubber, [0, 0, 0], [90, 0, 0]).add(ring(0.29, 0.21, 0.26, 0.04), C.brushed, [0, 0, 0], [90, 0, 0]).add(can(0.1, 0.34, 0.04), C.red, [0, 0, 0], [90, 0, 0]);
  for (let i = 0; i < 5; i++) out.wheel.add(box(0.08, 0.24, 0.12, 0.03, 1), C.brushed, [sin((i / 5) * TAU) * 0.15, cos((i / 5) * TAU) * 0.15, 0], [0, 0, -(i / 5) * 360]);
  out.brick = new Part("Brick").add(box(0.78, 0.44, 0.56, 0.06), C.brick);
  for (const x of [-0.18, 0.18]) out.brick.add(can(0.11, 0.02, 0.008), like(C.brick, "#8e3522"), [x, 0.22, 0]);
  out.brick.add(box(0.8, 0.05, 0.58, 0.015, 1), like(C.brick, "#de6a4a"), [0, 0.1, 0]);
  out.duck = new Part("Duck").add(ball(0.3), C.yellow, [-0.04, -0.08, 0], [0, 0, 0], [1.25, 0.88, 1]).add(ball(0.21), C.yellow, [0.18, 0.24, 0]).add(ball(0.11), C.yellow, [-0.4, 0.04, 0], [0, 0, 35], [1.4, 0.55, 0.8])
    .add(ball(0.09), C.orange, [0.39, 0.2, 0], [0, 0, 0], [1.5, 0.55, 1.1]);
  for (const s of [-1, 1]) out.duck.add(ball(0.045), C.ink, [0.3, 0.3, s * 0.15]).add(ball(0.16), like(C.yellow, "#ffa91c"), [-0.08, -0.04, s * 0.24], [0, 0, -12], [1.25, 0.7, 0.45]).add(ball(0.09), C.orange, [0.02, -0.34, s * 0.13], [0, 0, 0], [1.6, 0.35, 1]);
  // His monster truck: the body by itself and an axle with its two great wheels, so that they turn; and both together for the shelf.
  const axle = new Part("Truck"), body = new Part("Truck"), whole = new Part("Truck");
  for (const z of [-0.45, 0.45]) {
    axle.add(ring(0.34, 0.17, 0.3, 0.09), C.rubber, [0, 0, z], [90, 0, 0]).add(can(0.19, 0.24, 0.04), C.yellow, [0, 0, z], [90, 0, 0]).add(can(0.07, 0.34, 0.02), C.red, [0, 0, z], [90, 0, 0]);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; axle.add(box(0.1, 0.07, 0.32, 0.025, 1), C.rubber, [cos(a) * 0.335, sin(a) * 0.335, z], [0, 0, (i / 10) * 360 + 90]); }
  }
  axle.add(can(0.05, 0.8, 0.01), C.steel, [0, 0, 0], [90, 0, 0]);
  body.add(box(1.15, 0.24, 0.6, 0.09), C.blue, [0, 0.28, 0]).add(box(0.52, 0.34, 0.58, 0.13), C.blue, [-0.08, 0.54, 0]).add(box(0.36, 0.2, 0.6, 0.05), C.sky, [-0.04, 0.57, 0]).add(box(0.2, 0.12, 0.62, 0.04), C.orange, [0.49, 0.32, 0])
    .add(box(0.5, 0.05, 0.63, 0.02, 1), C.orange, [-0.1, 0.73, 0]).add(box(0.9, 0.09, 0.3, 0.03), C.iron, [0, 0.12, 0]);
  for (const z of [-0.18, 0.18]) body.add(ball(0.065), C.lamp, [0.57, 0.34, z]).add(can(0.045, 0.34, 0.01), C.brushed, [-0.46, 0.6, z]);
  for (const x of [-0.08, 0.1, -0.26]) body.add(ball(0.05), C.amber, [x, 0.79, 0]);
  whole.join(body); for (const x of [-0.45, 0.45]) whole.join(axle, [x, 0, 0]);
  out.truckbody = body; out.truckaxle = axle; out.truck = whole;
  // His robot as it lies on the shelf: the little helper folded into a ball.
  out.robot = new Part("Robot").add(ball(0.42), C.teal).add(ring(0.43, 0.34, 0.16, 0.03), C.cream).add(ball(0.13), C.navy, [0, 0, 0.36], [0, 0, 0], [1.7, 0.8, 0.6]).add(can(0.13, 0.9, 0.03), C.orange, [0, 0, 0], [90, 0, 0]);
  for (const s of [-1, 1]) out.robot.add(ball(0.045), C.glow, [s * 0.09, 0.01, 0.44]);
  // The dinosaur egg lies on its side and rolls; at the crash its two halves come apart.
  const shell = (low) => { const p = new Part("Egg"), s = low ? -1 : 1; p.add(lathe([[0.4, 0], [0.38, s * 0.2], [0.3, s * 0.42], [0.17, s * 0.56], [0, s * 0.62]].sort((a, b) => a[1] - b[1])), C.cream); for (let i = 0; i < 6; i++) { const a = i * 1.9 + (low ? 1 : 0); p.add(ball(0.08), C.leaf2, [cos(a) * 0.35, s * (0.1 + (i % 3) * 0.13), sin(a) * 0.35], [0, 0, 0], [1, 1, 0.8]); } for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; p.add(lathe([[0.09, 0], [0, 0.13]], 3), C.cream, [cos(a) * 0.37, 0, sin(a) * 0.37], [low ? 0 : 180, 0, 0]); } return p; };
  out.eggtop = shell(false); out.eggbottom = shell(true);
  out.egg = new Part("Egg").join(shell(false), [0, 0, 0], [90, 0, 0]).join(shell(true), [0, 0, 0], [90, 0, 0]);
  out.baby = dino(new Part("Dinosaur"), C.green, C.amber).add(ball(0.045), C.ink, [0.53, 0.66, 0.15]).add(ball(0.045), C.ink, [0.53, 0.66, -0.15]);
  out.barrel = new Part("Barrel").add(lathe([[0, -0.5], [0.36, -0.5, 0.04], [0.45, -0.2], [0.45, 0.2], [0.36, 0.5, 0.04], [0, 0.5]]), C.wood, [0, 0, 0], [90, 0, 0]);
  for (const z of [-0.33, 0, 0.33]) out.barrel.add(ring(z ? 0.45 : 0.47, 0.38, 0.08, 0.02), C.iron, [0, 0, z], [90, 0, 0]);
  out.barrel.add(box(0.12, 0.6, 0.03, 0.01, 1), C.red, [0, 0, 0.5]).add(box(0.6, 0.12, 0.03, 0.01, 1), C.red, [0, 0, 0.5]);
  for (const k in out) out[k] = built(out[k]);
  return out;
}

// A small dinosaur, facing +x, standing on y 0: a round body, a neck and a head, a tail, plates on its back.
function dino(p, skin, plates) {
  p.add(ball(0.32), skin, [0, 0.34, 0], [0, 0, 0], [1.35, 1, 1]).add(ball(0.2), C.cream, [0.12, 0.27, 0], [0, 0, 0], [1.25, 0.9, 1.15]);
  p.add(tube([[0.25, 0.42, 0], [0.42, 0.55, 0], [0.45, 0.64, 0]], 0.16, 0.13, { sides: 10 }), skin).add(ball(0.19), skin, [0.47, 0.64, 0]).add(ball(0.13), skin, [0.63, 0.59, 0], [0, 0, 0], [1.25, 0.85, 1.1]);
  p.add(tube([[-0.3, 0.32, 0], [-0.62, 0.22, 0], [-0.88, 0.3, 0]], 0.19, 0.03, { sides: 10 }), skin);
  for (let i = 0; i < 5; i++) p.add(lathe([[0.09, 0], [0.02, 0.15, 0.015], [0, 0.155]], 8), plates, [0.2 - i * 0.18, 0.62 - (i * i) * 0.012, 0], [0, 0, i * 9 - 8]);
  for (const x of [-0.18, 0.2]) for (const z of [-0.2, 0.2]) p.add(can(0.1, 0.2, 0.04), skin, [x, 0.1, z]);
  return p;
}

/** The row of numbers on the ground: n stones from `from` on, their numbers base+1 … base+n, turned so that he reads them from where he stands (yaw, degrees). */
export function stones(base, n, yaw) {
  const all = new Part("Track"), step = ROW.long / n, deep = Math.min(1.5, step * 0.9);
  for (let i = 0; i < n; i++) {
    const x = ROW.from + (i + 0.5) * step, text = String(base + i + 1), flat = new Part().join(word(text, { high: 1.15, paint: C.navy, thick: 0.05 }), [0, 0, 0], [-90, 0, 0]);
    all.add(box(step * 0.93, 0.08, 1.9, 0.035, 1), i % 2 ? C.cream : C.yellow, [x, 0.03, 0]).join(flat, [x, 0.08, 0], [0, yaw, 0], Math.min(1, deep / 1.1));
  }
  return built(all, 0.2);
}

// What he is to reach, the buttons of the crank, the block of the tower and of the steps.
function goals() {
  const out = {};
  out.gongstand = new Part("Gong").add(box(1.5, 0.14, 0.5, 0.05), C.navy, [0, 0.07, 0]).add(box(1.6, 0.16, 0.18, 0.06), C.red, [0, 1.72, 0]);
  for (const x of [-0.66, 0.66]) out.gongstand.add(can(0.08, 1.7, 0.03), C.red, [x, 0.86, 0]).add(ball(0.13), C.gold, [x, 1.86, 0]);
  // Hung from its middle at the top: it swings from there.
  out.gong = new Part("Gong").add(can(0.56, 0.1, 0.04), C.gold, [0, -0.72, 0], [90, 0, 0]).add(ring(0.57, 0.46, 0.16, 0.05), C.brass, [0, -0.72, 0], [90, 0, 0]).add(ball(0.17), C.brass, [0, -0.72, 0.05], [0, 0, 0], [1, 1, 0.5]);
  for (const x of [-0.22, 0.22]) out.gong.add(can(0.015, 0.22, 0.004), C.ink, [x, -0.1, 0]);
  out.sleeper = dino(new Part("Dinosaur"), C.violet, C.yellow);
  out.awake = new Part("Dinosaur"); out.asleep = new Part("Dinosaur");
  for (const z of [-0.15, 0.15]) { out.awake.add(ball(0.075), C.white, [0.57, 0.7, z]).add(ball(0.04), C.ink, [0.63, 0.7, z * 1.08]); out.asleep.add(box(0.11, 0.025, 0.03, 0.008, 1), C.ink, [0.6, 0.69, z * 1.14], [0, 0, -10]); }
  out.netstand = new Part("Net").add(can(0.07, 1.9, 0.02), C.wood, [0, 0.95, -0.35]).add(box(0.55, 0.12, 0.55, 0.04), C.navy, [0, 0.06, -0.35]);
  // The net: a hoop with a bag of cords, hung over the number until the thing is under it.
  out.net = new Part("Net").add(ring(0.66, 0.58, 0.1, 0.03), C.teal).add(box(0.12, 0.06, 0.5, 0.02, 1), C.wood, [0, 0, -0.55]);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; out.net.add(tube([[cos(a) * 0.62, 0, sin(a) * 0.62], [cos(a) * 0.45, 0.4, sin(a) * 0.45], [0, 0.58, 0]], 0.022, 0.022, { sides: 4 }), C.cream); }
  for (const [r, y] of [[0.55, 0.22], [0.36, 0.45]]) out.net.add(ring(r + 0.012, r - 0.012, 0.025, 0.008), C.cream, [0, y, 0]);
  out.there = new Part("Star").add(ring(0.66, 0.5, 0.07, 0.025), C.red).add(plate(star(0.2, 0.1, 0.02), 0.03, 0.008), C.red, [0, 0, -0.92], [-90, 0, 0]);
  out.mark = new Part("Flag").add(can(0.04, 0.8, 0.012), C.navy, [0, 0.4, 0]).add(plate([[0, 0], [0.45, -0.14, 0.03], [0, -0.28]], 0.05, 0.015), C.teal, [0.02, 0.8, 0]).add(can(0.12, 0.05, 0.015), C.navy, [0, 0.03, 0]);
  const button = (name, paint, up) => { const p = new Part(name).add(can(0.6, 0.22, 0.09), C.cream, [0, 0.11, 0]).add(can(0.48, 0.2, 0.08), paint, [0, 0.24, 0]).add(box(0.56, 0.08, 0.16, 0.035), C.white, [0, 0.36, 0]); if (up) p.add(box(0.16, 0.08, 0.56, 0.035), C.white, [0, 0.36, 0]); return p; };
  out.plus = button("Up", C.green, true); out.minus = button("Little", C.orange, false);
  out.block = new Part("Block").add(box(1, 1, 1, 0.11), C.tint);
  for (const k in out) out[k] = built(out[k], k === "block" ? 0.5 : 0.3);
  return out;
}

// The rugs lie on the board, from x 0 at its top to LONG: each looks and is called what it is.
const RUG = WIDE - 0.24;
function rugs() {
  const rnd = chance(19), strip = (paint, y, w = RUG, n = 1) => sheet(n, 1, (u, v) => [u * LONG, y, (0.5 - v) * w]);
  const out = {
    wood: new Part("Track"), ice: new Part("Ice"), grass: new Part("Grass"), felt: new Part("Rug"), sand: new Part("Sand"),
  };
  for (let i = 0; i < 4; i++) out.wood.add(box(LONG, 0.04, RUG / 4 - 0.015, 0.012, 1), i % 2 ? C.plank : like(C.plank, "#cf8f4c"), [LONG / 2, 0, (i - 1.5) * (RUG / 4)]);
  out.ice.add(box(LONG, 0.05, RUG, 0.02, 1), ICE, [LONG / 2, 0, 0]);
  for (let i = 0; i < 9; i++) out.ice.add(box(0.55 + rnd() * 0.3, 0.012, 0.045, 0.004, 1), C.white, [0.4 + i * 0.66, 0.03, (rnd() - 0.5) * 0.7], [0, 28, 0]);
  out.grass.add(strip(C.grass, 0.02, RUG, 4), C.grass);
  for (let i = 0; i < 90; i++) { const x = 0.06 + rnd() * (LONG - 0.12), z = (rnd() - 0.5) * (RUG - 0.08); out.grass.add(can(0.035, 0.13 + rnd() * 0.07, 0.004, 5, 0.004), i % 2 ? C.grass2 : C.leaf2, [x, 0.08, z], [(rnd() - 0.5) * 40, 0, (rnd() - 0.5) * 40]); }
  out.felt.add(box(LONG, 0.045, RUG, 0.018, 1), C.felt, [LONG / 2, 0, 0]);
  for (const z of [-0.36, 0.36]) out.felt.add(box(LONG - 0.1, 0.012, 0.08, 0.004, 1), C.cream, [LONG / 2, 0.028, z]);
  for (let i = 0; i < 11; i++) out.felt.add(ball(0.12), C.yellow, [0.3 + i * 0.56, 0.02, 0], [0, 45, 0], [1, 0.12, 1]);
  out.sand.add(strip(C.sand, 0.025, RUG, 4), C.sand);
  for (let i = 0; i < 16; i++) out.sand.add(can(0.045, RUG - 0.06, 0.02), like(C.sand, "#e9c47e"), [0.2 + i * 0.39, 0.02, 0], [90, (rnd() - 0.5) * 9, 0], [1, 1, 0.45]);
  for (let i = 0; i < 40; i++) out.sand.add(ball(0.028 + rnd() * 0.02), C.wet, [rnd() * LONG, 0.04, (rnd() - 0.5) * (RUG - 0.1)]);
  const paint = { wood: C.wood, ice: ICE, grass: C.grass, felt: C.felt, sand: C.sand };
  const all = {};
  for (const k in out) {
    all["rug_" + k] = built(out[k], 0.15);
    all["roll_" + k] = built(new Part(out[k].name).add(can(0.19, RUG, 0.05), paint[k], [0, 0, 0], [90, 0, 0]).add(ring(0.205, 0.14, 0.09, 0.02), C.cream, [0, 0, 0], [90, 0, 0]));
  }
  return all;
}

// The ramp: its board (x 0 at the top to LONG), one post of its tower (one unit high), the wheel that cranks it and the gate.
function ramp(i) {
  const paint = PAINT[i], board = new Part("Track"), post = new Part("Tower"), wheel = new Part("Wheel"), gate = new Part("Gate");
  board.add(box(LONG, 0.14, WIDE, 0.05), C.wood, [LONG / 2, -0.09, 0]);
  for (const s of [-1, 1]) board.add(box(LONG + 0.04, 0.2, 0.12, 0.05), paint, [LONG / 2, 0, s * (WIDE / 2 - 0.05)]);
  for (const x of [-0.34, 0.34]) post.add(box(0.2, 1, 0.2, 0.05), paint, [x, 0.5, 0]).add(box(0.28, 0.05, 0.28, 0.02, 1), C.navy, [x, 0.03, 0]);
  post.add(box(0.7, 0.04, 0.1, 0.015, 1), C.cream, [0, 0.5, 0]);
  wheel.add(ring(0.42, 0.31, 0.14, 0.05), paint, [0, 0, 0], [90, 0, 0]).add(can(0.11, 0.2, 0.05), C.cream, [0, 0, 0], [90, 0, 0]);
  for (let k = 0; k < 4; k++) wheel.add(box(0.07, 0.7, 0.07, 0.025, 1), C.cream, [0, 0, 0], [0, 0, k * 45]);
  wheel.add(can(0.07, 0.26, 0.03), C.red, [0, 0.36, 0.14], [90, 0, 0]);
  for (const s of [-1, 1]) gate.add(can(0.07, 0.62, 0.03), C.cream, [0, 0.31, s * 0.53]);
  gate.add(can(0.085, 1.14, 0.03), paint, [0, 0.45, 0], [90, 0, 0]);
  return { ["board" + i]: built(board), ["post" + i]: built(post), ["wheel" + i]: built(wheel), ["gate" + i]: built(gate) };
}

// The finish of the race: the arch with the line under it and the soft mats, the three places for his flag; and the axle a crank turns on.
function frame() {
  const arch = new Part("Tower"), line = new Part("Track"), mats = new Part("Rug");
  for (const z of [-2.02, 2.02]) arch.add(box(0.22, 2.3, 0.22, 0.07), C.cream, [FINISH, 1.15, z]).add(ball(0.17), C.red, [FINISH, 2.4, z]).add(box(0.5, 0.1, 0.4, 0.04), C.navy, [FINISH, 0.05, z]);
  arch.add(box(0.2, 0.22, 4.1, 0.07), C.teal, [FINISH, 2.12, 0]);
  for (let i = 0; i < 20; i++) for (let j = 0; j < 2; j++) line.add(box(0.19, 0.016, 0.19, 0.004, 1), (i + j) % 2 ? C.ink : C.white, [FINISH - 0.1 + j * 0.19, 0.012, -1.81 + i * 0.19]);
  for (const z of LANE) mats.add(box(1.05, 0.02, WIDE - 0.1, 0.008, 1), like(C.felt, "#2a9a92"), [FINISH + 0.9, 0.008, z]);
  const pad = (x, z, a, b) => new Part("Flag").add(can(0.58, 0.08, 0.03), C.cream, [x, 0.04, z])
    .add(plate([...Array(17)].map((_, i) => [cos(PI / 2 + (i / 16) * PI) * 0.47, sin(PI / 2 + (i / 16) * PI) * 0.47]), 0.05, 0.012), a, [x, 0.085, z], [-90, 0, 0])
    .add(plate([...Array(17)].map((_, i) => [cos(-PI / 2 + (i / 16) * PI) * 0.47, sin(-PI / 2 + (i / 16) * PI) * 0.47]), 0.05, 0.012), b, [x, 0.085, z], [-90, 0, 0])
    .add(ring(0.17, 0.11, 0.04, 0.012), C.white, [x, 0.12, z]);
  const pads = SLOTS.map(([x, z], i) => pad(x, z, i < 2 ? PAINT[i] : C.blue, i < 2 ? PAINT[i] : C.orange));
  return { arch: built(arch.join(line).join(mats)), pad0: built(pads[0]), pad1: built(pads[1]), pad2: built(pads[2]), axle: built(new Part("Wheel").add(box(0.9, 0.14, 0.14, 0.05, 1), C.cream, [0, 0, 0])) };
}

function pieces() {
  const loop = new Part("Ring"), jump = new Part("Track"), water = new Part("Tub"), funnel = new Part("Cup"), out = {};
  // The loop: two rails in the round, from x 1 on the floor, over, and back to the floor.
  for (const z of [-0.34, 0.34]) loop.add(ring(0.82, 0.7, 0.12, 0.04), C.teal, [1, 0.69, z], [90, 0, 0]);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; if (abs(a - (3 * PI) / 2) > 0.3) loop.add(can(0.035, 0.68, 0.012), C.cream, [1 + cos(a) * 0.76, 0.69 + sin(a) * 0.76, 0], [90, 0, 0]); }
  loop.add(box(1.2, 0.1, 0.9, 0.04), C.navy, [1, -0.02, 0]);
  jump.add(plate([[0, 0], [0.85, 0], [0.85, 0.36, 0.03]], 0.9, 0.04), C.yellow, [0, 0, 0]).add(box(0.1, 0.06, 0.9, 0.02, 1), C.red, [0.82, 0.37, 0], [0, 0, 22]).add(box(0.85, 0.12, 0.95, 0.06), C.mint, [2.05, 0.05, 0]);
  water.add(ring(0.98, 0.84, 0.56, 0.07), C.wood, [1.15, 0.28, 0]).add(ring(1.0, 0.92, 0.07, 0.02), C.iron, [1.15, 0.36, 0]).add(can(0.86, 0.06, 0.02), like(C.water, { g: 0.12 }), [1.15, 0.45, 0])
    .add(plate([[0, 0], [0.35, 0], [0.35, 0.58, 0.02]], 0.7, 0.03), C.plank, [0, 0, 0]);
  funnel.add(lathe([[0.2, 0.22], [0.3, 0.3], [0.98, 0.98, 0.05], [1.05, 1.04, 0.03], [0.96, 1.08, 0.03], [0.24, 0.38], [0.14, 0.22]]), C.violet, [1.15, 0, 0]);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; funnel.add(tube([[1.15 + cos(a) * 0.75, 0, sin(a) * 0.75], [1.15 + cos(a) * 0.55, 0.62, sin(a) * 0.55]], 0.06, 0.06, { sides: 8 }), C.cream); }
  // The bend goes away from the other lane: s is the side it turns to.
  for (const [i, s] of [-1, 1].entries()) {
    const bend = new Part("Track"), way = (r) => [...Array(13)].map((_, k) => { const a = (k / 12) * (PI / 2); return [sin(a) * r, 0.1, s * (1.45 - cos(a) * r)]; });
    for (const r of [1.02, 1.88]) bend.add(tube(way(r), 0.1, 0.1, { sides: 10 }), i ? C.orange : C.blue);
    bend.add(sheet(2, 12, (u, v) => { const a = v * (PI / 2), r = s > 0 ? 1.88 - u * 0.86 : 1.02 + u * 0.86; return [sin(a) * r, 0.02, s * (1.45 - cos(a) * r)]; }), C.plank);
    bend.add(box(0.95, 0.4, 0.2, 0.08), C.cream, [1.45, 0.2, s * 1.62]);
    out["bend" + i] = built(bend);
  }
  Object.assign(out, { loop: built(loop), jump: built(jump), water: built(water), funnel: built(funnel) });
  return out;
}

// The bell, the dominoes, his flag, the lever, the low tray the things lie in, the dots of the traces and the winner's medal.
function small() {
  const bell = new Part("Bell").add(lathe([[0.34, -0.5], [0.36, -0.44, 0.03], [0.26, -0.36], [0.2, -0.14], [0.13, -0.05, 0.05], [0, -0.03]]), C.gold).add(ring(0.355, 0.27, 0.07, 0.025), C.brass, [0, -0.47, 0]).add(ball(0.09), C.iron, [0, -0.52, 0]).add(can(0.04, 0.16, 0.012), C.iron, [0, 0.04, 0]);
  const domino = new Part().add(box(0.14, 0.66, 0.46, 0.04), C.tint, [0, 0.33, 0]).add(can(0.06, 0.012, 0.004), C.ink, [-0.071, 0.47, 0], [0, 0, 90]).add(can(0.06, 0.012, 0.004), C.ink, [-0.071, 0.19, 0], [0, 0, 90]);
  const flag = new Part("Flag").add(can(0.2, 0.08, 0.03), C.navy, [0, 0.04, 0]).add(can(0.045, 1.5, 0.015), C.cream, [0, 0.79, 0]).add(ball(0.09), C.gold, [0, 1.58, 0])
    .add(plate([[0, 0, 0.02], [0.82, -0.24, 0.05], [0, -0.52, 0.02]], 0.05, 0.015), C.red, [0.04, 1.5, 0]).add(plate(star(0.11, 0.055, 0.012), 0.02, 0.005), C.yellow, [0.27, 1.25, 0.04]);
  const lever = new Part("Gate").add(box(0.9, 0.34, 0.66, 0.1), C.navy, [0, 0.17, 0]).add(box(0.2, 0.04, 0.44, 0.015, 1), C.ink, [0, 0.34, 0]).add(can(0.07, 0.04, 0.012), C.yellow, [-0.3, 0.35, 0.2]).add(can(0.07, 0.04, 0.012), C.yellow, [0.3, 0.35, 0.2]);
  const arm = new Part("Gate").add(can(0.075, 1.05, 0.025), C.brushed, [0, 0.52, 0]).add(ball(0.24), C.red, [0, 1.14, 0]);
  const tray = new Part("Table").add(box(1, 0.14, 0.88, 0.05), C.wood, [0, 0.07, 0]).add(box(1, 0.1, 0.1, 0.04), C.navy, [0, 0.16, 0.4]).add(box(1, 0.1, 0.1, 0.04), C.navy, [0, 0.16, -0.4]);
  const medal = new Part("Star").add(can(0.4, 0.1, 0.035), C.gold, [0, 0, 0], [90, 0, 0]).add(plate(star(0.28, 0.14, 0.035), 0.08, 0.02), C.white, [0, 0, 0.05]);
  for (const s of [-1, 1]) medal.add(plate([[-0.1, 0], [0.1, 0], [0.14, -0.55, 0.02], [0, -0.45], [-0.14, -0.55, 0.02]], 0.05, 0.012), C.red, [s * 0.14, -0.28, -0.05], [0, 0, s * 18]);
  return { box: built(crate({ size: 0.85, seed: 6 })), bell: built(bell), domino: built(domino, 0.15), flag: built(flag), lever: built(lever), arm: built(arm), tray: built(tray, 0.1), medal: built(medal), dot: built(new Part().add(ball(0.075), C.tint), 0) };
}

// What the stars leave: twelve things, each where it stays for good (lab.js puts them up).
function gifts() {
  const p = {}, part = (id, name) => (p[id] = new Part(name));
  part("flag", "Flag").add(can(0.05, 1.5, 0.015), C.cream, [0, 0.75, 0]).add(plate([[0, 0], [0.95, -0.28, 0.06], [0, -0.56]], 0.05, 0.015), C.teal, [0.05, 1.46, 0]);
  part("balloon", "Balloon").add(ball(0.55), C.red, [0, 2.2, 0], [0, 0, 0], [1, 1.2, 1]).add(can(0.12, 0.12, 0.02,undefined, 0.04), C.red, [0, 1.52, 0]).add(tube([[0, 1.5, 0], [0.12, 1, 0], [-0.08, 0.5, 0], [0, 0, 0]], 0.015, 0.015, { sides: 4 }), C.navy);
  part("kite", "Kite").add(ball(0.6, 4), C.yellow, [0, 0, 0], [0, 0, 0], [1, 1.35, 0.12]).add(box(0.05, 1.55, 0.03, 0.01, 1), C.red, [0, 0, 0.09]).add(box(1.15, 0.05, 0.03, 0.01, 1), C.red, [0, 0, 0.09]);
  for (let i = 1; i < 5; i++) p.kite.add(ball(0.12), i % 2 ? C.red : C.teal, [sin(i * 1.4) * 0.22, -0.8 - i * 0.36, 0], [0, 0, 0], [1.5, 0.8, 0.6]);
  part("lamps", "Lamp").add(tube([...Array(13)].map((_, i) => [-4 + (i * 8) / 12, -0.35 * sin((i / 12) * PI), 0]), 0.02, 0.02, { sides: 4 }), C.navy);
  for (let i = 1; i < 12; i++) p.lamps.add(ball(0.13), like([C.red, C.yellow, C.mint, C.orange][i % 4], { g: 0.7 }), [-4 + (i * 8) / 12, -0.35 * sin((i / 12) * PI) - 0.13, 0]);
  part("duck", "Duck").add(can(0.95, 0.06, 0.025), C.shallow, [0, 0.03, 0]).add(ring(1.08, 0.93, 0.13, 0.05), C.stone, [0, 0.05, 0]).add(ball(0.27), C.yellow, [0, 0.22, 0], [0, 0, 0], [1.3, 0.85, 1]).add(ball(0.18), C.yellow, [0.22, 0.5, 0]).add(ball(0.09), C.orange, [0.4, 0.46, 0], [0, 0, 0], [1.4, 0.5, 1]).add(ball(0.035, 6), C.ink, [0.33, 0.55, 0.13]);
  part("tulips", "Tulips").add(box(2.4, 0.22, 0.8, 0.08), C.wood, [0, 0.11, 0]);
  { const t = flower({ seed: 2, kind: "tulip", color: "red" }), y = flower({ seed: 4, kind: "tulip", color: "yellow" }); for (let i = 0; i < 6; i++) p.tulips.join(i % 2 ? t : y, [-0.95 + i * 0.38, 0.2, (i % 2) * 0.16 - 0.08], [0, i * 70, 0], 1.25); }
  part("rainbow", "Rainbow");
  [C.red, C.orange, C.yellow, C.green, C.blue, C.violet].forEach((paint, i) => p.rainbow.add(tube([...Array(25)].map((_, k) => { const a = (k / 24) * PI, r = 9 - i * 0.55; return [-cos(a) * r, sin(a) * r, 0]; }), 0.29, 0.29, { sides: 6, smooth: 1 }), like(paint, { g: 0.12 })));
  part("bird", "Bird").add(can(0.07, 1.5, 0.02), C.post, [0, 0.75, 0]).add(box(0.7, 0.62, 0.55, 0.08), C.mint, [0, 1.72, 0]).add(box(0.6, 0.08, 0.7, 0.03), C.red, [-0.22, 2.14, 0], [0, 0, 38]).add(box(0.6, 0.08, 0.7, 0.03), C.red, [0.22, 2.14, 0], [0, 0, -38]).add(can(0.15, 0.04, 0.012), C.ink, [0, 1.76, 0.28], [90, 0, 0])
    .add(ball(0.17), C.blue, [0, 2.5, 0], [0, 0, 0], [1.3, 0.95, 1]).add(ball(0.11), C.blue, [0.18, 2.66, 0]).add(ball(0.05), C.orange, [0.3, 2.65, 0], [0, 0, 0], [1.6, 0.7, 0.7]).add(ball(0.022, 6), C.ink, [0.22, 2.7, 0.09]);
  part("rocket", "Rocket").add(lathe([[0.24, 0.3], [0.38, 0.75], [0.34, 1.35], [0.16, 1.75], [0, 1.9]]), C.cream).add(can(0.245, 0.14, 0.04), C.red, [0, 0.28, 0]).add(ring(0.17, 0.11, 0.08, 0.025), C.navy, [0, 1.05, 0.36], [90, 0, 0]).add(can(0.11, 0.06, 0.02), C.sky, [0, 1.05, 0.36], [90, 0, 0]);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * 360 + 30; p.rocket.add(plate([[0.18, 0.75], [0.62, 0.05, 0.05], [0.62, 0.0], [0.2, 0.22]], 0.08, 0.025), C.red, [0, 0, 0], [0, a, 0]); }
  part("butterfly", "Flower").add(can(0.05, 0.9, 0.015), C.leaf3, [0, 0.45, 0]).add(ball(0.19), C.yellow, [0, 0.95, 0], [0, 0, 0], [1, 0.7, 1]);
  for (let i = 0; i < 7; i++) p.butterfly.add(ball(0.19), C.pink, [cos((i / 7) * TAU) * 0.3, 0.92, sin((i / 7) * TAU) * 0.3], [0, 0, 0], [1, 0.4, 1]);
  part("windsock", "Windsock").add(can(0.06, 2.4, 0.02), C.brushed, [0, 1.2, 0]);
  for (let i = 0; i < 4; i++) p.windsock.add(can(0.3 - i * 0.045, 0.3, 0.02,undefined, 0.255 - i * 0.045), i % 2 ? C.white : C.orange, [0.2 + i * 0.3, 2.3 - i * 0.05, 0], [0, 0, -99]);
  part("star", "Star").add(can(0.04, 0.8, 0.015), C.iron, [0, 0.4, 0]).add(plate(star(0.5, 0.25, 0.06), 0.14, 0.05), C.gold, [0, 1.15, 0]);
  return Object.fromEntries(Object.entries(p).map(([id, part]) => ["gift_" + id, built(part)]));
}

/** Everything he handles, in one go. */
export const kit = () => Object.assign(things(), rugs(), ramp(0), ramp(1), frame(), pieces(), small(), gifts(), goals());
