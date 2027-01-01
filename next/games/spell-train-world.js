/* The train's world. It drives toward -x; the viewer is at +z. Engine, signal and running gear are the kit's (rail.js); the land is built of the kit beside the page. */
import { Group, Matrix4, Mesh, Quaternion, Vector3 } from "../engine/three.js";
import { Many, Wheels } from "../engine/many.js";
import { Part, ball, box, brick, can, lathe, plate, rect, ring, tinted } from "../engine/shape.js";
import { letter, wide } from "../engine/print.js";
import { C, like } from "../engine/colors.js";
import { Scenery, Loop, oval, stand } from "../engine/scenery.js";
import { bush, chance, fence, flower, lantern, log, mushroom, rocks, stone, tree, tuft } from "../engine/nature.js";
import { barrel, boat, crate, house, lighthouse, street, tent, tower, windmill } from "../engine/town.js";
import { hill, mountain } from "../engine/heights.js";
import { LIVING, cloud } from "../engine/life.js";
import { Rig } from "../engine/rig.js";
import { bent, car, engine as kitEngine, signal, track, tunnel, wagon as kitWagon } from "../engine/rail.js";
import { bake, prebake } from "../engine/forge.js";
import { SLOPE } from "../home/slope.js";

export const PITCH = 1.35, TRAY = 0.7, DECK = 0.3, RAIL = 0.16, LOW = 0.47, TILE = 30; // LOW: where a letter's line lies above its foot.
const LETTER = like(C.navy, { r: 0.24 }), LIT = like(C.orange, { r: 0.28, g: 0.08 }), HONEY = like(C.plank, { r: 0.5 }), STAND = C.brown, LEDGE = C.wood;
export const PAINTS = [C.red, C.teal, C.blue, C.green, C.orange];
const K = 1.4, SINK = RAIL - 0.17 * K, GAUGE = 0.31 * K; // The engine's size. The kit's rail top lies at 0.17.
const HERE = import.meta.url, X = [0, 0, 90];
/* Where everything of the station stands. */
export const ROUND = { at: [1, -2], flat: 12, r: 40 };
const SIGNAL = [-4.75, -0.95], POST = 1.15, LAMPS = [[-3.2, -2.5], [9.3, -1.9]], CLOCK = [2.2, 3.05, -10.25], WAY = { at: [-1.5, -19], rx: 5, rz: 3 }, HILL = [-7.2, -19], MILL = [11, -18];

let paint;
const kept = new Map(), shared = (key, make) => kept.get(key) || kept.set(key, make()).get(key);
export const mesh = (part, from, shade = 1) => { const m = new Mesh(part.build(from, shade), paint); m.castShadow = true; m.receiveShadow = true; m.userData.deaf = true; if (from) m.position.set(...from); return m; };
const group = (parent, at) => { const g = new Group(); if (at) g.position.set(...at); parent?.add(g); return g; };
/** A thing is gone for good: its shapes leave the graphics card, only those others share stay. */
export const drop = (root) => { const all = new Set(kept.values()); root.traverse((m) => { if (m.geometry && !all.has(m.geometry)) m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); }); };
const copy = (key, make, name) => { const g = shared(key, make), m = new Mesh(g, paint); m.castShadow = m.receiveShadow = true; if (name) m.userData.name = name; return m; };
const dull = (o, cast = false) => (o.traverse((m) => (m.castShadow = cast)), o);

/* Shapes of a whole place, made beside the page and set into `into` when they are there. */
const waiting = new Set();
function later(key, name, args, fill) {
  const p = shared("baked " + key, () => bake(HERE, name, ...args)).then(fill);
  waiting.add(p); p.finally(() => waiting.delete(p));
  return p;
}
export const ready = () => Promise.all([...waiting]);
const set = (shapes, into, cast = false) => dull(stand({ paint: { solid: paint } }, shapes, into), cast);
const solid = (geometry, into, cast = false) => { const m = new Mesh(geometry, paint); m.castShadow = cast; m.receiveShadow = true; into.add(m); return m; };

/* ---------- the engine and the wagons ---------- */
export const NOSE = 1.14 * K, CRANK = 0.13 * K, ROD = 0.6 * K;
const loco = () => shared("kit engine", () => kitEngine({ color: "red" }));
const turned = (part) => new Part("Train").join(part, [0, SINK, 0], [0, 180, 0], K); // To head toward -x.
/* A flanged wheel of radius 1, both faces alike. The kit's own have eight to ten corners, which he sees close up. */
const wheel = (face) => shared("wheel part " + face.c, () => {
  const p = new Part("Train"), Z = [90, 0, 0];
  p.add(lathe([[0.76, -0.19], [1, -0.12, 0.05], [1, 0.12, 0.05], [0.76, 0.19]], 28), C.steel, [0, 0, 0], Z, 1, true);
  p.add(lathe([[0, -0.28], [0.25, -0.09], [0.8, -0.07], [0.8, 0.07], [0.25, 0.09], [0, 0.28]], 28), face, [0, 0, 0], Z, 1, true);
  for (const a of [0, 60, 120]) p.add(brick(1.56, 0.13, 0.22), C.cream, [0, 0, 0], [0, 0, a], 1, true);
  return p;
});
/* The kit's boiler bands, dome and funnel have ten to sixteen corners, and the bands cut the boiler in a zigzag: round ones lie just over them. */
function dressed(body) {
  const p = new Part("Train").join(body);
  for (const x of [-0.12, 0.28]) p.add(lathe([[0.31, -0.045], [0.372, -0.042, 0.012], [0.372, 0.042, 0.012], [0.31, 0.045]]), C.brass, [x, 1.16, 0], X);
  p.add(lathe([[0.177, 0], [0.163, 0.115], [0.106, 0.188], [0, 0.229]]), C.brass, [0.2, 1.47, 0]);
  p.add(lathe([[0.147, 0], [0.092, 0.09], [0.092, 0.22], [0.157, 0.36], [0.157, 0.405], [0.1, 0.405]]), C.navy, [0.7, 1.49, 0]);
  p.add(lathe([[0.172, -0.035], [0.178, 0.02], [0.125, 0.052], [0.084, 0.016], [0, 0.016]]), C.brass, [0.7, 1.89, 0]);
  return p;
}
export function engine() {
  const root = group(), body = group(root), k = loco();
  body.add(copy("engine", () => turned(dressed(k.body)).build()));
  const list = shared("engine wheels", () => k.wheels.map(([x, y, z, r]) => [-x * K, y * K + SINK, -z * K, r * K]));
  const wheels = new Wheels(shared("wheel", () => wheel(C.red).build([0, 0, 0], 0)), paint, list);
  wheels.frustumCulled = false; wheels.userData.name = "Train";
  const rod = copy("rod", () => turned(k.rod).build([0, 0, 0], 0), "Train");
  root.add(wheels, rod);
  const roll = (far) => { wheels.roll(-far); const a = far / list[0][3]; rod.position.set(Math.cos(a) * CRANK, Math.sin(a) * CRANK, 0); };
  roll(0);
  // Where its steam comes out.
  return { root, body, roll, funnel: [-k.funnel[0] * K, k.funnel[1] * K + SINK, 0] };
}

function carriage(colour, coach) {
  const p = new Part("Train"), own = PAINTS[colour];
  p.add(brick(1.06, 0.14, 0.52), C.navy, [0, 0.5, 0]).add(box(1.16, 0.11, 1.14, 0.04, 1), own, [0, 0.595, 0]).add(box(1.14, 0.05, 1.1, 0.02, 1), C.darkwood, [0, 0.655, 0]);
  for (let i = 0; i < 4; i++) p.add(brick(0.25, 0.024, 1.04), C.plank, [-0.39 + i * 0.26, 0.69 - 0.012, 0]);
  for (const x of [-0.355, 0.355]) for (const z of [-0.52, 0.52]) p.add(brick(0.24, 0.13, 0.07), C.iron, [x, 0.44, z]).add(ball(0.035), C.brass, [x, 0.46, z * 1.09], [0, 0, 0], 1, true);
  for (const x of [-0.62, 0.62]) for (const z of [-0.33, 0.33]) p.add(can(0.065, 0.08, 0.01), C.steel, [x, 0.55, z], X);
  if (coach) {
    // Low walls: the rider is seen whole.
    for (const x of [-0.53, 0.53]) for (const z of [-0.52, 0.52]) p.add(box(0.09, 0.42, 0.09, 0.03, 1), own, [x, 0.89, z]).add(ball(0.06), C.brass, [x, 1.14, z]);
    for (const z of [-0.52, 0.52]) p.add(box(1.12, 0.08, 0.07, 0.025, 1), C.cream, [0, 1.0, z]);
    for (const x of [-0.53, 0.53]) p.add(box(0.07, 0.08, 1.0, 0.025, 1), C.cream, [x, 1.0, 0]);
    p.add(box(1.06, 0.2, 0.07, 0.025, 1), own, [0, 0.78, -0.53]);
    for (let i = -2; i <= 2; i++) p.add(brick(0.05, 0.28, 0.035), C.cream, [i * 0.19, 0.83, 0.53]);
  } else {
    for (const z of [-0.51, 0.51]) p.add(box(1.14, 0.12, 0.09, 0.03, 1), own, [0, 0.745, z]).add(brick(1.14, 0.035, 0.11), C.cream, [0, 0.815, z]);
    for (const x of [-0.53, 0.53]) p.add(box(0.09, 0.12, 0.94, 0.03, 1), own, [x, 0.745, 0]).add(brick(0.11, 0.035, 0.94), C.cream, [x, 0.815, 0]);
    for (const x of [-0.53, 0.53]) for (const z of [-0.51, 0.51]) p.add(ball(0.05), C.brass, [x, 0.845, z]);
  }
  return p;
}
export function wagon(colour, coach = false) {
  const root = group(), body = group(root);
  body.add(copy((coach ? "coach" : "wagon") + colour, () => carriage(colour, coach).build()));
  return { root, body };
}
/** All wagon wheels and links, one mesh each. A wheel here is an axle with its two wheels, of radius R. */
export function rolling(many) {
  const R = 0.2;
  const axles = (key, sides) => shared(key, () => {
    const p = new Part("Train");
    for (const z of sides) p.join(wheel(C.navy), [0, 0, z * GAUGE], [0, 0, 0], R);
    return p.add(can(0.035, GAUGE * 2, 0), C.iron, [0, 0, 0], [90, 0, 0]).build([0, 0, 0], 0);
  });
  const make = (g, n) => { const m = new Many(g, paint, n); m.castShadow = true; m.frustumCulled = false; m.userData.name = "Train"; return m; };
  const wheels = make(axles("axle", [1, -1]), many * 2), links = make(shared("link", () => new Part().add(box(1, 0.07, 0.09, 0.02, 1), C.iron).build([0, 0, 0], 0)), many);
  const M = new Matrix4(), Q = new Quaternion(), V = new Vector3(), S = new Vector3(), ONE = new Vector3(1, 1, 1), AXIS = new Vector3(0, 0, 1);
  return {
    wheels, links,
    lite(on) { wheels.geometry = axles(on ? "axle near" : "axle", on ? [1] : [1, -1]); }, // Upright the far side is hidden.
    set(i, x, far, front, half = 0) {
      Q.setFromAxisAngle(AXIS, far / R);
      for (const s of [0, 1]) wheels.setMatrixAt(i * 2 + s, M.compose(V.set(x + (s ? 1 : -1) * (0.36 + half), RAIL + R, 0), Q, ONE));
      const back = x - 0.6 - half, long = Math.max(0.05, back - front);
      links.setMatrixAt(i, M.compose(V.set((front + back) / 2, 0.52, 0), Q.identity(), S.set(long, 1, 1)));
      wheels.instanceMatrix.needsUpdate = links.instanceMatrix.needsUpdate = true;
    },
  };
}
/* A rug for the cat that waits in the floor that is left over, upright. */
export const rug = () => {
  const p = new Part(), flat = [-90, 0, 0];
  [[1.6, 1.1, C.teal], [1.36, 0.86, C.cream], [1.12, 0.62, C.red]].forEach(([w, h, paint], i) => p.add(plate(rect(w, h, 0.12), 0.012, 0.005, { back: false }), paint, [0, 0.008 + i * 0.007, 0], flat));
  for (let i = 0; i < 9; i++) for (const x of [-0.85, 0.85]) p.add(brick(0.12, 0.012, 0.035), C.cream, [x, 0.008, -0.44 + i * 0.11], [0, 0, 0], 1, true);
  return mesh(p, undefined, 0);
};
export const glow = () => { const m = copy("glow", () => new Part().add(plate(rect(1.3, 1.24, 0.2), 0.07, 0.025, { holes: [[...rect(0.98, 0.93, 0.08)].reverse()], steps: 4, rim: 1, back: false }), C.amber, [0, 0, 0], [-90, 0, 0]).build([0, 0, 0], 0)); m.castShadow = false; m.visible = false; m.userData.deaf = true; return m; };

/* ---------- letters and the whistle ---------- */
export const PAIRED = 0.82;
export const wideOf = (text) => (text.length > 1 ? wide(text, 1.4) * PAIRED + 0.2 : 0.86);
const shape = (text, lit) => shared(text + lit, () => {
  // Rounder rims fill the corners of h, u, v, w, z.
  const p = new Part(), k = text.length > 1 ? PAIRED : 1, high = 1.4 * k, all = wide(text, high), w = wideOf(text);
  p.add(box(w, 0.13, 0.52, 0.04), STAND, [0, 0.065, 0]).add(box(w - 0.16, 0.36, 0.09, 0.03, 1), HONEY, [0, 0.3, -0.14]).add(box(w - 0.16, 0.05, 0.08, 0.018, 1), LEDGE, [0, LOW - 0.03, -0.085]);
  for (const x of [-w / 2 + 0.09, w / 2 - 0.09]) p.add(ball(0.028), C.brass, [x, 0.068, 0.262]);
  let x = -all / 2;
  for (const ch of text) { const one = wide(ch, high); p.join(letter(ch, { high, paint: lit ? LIT : LETTER, thick: 0.16, round: 0.01 * k }), [x + one / 2, LOW + high * 0.25, 0.04]); x += one; }
  return p.build([0, 0, 0], 0.7);
});
/* A letter never says anything but its sound, which the game says. */
export function block(text) {
  const root = new Mesh(shape(text, false), paint);
  root.castShadow = root.receiveShadow = true; root.userData.deaf = true;
  return { root, light: (on) => (root.geometry = shape(text, on)) };
}
/* The whistle: a big red wooden handle on a rope that goes up out of the picture, a ring of light round it. 1.28 wide. */
export function cord() {
  const root = group(), p = new Part(), red = like(C.red, { r: 0.26, g: 0.1 });
  p.add(can(0.025, 30, 0), C.cream, [0, 15.2, 0]).add(can(0.075, 0.11, 0.025), C.brass, [0, 0.19, 0]).add(can(0.14, 0.9, 0.05), red, [0, 0, 0], X);
  for (const x of [-0.45, 0.45]) p.add(ball(0.19), red, [x, 0, 0]);
  for (const x of [-0.22, 0.22]) p.add(ring(0.165, 0.125, 0.07, 0.02), C.brass, [x, 0, 0], X);
  root.add(mesh(p));
  const halo = mesh(new Part().add(ring(0.72, 0.65, 0.04, 0.015), like(C.gold, { g: 0.9 }), [0, 0, -0.2], [90, 0, 0]), undefined, 0);
  root.add(halo);
  dull(root); root.traverse((m) => (m.receiveShadow = false));
  return { root, halo, wide: 1.28 };
}

/* ---------- the four countries ---------- */
const sky = (name, colours, night = false) => ({ name, night, sky: colours });
export const COUNTRIES = [
  { name: "meadow", sky: "#bfe2ee", sun: ["#ffe2b4", 2.8], from: [-0.45, 0.85, 0.65], day: sky("noon", ["#2f95e6", "#7cc8f7", "#cdecfb", "#fdf3d8"]) },
  { name: "snow", sky: "#c4d9ee", sun: ["#f2f4ff", 2.3], from: [0.5, 0.8, 0.6], day: sky("morning", ["#5b8fd0", "#97bfe8", "#d3e4f5", "#f4f1ee"]) },
  { name: "sea", sky: "#a9def2", sun: ["#fff0c8", 2.8], from: [-0.3, 0.9, 0.5], day: sky("noon", ["#1f8fe0", "#62c8f0", "#bfeef2", "#fff1d2"]) },
  { name: "night", sky: "#27386b", sun: ["#b9c8ff", 1.75], from: [-0.4, 0.8, 0.7], day: sky("evening", ["#070d30", "#15276b", "#33509f", "#6f7fc4"], true) },
];
const LAND = {
  meadow: { ground: C.grass, verge: C.grass2, roof: "red", tufts: C.leaf },
  snow: { ground: C.snow, verge: C.snow, roof: "slate", snow: true },
  sea: { ground: C.sand, verge: C.sand, roof: "navy" },
  night: { ground: C.leaf3, verge: C.moss, roof: "navy", lit: true },
};
const pond = (x, z, cx, cz, rx, rz, deep = 0.45) => { const q = Math.hypot((x - cx) / rx, (z - cz) / rz); return q < 1 ? -deep : q < 1.35 ? (-deep * (1.35 - q)) / 0.35 : 0; };

const sunk = (x, z) => Math.max(0, Math.hypot(x - ROUND.at[0], z - ROUND.at[1]) - ROUND.flat) ** 2 / (2 * ROUND.r);

/* Planks that meet: a row is as deep as the rows are apart, a board ends where the next begins. */
function planks(p, from, to, x0 = -10, x1 = 14, z0 = 1.3, y = DECK, nails = 14) {
  const woods = [0.95, 0.86, 1.03], nail = can(0.022, 0.008, 0);
  for (let i = from; i < to; i++) for (let x = x0, k = i, long = 1.4 + ((i * 1.7) % 3); x < x1 - 0.01; x += long, long = Math.min(2.4 + ((k * 1.3) % 2), x1 - x), k++) {
    long = Math.min(long, x1 - x);
    p.add(tinted(brick(long, 0.12, 0.56), () => woods[k % 3]), C.plank, [x + long / 2, y - 0.06, z0 + i * 0.56]);
    if (i < nails) for (const e of [0.09, long - 0.09]) p.add(nail, C.brown, [x + e, y + 0.001, z0 + i * 0.56], [0, 0, 0], 1, true);
  }
  return p;
}
export function stationNear() {
  const deck = planks(new Part(), 0, 5), ahead = planks(new Part(), 5, 18), more = planks(new Part(), 18, 44), bags = new Part();
  deck.add(box(24, 0.34, 0.24, 0.05, 1), C.stone, [2, DECK - 0.17, 0.9]).add(brick(24, 0.014, 0.09), C.yellow, [2, DECK + 0.006, 0.93]);
  for (const x of [-10, 14]) ahead.add(box(0.24, 0.34, 10.1, 0.05, 1), C.stone, [x, DECK - 0.17, 6.05]);
  // Trunks, a crate, a barrel.
  const trunk = (x, y, z, w, h, colour, turn) => bags.thing({ name: "Bag" }, () => { const a = (turn * Math.PI) / 180; bags.add(box(w, h, 0.44, 0.08, 2), colour, [x, y + h / 2, z], [0, turn, 0]); for (const d of [-w / 4, w / 4]) bags.add(brick(0.08, h + 0.02, 0.46), C.darkwood, [x + d * Math.cos(a), y + h / 2, z - d * Math.sin(a)], [0, turn, 0]); bags.add(ring(0.11, 0.075, 0.05, 0, undefined, 0.5, 0.25), C.brass, [x, y + h, z], [90, turn, 0]); });
  trunk(6.3, DECK, 1.7, 0.95, 0.55, C.teal, -12); trunk(6.25, DECK + 0.55, 1.7, 0.7, 0.4, C.orange, 8);
  bags.join(crate({ size: 0.6 }), [7.3, DECK, 1.85], [0, -24, 0]).join(barrel({ size: 0.62 }), [5.45, DECK, 1.55]);
  // The signal's post and the lamps.
  const post = new Part(), sig = signal(), arm = new Part("Lamp").join(sig.arm);
  post.join(sig.still, [SIGNAL[0], 0, SIGNAL[1]], [0, 0, 0], POST);
  for (const [x, z] of LAMPS) post.join(street({ lit: true }), [x, 0, z]);
  return { deck: deck.build([0, 0, 0], 0), ahead: ahead.build([0, 0, 0], 0), more: more.build([0, 0, 0], 0), bags: bags.build([0, 0, 0], 0.6), post: post.build([0, 0, 0], 0.5), arm: arm.build([0, 0, 0], 0.3) };
}

/* Behind the line: the station house with its roof on posts, a lake with a railway bridge, a hill with a tunnel, a village on the next one, firs. */
export function stationFar(name) {
  const L = LAND[name], sea = name === "sea", snow = !!L.snow, R = chance(7);
  const land = new Scenery(null, { flat: ROUND.flat, middle: ROUND.at, round: ROUND.r, hills: (x, z) => pond(x, z, -1.5, -16.2, 2.1, 1.5) + (sea && z < -24 ? -0.4 : 0) });
  land.ground({ x: [-15, 15], z: [-31, -8], cell: 0.75, paint: L.ground });
  land.water(oval(-1.5, -16.2, 2.5, 1.85, 24));
  if (sea) land.water([[-15, -31], [-15, -24.2], [-5, -23.6], [5, -24.4], [15, -23.8], [15, -31]]);
  // The station: a far platform, the house, a roof on posts, the clock, a bench, crates.
  const hall = new Part("Station"), top = planks(new Part(), 0, 6, -1.4, 6.4, -13, 0.3, 0);
  land.add(top, [0, 0], { lean: 0 });
  hall.add(box(7.8, 0.3, 0.2, 0.05, 1), C.stone, [2.5, 0.15, -9.82]).add(brick(7.8, 0.02, 0.08), C.yellow, [2.5, 0.31, -9.95]);
  for (const x of [-0.3, 1.45, 2.95, 4.7]) hall.add(can(0.07, 2.2, 0), C.teal, [x, 1.4, -10.4]).add(box(0.24, 0.14, 0.24, 0.04, 1), C.cream, [x, 0.37, -10.4]).add(brick(0.07, 0.5, 0.07), C.teal, [x + 0.16, 2.3, -10.4], [0, 0, -42]).add(brick(0.07, 0.5, 0.07), C.teal, [x - 0.16, 2.3, -10.4], [0, 0, 42]);
  hall.add(box(5.9, 0.12, 1.9, 0.04, 1), snow ? C.snow : C.brick, [2.2, 2.66, -11.0], [9, 0, 0]);
  for (let i = 0; i < 17; i++) hall.add(box(0.345, 0.2, 0.07, 0.03, 1), i % 2 ? C.cream : C.red, [-0.56 + i * 0.345, 2.42, -10.08]);
  land.add(hall, [0, 0], { lean: 0 });
  land.add(house({ wall: "cream", roof: L.roof, floors: 1, wide: 3.2, seed: 1, lit: !!L.lit }), [2.2, -13.6], { size: 1.35, lean: 0 });
  const clock = new Part("Clock");
  clock.add(can(0.5, 0.12, 0.04), C.navy, [0, 0, 0], [90, 0, 0]).add(can(0.4, 0.04, 0.01), C.white, [0, 0, 0.07], [90, 0, 0]).add(brick(0.05, 0.27, 0.02), C.ink, [0, 0.11, 0.1]).add(brick(0.21, 0.055, 0.02), C.ink, [0.08, 0, 0.1]).add(ball(0.04), C.brass, [0, 0, 0.11]);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; clock.add(brick(0.025, 0.07, 0.015), C.ink, [Math.sin(a) * 0.31, Math.cos(a) * 0.31, 0.095], [0, 0, -i * 30], 1, true); }
  land.add(clock, [CLOCK[0], CLOCK[2]], { y: CLOCK[1], lean: 0 });
  land.add(street({ kind: "bench" }), [3.9, -11.2], { y: 0.3, lean: 0 });
  land.add(crate({ size: 0.65, seed: 1 }), [0.55, -11.3], { y: 0.3, lean: 0, turn: 0.3 }).add(barrel({ size: 0.7, color: "teal" }), [1.1, -11.4], { y: 0.3, lean: 0 });
  // The far line through its hill, over the lake on a bridge.
  const way = oval(...WAY.at, WAY.rx, WAY.rz, 24);
  land.add(bent([...way, way[0]].map(([x, z]) => [x, -0.02, z]), { wide: 0.36 }), [0, 0], { lean: 0 });
  const bridge = new Part("Bridge");
  bridge.add(box(5.2, 0.14, 0.78, 0.04, 1), C.iron, [0, -0.09, 0]);
  for (const z of [-0.42, 0.42]) { bridge.add(box(5.2, 0.09, 0.08, 0.025, 1), C.red, [0, 0.34, z]); for (let i = 0; i <= 8; i++) bridge.add(brick(0.07, 0.36, 0.06), C.red, [-2.5 + i * 0.625, 0.15, z]); for (let i = 0; i < 8; i++) bridge.add(brick(0.05, 0.66, 0.04), C.red, [-2.19 + i * 0.625, 0.16, z], [0, 0, i % 2 ? 60 : -60]); }
  for (const x of [-2.6, 0, 2.6]) bridge.add(box(0.36, 0.62, 0.95, 0.06, 1), C.stone, [x, -0.42, 0]);
  land.add(bridge, [-1.5, WAY.at[1] + WAY.rz], { y: 0.45, lean: 0 }); // The lake is 0.45 deep: without this the bridge stands in it up to its rails.
  land.add(hill({ seed: 3, r: 3.3, high: 3, woods: 4, far: true, winter: snow }), HILL, { lean: 0 });
  const loop = new Loop(way), out = (x, z) => Math.hypot(x - HILL[0], z - HILL[1]) - 2.75;
  for (let d = 0; d < loop.long - 0.05; d += 0.05) {
    const a = loop.at(d), b = loop.at(d + 0.05);
    if (out(a[0], a[1]) * out(b[0], b[1]) < 0) land.add(tunnel({ r: 0.72, deep: 0.55 }), [a[0], a[1]], { turn: a[2] + (out(b[0], b[1]) > 0 ? 0 : Math.PI), lean: 0 });
  }
  // The village on the next hill.
  const green = hill({ seed: 5, r: 3.8, high: 1.7, woods: 2, far: true, winter: snow }), rise = (x, z) => 1.7 * Math.max(0, 1 - ((x - 7.2) ** 2 + (z + 21.5) ** 2) / 14.4) ** 1.7;
  land.add(green, [7.2, -21.5], { lean: 0 });
  land.add(sea ? lighthouse({ far: true }) : tower({ seed: 0, far: true }), [7.3, -21.9], { y: rise(7.3, -21.9) - 0.1, size: sea ? 0.85 : 0.95, lean: 0 });
  for (const [x, z, seed, turn] of [[5.7, -20.7, 2, 0.35], [8.9, -20.9, 3, -0.3]]) land.add(house({ seed, far: true, floors: 1, wide: 2.2, lit: !!L.lit, ...(snow ? { roof: "slate" } : {}) }), [x, z], { y: rise(x, z) - 0.1, size: 0.6, turn, lean: 0 });
  const mill = windmill({ far: true });
  land.add(mill.still, MILL, { size: 0.85, lean: 0 });
  if (sea) { land.add(boat({ color: "red" }), [-8, -26], { y: -0.12, lean: 0, size: 1.3 }); land.add(boat({ color: "teal" }), [3.5, -27], { y: -0.12, lean: 0 }); }
  // Firs behind everything, a few broad trees at the sides.
  land.many(tree({ kind: "fir", far: true, snow }), 14, (i) => [-15 + ((i * 11.3) % 30), sea ? -23.4 - ((i * 0.618) % 1) * 0.5 : -24.5 - ((i * 0.618) % 1) * 5.5, 0.8 + ((i * 0.37) % 1) * 0.6, i * 2], { extra: false });
  for (const [x, z, kind, size] of [[-10.5, -11.5, "round", 1], [-12.5, -15, "fir", 1.2], [10.2, -12.5, "apple", 0.95], [13, -15, "round", 1.1], [-4.6, -13, "birch", 0.9], [8.4, -15.2, "fir", 0.9], [-9.5, -24, "round", 1.3], [12.5, -23, "fir", 1.4]]) land.add(tree({ kind: sea && kind !== "fir" ? "palm" : kind, far: true, snow, size, seed: x | 0 }), [x, z]);
  land.add(fence({ long: 1.7 }), [-3.9, -10.2]);
  if (!snow) land.many(flower({ kind: "daisy", color: L.lit ? C.white.c : undefined }), 6, (i) => { const x = i % 2 ? -13 + R() * 9 : 7 + R() * 7; return [x, -8.6 - R() * 5, 0.8]; });
  return { ...land.shapes({ from: 15 }), sails: mill.sails.build([0, 0, 0], 0.4), hub: mill.at, ...movers() };
}
/* What moves far away: a little train and two clouds. */
function movers() {
  const out = {}, small = (name, k) => { const p = new Part("Train").join(k.body); for (const [x, y, z, r] of k.wheels) p.join(k.wheel, [x, y, z], [0, 0, 0], r); out[name] = p.build([0, 0, 0], 0.4); };
  small("loco", kitEngine({ color: "teal" })); small("coach", kitWagon({ kind: "coach", color: "red" }));
  out.clouds = new Part("Cloud").join(cloud({ seed: 2, wide: 2.8 }), [-7, 4.2 + sunk(-7, -27), -27]).join(cloud({ seed: 5, wide: 2 }), [6, 5 + sunk(6, -30), -30]).build([0, 0, 0], 0.3);
  return out;
}

export function station() {
  const root = group(), luggage = group(root), front = group(root), apron = group(root), back = group(root), arm = group(root, [SIGNAL[0], 2.35 * POST, SIGNAL[1] + 0.1 * POST]);
  apron.visible = false;
  arm.scale.setScalar(POST);
  later("station", "stationNear", [], (s) => { solid(s.deck, root); solid(s.ahead, front); solid(s.more, apron); solid(s.bags, luggage, true); solid(s.post, root, true); solid(s.arm, arm, true); });
  let shown = "", live = null;
  const bird = new Rig(LIVING.bird.spec({ color: C.red }), { solid: paint }), life = LIVING.bird.live(bird, { play() {}, calm: false });
  const PERCH = [[0.4, 2.72, -10.2], [3.9, 2.8, -10.4], [4.6, 1.3, -11.3], [-3.6, 0.9, -10.2]];
  bird.group.scale.setScalar(2); bird.group.position.set(...PERCH[0]); bird.group.traverse((m) => { m.userData.name = "Bird"; m.userData.how = "hop"; m.castShadow = false; });
  let perch = 0, flyAt = 4, flown = 0, one = null;
  // Perched, it is drawn as one piece; in the air its wings are its own again.
  const perched = (on) => { bird.rest(on); if (!on || one) return; one = bird.group.getObjectsByProperty("isMesh", true).at(-1); Object.assign(one.userData, { name: "Bird", how: "hop" }); one.castShadow = false; };
  /** The land of this country behind the line. */
  function dress(name) {
    if (name === shown) return;
    shown = name;
    later("land " + name, "stationFar", [name], (s) => {
      if (shown !== name) return;
      back.clear();
      set(s, back);
      const sails = solid(s.sails, back); sails.position.set(MILL[0] + s.hub[0] * 0.85, s.hub[1] * 0.85, MILL[1] + s.hub[2] * 0.85); sails.scale.setScalar(0.85);
      const cars = [s.loco, s.coach].map((g, i) => { const m = solid(g, back); m.scale.setScalar(i ? 0.56 : 0.62); return m; });
      const clouds = solid(s.clouds, back); clouds.receiveShadow = false;
      back.add(bird.group);
      live = { sails, cars, clouds, way: new Loop(oval(...WAY.at, WAY.rx, WAY.rz, 24)) };
    });
  }
  const spot = [0, 0, 0];
  // full: a long word is on the track; the bird stays where he sits, or there would be a draw too many.
  function step(dt, time, full) {
    if (!live || !root.visible) return;
    const { sails, cars, clouds, way } = live;
    sails.rotation.z = time * 0.6;
    cars.forEach((m, i) => { way.at(time * 1.1 - (i ? i * 0.98 + 0.12 : 0), spot); m.position.set(spot[0], -0.04, spot[1]); m.rotation.y = spot[2]; });
    clouds.position.x = Math.sin(time * 0.045) * 7;
    if (time > flown) perched(true);
    if (time > flyAt && !full) { flyAt = time + 7; flown = time + 2.6; perched(false); const from = PERCH[perch]; perch = (perch + 1) % PERCH.length; life.fly(from, PERCH[perch], 2.2); }
    life.step(dt, 1);
  }
  const spots = { clock: CLOCK, lamps: LAMPS.map(([x, z]) => [x, 2.4, z]), signal: [SIGNAL[0] + 0.5, 2.35 * POST, SIGNAL[1]], door: [2.2, 1.0, -12.2], bags: [6.4, 1, 1.8] };
  return { root, arm, luggage, apron, front, spots, dress, step, set(k) { arm.rotation.z = 0.8 * k; } };
}

/* ---------- the land that rolls by ---------- */
/* Small things over a strip, all in the ground's own mesh. */
const strew = (land, part, n, R, [z0, z1], size = 1) => { for (let i = 0; i < n; i++) { const x = -TILE / 2 + 0.5 + R() * (TILE - 1), z = z0 + R() * (z1 - z0); land.floor.join(part, [x, land.high(x, z), z], [0, R() * 360, 0], size * (0.7 + R() * 0.4)); } };
const sink = (land) => { land.floor.join(land.things, [0, 0, 0]); land.things = new Part(); return land.shapes(); };
/* Flat ground in one country's colour, the line, and small things beside it. Then what the station has in its own way: the land behind, and the flowers in front. */
export function tileNear(name) {
  const L = LAND[name], R = chance(11 + name.length), land = new Scenery(null, {});
  land.ground({ x: [-TILE / 2, TILE / 2], z: [-8, 26], cell: 2.5, paint: L.verge });
  land.floor.join(track({ long: TILE, wide: GAUGE * 2 }), [0, RAIL - 0.17, 0]);
  strew(land, stone({ seed: 1, snow: !!L.snow, size: 0.45 }), 12, R, [-3.4, -1.4]);
  if (!L.snow) strew(land, tuft({ seed: 1 }), 14, R, [-7.5, -1.7]);
  return land.shapes();
}
export function tileMid(name) {
  const L = LAND[name], sea = name === "sea", snow = !!L.snow, R = chance(23 + name.length * 3), land = new Scenery(null, { hills: (x, z) => (sea && z < -16 ? -0.4 : 0) });
  land.ground({ x: [-TILE / 2, TILE / 2], z: [-31, -8], cell: 2.5, paint: L.ground });
  if (sea) land.water([[-15, -31], [-15, -16.2], [-5, -15.6], [5, -16.4], [15, -15.8], [15, -31]]);
  const grove = (part, n, z0, z1) => strew(land, part, n, R, [z0, z1], 1.2);
  if (name === "meadow") {
    for (const [x, z, kind] of [[-12, -9.5, "round"], [-7.5, -13, "apple"], [2, -10, "round"], [10, -12, "birch"], [13.5, -9, "apple"]]) land.add(tree({ kind, far: true, seed: x | 0 }), [x, z]);
    land.add(house({ seed: 2, far: true }), [-2.6, -15]).add(log({ long: 1.6 }), [6, -9.4]).add(fence({ long: 4 }), [6.5, -8.4]);
    grove(tree({ kind: "round", far: true }), 6, -30, -20);
  } else if (snow) {
    grove(tree({ kind: "fir", far: true, snow }), 10, -28, -9.5);
    land.add(house({ seed: 1, far: true, roof: "slate", lit: true }), [4, -13]);
    land.add(SLOPE.winter[0](), [-6, -9.5], { size: 1.8 }); // The home hill's snowman.
  } else if (sea) {
    for (const [x, z] of [[-11, -10], [-1, -12], [9, -9.5], [13, -12]]) land.add(tree({ kind: "palm", far: true, seed: x | 0 }), [x, z]);
    land.add(boat({ color: "red" }), [-6, -19], { y: -0.1, size: 1.3 }).add(boat({ color: "teal" }), [7, -22], { y: -0.1 }).add(lighthouse({ far: true }), [2, -20], { y: -0.2 });
    land.add(rocks({ seed: 2 }), [4, -9]);
  } else {
    for (const [x, z, seed] of [[-10, -12, 0], [-2, -16, 1], [8, -11, 2], [13, -18, 3]]) land.add(house({ seed, far: true, lit: true }), [x, z]);
    for (const x of [-6, 3, 11]) land.add(lantern({ seed: x + 7 }), [x, -8.6]);
    grove(tree({ kind: "fir", far: true }), 8, -30, -20);
  }
  const front = name === "meadow" ? flower({ kind: "daisy" }) : name === "night" ? mushroom({ seed: 1 }) : stone({ seed: 3, snow, size: 0.6 });
  strew(land, front, 12, R, [3, 14], 1.2);
  return sink(land);
}
export function tile(name) {
  const root = group(), mid = group(root);
  root.userData.mid = mid;
  later("tile " + name, "tileNear", [name], (s) => set(s, root));
  later("mid " + name, "tileMid", [name], (s) => set(s, mid));
  return root;
}
export function farLand(name) {
  const p = new Scenery(null, {}), snow = name === "snow";
  for (const [x, k, seed] of [[-8, 1, 1], [1, 0.75, 2], [9.5, 0.9, 3]]) p.add(hill({ seed, r: 6 * k, high: 2.8 * k, woods: name === "sea" ? 3 : 8, far: true, winter: snow }), [x, -17], { lean: 0 });
  if (name === "night") for (const x of [-3, 5]) p.add(house({ seed: x + 3, far: true, lit: true }), [x, -12], { size: 0.8, lean: 0 });
  return p.shapes();
}
export function far(name) {
  const root = group();
  later("far " + name, "farLand", [name], (s) => set(s, root));
  return root;
}
/* The soft blue mountains all round, behind everything. What stands far off is lifted by as much as the round land would sink it. */
export function horizonLand(name) {
  const p = new Part("Mountain");
  for (const [x, k, seed] of [[-27, 0.8, 1], [-16, 1, 2], [-5, 0.7, 3], [6, 1.1, 4], [18, 0.75, 5], [28, 0.95, 6]]) p.join(mountain({ seed, r: 6 * k, high: 8 * k, far: true, snow: name !== "sea", woods: 0 }), [x, sunk(x, -33) - 2.4, -33 - (seed % 2) * 2]);
  return { range: p.build([0, 0, 0], 0) };
}
export function horizon() {
  const root = group(), ranges = {};
  return {
    mesh: root,
    set(names, x) {
      const name = names[3];
      if (!ranges[name]) { const g = (ranges[name] = group(root)); later("horizon " + name, "horizonLand", [name], (s) => solid(s.range, g)); }
      for (const [n, g] of Object.entries(ranges)) g.visible = n === name;
      root.position.x = x * 0.12;
    },
  };
}

/* ---------- upright, on the ride: what stands in front ---------- */
export const NEAR = 1.7, SIDE = 7.5; // Its speed against the train's; the line's own things repeat every SIDE.
const lay = (land, shape, n, R, z0, z1, size = 1) => land.many(shape, n, (i) => [-24 + (i + R()) * (48 / n), z0 + R() * (z1 - z0), size * (0.8 + R() * 0.4), R() * 6]);
export function nearLand(name) {
  const R = chance(31 + name.length * 5), land = new Scenery(null, {}), splash = new Part("Water");
  if (name === "meadow") {
    lay(land, flower({ kind: "daisy" }), 30, R, 7, 15, 1.9); lay(land, flower({ kind: "tulip", seed: 2 }), 16, R, 8, 16, 1.8);
    lay(land, bush({ seed: 1 }), 7, R, 10, 16, 1.5); lay(land, mushroom({ seed: 1 }), 5, R, 8, 12, 1.6); lay(land, rocks({ seed: 3 }), 4, R, 9, 14);
    for (const x of [-18, -2, 14]) land.add(fence({ long: 4 }), [x, 9], { size: 1.4 });
  } else if (name === "snow") {
    lay(land, tree({ kind: "fir", snow: true, far: true }), 9, R, 11, 16, 1.1); lay(land, bush({ seed: 2, snow: true }), 8, R, 8, 13, 1.4); lay(land, stone({ seed: 2, snow: true }), 14, R, 7, 16, 1.6);
  } else if (name === "sea") {
    lay(land, rocks({ seed: 2 }), 7, R, 8, 16, 1.2); lay(land, stone({ seed: 4 }), 22, R, 7, 16, 0.7);
    for (const [x, z, color] of [[-9, 10, "red"], [22, 12, "teal"]]) land.add(boat({ color }), [x, z], { size: 1.7 });
    land.water({ x: 14, z: 11, r: 3.6 }, { y: 0.04 });
  } else {
    for (const [x, color] of [[-17, "teal"], [5, "orange"], [20, "red"]]) land.add(tent({ color }), [x, 11.5], { size: 1.6 });
    lay(land, lantern({ seed: 1 }), 7, R, 8, 13, 1.5); lay(land, mushroom({ seed: 2 }), 12, R, 7, 15, 1.4);
    const glow = C.warm;
    for (let i = 0; i < 30; i++) land.add(new Part("Lamp").add(ball(0.08), glow), [-24 + R() * 48, 7 + R() * 8], { y: 0.4 + R() * 2.6 });
  }
  for (let i = 0; i < 11; i++) splash.add(lathe([[0, -0.06], [0.14, 0.04, 0.08], [0, 0.5 + (i % 3) * 0.2]]), C.foam, [Math.cos(i * 0.6) * (1 + (i % 3) * 0.3), (i % 4) * 0.2, Math.sin(i * 0.6) * 0.7], [0, 0, -30 * Math.cos(i * 0.6)]);
  return { ...land.shapes(), splash: splash.build([0, 0, 0], 0) };
}
/* Borrowed: a thing of the game's own, set down here. */
const borrowed = (p, spec, k = 1) => { for (const [name, part] of Object.entries(spec.parts())) if (name !== "right") p.join(part, [0, 0, 0], [0, 0, 0], k); return p; };
export function near(name, spec) {
  const root = group();
  const fish = name === "sea" ? group(root) : null, splash = fish && group(root);
  if (fish) {
    fish.position.set(14, 0, 11); fish.scale.setScalar(2); splash.position.copy(fish.position);
    root.userData = { fish, splash };
    const dolphin = new Rig(LIVING.fish.spec({ color: C.blue }), { solid: paint }).group;
    dolphin.scale.setScalar(2.4); dolphin.rotation.y = -Math.PI / 2; dolphin.traverse((m) => (m.userData.name = "Fish")); dull(dolphin); fish.add(dolphin);
    for (const [x, z] of [[-15, 11.5], [12, 8.6]]) { const u = mesh(borrowed(new Part(), spec.umbrella, 2.9), undefined, 0); u.position.set(x, 0, z); u.userData = { name: "Umbrella" }; root.add(dull(u)); }
  }
  later("near " + name, "nearLand", [name], (s) => { set(s, root); if (splash) solid(s.splash, splash); });
  return root;
}
/** Passing with the train: stones, grass tufts, poles with a sagging wire. */
export function sideLand(name) {
  const L = LAND[name], land = new Scenery(null, {}), grass = tuft({ seed: 2 }), rock = stone({ seed: 2, snow: !!L.snow, size: 0.45 }), pole = new Part("Pole");
  pole.add(can(0.08, 2.4, 0), C.bark, [0, 1.2, 0]).add(brick(0.6, 0.08, 0.1), C.bark, [0, 2.25, 0]);
  for (let j = 0; j < 6; j++) { const sag = (t) => 2.3 - 1.8 * t * (1 - t), a = sag(j / 6), b = sag((j + 1) / 6), w = SIDE / 6; pole.add(brick(Math.hypot(w, b - a), 0.025, 0.025), C.ink, [(j + 0.5) * w, (a + b) / 2, 0], [0, 0, (Math.atan2(b - a, w) * 180) / Math.PI], 1, true); }
  for (let k = -4; k < 4; k++) {
    const x = k * SIDE;
    for (const [dx, z] of [[1, 1.3], [5.2, 1.2]]) land.add(rock, [x + dx, z]);
    if (!L.snow) for (const [dx, z] of [[0.2, 2.1], [2.2, 3.4], [4.4, 1.8], [6.1, 4.2]]) land.add(grass, [x + dx, z]);
    land.add(pole, [x, -2.3]);
  }
  return land.shapes();
}
export function side(name) {
  const root = group();
  later("side " + name, "sideLand", [name], (s) => set(s, root));
  return root;
}
/** Who goes along on the ride: a thing of the game's, or the kit's truck. It heads toward +x. */
export function actor(spec) {
  if (spec) { const m = mesh(borrowed(new Part(), spec), undefined, 0), claw = spec.parts().right; if (claw) m.add(mesh(claw, spec.from?.right, 0)); return m; }
  return copy("truck", () => { const k = car({ kind: "truck" }), p = new Part("Truck").join(k.body); for (const [x, y, z, r] of k.wheels) p.join(k.wheel, [x, y, z], [0, 0, 0], r); return p.build(); }, "Truck");
}

/** The land of the station where he starts, made while he is still at home. */
export const ahead = (name) => Promise.all([["stationNear"], ...["stationFar", "horizonLand", "tileNear", "tileMid", "farLand"].map((f) => [f, name])].map((a) => prebake(HERE, ...a))).catch(() => {});

export function world(material) { paint = material; kept.clear(); waiting.clear(); }
