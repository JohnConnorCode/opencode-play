/* Stands there: the cargo ship with her frames, horn, flag and smoke; the crane that loads her; far off a great crane at work and a sail; gulls, boats and friends.
   x runs along the quay, the ship sails toward +x, he stands at +z. Water y = 0. What never moves is in ship-land.js. */
import { Many } from "../engine/many.js";
import { BufferAttribute, BufferGeometry, Color, Euler, Group, Mesh, Object3D, Quaternion, Vector3 } from "../engine/three.js";
import { Part, ball, bend, box, can, lathe, plate, rect, ring, sheet, taper, tube } from "../engine/shape.js";
import { fit, ink } from "../engine/print.js";
import { cloud } from "../engine/life.js";
import { bake, prebake } from "../engine/forge.js";
import { byHour } from "../engine/sky.js";
import { C, like } from "../engine/colors.js";
import { boat } from "../engine/town.js";
import { thing } from "../things/index.js";
import { clamp, ease, mix } from "../engine/move.js";
import { QUAY, STEP } from "./ship-rules.js";
import { CRANE, EDGE, LIGHT, bollard, gull, wing } from "./ship-land.js";

export { EDGE };
export const FP = 1.05, CW = 1, CH = 1, CD = 0.7, DECK = 1.02, SEAT = 1.08, FZ = 0.12, BEAM = 4.95;
const { yellow: YELLOW, navy: NAVY, ink: INK, cream: CREAM, orange: ORANGE, red: RED, teal: TEAL, green: GREEN, steel: STEEL, iron: IRON, brass: GOLD, plank: WOOD, paleposts: PALE, darkwood: DARKWOOD, rubber: RUBBER, glass: GLASS, warm: LIT, white: WHITE } = C;
/** The table's colours by name, for what flies. */
export const PAINT = Object.fromEntries(Object.entries(C).map(([name, paint]) => [name, paint.c]));
const ROPE = like(C.sand, "#d0a15c");
export const SHIPS = [[NAVY, ORANGE], [C.deepteal, YELLOW], [RED, CREAM], [GREEN, ORANGE]];
export const BOXES = [ORANGE.c, TEAL.c, YELLOW.c, C.blue.c, RED.c, GREEN.c];
/** Three times of day, the kit's own: morning, noon, late. */
export const TIMES = [byHour(8), byHour(13), byHour(17.5)];
const LAND = new URL("./ship-land.js", import.meta.url).href;
export const land = () => bake(LAND, "land");
export const ahead = () => prebake(LAND, "land");
const UP = new Vector3(0, 1, 0), Q = new Quaternion(), E = new Euler(), D = new Vector3(), DEG = 180 / Math.PI, X = [0, 0, 90], Z = [90, 0, 0];

let S, GL;
export const paints = (stage) => { S = stage.paint.solid; GL = stage.paint.glass; };
const named = (o, name) => ((o.userData.name = name), o);
export function mesh(part, shade = 0.8, material = S) { const m = new Mesh(part.build ? part.build([0, 0, 0], shade) : part, material); m.castShadow = m.receiveShadow = true; return m; }
const flat = (m) => ((m.castShadow = false), m);
/** A round bar from a to b. */
function bar(p, a, b, r, paint, seg = 6) {
  D.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const long = D.length();
  E.setFromQuaternion(Q.setFromUnitVectors(UP, D.normalize()));
  return p.add(can(r, long, 0, seg), paint, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [E.x * DEG, E.y * DEG, E.z * DEG], 1, true);
}
/** A skin over rows and columns of points; at(u, v) with both from 0 to 1. Its face looks to where u × v points. */
function skin(cols, rows, at, flip = false) {
  const pos = [], idx = [], g = new BufferGeometry();
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) pos.push(...at(i / cols, j / rows));
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + 1, d = a + cols + 1, e = d + 1; idx.push(...(flip ? [a, d, b, b, d, e] : [a, b, d, b, e, d])); }
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const window_ = (p, x, y, z, r, lit) => p.add(ring(r, r * 0.68, 0.07, 0.02), GOLD, [x, y, z], Z).add(can(r * 0.72, 0.05, 0.012), lit ? LIT : GLASS, [x, y, z - 0.008], Z);

/* ---------- on the water and beyond it ---------- */
/** The lighthouse on its rock (from ship-land.js), with a lamp that answers and, late in the day, a beam. */
export function lighthouse(rock) {
  const group = new Group(), y = 0.34 + 4.67 * LIGHT;
  const lamp = flat(mesh(new Part().add(can(0.23, 0.3, 0.05), C.lamp), 0));
  const beam = flat(new Mesh(new Part().add(lathe([[0.05, 0], [0.75, 4.2], [0, 4.2]]), like(C.lamp, { r: 0.9, g: 0.6 }), [0, 0, 0], [0, 0, -90]).build([0, 0, 0], 0), GL));
  lamp.position.y = beam.position.y = y; beam.receiveShadow = false;
  beam.userData.deaf = true; named(lamp, "Lamp");
  group.add(flat(mesh(rock)), lamp, beam);
  return { group, lamp, beam };
}
/** The great crane across the water at work: its trolley goes out and back with a crate swinging under it. */
export function farCrane() {
  const { y, z, from, to } = CRANE;
  const m = flat(mesh(new Part("Crane").add(box(0.34, 0.16, 0.46, 0.04, 1), NAVY, [0, -0.1, 0]).add(box(0.2, 0.1, 0.05, 0.025), ORANGE, [0, -0.1, 0.25]).add(can(0.014, 1.1, 0), INK, [0, -0.7, 0]).add(box(0.52, 0.36, 0.36, 0.04, 1), TEAL, [0, -1.45, 0]).add(box(0.56, 0.05, 0.4, 0.025), YELLOW, [0, -1.25, 0])));
  return { mesh: m, step: (t) => { m.position.set(mix(from, to, 0.5 - 0.5 * Math.cos(t * 0.3)), y, z); m.rotation.z = Math.sin(t * 0.9) * 0.04; } };
}
function tug() {
  const p = new Part("Boat");
  p.add(taper(box(1.5, 0.45, 0.75, 0.18), 0.45, 1.18, 1.1), RED, [0, 0.2, 0]).add(box(1.72, 0.1, 0.9, 0.05), INK, [0, 0.44, 0]).add(box(0.62, 0.48, 0.56, 0.08), CREAM, [-0.18, 0.72, 0]).add(box(0.74, 0.09, 0.66, 0.04), NAVY, [-0.18, 1, 0]).add(can(0.11, 0.42, 0.02), YELLOW, [-0.4, 1.22, 0]).add(can(0.125, 0.09, 0.02), INK, [-0.4, 1.46, 0]);
  window_(p, -0.32, 0.76, 0.29, 0.11); window_(p, -0.02, 0.76, 0.29, 0.11);
  for (let i = 0; i < 4; i++) p.add(ring(0.13, 0.07, 0.09, 0.03), RUBBER, [-0.6 + i * 0.4, 0.34, 0.46], Z);
  return mesh(p, 0.7);
}
function submarine() {
  const p = new Part("Boat");
  p.add(ball(1, 20), YELLOW, [0, 0, 0], [0, 0, 0], [1.05, 0.42, 0.5]).add(box(0.55, 0.38, 0.36, 0.15, 3), YELLOW, [0.05, 0.46, 0]).add(can(0.05, 0.55, 0.01), STEEL, [0.12, 0.88, 0]).add(box(0.22, 0.11, 0.11, 0.04), STEEL, [0.19, 1.16, 0]).add(can(0.045, 0.04, 0.01), GLASS, [0.31, 1.16, 0], X);
  for (const x of [-0.45, 0, 0.45]) window_(p, x, 0.1, 0.48, 0.1);
  p.add(plate([[-0.22, -0.3, 0.08], [0.1, 0, 0.04], [-0.22, 0.3, 0.08]], 0.07, 0.025), ORANGE, [-1.12, 0.05, 0]);
  return mesh(p, 0.7);
}
export function guest(kind) {
  if (kind === "tug") return tug();
  if (kind === "sub") return submarine();
  return mesh(new Part().join(boat({ color: "orange", size: 0.85 }), [-1, 0.14, 0], [0, 90, 0]).join(boat({ color: "teal", size: 0.65 }), [1.5, 0.1, 0.8], [0, 100, 0]), 0.5);
}

/* ---------- on the quay ---------- */
/** A life ring on its post: it stands at the side, never among the containers. */
export function lifering() {
  const p = new Part("Ring");
  p.add(box(0.11, 0.9, 0.11, 0.03), NAVY, [0, 0.45, -0.07]).add(can(0.2, 0.06, 0.02), NAVY, [0, 0.03, -0.07]);
  for (let i = 0; i < 4; i++) p.add(ring(0.33, 0.17, 0.12, 0.05, undefined, 0.25, i / 4 + 0.125), i % 2 ? WHITE : RED, [0, 0.72, 0.05], Z);
  return mesh(p);
}
/** The wooden step the back row stands on when there are two. */
export function dock(half) {
  const p = new Part(), y = QUAY + STEP;
  for (let i = 0; i < 4; i++) p.add(box(half * 2, 0.09, 0.265, 0.025), i % 2 ? PALE : WOOD, [0, y - 0.045, -0.4 + i * 0.275]);
  p.add(box(half * 2 - 0.1, 0.1, 0.07, 0.025), DARKWOOD, [0, y - 0.14, 0.52]);
  for (let i = 0; i < 5; i++) { const x = -half + 0.12 + (i * (half * 2 - 0.24)) / 4; p.add(box(0.14, STEP - 0.08, 0.14, 0.025), DARKWOOD, [x, QUAY + (STEP - 0.08) / 2, 0.46]).add(box(0.14, STEP - 0.08, 0.14, 0.025), DARKWOOD, [x, QUAY + (STEP - 0.08) / 2, -0.4]).add(ball(0.03), STEEL, [x, y - 0.14, 0.57]); }
  return named(mesh(p), "Table");
}

/** Three clouds, hung by the screen so that they are always in his sky. */
export function clouds() {
  const m = named(new Many(cloud({ seed: 3, wide: 2.6 }).build(), S, 2), "Cloud"), O = new Object3D(), at = [[0.3, 0.21, 1], [0.68, 0.14, 0.75]], home = at.map(() => new Vector3()), right = new Vector3();
  m.frustumCulled = false;
  for (let i = 0; i < 2; i++) m.setColorAt(i, new Color(1, 1, 1));
  return {
    mesh: m,
    hang(cam, rise) { cam.updateMatrixWorld(); right.setFromMatrixColumn(cam.matrixWorld, 0); at.forEach(([x, y], i) => home[i].set(x * 2 - 1, 1 - y * rise * 2, 0.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(48).add(cam.position)); },
    step(t) { at.forEach(([, , size], i) => { O.position.copy(home[i]).addScaledVector(right, Math.sin(t * 0.04 + i * 2.3) * 2.2); O.scale.setScalar(size); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.instanceMatrix.needsUpdate = true; },
  };
}

/* ---------- the ship: built anew for each word, as long as the word needs, in one of five shapes ---------- */
/** spots: where the frames stand (ship-rules.js), in one row. */
export function ship(shape, spots, colours, evening) {
  const me = { group: new Group(), shape, n: spots.length, spots: spots.map((s) => ({ x: s.x, y: SEAT, z: FZ })) };
  build(me, shape === "sail" ? [DARKWOOD, CREAM] : colours, evening);
  named(me.group, "Ship");
  return me;
}
/* What stands at the stern, by shape. Gives back where her smoke comes out. */
const HOUSES = {
  container(p, bx, hull, band, lit) {
    p.add(box(1.22, 0.74, 1.08, 0.12, 1), CREAM, [bx, DECK + 0.37, -0.12]).add(box(1.3, 0.07, 1.16, 0.03), band, [bx, DECK + 0.76, -0.12]);
    p.add(box(0.94, 0.6, 0.86, 0.14, 1), CREAM, [bx + 0.08, DECK + 1.08, -0.12]).add(box(1.14, 0.1, 1.04, 0.045), hull, [bx + 0.1, DECK + 1.43, -0.12]);
    for (const x of [-0.3, 0.05]) window_(p, bx + x, DECK + 0.42, 0.43, 0.135, lit);
    p.add(plate([[-0.13, -0.24, 0.03], [0.13, -0.24, 0.03], [0.13, 0.24, 0.12], [-0.13, 0.24, 0.12]], 0.05, 0.015), hull, [bx + 0.4, DECK + 0.28, 0.43]).add(ball(0.03), GOLD, [bx + 0.47, DECK + 0.28, 0.47]);
    for (const x of [-0.21, 0.13, 0.43]) window_(p, bx + x, DECK + 1.12, 0.32, 0.13, lit);
    p.add(can(0.2, 0.62, 0.04), band === CREAM ? NAVY : ORANGE, [bx - 0.22, DECK + 1.76, -0.3]).add(ring(0.215, 0.14, 0.13, 0.03), INK, [bx - 0.22, DECK + 2.08, -0.3]).add(ring(0.212, 0.19, 0.11, 0.012), CREAM, [bx - 0.22, DECK + 1.82, -0.3]);
    for (let i = 0; i < 4; i++) p.add(ring(0.2, 0.1, 0.09, 0.035, undefined, 0.25, i / 4 + 0.125), i % 2 ? WHITE : RED, [bx - 0.47, DECK + 0.4, 0.47], Z);
    p.add(can(0.018, 0.55, 0), STEEL, [bx + 0.45, DECK + 1.75, -0.45]).add(ball(0.05), RED, [bx + 0.45, DECK + 2.04, -0.45]);
    return [bx - 0.22, DECK + 2.2];
  },
  tug(p, bx, hull, band, lit) {
    p.add(box(1.2, 0.5, 1.05, 0.16, 1), CREAM, [bx, DECK + 0.25, -0.12]).add(box(0.86, 0.72, 0.84, 0.3, 2), band, [bx + 0.12, DECK + 0.84, -0.12]).add(box(1.02, 0.12, 0.98, 0.055), NAVY, [bx + 0.12, DECK + 1.23, -0.12]);
    for (const x of [-0.06, 0.3]) window_(p, bx + x, DECK + 0.94, 0.31, 0.15, lit);
    for (const x of [-0.3, 0.1]) window_(p, bx + x, DECK + 0.27, 0.42, 0.12, lit);
    p.add(can(0.3, 0.85, 0.07), RED, [bx - 0.4, DECK + 1.3, -0.3]).add(ring(0.33, 0.2, 0.18, 0.05), INK, [bx - 0.4, DECK + 1.76, -0.3]).add(ring(0.31, 0.27, 0.12, 0.012), CREAM, [bx - 0.4, DECK + 1.42, -0.3]);
    p.add(ball(0.11), GOLD, [bx + 0.12, DECK + 1.4, -0.12]);
    return [bx - 0.4, DECK + 1.95];
  },
  ferry(p, bx, hull, band, lit) {
    for (const [y, w, d] of [[0.27, 1.45, 1.1], [0.84, 1.2, 0.96]]) {
      p.add(box(w, 0.52, d, 0.14, 1), WHITE, [bx + 0.06, DECK, -0.12]).add(box(w + 0.08, 0.07, d + 0.08, 0.03), hull, [bx + 0.06, DECK + y + 0.29, -0.12]);
      for (let x = -w / 2 + 0.24; x < w / 2 - 0.1; x += 0.3) window_(p, bx + 0.06 + x, DECK, d / 2 - 0.11, 0.1, lit);
    }
    for (const x of [-0.25, 0.25]) p.add(can(0.14, 0.46, 0.035), band === CREAM ? NAVY : band, [bx + x, DECK + 1.38, -0.32]).add(ring(0.15, 0.09, 0.09, 0.025), INK, [bx + x, DECK + 1.62, -0.32]);
    for (let i = 0; i < 5; i++) p.add(plate([[-0.07, 0.07, 0.01], [0, -0.09, 0.012], [0.07, 0.07, 0.01]], 0.02, 0.004), [RED, YELLOW, TEAL][i % 3], [bx - 0.6 + i * 0.3, DECK + 1.95 - Math.sin((i / 4) * Math.PI) * 0.12, -0.3]);
    bar(p, [bx - 0.7, DECK + 2.05, -0.3], [bx + 0.7, DECK + 2.05, -0.3], 0.012, INK, 5);
    return [bx - 0.25, DECK + 1.75];
  },
  sail(p, bx, hull, band, lit) {
    p.add(box(1.2, 0.46, 1.1, 0.1, 1), WOOD, [bx, DECK + 0.23, -0.12]).add(box(1.3, 0.08, 1.18, 0.035), DARKWOOD, [bx, DECK + 0.5, -0.12]);
    for (const x of [-0.3, 0.1]) window_(p, bx + x, DECK + 0.24, 0.45, 0.13, lit);
    const x = bx - 0.2, z = -0.55;
    p.add(can(0.07, 3, 0.015), DARKWOOD, [x, DECK + 1.9, z]);
    for (const [y, w] of [[1.05, 0.78], [3.05, 0.56]]) p.add(can(0.045, w * 2, 0.01), DARKWOOD, [x, DECK, z + 0.06], X);
    // A sail with a belly, in broad stripes.
    for (let i = 0; i < 4; i++) p.add(skin(10, 3, (u, v) => { const k = (i + v) / 4, w = mix(0.74, 0.54, k), s = u * 2 - 1; return [x + s * w, DECK + 1.08 + k * 1.94 - (1 - s * s) * 0.1, z + 0.1 + (1 - s * s) * Math.sin(Math.PI * (0.15 + k * 0.7)) * 0.34]; }), i % 2 ? RED : CREAM);
    p.add(ball(0.07), GOLD, [x, DECK + 3.43, z]).add(can(0.09, 0.45, 0.02), IRON, [bx + 0.36, DECK + 0.75, -0.2]).add(ring(0.11, 0.06, 0.08, 0.02), INK, [bx + 0.36, DECK + 1, -0.2]);
    return [bx + 0.36, DECK + 1.1];
  },
  sub(p, bx, hull, band, lit) {
    p.add(box(1.05, 1.05, 0.8, 0.36, 2), hull, [bx + 0.05, DECK + 0.5, -0.14]).add(box(0.82, 0.12, 0.66, 0.055), band, [bx + 0.05, DECK + 1.04, -0.14]);
    for (const x of [-0.2, 0.3]) window_(p, bx + x, DECK + 0.6, 0.27, 0.15, lit);
    p.add(can(0.075, 0.8, 0.015), STEEL, [bx - 0.1, DECK + 1.45, -0.14]).add(box(0.34, 0.17, 0.17, 0.06), STEEL, [bx, DECK + 1.85, -0.14]).add(can(0.07, 0.05, 0.012), GLASS, [bx + 0.19, DECK + 1.85, -0.14], X);
    p.add(plate([[-0.26, -0.34, 0.09], [0.14, 0, 0.05], [-0.26, 0.34, 0.09]], 0.09, 0.03), band, [bx - 1.02, 0.62, 0]);
    p.add(can(0.15, 0.4, 0.04), band, [bx + 0.38, DECK + 1.28, -0.25]).add(ring(0.17, 0.1, 0.1, 0.025), INK, [bx + 0.38, DECK + 1.5, -0.25]);
    return [bx + 0.38, DECK + 1.65];
  },
};
function build(me, [hull, band], evening) {
  const { group, spots, shape } = me, n = spots.length, p = new Part(), reach = Math.max(...spots.map((s) => Math.abs(s.x))) + 0.52, A = -reach - 1.55, B = reach + 1.6, W = 0.8;
  const front = (x) => clamp((x - (B - 1.6)) / 1.6), top = (x) => DECK + (shape === "sail" || shape === "tug" ? 0.42 : shape === "sub" ? 0.08 : 0.28) * front(x) ** 2;
  const half = (x, y) => W * Math.sqrt(Math.max(0, 1 - front(x) ** 2.2)) * (1 - 0.16 * clamp((A + 0.7 - x) / 0.7)) * (y < 0.25 ? 0.84 + 0.16 * Math.sqrt(clamp((y + 0.45) / 0.7)) : 1);
  const lean = (x, y) => x + 0.42 * front(x) ** 2 * y;
  // Bands of the hull from below: red under water, the ship's colour, a stripe, the ship's colour again, a cream rail.
  const strip = (lo, hi, paint, out = 0, rows = 1) => { for (const s of [-1, 1]) p.add(skin(40, rows, (u, v) => { const x = mix(A, B, u), y = mix(lo(x), hi(x), v); return [lean(x, y), y, s * (half(x, y) + out)]; }, s < 0), paint); p.add(skin(6, rows, (u, v) => { const y = mix(lo(A), hi(A), v); return [A - out, y, mix(-1, 1, u) * (half(A, y) + out)]; }), paint); };
  const at = (y) => () => y;
  strip(at(-0.45), at(0.14), RED, 0, 3); strip(at(0.14), at(0.56), hull); strip(at(0.56), at(0.8), band, 0.015); strip(at(0.8), top, hull);
  strip((x) => top(x) - 0.04, (x) => top(x) + 0.06, shape === "sub" ? band : CREAM, 0.035);
  p.add(skin(40, 2, (u, v) => { const x = mix(A, B, u); return [lean(x, top(x)), top(x), mix(1, -1, v) * half(x, top(x))]; }), shape === "sub" ? IRON : WOOD);
  // A round rail all along her edge, and rivets on the two seams he sees.
  for (const s of [-1, 1]) p.add(tube([...Array(17)].map((_, i) => { const x = mix(A, B - 0.02, i / 16), y = top(x) + 0.06; return [lean(x, y), y, s * (half(x, y) + 0.035)]; }), 0.045, 0.045, { smooth: 1 }), shape === "sub" ? band : CREAM);
  for (let x = A + 0.14; x < B - 0.3; x += 0.25) for (const y of [0.9]) p.add(can(0.026, 0.035, 0.008), shape === "sail" ? GOLD : STEEL, [lean(x, y), y, half(x, y) + 0.005], Z, 1, true);
  // Portholes along the side (a tug wears tyres there), an anchor and a rail at the bow.
  for (let x = A + 0.55; x < B - 1.4; x += shape === "ferry" ? 0.5 : 0.72) shape === "tug" ? p.add(ring(0.17, 0.085, 0.11, 0.035), RUBBER, [x, 0.5, half(x, 0.5) + 0.05], Z) : window_(p, x, 0.34, half(x, 0.34) + 0.005, 0.1, evening);
  const ax = B - 1.15, az = half(ax, 0.5) + 0.05;
  p.add(can(0.03, 0.34, 0.008), IRON, [ax, 0.45, az]).add(ring(0.17, 0.12, 0.05, 0.015, undefined, 0.5, -0.25), IRON, [ax, 0.44, az], [-90, 0, 0]).add(ring(0.065, 0.035, 0.04, 0.012), IRON, [ax, 0.66, az], Z);
  for (let x = B - 1.25; x < B - 0.2; x += 0.32) for (const s of [-1, 1]) p.add(can(0.022, 0.26, 0), CREAM, [lean(x, top(x)), top(x) + 0.13, s * half(x, top(x)) * 0.92], [0, 0, 0], 1, true);
  for (const s of [-1, 1]) for (let x = B - 1.25; x < B - 0.55; x += 0.32) bar(p, [lean(x, top(x)), top(x) + 0.26, s * half(x, top(x)) * 0.92], [lean(x + 0.32, top(x + 0.32)), top(x + 0.32) + 0.26, s * half(x + 0.32, top(x + 0.32)) * 0.92], 0.022, CREAM, 6);
  const bx = A + 0.82, smoke = HOUSES[shape](p, bx, hull, band, evening);
  // One low steel frame for each sound, with a guide at every corner.
  for (const { x, z } of spots) {
    p.add(plate(rect(1.02, 0.84, 0.08), 0.06, 0.018, { holes: [[...rect(0.86, 0.68, 0.05)].reverse()], back: false }), STEEL, [x, DECK + 0.04, z], [-90, 0, 0]);
    p.add(plate(rect(0.86, 0.68, 0.05), 0.02, 0.006, { back: false }), C.slate, [x, DECK + 0.02, z], [-90, 0, 0]);
    for (const k of [-1, 1]) p.add(box(0.07, 0.24, 0.09, 0.025), IRON, [x + k * 0.51, DECK + 0.12, z - 0.37]).add(ball(0.05), YELLOW, [x + k * 0.51, DECK + 0.26, z - 0.37]).add(box(0.09, 0.09, 0.09, 0.025), YELLOW, [x + k * 0.51, DECK + 0.07, z + 0.39]);
  }
  // The lock claws at the front corners of each frame: lying open, standing shut.
  const claw = new Part().add(box(0.11, 0.2, 0.07, 0.025), ORANGE, [0, 0.1, 0]).add(box(0.11, 0.06, 0.13, 0.02), ORANGE, [0, 0.2, -0.04]).add(can(0.035, 0.13, 0.008), STEEL, [0, 0.01, 0], X).build([0, 0, 0], 0);
  const locks = new Many(claw, S, n * 2), O = new Object3D(), white = new Color(1, 1, 1);
  locks.frustumCulled = false; locks.castShadow = true;
  const lock = (i, k) => { const at = spots[i]; for (const s of [0, 1]) { O.position.set(at.x + (s ? 0.4 : -0.4), at.y - 0.03, at.z + CD / 2 + 0.07); O.rotation.set((1 - k) * 1.45, 0, 0); O.updateMatrix(); locks.setMatrixAt(i * 2 + s, O.matrix); locks.setColorAt(i * 2 + s, white); } locks.instanceMatrix.needsUpdate = true; };
  for (let i = 0; i < n; i++) lock(i, 0);
  // Foam where the water meets her, all one piece with the hull: two ships lie here while they change places.
  for (let x = A, i = 0; x < B - 0.1; x += 0.34, i++) p.add(ball(0.11 + (i % 3) * 0.025 + 0.07 * front(x)), C.foam, [lean(x, 0.04), 0.01, half(x, 0.04) + 0.02], [0, 0, 0], [1.4, 0.42, 0.9], true);
  // A flag at her stern that flies.
  const fx = A + 0.16, high = DECK + 1.5;
  p.add(can(0.03, 1.5, 0.008), STEEL, [fx, DECK + 0.75, -0.45]).add(ball(0.055), GOLD, [fx, high + 0.03, -0.45]);
  const cloth = new Part();
  for (const s of [-1, 1]) cloth.add(sheet(8, 3, (u, v) => { const k = s > 0 ? u : 1 - u; return [-0.78 * k, -0.46 * v - 0.05 * k, 0.09 * Math.sin(k * 6) * k + s * 0.006]; }), band === NAVY ? RED : band);
  cloth.add(ball(0.09), WHITE, [-0.34, -0.25, 0], [0, 0, 0], [1, 1, 0.3]);
  const flag = flat(mesh(cloth, 0));
  flag.position.set(fx, high, -0.45);
  group.add(mesh(p, 0.7), locks, flag);
  me.flag = flag;
  Object.assign(me, { locks, lock, a: A, b: B, reach, smokes: !!smoke, funnel: new Vector3(...(smoke || [bx, DECK + 2.6]), -0.3) });
}

/** The mooring ropes from the quay up to the ship. */
export function moorings(a, b) {
  const p = new Part();
  for (const [x, to] of [[a + 0.15, a - 0.55], [b - 1.25, b - 0.35]]) {
    const from = [x, DECK - 0.04, 0.78], end = [to, QUAY + 0.34, EDGE + 0.22], mid = [(x + to) / 2, (from[1] + end[1]) / 2 - 0.16, (from[2] + end[2]) / 2];
    bar(p, from, mid, 0.035, ROPE); bar(p, mid, end, 0.035, ROPE);
    bollard(p, to, QUAY, EDGE + 0.22);
    p.add(ball(0.06), ROPE, from);
  }
  return named(mesh(p, 0.3), "Rope");
}
/* ---------- the horn: a mast at the bow, an arm that swings out, a rope with a red handle ---------- */
export function horn() {
  const root = new Group(), mast = new Part(), arm = new Group(), a = new Part();
  mast.add(can(0.085, 2.6, 0.02), NAVY, [0, 1.3, 0]).add(ring(0.11, 0.07, 0.1, 0.03), GOLD, [0, 0.5, 0]).add(can(0.17, 0.1, 0.03), GOLD, [0, 0.05, 0]);
  mast.add(lathe([[0.06, 0], [0.08, 0.16, 0.05], [0.24, 0.42, 0.02], [0.2, 0.42], [0, 0.2]]), GOLD, [0.05, 2.8, 0], [0, 0, -75]).add(ball(0.11), GOLD, [0, 2.72, 0]);
  root.add(mesh(mast));
  // The arm points to -x from the top of the mast; its length is stretched to where the handle shall hang.
  a.add(box(1, 0.085, 0.085, 0.025), YELLOW, [-0.5, 0, 0]).add(can(0.085, 0.07, 0.02), STEEL, [-1, -0.04, 0], Z);
  const beam = mesh(a, 0.3);
  arm.position.y = 2.6; arm.add(beam); root.add(arm);
  const rope = mesh(new Part("Rope").add(can(0.032, 1, 0), ROPE, [0, -0.5, 0]), 0);
  const h = new Part().add(ring(0.085, 0.05, 0.05, 0.018), GOLD, [0, -0.05, 0], Z).add(ring(0.33, 0.215, 0.14, 0.06), RED, [0, -0.43, 0], Z).add(ball(0.09), CREAM, [0, -0.11, 0]);
  for (let i = 0; i < 3; i++) h.add(ball(0.035), CREAM, [Math.sin((i - 1) * 1.9) * 0.27, -0.43 - Math.cos((i - 1) * 1.9) * 0.27, 0.06]);
  const handle = mesh(h, 0.4);
  root.add(rope, handle);
  named(root, "Ship");
  return { root, arm, beam, rope, handle };
}

/* ---------- a container with one large letter (or two that make one sound) ---------- */
export function container(text, colour) {
  const paint = like(C.tint, colour), dark = like(C.tint, "#" + new Color(colour).multiplyScalar(0.72).getHexString()), p = new Part(), [l, r, low, top] = ink(text), em = Math.min(0.8, 0.76 / (r - l));
  p.add(box(CW, CH, CD, 0.075), paint, [0, CH / 2, 0]);
  // Corrugated sides and roof, and a steel casting at every corner.
  for (let i = 0; i < 5; i++) p.add(box(0.085, 0.035, CD - 0.16, 0.015, 1), dark, [-0.32 + i * 0.16, CH + 0.005, 0]);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p.add(box(0.035, CH - 0.2, 0.085, 0.015, 1), dark, [s * (CW / 2 + 0.005), CH / 2, -0.17 + i * 0.17]);
  for (const x of [-1, 1]) for (const y of [0, 1]) for (const z of [-1, 1]) p.add(box(0.12, 0.11, 0.12, 0.028), NAVY, [x * (CW / 2 - 0.045), 0.045 + y * (CH - 0.09), z * (CD / 2 - 0.045)]);
  p.add(plate(rect(CW - 0.13, CH - 0.1, 0.1), 0.05, 0.018, { back: false }), CREAM, [0, CH / 2, CD / 2 + 0.01]);
  // fit() sets the ink in the middle; all letters then go back to one line, so that a word reads as one.
  p.join(fit(text, CW - 0.2, CH - 0.16, { high: em, paint: INK, thick: 0.045, round: 0.01 }), [0, CH / 2 + ((low + top) / 2 - 0.026) * em, CD / 2 + 0.04]);
  const m = mesh(p, 0.55);
  m.userData.deaf = true;
  return m;
}
/** The golden rim around the container that belongs next, and around a letter that lights: only a light, so a finger on it means what is behind. */
export const glow = () => { const m = flat(mesh(new Part().add(plate(rect(CW + 0.24, CH + 0.24, 0.2), 0.1, 0.035, { holes: [[...rect(CW - 0.02, CH - 0.02, 0.09)].reverse()] }), like(C.gold, { g: 0.85 }), [0, CH / 2, 0]), 0)); m.userData.deaf = true; return m; };

/** The same rim many times in one draw: show([{ at, turn (an Euler or null), size }]). */
export function glows(n) {
  const m = new Many(glow().geometry, S, n), O = new Object3D(), white = new Color(1, 1, 1);
  m.userData.deaf = true;
  for (let i = 0; i < n; i++) m.setColorAt(i, white);
  m.frustumCulled = m.visible = false;
  const show = (list) => {
    m.count = Math.min(n, list.length); m.visible = m.count > 0;
    for (let i = 0; i < m.count; i++) { const l = list[i]; O.position.copy(l.at); l.turn ? O.rotation.copy(l.turn) : O.rotation.set(0, 0, 0); O.scale.setScalar(l.size); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }
    m.instanceMatrix.needsUpdate = true;
  };
  return { mesh: m, show };
}
/** The horn's ring, come down to him: red and round, one unit across, in a ring of light. */
export function pullRing() {
  const p = new Part();
  p.add(ring(0.5, 0.31, 0.2, 0.08), RED, [0, 0, 0], Z);
  for (let i = 0; i < 4; i++) p.add(ball(0.055), CREAM, [Math.sin(i * 1.571 + 0.785) * 0.405, Math.cos(i * 1.571 + 0.785) * 0.405, 0.1]);
  p.add(ring(0.12, 0.07, 0.07, 0.02), GOLD, [0, 0.55, 0], Z);
  const m = mesh(p, 0.3);
  m.castShadow = m.receiveShadow = m.visible = false;
  return named(m, "Ring");
}

/* ---------- the crane ---------- */
export const RAIL_BACK = -1.3, RAIL_FRONT = 6;
/** Its two legs on the quay, braced, a driver's house on one, and the two rails the beam rides on, half × half apart. */
export function legs(half) {
  const p = new Part("Crane"), Y = BEAM + 0.24, z = 2.5;
  for (const s of [-1, 1]) {
    const x = s * half;
    p.add(box(0.28, 0.28, RAIL_FRONT - RAIL_BACK, 0.07, 1), YELLOW, [x, Y, (RAIL_FRONT + RAIL_BACK) / 2]).add(box(0.11, 0.05, RAIL_FRONT - RAIL_BACK - 0.2, 0.02, 1), IRON, [x, Y + 0.16, (RAIL_FRONT + RAIL_BACK) / 2]);
    for (const e of [RAIL_BACK, RAIL_FRONT]) p.add(box(0.36, 0.4, 0.2, 0.07, 1), RED, [x, Y + 0.04, e]);
    const h = Y - QUAY - 0.3;
    p.add(taper(box(0.56, h, 0.56, 0.11), h, 0.7), YELLOW, [x, QUAY + 0.3 + h / 2, z]);
    p.add(box(0.7, 0.28, 1.25, 0.1, 1), NAVY, [x, QUAY + 0.34, z]);
    for (const k of [-1, 1]) p.add(can(0.21, 0.26, 0.06), RUBBER, [x, QUAY + 0.21, z + k * 0.48], X).add(can(0.09, 0.3, 0.015), STEEL, [x, QUAY + 0.21, z + k * 0.48], X);
    for (let i = 0; i < 4; i++) p.add(box(0.545, 0.13, 0.545, 0.03, 1), i % 2 ? INK : RED, [x, QUAY + 0.7 + i * 0.13, z]);
    for (const e of [-0.3, 4.6]) bar(p, [x, BEAM - 1.6, z], [x, Y - 0.1, e], 0.1, YELLOW);
    bar(p, [x, BEAM - 1.6, z - 1.5], [x, BEAM - 1.6, z + 1.05], 0.05, YELLOW);
    p.add(box(0.2, 1.05, 0.2, 0.05, 1), YELLOW, [x, Y + 0.62, z]).add(ball(0.14), RED, [x, Y + 1.22, z]);
    for (const e of [RAIL_BACK + 0.2, RAIL_FRONT - 0.2]) bar(p, [x, Y + 1.1, z], [x, Y + 0.1, e], 0.025, IRON, 6);
  }
  p.add(box(0.7, 0.75, 0.7, 0.14, 1), RED, [-half - 0.5, 2.7, z]).add(box(0.78, 0.1, 0.78, 0.04, 1), CREAM, [-half - 0.5, 3.12, z]).add(box(0.46, 0.34, 0.06, 0.04, 1), GLASS, [-half - 0.5, 2.8, z + 0.35]);
  const m = mesh(p, 0.4);
  m.castShadow = false;
  return m;
}
export function girder(half) {
  const p = new Part("Crane"), long = half * 2 + 0.36;
  p.add(box(long, 0.3, 0.3, 0.07), YELLOW, [0, BEAM, 0]).add(box(long - 0.1, 0.07, 0.44, 0.025), YELLOW, [0, BEAM - 0.17, 0]).add(box(long - 0.1, 0.05, 0.38, 0.018, 1), like(YELLOW, "#e39c00"), [0, BEAM + 0.17, 0]);
  for (let x = -half + 0.5; x < half - 0.4; x += 0.6) p.add(can(0.03, 0.03, 0.008), like(YELLOW, "#d08f00"), [x, BEAM + 0.02, 0.165], Z);
  for (const s of [-1, 1]) {
    p.add(box(0.34, 0.26, 0.66, 0.08), NAVY, [s * half, BEAM + 0.3, 0]);
    for (const z of [-0.24, 0.24]) p.add(can(0.09, 0.4, 0.02), STEEL, [s * half, BEAM + 0.4, z], X);
    for (let i = 0; i < 3; i++) p.add(plate([[-0.06, -0.14], [0.02, -0.14], [0.07, 0.14], [-0.01, 0.14]], 0.02, 0, { rim: 0, back: false, steps: 1 }), INK, [s * (half - 0.35 - i * 0.14), BEAM, 0.158], [0, 0, 0], 1, true);
  }
  const m = mesh(p, 0.4);
  m.castShadow = false;
  return m;
}
export const PIVOT = BEAM - 0.48;
/** The trolley on the beam, which stays over the ship so that it never covers anything. The two ropes (one unit long, stretched) reach from it to the magnet, wherever that is. */
export function trolley() {
  const t = new Part("Crane"), Y = BEAM - 0.3;
  t.add(box(0.82, 0.17, 0.52, 0.06), NAVY, [0, Y, 0]).add(box(0.44, 0.22, 0.14, 0.06), ORANGE, [0, Y - 0.02, 0.3]).add(ball(0.05), LIT, [0, Y - 0.02, 0.38]);
  for (const x of [-0.3, 0.3]) for (const z of [-0.25, 0.25]) t.add(can(0.085, 0.07, 0.02), STEEL, [x, BEAM - 0.11, z], Z);
  for (const x of [-0.24, 0.24]) t.add(ring(0.1, 0.045, 0.09, 0.02), STEEL, [x, PIVOT + 0.04, 0], Z);
  const car = mesh(t, 0.4), ropes = mesh(new Part("Rope").add(can(0.026, 1, 0), INK, [-0.24, -0.5, 0]).add(can(0.026, 1, 0), INK, [0.24, -0.5, 0]), 0);
  const m = new Part("Crane").add(box(0.66, 0.1, 0.16, 0.035), NAVY, [0, 0.07, 0]).add(can(0.33, 0.14, 0.045), RED, [0, -0.04, 0]).add(ring(0.345, 0.24, 0.055, 0.018), STEEL, [0, -0.1, 0]).add(ball(0.09), YELLOW, [0, 0.05, 0], [0, 0, 0], [1, 0.7, 1]);
  for (const x of [-0.24, 0.24]) m.add(ring(0.07, 0.035, 0.05, 0.015), STEEL, [x, 0.14, 0], Z);
  const magnet = mesh(m, 0.5), off = new Vector3(), down = new Vector3(0, -1, 0);
  ropes.castShadow = false;
  return {
    car, ropes, magnet,
    /** The trolley at x, lifted by up; the magnet at this place, swinging. */
    set(x, up, at, tiltX, tiltZ) {
      car.position.set(x, up, 0); ropes.position.set(x, PIVOT + up, 0); magnet.position.copy(at); magnet.rotation.set(tiltX, 0, tiltZ);
      const long = off.copy(at).sub(ropes.position).length();
      ropes.quaternion.setFromUnitVectors(down, off.normalize()); ropes.scale.y = long;
    },
  };
}
/* ---------- friends in the sea and the air ---------- */
export function dolphins() {
  const p = new Part("Fish"), B_ = C.blue, L = C.foam;
  const body = (k) => bend(lathe([[0, -0.75], [0.07, -0.66, 0.05], [0.24, -0.05, 0.4], [0.2, 0.35, 0.2], [0.08, 0.55, 0.05], [0.05, 0.76, 0.03], [0, 0.78]]), ([x, y, z]) => [y, x * k - y * y * 0.35, z * k]);
  p.add(body(1), B_).add(body(0.75), L, [0.04, -0.07, 0]);
  p.add(plate([[-0.16, 0, 0.01], [0.16, 0, 0.02], [-0.14, 0.27, 0.05]], 0.05, 0.018), B_, [-0.02, 0.18, 0]);
  p.add(plate([[-0.16, -0.2, 0.05], [0.12, 0, 0.02], [-0.16, 0.2, 0.05]], 0.05, 0.018), B_, [-0.82, -0.26, 0], [90, 0, 0]);
  for (const s of [-1, 1]) p.add(ball(0.034), INK, [0.42, 0.01, s * 0.155]).add(plate([[0, 0, 0.02], [0.2, -0.02, 0.02], [-0.04, -0.2, 0.05]], 0.04, 0.012), B_, [0.08, -0.14, s * 0.19], [s * -35, 0, 0]);
  return swarm(p.build(), 2, "Fish");
}
/* Many of one thing in one draw: set(i, x, y, z, size, turn). Size 0 puts it away. */
function swarm(geometry, count, name) {
  const m = new Many(geometry, S, count), O = new Object3D();
  if (name) named(m, name); else m.userData.deaf = true;
  m.frustumCulled = false;
  const set = (i, x, y, z, size = 1, turn = 0) => { O.position.set(x, y, z); O.rotation.set(0, 0, turn); O.scale.setScalar(size || 1e-4); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.instanceMatrix.needsUpdate = true; };
  for (let i = 0; i < count; i++) { m.setColorAt(i, new Color(1, 1, 1)); set(i, 0, -9, 0, 0); }
  return { mesh: m, set };
}
/** The rings that carry a container back out of the water. */
export function buoys(count) {
  const p = new Part();
  for (let i = 0; i < 4; i++) p.add(ring(0.74, 0.52, 0.22, 0.09, undefined, 0.25, i / 4 + 0.125), i % 2 ? WHITE : RED);
  return swarm(p.build(), count, "Ring");
}
/** Three friends who run onto the quay and wave. step(t) moves their arms. */
export function wavers() {
  const p = new Part(), skinned = C.skin, group = new Group(), who = [[-1.35, 1, RED, DARKWOOD], [0, 0.78, TEAL, YELLOW], [1.35, 0.92, GREEN, INK]];
  for (const [x, k, shirt, hair] of who) {
    for (const s of [-1, 1]) p.add(can(0.085 * k, 0.34 * k, 0.03), NAVY, [x + s * 0.11 * k, 0.17 * k, 0]).add(ball(0.09 * k), INK, [x + s * 0.11 * k, 0.04, 0.05], [0, 0, 0], [1, 0.6, 1.4]);
    p.add(lathe([[0, 0], [0.25, 0, 0.06], [0.2, 0.36, 0.1], [0.11, 0.46, 0.06], [0, 0.47]]), shirt, [x, 0.3 * k, 0], [0, 0, 0], [k, k, k * 0.8]);
    p.add(ball(0.24 * k), skinned, [x, 0.98 * k, 0]).add(ball(0.255 * k), hair, [x, 1.05 * k, -0.05 * k], [0, 0, 0], [1, 0.85, 1]);
    for (const s of [-1, 1]) p.add(ball(0.03 * k), INK, [x + s * 0.08 * k, 0.99 * k, 0.228 * k], [0, 0, 0], 1, true).add(ball(0.04 * k), like(C.pink, { r: 0.7 }), [x + s * 0.14 * k, 0.91 * k, 0.195 * k], [0, 0, 0], [1, 0.6, 0.4], true);
    p.add(ring(0.065 * k, 0.038 * k, 0.025, 0.008, undefined, 0.5, 0.5), RED, [x, 0.91 * k, 0.225 * k], Z);
  }
  const arms = swarm(new Part().add(can(0.055, 0.42, 0.025), skinned, [0, 0.21, 0]).add(ball(0.085), skinned, [0, 0.45, 0]).build(), 6);
  const all = mesh(p, 0.6);
  all.userData.deaf = true;
  group.add(all, arms.mesh);
  return { group, step: (t) => who.forEach(([x, k], i) => { for (const s of [-1, 1]) arms.set(i * 2 + (s + 1) / 2, x + s * 0.2 * k, 0.68 * k, 0.02, k, -s * (s > 0 || i === 1 ? 0.55 + Math.sin(t * 11 + i * 2) * 0.45 : 2.5)); }) };
}
export function whale() {
  const p = new Part("Whale"), B_ = like(C.blue, "#3f6fb4");
  p.add(ball(1, 24), B_, [0, 0, 0], [0, 0, 0], [1.25, 0.78, 0.75]).add(ball(1, 16), C.foam, [0.2, -0.22, 0.12], [0, 0, 0], [0.95, 0.55, 0.68]);
  bar(p, [-0.9, 0, 0], [-1.55, 0.45, 0], 0.17, B_, 12);
  p.add(plate([[-0.36, 0.2, 0.08], [0, 0, 0.04], [0.36, 0.2, 0.08], [0.18, -0.08, 0.05], [-0.18, -0.08, 0.05]], 0.09, 0.035), B_, [-1.6, 0.52, 0], [0, 20, 0]);
  for (const s of [-1, 1]) p.add(ball(0.085), WHITE, [0.82, 0.2, s * 0.52]).add(ball(0.05), INK, [0.88, 0.2, s * 0.56]).add(ball(0.12), like(C.pink, { r: 0.6 }), [0.75, -0.02, s * 0.6], [0, 0, 0], [1, 0.6, 0.4], true);
  p.add(ring(0.1, 0.05, 0.04, 0.012), INK, [0.3, 0.76, 0]);
  return mesh(p, 0.4);
}
/** Gulls: all bodies are one draw, all wings another (ship-land.js has the bird). set(i, at, yaw, flap). */
export function gulls(count) {
  const body = gull(), wings1 = wing();
  const bodies = new Many(body.build(), S, count), wings = new Many(wings1.build([0, 0, 0], 0), S, count * 2), O = new Object3D(), W_ = new Object3D(), white = new Color(1, 1, 1);
  O.add(W_);
  for (const m of [bodies, wings]) { m.frustumCulled = false; for (let i = 0; i < m.count; i++) m.setColorAt(i, white); }
  const group = named(new Group(), "Seagull"); group.add(bodies, wings);
  return {
    group,
    set(i, at, yaw, flap, size = 1) {
      O.position.copy(at); O.rotation.set(0, yaw, 0); O.scale.setScalar(size); W_.position.set(0, 0.03, 0); W_.rotation.set(0, 0, 0); W_.scale.set(1, 1, 1); O.updateMatrix(); bodies.setMatrixAt(i, O.matrix);
      for (const s of [0, 1]) { W_.scale.z = s ? -1 : 1; W_.rotation.x = (s ? 1 : -1) * flap; W_.position.z = (s ? -1 : 1) * 0.08; W_.updateMatrix(); wings.setMatrixAt(i * 2 + s, W_.matrix.premultiply(O.matrix)); }
      bodies.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true;
    },
  };
}

/* ---------- what the passengers carry, and the long one without a thing file ---------- */
/** How what he spells is turned while it waits, so that it stands as high as its place lets it: what is long stands a little
    end-on, what is flat is tipped towards him. parts: [geometry, matrix]; usual: the thing's own viewing angle, in degrees.
    Returns { yaw, lean (radians), k: width over height, e: the room it takes { x0, x1, y0, y1, hi, lo, wide } }. */
export function pose(parts, usual) {
  const at = (yaw, lean) => {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(lean), st = Math.sin(lean), e = { x0: 9, x1: -9, y0: 9, y1: -9, hi: -9, lo: 9, wide: 0 };
    const v = new Vector3();
    for (const [g, m] of parts) {
      const a = g.attributes.position;
      for (let i = 0; i < a.count; i++) {
        const { x, y, z } = v.fromBufferAttribute(a, i).applyMatrix4(m), X = x * cy + z * sy, up = y * ct - (z * cy - x * sy) * st;
        e.x0 = Math.min(e.x0, X); e.x1 = Math.max(e.x1, X); e.y0 = Math.min(e.y0, up); e.y1 = Math.max(e.y1, up); e.hi = Math.max(e.hi, y); e.lo = Math.min(e.lo, y); e.wide = Math.max(e.wide, Math.abs(x) * 2, Math.abs(z) * 2);
      }
    }
    return { yaw, lean, e, k: (e.x1 - e.x0) / (e.y1 - e.y0) };
  };
  let best = at(-(usual > 40 ? 0.9 : 0.25), 0.25);
  for (const [limit, lean] of [[1.25, 0.25], [1.5, 0.85]]) if (best.k > limit) for (const yaw of [-0.9, -1.3, -1.57]) { const o = at(yaw, lean); if (o.k < best.k - 0.15) best = o; }
  return best;
}

/** Where what he spells waits: a round stand, its suitcase on it, half behind. Built for a thing one unit wide. */
export function stand() {
  const p = new Part(), B_ = like(C.brick, "#b4522b"), r = 0.42, x = r * 0.62, z = -r * 0.55;
  p.add(can(r, 0.1, 0.035), CREAM, [0, -0.05, 0]).add(ring(r + 0.015, r - 0.07, 0.05, 0.015), GOLD, [0, -0.02, 0]).add(can(r * 0.8, 0.09, 0.03), NAVY, [0, -0.14, 0]);
  p.add(box(0.34, 0.25, 0.15, 0.045), B_, [x, 0.14, z]).add(ring(0.065, 0.042, 0.035, 0.012, undefined, 0.5, -0.25), DARKWOOD, [x, 0.27, z], [-90, 0, 0]);
  for (const k of [-0.09, 0.09]) p.add(box(0.04, 0.26, 0.162, 0.01, 1), PALE, [x + k, 0.14, z]);
  const m = mesh(p, 0.5);
  m.castShadow = m.receiveShadow = false;
  m.userData.deaf = true;
  return m;
}
const G = like(GREEN, "#4caf50"), BELLY = like(CREAM, "#ffe08a");
/** Built like the things in next/things/: parts(), from, act(parts, t). */
export const LONGS = {
  dragon: {
    long: 2, line: "dragon", sound: "boing", from: { wingL: [0.2, 0.62, -0.06], wingR: [-0.2, 0.62, -0.06], head: [0, 0.66, 0.06] },
    parts() {
      const body = new Part(), head = new Part(), wingL = new Part(), wingR = new Part();
      body.add(ball(1, 18), G, [0, 0.4, -0.02], [-10, 0, 0], [0.27, 0.36, 0.25]).add(ball(1, 14), BELLY, [0, 0.37, 0.14], [-10, 0, 0], [0.17, 0.26, 0.13]);
      for (const s of [-1, 1]) body.add(ball(1, 12), G, [s * 0.2, 0.14, 0.03], [0, 0, 0], [0.12, 0.15, 0.17]).add(ball(1, 10), BELLY, [s * 0.2, 0.045, 0.14], [0, 0, 0], [0.1, 0.055, 0.12]).add(ball(1, 8), G, [s * 0.2, 0.42, 0.2], [30, 0, s * 20], [0.06, 0.13, 0.06]);
      bar(body, [0, 0.22, -0.2], [0.34, 0.08, -0.34], 0.085, G); bar(body, [0.34, 0.08, -0.34], [0.55, 0.3, -0.22], 0.05, G);
      body.add(plate([[-0.08, -0.06, 0.02], [0.08, -0.06, 0.02], [0, 0.11, 0.03]], 0.05, 0.015), ORANGE, [0.57, 0.36, -0.2], [0, 0, -30]);
      head.add(ball(1, 18), G, [0, 0.88, 0.1], [0, 0, 0], [0.25, 0.22, 0.23]).add(ball(1, 14), G, [0, 0.81, 0.3], [0, 0, 0], [0.17, 0.12, 0.16]);
      for (const s of [-1, 1]) head.add(ball(0.07), WHITE, [s * 0.11, 0.97, 0.27]).add(ball(0.042), INK, [s * 0.11, 0.97, 0.325]).add(ball(0.022), INK, [s * 0.06, 0.86, 0.445], [0, 0, 0], 1, true).add(can(0.055, 0.2, 0.01, undefined, 0.008), CREAM, [s * 0.14, 1.11, 0], [-20, 0, -s * 25]);
      for (const [y, z] of [[1.1, 0.08], [1.04, -0.09], [0.9, -0.15], [0.68, -0.22], [0.5, -0.28]]) body.add(plate([[-0.07, -0.05, 0.015], [0.07, -0.05, 0.015], [0, 0.09, 0.025]], 0.045, 0.014), ORANGE, [0, y, z], [y > 0.95 ? -20 : -60, 90, 0]);
      for (const [w, s] of [[wingL, 1], [wingR, -1]]) { const o = [[0, 0, 0.02], [s * 0.16, -0.1, 0.05], [s * 0.24, 0.1, 0.08], [s * 0.38, 0.08, 0.08], [s * 0.42, 0.36, 0.02]]; w.add(plate(s > 0 ? o : o.reverse(), 0.035, 0.012), ORANGE, [s * 0.2, 0.62, -0.06], [0, s * 25, 0]); }
      return { body, head, wingL, wingR };
    },
    act(p, t) { const all = Math.sin(Math.PI * t), flap = Math.sin(t * Math.PI * 10) * all; p.wingL.rotation.y = -flap * 0.8; p.wingR.rotation.y = flap * 0.8; p.head.rotation.x = -0.25 * Math.sin(t * Math.PI * 4) * all; p.head.position.y = 0.66 + 0.02 * Math.abs(flap); },
  },
};

/* ---------- what he spells: before everything on its stand at a place on the screen, then aboard ---------- */
const SPINS = ["log", "can", "nut", "cog", "top", "pot", "lid", "cup", "drum", "jug"]; // They turn over as they jump.
const FOV = Math.tan((15 * Math.PI) / 180); // The camera's half angle.
/** at(): { now, spot: the place for it on the screen [x, y, wide, tall], seen: which screen }. */
export function holder(app, bits, at) {
  const { stage, sound, film } = app, V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
    // ---------- things that hang before everything, at a place on the screen: the star, and what he spells ----------
    const camQ = new Quaternion(), aimAt = V(), ahead = V();
    function pin(o, x, y, nearer = 0.5) {
      const cam = stage.camera, e = stage.eye, d = cam.position.distanceTo(aimAt.set(e.x.x, e.y.x, e.z.x)) * nearer;
      cam.updateMatrixWorld();
      cam.getWorldDirection(ahead);
      o.position.set((x / stage.wide) * 2 - 1, 1 - (y / stage.high) * 2, 0.5).unproject(cam).sub(cam.position);
      o.position.multiplyScalar(d / o.position.dot(ahead)).add(cam.position);
      camQ.copy(cam.quaternion);
      return stage.high / (2 * d * FOV); // Points to one step of the world, out there.
    }

    const people = async (word) => {
      const spec = LONGS[word] || (await thing(word)), group = new Group(), turns = new Group(), parts = {}, meshes = [];
      for (const [name, part] of Object.entries(spec.parts())) {
        const from = spec.from?.[name] || [0, 0, 0], m = (parts[name] = new Mesh(part.build(from), stage.paint.solid));
        m.position.set(...from); m.receiveShadow = true; m.userData.deaf = true; turns.add(m); meshes.push(m);
      }
      spec.act?.(parts, 0);
      for (const m of meshes) m.updateMatrix();
      const best = pose(meshes.map((m) => [m.geometry, m.matrix]), spec.view?.[0] ?? 20);
      const e = best.e, stand_ = stand();
      turns.rotation.y = best.yaw;
      group.add(turns, stand_);
      const big = Math.min(2.5 / Math.max(0.3, e.hi), 3 / Math.max(0.3, e.wide)); // As it stands on the deck.
      const made = { word, spec, group, turns, parts, meshes, stand: stand_, ext: e, lean: Object.assign(new Quaternion().setFromEuler(new Euler(best.lean, 0, 0)), { angle: best.lean }), big, k: 0.01, tall: e.hi * big, low: e.lo, deep: e.wide / 2, grow: 1, hop: 0, rect: [0, 0, 0, 0], middle: V(), busy: 0, act: (seconds) => { made.busy = at().now + seconds + 0.2; return film.play(seconds, (t) => spec.act?.(parts, t), (t) => t); } };
      return made;
    };
    const free = (o) => { o.removeFromParent(); o.traverse((m) => m.geometry?.dispose()); };
    const leap = (p, high = 0.09) => { if (!p) return; p.busy = Math.max(p.busy, at().now + 0.6); film.play(0.45, (t) => (p.hop = Math.sin(Math.PI * t) * high), (t) => t); };
    /* Waiting on its stand, before everything, as large as its place allows. */
    function place(p, grow, hop) {
      const [x0, y0, width, tall] = at().spot, e = p.ext, [f, dx, dy] = p.fit;
      const ppw = pin(p.group, x0 + width / 2 + dx, y0 + tall + dy), k = (p.k = (Math.min(tall / (e.y1 - e.y0), width / (e.x1 - e.x0)) * f * grow) / ppw), up = (hop - e.y0) * k; // Straight up the screen, however far it is tipped.
      p.group.quaternion.copy(camQ).multiply(p.lean);
      p.turns.scale.setScalar(k); p.stand.scale.setScalar((clamp((p.size?.[0] ?? 100), 70, 140) * grow) / ppw); // The stand is as big as it looks good, whatever stands on it.
      p.stand.rotation.x = 0.25 - p.lean.angle; // What is flat is tipped towards him; its stand is not.
      p.turns.position.set(-((e.x0 + e.x1) / 2) * k, up * Math.cos(p.lean.angle), -up * Math.sin(p.lean.angle));
      p.group.updateMatrixWorld(true);
    }
    /* Where on the screen it is really drawn: what is near looks larger than a plan of it says. */
    const dot = V();
    function drawn(p) {
      const b = [1e9, 1e9, -1e9, -1e9];
      for (const m of p.meshes) {
        const a = m.geometry.attributes.position;
        for (let i = 0, gap = Math.ceil(a.count / 500); i < a.count; i += gap) {
          const [x, y] = stage.spot(dot.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld));
          b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y);
        }
      }
      return b;
    }
    /* What it does may make it bigger than the picture: then it is that much smaller while it does it. */
    function inside(p) {
      p.group.updateMatrixWorld(true);
      const b = drawn(p), [x, y] = stage.spot(p.turns.getWorldPosition(dot));
      const f = Math.min(1, (y - 3) / Math.max(1, y - b[1]), (x - 3) / Math.max(1, x - b[0]), (stage.wide - 3 - x) / Math.max(1, b[2] - x));
      if (f > 0 && f < 1) { p.turns.scale.multiplyScalar(f); p.group.updateMatrixWorld(true); }
    }
    function waiting(p) {
      const c = stage.camera.position, { seen, spot, now } = at(), key = seen + [c.x, c.y, c.z].map((n) => n.toFixed(1)), [x0, y0, width, tall] = spot, x = x0 + width / 2, base = y0 + tall;
      if (p.key !== key) { // A new screen, or the camera has moved: fit it again.
        p.key = key; p.fit = [1, 0, 0]; place(p, 1, 0);
        let b = drawn(p);
        p.fit[0] = Math.min(tall / (b[3] - b[1]), width / (b[2] - b[0])); place(p, 1, 0);
        b = drawn(p);
        p.fit = [p.fit[0], x - (b[0] + b[2]) / 2, base - b[3]];
        p.size = [b[2] - b[0], b[3] - b[1]];
      }
      place(p, p.grow, p.hop);
      if (now < p.busy) inside(p);
      const w = p.size[0] * p.grow, h = p.size[1] * p.grow;
      p.rect = [x - w / 2, base - h, x + w / 2, base];
      p.middle.set(0, ((p.ext.y1 - p.ext.y0) / 2) * p.k, 0).applyMatrix4(p.group.matrixWorld);
    }
    // Behind the letters and a little above them, so that it hides none.
    const perch = (ship, p) => V(0, Math.max(...ship.spots.map((s) => s.y)) + CH + 0.22 + Math.max(0, -p.low) * p.big, Math.min(...ship.spots.map((s) => s.z)) - 0.22 - Math.max(0, p.deep * p.big - 0.45));
    /* What he spelled leaves its stand, flies down onto the word and grows: it has come alive. */
    async function board(person, ship) {
      const top = perch(ship, person), start = person.group.position.clone(), q = person.group.quaternion.clone(), k = person.k, from = person.turns.position.clone(), to = V(), level = new Quaternion(), spins = SPINS.includes(person.word);
      person.boarding = true;
      sound.play("boing", { gain: 0.6 });
      const wide0 = person.stand.scale.x;
      film.play(0.25, (t) => person.stand.scale.setScalar(Math.max(0.001, wide0 * (1 - t))));
      await film.play(0.65, (t) => {
        person.group.position.lerpVectors(start, to.copy(top).applyMatrix4(ship.group.matrixWorld), ease.inOut(t)).y += Math.sin(Math.PI * t) * 0.3;
        person.group.quaternion.slerpQuaternions(q, level, ease.inOut(t));
        person.turns.position.copy(from).multiplyScalar(1 - t); person.turns.scale.setScalar(mix(k, person.big, ease.inOut(t)));
        person.turns.rotation.z = spins ? -t * Math.PI * 2 : Math.sin(Math.PI * t) * -0.2;
        inside(person);
      }, (t) => t);
      person.on = top; ship.rider = person; person.stand.visible = false;
      for (const m of person.meshes) m.castShadow = true;
      person.turns.rotation.z = 0; person.turns.scale.setScalar(person.big);
      ship.dip.kick(-0.7); sound.play("thud", { gain: 0.6 }); bits.spark(top.clone().applyMatrix4(ship.group.matrixWorld).add(V(0, person.tall * 0.6, 0.4)), 14);
    }
    return { camQ, pin, people, free, leap, waiting, inside, perch, board };
}
