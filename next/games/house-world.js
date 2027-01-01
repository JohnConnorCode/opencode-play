/* The tall house and everything around it: a toy doll's house on the lip of a garden, its lift with rope, brass wheel and counterweight, the rooms, and behind it a street, a town, a windmill and hills on a little round world.
   x runs to the right, y up, the viewer stands at +z. The garden terrace is at y = 0, the path below it at y = -1. */
import { Color, Group, InstancedMesh, Mesh, Object3D } from "../engine/three.js";
import { Part, ball, box, brick, can, clockwise, lathe, plate, rect, ring, sheet, star, tube } from "../engine/shape.js";
import { fit, ink } from "../engine/print.js";
import { Alive } from "../engine/alive.js";
import { clamp } from "../engine/move.js";
import { C, like } from "../engine/colors.js";
import { bake, prebake } from "../engine/forge.js";
import { Scenery, stand } from "../engine/scenery.js";
import { bush, chance, fence, flower, stone, tree, tuft } from "../engine/nature.js";
import { barrel, house, street, tower, windmill } from "../engine/town.js";
import { hill, mountain } from "../engine/heights.js";
import { cloud } from "../engine/life.js";

export let FH, RH, DH, RW, PW, PH, PX, RX, X0, HX;
export const X1 = 1.32, DX = 0.78, DW = 0.86, LX = 2.12, CWX = 3.18, CZ = -0.08, CH = 1.22, R = (CWX - LX) / 2, DEPTH = -1.14;
/** The house as this screen needs it. It grows to the left, the lift stays where it is. rooms: how wide they are; on a wide screen much wider, and the name signs with them. */
export function shape({ rooms = 1.66, long = false, fh = 1.42 } = {}) {
  const wide = rooms > 2;
  FH = fh; RH = FH - 0.28; DH = FH - 0.12; RW = rooms; PW = (wide ? 2.5 : 1.93) + (long ? 0.42 : 0); PH = wide ? 1.04 : 0.88;
  PX = DX - DW / 2 - 0.015 - PW / 2; RX = PX - PW / 2 - 0.115 - RW / 2; X0 = RX - RW / 2 - 0.08; HX = (X0 + X1) / 2;
}
shape();
export const floorY = (i) => i * FH, topY = (n) => (n + 1) * FH, wheelY = (n) => topY(n) + 0.55;

const EASY = { back: false };
const { white: WHITE, cream: CREAM, navy: NAVY, ink: INK, red: RED, orange: ORANGE, teal: TEAL, yellow: YELLOW, pink: PINK, brass: BRASS, iron: IRON, plank: PALE, wood: WOOD, darkwood: DARKWOOD, stone: STONE, leaf: LEAF, leaf2: LEAF2 } = C;
const GREEN = C.leaf3, ROPE = like(C.linen, "#e9d3a0"), INSIDE = like(C.plank, "#7a4a33"), GLASS = like(C.glass, "#2f6a8f"), FUR = like(C.felt, "#e88a2e"), FUR2 = like(C.felt, "#fbe3bd");
export const FRAMES = [like(C.red, "#e8604a"), C.blue, C.orange, C.deepteal];
export const FLOORS = [CREAM, like(C.teal, "#37b3a8"), like(C.yellow, "#ffc93c"), like(C.mint, "#82bf4e"), like(C.sky, "#86c8ee")];
/** Morning, noon, evening, night: the hour of the sky (sky.js) and how bright the whole. */
export const TIMES = [{ hour: 8, dim: 1 }, { hour: 13, dim: 1 }, { hour: 18, dim: 0.94 }, { hour: 22, dim: 0.72 }];
export const ROUND = { at: [0, -2], flat: 10, r: 40 };

/** The table's colours by name, for what flies. */
export const PAINT = Object.fromEntries(Object.entries(C).map(([name, paint]) => [name, paint.c]));
let S;
export const paints = (stage) => (S = stage.paint.solid);
export function mesh(part, { shade = 0.8, cast = true, material = S } = {}) { const m = new Mesh(part.build([0, 0, 0], shade), material); m.castShadow = cast; m.receiveShadow = true; return m; }
const named = (o, name) => ((o.userData.name = name), o);
const many = (part, n) => { const m = new InstancedMesh(part.build([0, 0, 0], 0.5), S, n); m.frustumCulled = false; m.receiveShadow = true; for (let i = 0; i < n; i++) m.setColorAt(i, new Color(1, 1, 1)); return m; };
const O = new Object3D();
export function put(m, i, x, y, z, sx = 1, sy = 1, ry = 0) { O.position.set(x, y, z); O.scale.set(sx, sy, sx); O.rotation.set(0, ry, 0); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.instanceMatrix.needsUpdate = true; }
const at = (outline, x, y) => outline.map(([a, b, r]) => [a + x, b + y, r]);
const post = (p, paint, x, y0, y1, z, w = 0.1) => p.add(can(w / 2, y1 - y0, w * 0.3), paint, [x, (y0 + y1) / 2, z]);
/* A striped canopy with a scalloped edge: y where it meets the wall, w wide. */
const scallop = (r) => [...Array(9)].map((_, i) => [Math.cos(Math.PI * (1 + i / 8)) * r, Math.sin(Math.PI * (1 + i / 8)) * r, 0]);
function awning(p, x, y, w, paint) {
  const n = Math.max(3, Math.round(w / 0.2)), s = w / n;
  for (let i = 0; i < n; i++) {
    const x0 = x - w / 2 + i * s, c = i % 2 ? paint : C.white, top = (u, v) => [x0 + u * s, y - (1 - v) * 0.15 + Math.sin(v * Math.PI) * 0.035, 0.05 + (1 - v) * 0.24];
    p.add(sheet(3, 5, top), c).add(sheet(3, 5, (u, v) => { const q = top(1 - u, v); q[1] -= 0.012; return q; }), c).add(plate(scallop(s / 2), 0.025, 0.008, { steps: 1, back: false }), c, [x0 + s / 2, y - 0.148, 0.29]);
  }
  p.add(can(0.022, w + 0.04, 0.008), BRASS, [x, y - 0.15, 0.29], [0, 0, 90]);
}

/* ---------- the roofs: pointed, round, rocket, lighthouse, tree ---------- */
const ROOF = [(p, y, WIDE) => {
  p.add(plate([[-WIDE / 2 + 0.2, 0, 0.02], [WIDE / 2 - 0.2, 0, 0.02], [0, 1.22, 0.06]], 0.14, 0.03), CREAM, [HX, y, -0.12]);
  const long = Math.hypot(WIDE / 2, 1.35), a = (Math.atan2(1.35, WIDE / 2) * 180) / Math.PI;
  for (const s of [-1, 1]) {
    p.add(box(long + 0.14, 0.17, 1.35, 0.06), RED, [HX + (s * WIDE) / 4, y + 0.66, -0.5], [0, 0, -s * a]);
    for (let i = 1; i < 6; i++) p.add(box(0.07, 0.05, 1.3, 0.02), ORANGE, [HX + s * (WIDE / 2) * (i / 6), y + 1.35 * (1 - i / 6) + 0.1, -0.5], [0, 0, -s * a]);
  }
  p.add(ball(0.12), BRASS, [HX, y + 1.45, 0.1]);
}, (p, y, WIDE, k) => {
  p.add(lathe([[0, 0], [1, 0, 0.03], [0.93, 0.45, 0.3], [0.62, 0.82, 0.35], [0, 1]]), TEAL, [HX, y, -0.62], [0, 0, 0], [WIDE / 2 - 0.05, 1.3, 0.62]);
  for (const x of [-1.5, 1.5]) p.add(ring(0.24, 0.17, 0.09, 0.03), BRASS, [HX + x, y + 0.42, -0.04], [90, 0, 0]).add(can(0.18, 0.04, 0.01), GLASS, [HX + x, y + 0.42, -0.07], [90, 0, 0]);
  p.add(can(0.04, 0.4, 0), BRASS, [HX, y + 1.45, -0.62]).add(ball(0.11), BRASS, [HX, y + 1.68, -0.62]);
}, (p, y, WIDE, k) => {
  p.add(lathe([[0, 0], [1.5, 0, 0.05], [1.2, 0.62, 0.4], [0.5, 1.28, 0.3], [0, 1.55]]), CREAM, [HX, y, -0.55], [0, 0, 0], [k, 1, 0.5]);
  p.add(lathe([[0, 0], [0.52, 0, 0.02], [0.3, 0.26, 0.2], [0, 0.36]]), RED, [HX, y + 1.26, -0.55], [0, 0, 0], [1, 1, 0.55]);
  p.pair(plate([[0, 0, 0.05], [0.95, 0, 0.1], [0.75, 0.3, 0.12], [0, 1.1, 0.1]], 0.16, 0.05), RED, [HX + 1.25 * k, y, -0.25]);
  for (const x of [-0.85 * k, 0.85 * k]) p.add(ring(0.2, 0.14, 0.09, 0.03), NAVY, [HX + x, y + 0.34, 0.06], [90, 0, 0]).add(can(0.15, 0.04, 0.01), GLASS, [HX + x, y + 0.34, 0.03], [90, 0, 0]);
}, (p, y, WIDE, k) => {
  p.add(box(WIDE, 0.16, 1.3, 0.05), WHITE, [HX, y + 0.05, -0.45]).add(box(2.3 * k, 1, 0.5, 0.2), GLASS, [HX, y + 0.62, -0.55]);
  for (let x = -1.15; x < 1.16; x += 0.575) post(p, WHITE, HX + x * k, y + 0.1, y + 1.14, -0.27, 0.08);
  p.add(lathe([[0, 0], [1.45, 0, 0.04], [0.8, 0.36, 0.2], [0, 0.5]]), RED, [HX, y + 1.12, -0.55], [0, 0, 0], [k, 1, 0.55]).add(ball(0.1), BRASS, [HX, y + 1.66, -0.55]);
  for (let x = -WIDE / 2 + 0.12; x < WIDE / 2; x += 0.42) post(p, NAVY, HX + x, y + 0.12, y + 0.42, 0.14, 0.045);
  p.add(box(WIDE - 0.1, 0.06, 0.07, 0.02), NAVY, [HX, y + 0.44, 0.14]);
}, (p, y, WIDE, k) => {
  for (const [x, h, r] of [[-1.85, 0.38, 0.55], [-1.05, 0.72, 0.72], [0, 0.85, 0.82], [1.05, 0.7, 0.7], [1.85, 0.36, 0.55], [-0.5, 0.28, 0.6], [0.55, 0.3, 0.62]]) p.add(ball(r), (x * 7) & 1 ? LEAF2 : LEAF, [HX + x * k, y + h, -0.62], [0, 0, 0], [k, 0.9, 0.62]);
  for (const [x, h] of [[-1.7, 0.5], [-0.85, 1.1], [0.7, 1.2], [1.6, 0.55], [-0.2, 0.3], [1.0, 0.45]]) p.add(ball(0.11), RED, [HX + x * k, y + h, -0.12]);
}];

/* ---------- the house itself: walls, floors, openings, ledges, the lift's frame ---------- */
const panesAt = () => (RW > 2 ? [X0 + 1, X0 + 2.5, 0.55] : [X0 + 1, 0.55]);
export function shell(n, look) {
  const p = new Part(), top = topY(n), wheel = wheelY(n), frame = FRAMES[look.frame], w = X1 - X0, k = (w + 0.34) / 5.11;
  p.add(box(w, top, 0.08, 0, 0), INSIDE, [HX, top / 2, DEPTH]);
  for (let i = 0; i <= n + 1; i++) p.add(box(w + 0.4, 0.125, 1.28, 0.06), WHITE, [HX, floorY(i), -0.52]);
  // Round pillars at both corners, a bead on each storey.
  for (const [x, o] of [[X0, -1], [X1, 1]]) {
    p.add(box(0.18, top, 1.1, 0.08), frame, [x, top / 2, -0.6]);
    for (let i = 0; i <= n; i++) p.add(can(0.105, FH - 0.11, 0.045), frame, [x + o * 0.07, floorY(i) + FH / 2, 0]).add(ball(0.055), BRASS, [x + o * 0.07, floorY(i) + FH / 2, 0.1]);
  }
  p.add(box(0.09, top, 1.05, 0.04), frame, [RX + RW / 2 + 0.05, top / 2, -0.6]).add(box(0.08, top, 1.05, 0.035), frame, [DX - DW / 2 - 0.08, top / 2, -0.62]);
  const storey = rect(w + 0.2, FH - 0.06, 0.18);
  for (let i = 1; i <= n; i++) {
    const y = floorY(i), mid = y + FH / 2, room = at(rect(RW, RH, 0.2), RX - HX, y + 0.14 + RH / 2 - mid), door = at(rect(DW, DH, 0.05), DX - HX, y + 0.07 + DH / 2 - mid);
    p.add(plate(storey, 0.1, 0.035, { holes: [clockwise(room), clockwise(door)], ...EASY }), FLOORS[(i - 1 + look.shift) % 5], [HX, mid, -0.04]);
    p.add(plate(at(rect(RW + 0.14, RH + 0.14, 0.26), 0, 0), 0.08, 0.03, { holes: [clockwise(rect(RW - 0.02, RH - 0.02, 0.2))], ...EASY }), WHITE, [RX, y + 0.14 + RH / 2, 0.03]);
    p.add(plate(rect(DW + 0.14, DH + 0.1, 0.08), 0.08, 0.03, { holes: [clockwise(rect(DW - 0.02, DH - 0.04, 0.05))], ...EASY }), WHITE, [DX, y + 0.09 + DH / 2, 0.03]);
    p.add(box(1.04, 0.09, 0.34, 0.042), WOOD, [DX + 0.16, y + 0.03, 0.16]).add(box(0.07, 0.18, 0.2, 0.032), DARKWOOD, [DX + 0.5, y - 0.08, 0.1]);
    // The sill of the room's window, on two little brackets.
    p.add(box(RW + 0.24, 0.085, 0.2, 0.04), WHITE, [RX, y + 0.11, 0.09]);
    for (const s of [-1, 1]) p.add(box(0.09, 0.13, 0.13, 0.04), WHITE, [RX + s * (RW / 2 - 0.2), y + 0.02, 0.09]);
  }
  // The ground floor: the front door, two round windows with their flower boxes, a canopy over each, a step.
  p.add(plate(storey, 0.1, 0.035, { back: false }), frame, [HX, FH / 2, -0.04]);
  p.add(plate([[-0.42, 0, 0.02], [0.42, 0, 0.02], [0.42, 1.12, 0.4], [-0.42, 1.12, 0.4]], 0.08, 0.035), WHITE, [-0.55, 0.07, 0.04]).add(plate([[-0.34, 0, 0.02], [0.34, 0, 0.02], [0.34, 1.02, 0.33], [-0.34, 1.02, 0.33]], 0.07, 0.03), NAVY, [-0.55, 0.07, 0.08]).add(ball(0.055), BRASS, [-0.32, 0.55, 0.15]).add(box(1.1, 0.09, 0.4, 0.04), STONE, [-0.55, 0.045, 0.24]);
  const top1 = FH - 0.09;
  awning(p, -0.55, top1, 1.06, look.frame ? RED : TEAL);
  for (const x of panesAt()) {
    p.add(ring(0.35, 0.26, 0.1, 0.04), WHITE, [x, 0.71, 0.05], [90, 0, 0]).add(can(0.29, 0.04, 0.01), GLASS, [x, 0.71, 0.02], [90, 0, 0]).add(box(0.54, 0.045, 0.045, 0.02), WHITE, [x, 0.71, 0.07]).add(box(0.045, 0.54, 0.045, 0.02), WHITE, [x, 0.71, 0.07]);
    awning(p, x, top1, 0.82, look.frame ? RED : TEAL);
    p.add(box(0.7, 0.13, 0.17, 0.055), WOOD, [x, 0.27, 0.13]);
    for (let k = 0; k < 4; k++) p.add(ball(0.075), LEAF2, [x - 0.24 + k * 0.16, 0.36, 0.14], [0, 0, 0], [1.2, 0.8, 1]).add(plate(star(0.055, 0.035, 0.014, 6), 0.03, 0.01, { steps: 1, back: false }), [RED, YELLOW, PINK, WHITE][k], [x - 0.24 + k * 0.16, 0.39, 0.22]);
  }
  ROOF[look.roof](p, top + 0.07, w + 0.34, k);
  if (look.roof < 2) { p.add(box(0.36, 0.9, 0.36, 0.09), like(C.plaster, "#b4573c"), [HX - 1.42 * k, top + 0.86, -0.55], [0, 0, 6]).add(box(0.48, 0.14, 0.48, 0.065), STONE, [HX - 1.47 * k, top + 1.33, -0.55], [0, 0, 9]).add(can(0.11, 0.16, 0.04), like(C.plaster, "#d8704a"), [HX - 1.49 * k, top + 1.47, -0.55], [0, 0, 9]); }
  // The lift: two guide posts, the beam that holds the wheel, the track of the counterweight.
  for (const x of [LX - 0.73, LX + 0.73]) post(p, DARKWOOD, x, 0, wheel + 0.2, -0.56, 0.11);
  // The shaft stands open to the town behind: only its rails and ties.
  for (let y = FH; y < wheel - 0.3; y += FH) p.add(box(1.46, 0.09, 0.06, 0.028), PALE, [LX, y, -0.6]);
  for (const x of [CWX - 0.27, CWX + 0.27]) post(p, DARKWOOD, x, 0, wheel + 0.2, -0.4, 0.06);
  p.add(box(CWX - LX + 1.2, 0.18, 0.16, 0.05), WOOD, [(LX + CWX) / 2 + 0.03, wheel + 0.3, -0.45]).add(box(0.18, 0.5, 0.12, 0.04), IRON, [LX + R, wheel + 0.12, -0.28]).add(can(0.055, 0.34, 0.01), IRON, [LX + R, wheel, -0.18], [90, 0, 0]);
  p.add(box(1.7, 0.12, 0.9, 0.055), STONE, [LX, -0.035, CZ]).add(box(0.72, 0.12, 0.6, 0.055), STONE, [CWX, -0.035, CZ - 0.1]);
  return named(mesh(p, { shade: 0.7 }), "House");
}

/* ---------- the moving parts ---------- */
export function cage() {
  const p = new Part(), h = -CH;
  p.add(box(1.36, 0.13, 0.78, 0.06), WOOD, [0, h, 0]).add(box(1.4, 0.05, 0.82, 0.022), BRASS, [0, h - 0.055, 0]).add(box(1.22, CH - 0.2, 0.06, 0.028), TEAL, [0, h / 2 - 0.02, -0.34]);
  for (const x of [-0.64, 0.64]) { for (const z of [0.3, -0.32]) p.add(can(0.058, CH - 0.06, 0.03), RED, [x, h / 2, z]); p.add(can(0.032, 0.62, 0.014), BRASS, [x, h + 0.42, 0], [90, 0, 0]).add(ball(0.075), BRASS, [x, -0.02, 0.36]); }
  for (const x of [-0.42, 0.42]) for (const y of [0.24, CH - 0.34]) p.add(ball(0.035), BRASS, [x, h + y, -0.305]);
  p.add(plate([[-0.76, 0, 0.06], [0.76, 0, 0.06], [0.42, 0.24, 0.14], [-0.42, 0.24, 0.14]], 0.82, 0.07), RED, [0, -0.1, 0]).add(box(1.56, 0.1, 0.88, 0.048), YELLOW, [0, -0.1, 0]).add(ring(0.1, 0.055, 0.06, 0.02), BRASS, [0, 0.2, 0], [90, 0, 0]);
  return mesh(p);
}
export function wheel() {
  const p = new Part(), Z = [90, 0, 0];
  p.add(ring(R + 0.055, R - 0.085, 0.13, 0.045), BRASS, [0, 0, 0], Z).add(ring(R + 0.01, R - 0.05, 0.17, 0.025), DARKWOOD, [0, 0, -0.01], Z);
  for (let a = 0; a < 3; a++) p.add(box(2 * R - 0.12, 0.085, 0.08, 0.035), BRASS, [0, 0, 0], [0, 0, a * 60]);
  p.add(can(0.14, 0.2, 0.06), RED, [0, 0, 0.02], Z).add(ball(0.065), BRASS, [0, 0, 0.14]);
  return named(mesh(p), "Wheel");
}
export function brake() { const p = new Part(); p.add(box(0.09, 0.4, 0.09, 0.042), IRON, [0, -0.16, 0]).add(box(0.36, 0.14, 0.17, 0.065), RED, [0, -0.38, 0]).add(ball(0.07), BRASS, [0, 0, 0.05]); return named(mesh(p), "Bell"); }
/** The counterweight, a heavy iron bell of a thing, and under it on the same rope the red handle he can pull. Its middle is the weight's. */
export function weight() {
  const p = new Part();
  p.add(lathe([[0, -0.3], [0.25, -0.3, 0.05], [0.28, -0.17, 0.05], [0.2, 0.17, 0.08], [0.09, 0.26, 0.04], [0, 0.26]]), IRON);
  for (const [y, r] of [[-0.16, 0.265], [0.12, 0.212]]) p.add(ring(r + 0.022, r - 0.03, 0.065, 0.028), BRASS, [0, y, 0]);
  p.add(ring(0.085, 0.045, 0.055, 0.024), BRASS, [0, 0.3, 0], [90, 0, 0]).add(plate(star(0.1, 0.055, 0.015), 0.04, 0.012), YELLOW, [0, -0.02, 0.245]);
  p.add(can(0.024, 0.3, 0), ROPE, [0, -0.39, 0]).add(ring(0.29, 0.15, 0.16, 0.074), RED, [0, -0.78, 0.02], [90, 0, 0]).add(box(0.2, 0.12, 0.18, 0.055), BRASS, [0, -0.52, 0]);
  return named(mesh(p), "Bell");
}
/** Two twisted ropes, one unit long, drawn out as long as each has to be. */
export function ropes() {
  const p = new Part();
  for (const [o, paint] of [[0, ROPE], [Math.PI, like(C.linen, "#c9a86a")]]) p.add(tube([...Array(65)].map((_, i) => { const a = o + (i / 64) * Math.PI * 20; return [Math.cos(a) * 0.014, -i / 64, Math.sin(a) * 0.014]; }), 0.019, 0.019, { sides: 5, smooth: 1, caps: false }), paint);
  return named(many(p, 2), "Rope");
}
export const doors = (n) => { const p = new Part(); p.add(box(DW, DH, 0.08, 0.035), RED, [DW / 2, DH / 2, 0]).add(box(DW - 0.22, 0.4, 0.04, 0.019), PINK, [DW / 2, 0.32, 0.04]).add(ring(0.19, 0.13, 0.05, 0.022), CREAM, [DW / 2, 0.8, 0.045], [90, 0, 0]).add(can(0.135, 0.02, 0.006), GLASS, [DW / 2, 0.8, 0.04], [90, 0, 0]).add(ball(0.06), BRASS, [DW - 0.13, 0.55, 0.08]); return named(many(p, n), "Door"); };
/** Real blinds: a striped cloth that rolls up onto its pole, which grows thick and turns, and a scalloped hem that rides up with it. set(i, x, y of the top, how far down 0…1, is the light on behind it). */
export function blinds(n) {
  const cloth = (a, b) => { const p = new Part(); p.add(box(RW - 0.02, RH, 0.03, 0.012), a, [0, -RH / 2, 0]); for (let x = 0.15 - RW / 2; x < RW / 2 - 0.1; x += 0.3) p.add(box(0.15, RH - 0.02, 0.012, 0, 0), b, [x, -RH / 2, 0.022]); return many(p, n); };
  const hem = new Part(), count = Math.round((RW - 0.04) / 0.22), w = (RW - 0.04) / count;
  hem.add(can(0.028, RW - 0.02, 0.012), DARKWOOD, [0, 0.01, 0.035], [0, 0, 90]);
  for (let i = 0; i < count; i++) hem.add(plate(scallop(w / 2), 0.025, 0.008, { steps: 1, back: false }), i % 2 ? like(C.linen, "#f3e2c0") : like(C.felt, "#e0785c"), [-RW / 2 + 0.02 + (i + 0.5) * w, 0, 0.02]);
  hem.add(can(0.01, 0.17, 0, 6), ROPE, [RW / 2 - 0.2, -0.13, 0.06]).add(ball(0.04), BRASS, [RW / 2 - 0.2, -0.23, 0.06]);
  const roll = new Part();
  roll.add(can(0.058, RW - 0.04, 0.02), like(C.linen, "#f3e2c0"), [0, 0, 0], [0, 0, 90]).add(box(RW - 0.3, 0.035, 0.035, 0.016), like(C.felt, "#e0785c"), [0, 0.05, 0]);
  for (const s of [-1, 1]) roll.add(can(0.075, 0.06, 0.025), DARKWOOD, [s * (RW / 2 - 0.02), 0, 0], [0, 0, 90]).add(box(0.02, 0.1, 0.03, 0.009), BRASS, [s * (RW / 2 + 0.012), 0, 0]);
  const parts = [cloth(like(C.linen, "#f3e2c0"), like(C.felt, "#e0785c")), cloth(like(like(C.linen, "#ffd873"), { g: 0.75 }), like(like(C.linen, "#ffb04a"), { g: 0.7 })), many(hem, n), many(roll, n)], group = new Group(), [plain, glow, edge, pole] = parts;
  group.add(...parts); named(group, "Window");
  return { group, glow, set(i, x, y, k, lit) {
    const up = clamp(1 - k);
    put(plain, i, x, y, -0.065, lit ? 0.001 : 1, k); put(glow, i, x, y, -0.06, lit ? 1 : 0.001, k); put(edge, i, x, y - k * RH, -0.06);
    O.position.set(x, y - 0.03, -0.02); O.scale.set(1, 1 + up * 0.7, 1 + up * 0.7); O.rotation.set((up * RH) / 0.07, 0, 0); O.updateMatrix(); pole.setMatrixAt(i, O.matrix); pole.instanceMatrix.needsUpdate = true;
  } };
}
/** The size every one of these words fits its plate at, the same for all; and where a word set by its ink begins, from where its type would. */
export const wordSize = (names) => Math.min(...names.map((n) => { const [l, r, low, top] = ink(n); return Math.min((PW - 0.4) / (r - l), (PH - 0.2) / (top - low)); }));
export const shift = (name, high) => { const [l, r] = ink(name); return (-(l + r) / 2) * high; };
/** All name plates with their words in one piece, each as wide as its word; each can swing from its top. */
export function plates(names, high) {
  const p = new Part(), live = new Alive(p);
  names.forEach((name, i) => {
    const y = floorY(i + 1) + FH / 2, [l, r] = ink(name), wide = Math.min(PW, (r - l) * high + 0.4);
    live.piece({ at: [PX, y, 0.1], how: "swing", far: 0.3, stiff: 1.8 }, () => {
      p.add(plate(rect(wide, PH, 0.2), 0.07, 0.025, EASY), CREAM, [PX, y, 0.08]).add(plate(rect(wide + 0.07, PH + 0.07, 0.23), 0.05, 0.015, { holes: [clockwise(rect(wide - 0.06, PH - 0.06, 0.17))], ...EASY }), NAVY, [PX, y, 0.1]);
      for (const s of [-1, 1]) p.add(ball(0.035), BRASS, [PX + s * (wide / 2 - 0.085), y + PH / 2 - 0.09, 0.12]);
      p.join(fit(name, wide - 0.2, PH - 0.16, { high, paint: INK }), [PX, y, 0.118]);
    });
  });
  const m = live.on(mesh(p, { shade: 0, cast: false }));
  m.geometry.computeBoundingSphere(); m.userData.deaf = true; // Never a name from a plate: he reads it.
  return { mesh: m, live };
}
export const mark = () => { const m = mesh(new Part().add(plate(rect(1, PH - 0.14, 0.16), 0.012, 0.004, { back: false }), like(C.yellow, { g: 0.12 })), { shade: 0, cast: false }); m.receiveShadow = false; m.userData.deaf = true; return m; };

/* ---------- what answers a touch around the house: the cat, the washing, flowers, the bell at the gate ---------- */
export function toys(n) {
  const p = new Part(), live = new Alive(p), y = topY(n) + 0.09, cx = X1 - 0.83, d = X0 + 3.45;
  live.piece({ at: [cx, y + 0.3, 0.3], r: 0.5, sound: "cat", how: "hop", far: 0.4, name: "cat" }, () => {
    p.add(box(0.86, 0.09, 0.4, 0.042), PALE, [cx, y, 0.18]).add(ball(0.26), FUR, [cx + 0.04, y + 0.2, 0.2], [0, 0, 0], [1.3, 0.78, 0.8]).add(ball(0.18), FUR, [cx - 0.26, y + 0.22, 0.3]).add(ball(0.1), FUR2, [cx - 0.29, y + 0.17, 0.44], [0, 0, 0], [1, 0.7, 0.5]);
    for (const s of [-1, 1]) p.add(lathe([[0, 0], [0.065, 0, 0.01], [0, 0.12]]), FUR, [cx - 0.26 + s * 0.11, y + 0.34, 0.3], [0, 0, -s * 22]).add(box(0.07, 0.018, 0.02, 0, 0), INK, [cx - 0.29 + s * 0.075, y + 0.25, 0.475], [0, 0, s * 12]);
    p.add(ring(0.25, 0.17, 0.09, 0.04, undefined, 0.6, -0.1), FUR, [cx + 0.1, y + 0.1, 0.3]).add(ball(0.045), PINK, [cx - 0.3, y + 0.19, 0.49]);
  });
  live.piece({ at: [-2.45 + d, 1.0, 0.3], r: 0.6, sound: "flap", how: "swing", far: 0.45, name: "washing" }, () => {
    p.add(can(0.012, 1.62, 0, 6), ROPE, [-2.42 + d, 1.2, 0.3], [0, 0, 90]);
    p.add(plate([[-0.2, -0.36, 0.03], [0.2, -0.36, 0.03], [0.2, -0.12, 0.03], [0.34, -0.14, 0.03], [0.3, 0, 0.05], [-0.3, 0, 0.05], [-0.34, -0.14, 0.03], [-0.2, -0.12, 0.03]], 0.05, 0.015), TEAL, [-2.8 + d, 1.19, 0.3]);
    p.add(plate([[-0.08, -0.34, 0.06], [0.14, -0.34, 0.07], [0.14, -0.22, 0.05], [0.06, -0.2, 0.04], [0.07, 0, 0.02], [-0.08, 0, 0.02]], 0.05, 0.018), YELLOW, [-2.24 + d, 1.19, 0.3]);
    p.add(plate([[-0.17, -0.36, 0.02], [-0.04, -0.36, 0.02], [0, -0.16, 0.03], [0.04, -0.36, 0.02], [0.17, -0.36, 0.02], [0.15, 0, 0.02], [-0.15, 0, 0.02]], 0.05, 0.015), NAVY, [-1.84 + d, 1.19, 0.3]);
    for (const x of [-3.02, -2.58, -2.3, -2.16, -1.96, -1.72]) p.add(box(0.035, 0.1, 0.06, 0.012), WOOD, [x + d, 1.21, 0.3]);
  });
  for (const [x, z] of [[-1.38, 0.55], [0.3, 0.55]]) live.piece({ at: [x, 0.4, z], r: 0.35, sound: "rustle", how: "wobble", far: 0.6, name: "flowers" }, () => {
    p.add(lathe([[0, 0], [0.13, 0, 0.02], [0.19, 0.24, 0.03], [0, 0.24]]), ORANGE, [x, 0, z]);
    for (const [dx, h, paint] of [[-0.11, 0.42, RED], [0.02, 0.56, YELLOW], [0.13, 0.4, WHITE]]) { p.add(can(0.015, h - 0.22, 0, 6), GREEN, [x + dx, (h + 0.22) / 2, z]).add(plate(star(0.11, 0.07, 0.03, 6), 0.05, 0.018), paint, [x + dx, h, z + 0.03]).add(ball(0.035), BRASS, [x + dx, h, z + 0.07]).add(ball(0.06), LEAF2, [x + dx * 0.6, 0.27, z], [0, 0, 0], [1.3, 0.7, 0.8]); }
  });
  live.piece({ at: [1.22, 0.82, 0.62], r: 0.42, sound: "bell", how: "swing", far: 0.9, name: "bell" }, () => {
    p.add(lathe([[0, -0.26], [0.19, -0.26, 0.02], [0.13, -0.18, 0.05], [0.1, -0.02, 0.09], [0, 0.02]]), BRASS, [1.22, 0.96, 0.62]).add(ball(0.05), IRON, [1.22, 0.69, 0.62]).add(ring(0.05, 0.025, 0.035, 0.008), IRON, [1.22, 1.01, 0.62], [90, 0, 0]);
  });
  for (const x of [1.0, 1.44]) post(p, WHITE, x, 0, 1.08, 0.62, 0.08);
  p.add(box(0.56, 0.09, 0.1, 0.035), WHITE, [1.22, 1.09, 0.62]);
  const m = live.on(mesh(p));
  return { mesh: m, live };
}

/** A balloon that flies past behind the house. */
export function balloon() {
  const p = new Part();
  for (let i = 0; i < 8; i++) p.add(ball(0.42), i % 2 ? YELLOW : RED, [Math.sin(i * 0.785) * 0.34, 0.1, Math.cos(i * 0.785) * 0.34], [0, i * 45, 0], [0.75, 1.55, 1]);
  p.add(box(0.36, 0.26, 0.36, 0.08), WOOD, [0, -0.95, 0]).add(box(0.42, 0.07, 0.42, 0.032), DARKWOOD, [0, -0.81, 0]);
  for (const x of [-0.15, 0.15]) p.add(can(0.012, 0.42, 0, 6), DARKWOOD, [x * 1.25, -0.62, 0.1], [0, 0, x * 470]);
  return named(mesh(p, { cast: false }), "Balloon");
}

/* ---------- the garden, the street, the town, the hills: one little round world, built beside the page ---------- */
export function houseLand() {
  const land = new Scenery(null, { flat: ROUND.flat, round: ROUND.r, middle: ROUND.at, hills: (x, z) => (z > 0.95 ? -1 : 0) }), r = chance(77);
  const tint = (x, z) => 1 + 0.1 * Math.sin(x * 0.55 + z * 0.3) * Math.sin(x * 0.21 - z * 0.62) - (Math.abs(z - 0.7) < 0.5 || Math.abs(z - 1.3) < 0.35 ? 0.1 : 0);
  land.ground({ x: [-34, 34], z: [-28, 0.9], cell: 1.05, paint: C.grass, tint }).ground({ x: [-24, 24], z: [1.0, 14], cell: 1, paint: C.grass, tint });
  land.path([[-24, 2.5], [-10, 2.2], [-2, 2.45], [6, 2.2], [13, 2.5], [24, 2.3]], 1.9, { paint: C.sand, y: 0.025 });
  land.path([[-32, -6.4], [-13, -5.5], [-3, -6.2], [6, -5.4], [15, -6], [32, -5.2]], 1.5, { paint: C.road });
  // The wall that holds the garden up: rounded stones in two courses.
  const wall = new Part(), tones = [like(C.stone, "#e6cda2"), like(C.stone, "#d2b386"), like(C.stone, "#efdcb8")];
  for (let i = 0; i < 33; i++) { const x = -17.8 + i * 1.08; wall.add(box(1.05, 0.47, 0.26, 0.11, 1), tones[i % 3], [x, -0.27, 0.93]).add(box(1.05, 0.47, 0.26, 0.11, 1), tones[(i + 1) % 3], [x + 0.54, -0.74, 0.96]); }
  for (let i = 0; i < 12; i++) { const x = -16.9 + i * 3.04; wall.add(brick(3.08, 1.05, 0.08), like(C.stone, "#8a6647"), [x, -0.55, 0.84]).add(box(3.1, 0.11, 0.3, 0.05, 1), LEAF2, [x, -0.02, 0.88]); }
  land.add(wall, [0, 0], { lean: 0, name: "Rock", how: "press" });
  // Behind the street the town: the nearer houses whole, the further ones plain.
  [[-13.6, -8.6, 1], [-10, -8, 4], [-6, -8.6, 3], [5.3, -8.3, 2], [11.2, -8.2, 0], [14.8, -9, 3]].forEach(([x, z, seed], i) => land.add(house({ seed, far: Math.abs(x) > 9 }), [x, z], { size: 0.82, turn: (i % 3 - 1) * 0.12, lean: 0 }));
  [[-8, -12.6, 2], [3.6, -12.4, 1], [9.2, -12.8, 5]].forEach(([x, z, seed]) => land.add(house({ seed, far: true }), [x, z], { size: 0.8, lean: 0 }));
  land.add(tower({ seed: 1, far: true }), [-9.6, -12], { size: 0.85, lean: 0 });
  const mill = windmill(), M = [6.4, -10], size = 0.92, turn = -0.2;
  land.add(mill.still, M, { size, turn, lean: 0 });
  for (const x of [-10.8, -5.4, 4.2, 9.4]) land.add(street({ kind: "lamp" }), [x, -4.8], { size: 0.85 });
  land.add(street({ kind: "bench" }), [-8, -4.6], { size: 0.85 }).add(street({ kind: "letterbox" }), [5.5, -4.5], { size: 0.85 });
  // The garden: a fence along the street, trees and bushes beside the house.
  for (const x of [-11.1, -9.3, -7.5, 4.6, 6.4, 8.2]) land.add(fence({ seed: Math.round(x + 20) }), [x, -3.6], { size: 0.9 });
  [[-8.9, -2.3, 1.15, "apple"], [-11.4, -1.8, 0.9, "round"], [5.6, -2.3, 0.95, "round"], [8.6, -2.6, 1.2, "apple"], [12.4, -2, 1, "round"], [-14.5, -3, 1.2, "pine"]].forEach(([x, z, k, kind], i) => land.add(tree({ kind, seed: i + 3, far: Math.abs(x) > 10 }), [x, z], { size: k }));
  [[-15, -12, 1.3, "pine"], [-5.2, -15.5, 1.2, "round"], [6.6, -15, 1.3, "pine"], [-5.1, -6.9, 0.95, "round"], [13.5, -13.5, 1.2, "round"], [-10.4, -15, 1.1, "pine"], [1.5, -16, 1.1, "pine"]].forEach(([x, z, k, kind], i) => land.add(tree({ kind, seed: i + 11, far: true }), [x, z], { size: k }));
  for (const [x, z, k] of [[-9.6, -0.9, 1], [4.8, -1.1, 0.9], [7.6, -0.7, 0.7], [-12.8, 0, 0.9]]) land.add(bush({ seed: Math.round(x + 30) }), [x, z], { size: k });
  // The far end of the world: round green hills, blue mountains behind them.
  for (const [x, z, rad, high, woods] of [[-15, -18, 6.5, 3, 5], [-3.5, -21, 8, 3.8, 6], [9.5, -19, 6.5, 3.2, 5], [20, -16, 6, 2.6, 4]]) land.add(hill({ seed: Math.round(x + 40), r: rad, high, woods, far: true }), [x, z], { lean: 0 });
  for (const [x, z, rad, high] of [[-19, -26, 8, 7], [15, -27, 9, 8]]) land.add(mountain({ seed: Math.round(x + 50), r: rad, high, snow: false, far: true }), [x, z], { lean: 0 });
  // Below the wall: a barrel, bushes and stones where the screen is wide.
  land.add(barrel({ size: 0.75 }), [8.2, 1.45]).add(barrel({ size: 0.6, color: "teal" }), [-10.6, 1.4]);
  for (const [x, z, k] of [[-9.4, 1.35, 0.7], [9.3, 1.4, 0.65]]) land.add(bush({ seed: Math.round(x + 60) }), [x, z], { size: k });
  for (const [x, z, k] of [[-6.8, 4.4, 0.45], [5.9, 3.9, 0.5], [2.2, 5.3, 0.35], [-2.6, 6.4, 0.4]]) land.add(stone({ seed: Math.round(x + 9) }), [x, z], { size: k });
  for (const [seed, color, n, z0, z1, wide] of [[1, "red", 16, 1.12, 1.3, 17], [2, "yellow", 12, 3.6, 6.5, 13]]) for (let i = 0; i < n; i++) land.add(flower({ seed, color }), [-wide + ((i + r() * 0.8) / n) * 2 * wide, z0 + r() * (z1 - z0)], { size: 0.55 + r() * 0.3, turn: r() * 6.3, lean: 0 });
  for (let i = 0; i < 60; i++) { const x = -16 + r() * 32, front = i % 3; land.add(tuft({ seed: i % 4 }), [x, front ? 3.5 + r() * 6 : -3 + r() * 3.6], { size: 0.7 + r() * 0.5, turn: r() * 6, lean: 0 }); }
  return { ...land.shapes({ shade: 0.35 }), sails: mill.sails.build([0, 0, 0], 0.35), hub: [M[0] + Math.sin(turn) * mill.at[2] * size, mill.at[1] * size, M[1] + Math.cos(turn) * mill.at[2] * size], turn, size };
}
/** The world stood up, and what moves in it: the windmill and three birds. step(time, how high the house is). */
export async function land(stage) {
  const shapes = await bake(import.meta.url, "houseLand"), group = stand(stage, shapes);
  for (const k of ["land", "what"]) group.userData[k].frustumCulled = false;
  const sails = named(new Mesh(shapes.sails, S), "Windmill");
  sails.position.set(...shapes.hub); sails.rotation.set(0, shapes.turn, 0, "YXZ"); sails.scale.setScalar(shapes.size); sails.castShadow = false;
  const body = new Part(), wing = new Part();
  body.add(ball(0.13), WHITE, [0, 0, 0], [0, 0, 0], [1.7, 1, 1]).add(ball(0.085), WHITE, [0.19, 0.06, 0]).add(lathe([[0, 0], [0.035, 0, 0.008], [0, 0.11]]), ORANGE, [0.26, 0.05, 0], [0, 0, -90]).add(ball(0.018, 6), INK, [0.22, 0.09, 0.07]);
  for (const s of [-1, 1]) wing.add(ball(0.13), like(C.white, "#cfe0f4"), [-0.02, 0.1, s * 0.22], [s * -30, 0, 0], [0.8, 0.22, 1.7]);
  const birds = named(many(body, 3), "Bird"), wings = named(many(wing, 3), "Bird");
  group.add(sails, birds, wings);
  const step = (time, top) => {
    sails.rotation.z = -time * 0.5;
    for (let i = 0; i < 3; i++) {
      const x = ((((time * 0.55 + i * 0.9 + (i === 2 ? 13 : 0)) % 30) + 30) % 30) - 15, y = Math.min(top + 0.6, 7.4) + (i % 2) * 0.45 + Math.sin(time * 0.8 + i) * 0.25, flap = Math.sin(time * 7 + i * 2);
      put(birds, i, x, y, -7.5 - i * 0.4, 1, 1); put(wings, i, x, y, -7.5 - i * 0.4, 1, flap);
    }
  };
  step(0, 7);
  return { group, step };
}
export function clouds() {
  return named(many(cloud({ seed: 2, wide: 2.3 }), 3), "Cloud");
}
/** Lanterns for the party, on strings tied at both ends: from the roof's corners up to the gable, and across to the lift's beam. */
export function lanterns(n) {
  const p = new Part(), top = topY(n), cols = [C.orange, C.yellow, C.teal, C.red, C.leaf2].map((x) => like(C.lamp, { c: x.c, g: 0.85 }));
  let k = 0;
  const hang = (a, b, sag) => {
    const point = (t) => [0, 1, 2].map((j) => a[j] + (b[j] - a[j]) * t - (j === 1 ? Math.sin(Math.PI * t) * sag : 0));
    p.thing({ name: "Rope", how: "press" }, () => p.add(tube([...Array(13)].map((_, i) => point(i / 12)), 0.014, 0.014, { sides: 6, smooth: 2 }), INK, [0, 0, 0], [0, 0, 0], [1, 1, 1], true));
    for (let i = 0; i < 3; i++) p.thing({ name: "Lamp", how: "swing" }, () => { const [x, h, z] = point((i + 0.5) / 3); p.add(ball(0.13), cols[k++ % 5], [x, h - 0.17, z], [0, 0, 0], [1, 1.15, 1], true).add(can(0.055, 0.05, 0.015), BRASS, [x, h - 0.02, z]).add(can(0.045, 0.04, 0.012), BRASS, [x, h - 0.32, z]); });
  };
  // Never across the star in the middle of the roof.
  hang([X0, top + 0.16, 0.2], [HX - 0.62, top + 0.92, 0.2], 0.2); hang([HX + 0.62, top + 0.92, 0.2], [X1, top + 0.16, 0.2], 0.2); hang([X1, top + 0.2, 0.15], [CWX + 0.55, top + 0.84, -0.36], 0.3);
  return mesh(p, { shade: 0, cast: false });
}
export const windows = () => { const p = new Part(); for (const x of panesAt()) p.add(can(0.27, 0.03, 0.008), C.warm, [x, 0.71, 0.045], [90, 0, 0]); p.add(ring(0.17, 0.001, 0.02, 0.006), C.warm, [-0.55, 0.82, 0.12], [90, 0, 0]); return named(mesh(p, { shade: 0, cast: false }), "Window"); };

/* ---------- what a wrong door has inside ---------- */
export function owl() {
  const p = new Part(), BROWN = like(C.felt, "#9a6236"), DEEP = like(C.felt, "#74452a");
  p.add(ball(0.3), BROWN, [0, 0.3, 0], [0, 0, 0], [1, 1.18, 0.8]).add(ball(0.2), FUR2, [0, 0.22, 0.17], [0, 0, 0], [1, 1.1, 0.5]);
  for (const s of [-1, 1]) p.add(ball(0.13), FUR2, [s * 0.11, 0.47, 0.2], [0, 0, 0], [1, 1, 0.5]).add(ring(0.065, 0.045, 0.02, 0.006, undefined, 0.5, -0.25), INK, [s * 0.11, 0.49, 0.285], [90, 0, 0]).add(lathe([[0, 0], [0.08, 0, 0.01], [0, 0.17]]), DEEP, [s * 0.19, 0.58, 0.02], [0, 0, -s * 28]).add(ball(0.16), DEEP, [s * 0.27, 0.26, 0], [0, 0, s * 18], [0.45, 1.1, 0.8]);
  p.add(lathe([[0, 0], [0.055, 0, 0.01], [0, 0.12]]), ORANGE, [0, 0.45, 0.29], [180 - 30, 0, 0]);
  return named(mesh(p), "Bird");
}
export function shower() { const p = new Part(); p.add(can(0.04, 0.5, 0.01), BRASS, [-0.22, 0.02, 0], [0, 0, 90]).add(lathe([[0, -0.1], [0.24, -0.1, 0.03], [0.07, 0.06, 0.04], [0, 0.07]]), BRASS, [0, 0, 0]).add(can(0.2, 0.02, 0.006), IRON, [0, -0.11, 0]); return named(mesh(p), "Water"); }

/* A small suitcase for whoever waits to move in. */
export function suitcase(k) {
  const p = new Part(), paint = [TEAL, ORANGE, NAVY][k % 3];
  p.add(box(0.42, 0.3, 0.17, 0.06), paint, [0, 0.16, 0]).add(ring(0.085, 0.055, 0.04, 0.012, undefined, 0.5, -0.25), DARKWOOD, [0, 0.31, 0], [-90, 0, 0]);
  for (const x of [-0.12, 0.12]) p.add(box(0.045, 0.32, 0.19, 0.015), BRASS, [x, 0.16, 0]);
  return p;
}

/* ---------- the rooms: seven little lives, each furnished when somebody moves in ---------- */
const wall = (colour) => (p) => {
  p.add(box(RW - 0.04, RH + 0.06, 0.04, 0, 0), like(C.plaster, { c: colour, g: 0.12 }), [0, RH / 2, -0.5]).add(box(RW - 0.04, 0.05, 0.98, 0, 0), like(like(C.plank, "#d79a5c"), { g: 0.12 }), [0, -0.02, -0.02]);
  const x = RW / 2 - 0.21, side = RW / 2 - 0.42;
  p.add(can(0.012, 0.16, 0, 6), INK, [x, RH - 0.07, -0.2]).add(lathe([[0, 0.1], [0.16, 0], [0.13, 0], [0, 0.07]]), RED, [x, RH - 0.23, -0.2]).add(ball(0.06), like(C.lamp, "#fff2b0"), [x, RH - 0.23, -0.2]);
  if (RW > 2) p.add(plate(rect(0.44, 0.34, 0.04), 0.04, 0.012, EASY), WOOD, [-side, 0.72, -0.46]).add(ball(0.09), YELLOW, [-side + 0.07, 0.78, -0.43], [0, 0, 0], [1, 1, 0.3]).add(ball(0.13), GREEN, [-side - 0.05, 0.64, -0.43], [0, 0, 0], [1.3, 0.7, 0.2]).add(lathe([[0, 0], [0.1, 0, 0.02], [0.14, 0.2, 0.02], [0, 0.2]]), ORANGE, [side, 0, -0.3]).add(ball(0.17), LEAF2, [side, 0.33, -0.3]);
};
const any = (a, b) => a + Math.random() * (b - a);
/** still: the furniture. prop: a part that moves, at `from`. play(t, who, prop): where the one who lives there is at time t, and what moves. every, fx: what flies now and then. */
export const ROOMS = [
  { sound: "splash", colour: C.sky.c, // In the bath.
    still(p) { for (const x of [-0.4, 0.4]) p.add(ball(0.09), BRASS, [x, 0.07, 0.18]); p.add(lathe([[0, 0], [0.82, 0, 0.14], [0.94, 0.4, 0.04], [1, 0.42, 0.02], [0.9, 0.44], [0, 0.42]]), WHITE, [0, 0.07, 0.08], [0, 0, 0], [0.7, 0.68, 0.36]).add(box(1.16, 0.04, 0.45, 0.02), like(like(C.shallow, "#57c0e8"), { g: 0.12 }), [0, 0.36, 0.08]).add(can(0.03, 0.34, 0.008), BRASS, [-0.72, 0.56, -0.15]).add(box(0.2, 0.06, 0.06, 0.02), BRASS, [-0.64, 0.72, -0.15]);
      for (let i = 0; i < 11; i++) p.add(ball(0.07 + (i % 3) * 0.025), WHITE, [-0.55 + i * 0.11, 0.36 + (i % 2) * 0.03, 0.26 + ((i * 3) % 4) * 0.03]); },
    play(t, who) { who.position.set(0, 0.24 + Math.sin(t * 3) * 0.03, 0.03); who.rotation.z = Math.sin(t * 2.2) * 0.1; },
    every: 0.22, fx: (bits, at) => bits.add({ kind: "puff", p: at.set(at.x + any(-0.5, 0.5), at.y + 0.42, at.z + 0.4).clone(), v: at.clone().set(0, any(0.25, 0.55), 0), life: 1.1, big: any(0.04, 0.09), c: new Color(C.foam.c) }) },
  { sound: "boing", colour: C.pink.c, low: -0.14, // Jumping on the bed.
    still(p) { p.add(box(1.34, 0.16, 0.66, 0.06), WOOD, [0, 0.14, 0]).add(box(1.26, 0.16, 0.62, 0.07), WHITE, [0, 0.28, 0]).add(box(0.82, 0.07, 0.66, 0.03), TEAL, [0.22, 0.36, 0.01]).add(box(0.3, 0.11, 0.46, 0.05), PINK, [-0.45, 0.4, 0]).add(box(0.1, 0.6, 0.7, 0.04), DARKWOOD, [-0.7, 0.3, 0]).add(box(0.1, 0.4, 0.7, 0.04), DARKWOOD, [0.7, 0.2, 0]).add(plate(star(0.12, 0.06, 0.015), 0.02, 0.006), YELLOW, [-0.45, 0.82, -0.46]); },
    play(t, who) { const k = Math.abs(Math.sin(t * 3.6)); who.position.set(0.1, 0.18 + k * 0.14, 0.05); who.scale.y = who.scale.x * (0.88 + 0.12 * Math.min(1, k * 3)); who.rotation.z = Math.sin(t * 3.6) * 0.08; } },
  { sound: "pour", colour: C.sand.c, side: 1, // Watering the plant.
    still(p) { p.add(lathe([[0, 0], [0.17, 0, 0.02], [0.25, 0.32, 0.03], [0, 0.32]]), ORANGE, [0.55, 0, 0]).add(can(0.025, 0.4, 0), GREEN, [0.55, 0.5, 0]).add(plate(star(0.17, 0.11, 0.05, 6), 0.06, 0.02), PINK, [0.55, 0.74, 0.02]).add(ball(0.06), YELLOW, [0.55, 0.74, 0.07]); for (const s of [-1, 1]) p.add(ball(0.1), LEAF2, [0.55 + s * 0.11, 0.46, 0], [0, 0, s * 30], [1.4, 0.6, 0.8]); },
    from: [0.2, 0.98, -0.05],
    prop(p) { p.add(box(0.27, 0.22, 0.18, 0.07), TEAL).add(can(0.035, 0.3, 0.01), TEAL, [0.22, 0.04, 0], [0, 0, -62]).add(can(0.06, 0.04, 0.01), BRASS, [0.36, 0.11, 0], [0, 0, -62]).add(ring(0.12, 0.085, 0.045, 0.012, undefined, 0.55, -0.27), TEAL, [-0.02, 0.1, 0], [-90, 0, 0]); },
    play(t, who, prop) { who.position.set(-0.27, Math.abs(Math.sin(t * 2.4)) * 0.05, 0.06); who.rotation.z = -0.1 * (0.5 + 0.5 * Math.sin(t * 2)); prop.rotation.z = -0.25 - 0.35 * (0.5 + 0.5 * Math.sin(t * 2)); },
    every: 0.16, fx: (bits, at) => bits.drop(at.set(at.x + 0.56, at.y + 0.98, at.z - 0.02), at.y + 0.7, { fast: 0.8 }) },
  { sound: "guitar", colour: C.skin.c, side: -1, // Music on, and dancing.
    still(p) { p.add(box(0.56, 0.3, 0.42, 0.05), DARKWOOD, [-0.55, 0.16, -0.05]).add(box(0.6, 0.05, 0.46, 0.02), BRASS, [-0.55, 0.33, -0.05]).add(lathe([[0.03, 0], [0.06, 0.15, 0.1], [0.24, 0.34], [0.2, 0.33], [0.01, 0.02]]), BRASS, [-0.66, 0.42, -0.14], [30, 0, 30]); for (const [x, h] of [[0.3, 0.85], [0.55, 0.62]]) p.add(ball(0.055), NAVY, [x, h, -0.45], [0, 0, 0], [1.25, 1, 0.6]).add(box(0.022, 0.24, 0.022, 0, 0), NAVY, [x + 0.055, h + 0.12, -0.45]).add(box(0.1, 0.05, 0.022, 0, 0), NAVY, [x + 0.09, h + 0.22, -0.45], [0, 0, -20]); },
    from: [-0.45, 0.375, 0],
    prop(p) { p.add(can(0.19, 0.025, 0.006), INK).add(can(0.07, 0.03, 0.006), RED).add(box(0.03, 0.032, 0.1, 0, 0), WHITE, [0.09, 0.004, 0]); },
    play(t, who, prop) { who.position.set(0.28, Math.abs(Math.sin(t * 5.5)) * 0.16, 0.06); who.rotation.set(0, Math.sin(t * 2.75) * 0.8, Math.sin(t * 5.5) * 0.2); prop.rotation.y = t * 4; },
    every: 0.3, fx: (bits, at) => bits.spark(at.set(at.x - 0.62, at.y + 0.75, at.z + 0.1), 2, { color: [C.yellow.c, C.sky.c, C.orange.c][(Math.random() * 3) | 0], fast: 1, size: 0.05 }) },
  { sound: "sizzle", colour: C.mint.c, side: 1, // Cooking.
    still(p) { p.add(box(0.62, 0.5, 0.5, 0.05), WHITE, [0.5, 0.26, -0.05]).add(box(0.66, 0.05, 0.54, 0.02), IRON, [0.5, 0.52, -0.05]).add(box(0.42, 0.24, 0.03, 0.012), NAVY, [0.5, 0.22, 0.21]); for (const x of [0.32, 0.5, 0.68]) p.add(ball(0.035), RED, [x, 0.43, 0.22]); p.add(can(0.19, 0.22, 0.04), RED, [0.5, 0.66, -0.05]).add(box(0.56, 0.04, 0.05, 0.015), INK, [0.5, 0.72, -0.05]).add(box(1.1, 0.05, 0.14, 0.02), WOOD, [-0.2, 0.86, -0.42]); for (const [x, paint] of [[-0.55, TEAL], [-0.28, YELLOW], [-0.01, ORANGE]]) p.add(can(0.07, 0.13, 0.02), paint, [x, 0.95, -0.42]); },
    from: [0.5, 0.8, -0.05],
    prop(p) { p.add(can(0.2, 0.04, 0.012), BRASS).add(ball(0.045), INK, [0, 0.05, 0]); },
    play(t, who, prop) { who.position.set(-0.3, 0, 0.08); who.rotation.set(0, 0.5 + Math.sin(t * 3) * 0.2, Math.sin(t * 4) * 0.1); prop.position.y = 0.8 + Math.max(0, Math.sin(t * 11)) * 0.06; prop.rotation.z = Math.sin(t * 11) * 0.08; },
    every: 0.35, fx: (bits, at) => bits.puff(at.set(at.x + 0.5, at.y + 0.85, at.z), 1, { size: 0.13, wide: 0.2, up: 0.8, color: C.white.c }) },
  { sound: "flutter", colour: C.linen.c, // At the window, waving.
    still(p) { p.add(box(1, 0.74, 0.03, 0.01), like(C.sky, { g: 0.12 }), [0, 0.6, -0.47]).add(ball(0.11), like(like(C.gold, "#ffd23c"), { g: 0.9 }), [0.26, 0.79, -0.45], [0, 0, 0], [1, 1, 0.3]).add(ball(0.34), like(C.leaf2, { g: 0.12 }), [-0.18, 0.24, -0.46], [0, 0, 0], [1.4, 0.8, 0.08]).add(plate(rect(1.08, 0.82, 0.05), 0.05, 0.015, { holes: [clockwise(rect(0.96, 0.7, 0.03))] }), WHITE, [0, 0.6, -0.44]).add(box(0.04, 0.72, 0.03, 0, 0), WHITE, [0, 0.6, -0.43]).add(box(1.2, 0.06, 0.16, 0.02), WOOD, [0, 0.21, -0.38]); for (const s of [-1, 1]) p.add(plate([[-0.16, -0.42, 0.06], [0.16, -0.42, 0.04], [0.07, -0.08, 0.06], [0.14, 0.42, 0.02], [-0.14, 0.42, 0.02]], 0.06, 0.02), RED, [s * 0.66, 0.62, -0.4]); },
    play(t, who) { who.position.set(0, 0.12 + Math.abs(Math.sin(t * 4)) * 0.08, -0.08); who.rotation.z = Math.sin(t * 4) * 0.28; } },
  { sound: "creak", colour: C.sky.c, // On the swing.
    still(p) { p.add(box(1.3, 0.05, 0.07, 0.02), WOOD, [0, RH - 0.03, 0.05]).add(ball(0.22), LEAF2, [-0.62, 0.14, -0.3], [0, 0, 0], [1, 0.7, 0.6]).add(ball(0.16), YELLOW, [0.64, 0.12, -0.2]); },
    from: [0, 0, 0.05],
    prop(p) { for (const x of [-0.36, 0.36]) p.add(can(0.014, RH - 0.28, 0, 6), ROPE, [x, 0.14 - RH / 2, 0]); p.add(box(0.82, 0.07, 0.3, 0.025), RED, [0, 0.28 - RH, 0]); },
    play(t, who, prop) { const a = Math.sin(t * 2.6) * 0.24, long = RH - 0.32; prop.position.y = RH - 0.04; prop.rotation.z = a; who.position.set(Math.sin(a) * long, RH - 0.04 - Math.cos(a) * long, 0.07); who.rotation.z = a; } },
];
export function room(kind) {
  const s = ROOMS[kind], p = new Part(), group = new Group();
  // In a wide room the furniture moves to its side and the one who lives there to the other: it stands in front, never behind.
  const move = ((s.side || 0) * (RW - 1.66)) / 2, f = new Part();
  wall(s.colour)(p); s.still(f);
  p.join(f, [move, s.low || 0, s.side ? -0.12 : 0]);
  const inside = mesh(p, { shade: 0.7, cast: false });
  inside.receiveShadow = false;
  group.add(inside);
  let prop = null;
  if (s.prop) { const q = new Part(); s.prop(q); prop = mesh(q, { cast: false }); prop.position.set(...s.from); prop.position.x += move; group.add(prop); }
  return { ...s, group, prop, move, gx: -move / 2, gz: s.side ? 0.14 : 0 };
}
/** The world is made while he is still at home. */
export const ahead = () => prebake(import.meta.url, "houseLand");
