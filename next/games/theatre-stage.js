/* The little golden opera house: a round carved arch in cream and gold, two velvet curtains in deep folds, footlights in shells, two boxes with somebody who claps, lanterns and sandbags that swing when something thuds, and the audience seen from behind: soft felt animals who turn to one another.
   Around it the hall has its own paint, so that its lights can go down while the stage stays bright. What is behind the curtain is in theatre-scenes.js.
   y = 0 is the stage floor, the curtain hangs at z = 0. Upright the opening is narrow, sideways about twice as wide as high. */
import { AdditiveBlending, Color, Group, Matrix4, Mesh, Object3D, Quaternion, Vector3 } from "../engine/three.js";
import { Many } from "../engine/many.js";
import { Part, ball, bend, box, brick, can, lathe, lump, plate, rect, ring, sheet, star, tube } from "../engine/shape.js";
import { C, like } from "../engine/colors.js";
import { solid, unlit } from "../engine/paint.js";
import { bake, prebake } from "../engine/forge.js";
import { Spring, clamp, mix } from "../engine/move.js";
import { SCENES, sceneShapes } from "./theatre-scenes.js";

const IVORY = like(C.cream, "#ffe6bd"), VELVET = like(C.velvet, "#b31226"), PLUM = like(C.velvet, "#790b1d"), WALL = like(C.felt, "#17565b"), WALL2 = like(C.felt, "#104348"), CARPET = like(C.felt, "#27304f"), PANEL = like(C.plank, "#8a4f2a");
const Q = [0, 0, 0], TAU = Math.PI * 2, LOW = { back: false, steps: 1, rim: 1 };
/** How far from the middle the two columns stand: sideways the opening is much wider. */
export const half = (side) => (side ? 3.75 : 2.78);

const leafShape = (l, w, d = 0.05) => plate([[-l / 2, 0, 0.02], [-l * 0.1, -w / 2, w * 0.7], [l / 2, 0, 0.012], [-l * 0.1, w / 2, w * 0.7]], d, Math.min(0.012, d * 0.3), LOW);
const starShape = (r, d = 0.06) => plate(star(r, r * 0.52, r * 0.14), d, Math.min(d * 0.3, r * 0.08), LOW);
const flat = (w, h, d, r = 0.08) => plate(rect(w, h, r), d, Math.min(d * 0.35, r * 0.5), LOW);
const bud = (r, n = 6) => lathe([[0, -r], [r, 0, r * 0.9], [0, r]], n, 1, 1);
const cord = (points, r, sides = 6, smooth = 2) => tube(points, r, r, { sides, smooth, caps: false });
// The pieces of one part moved into another, keeping what they are called.
const moved = (p, q, at, turn = Q, k = 1) => p.join(q, at, turn, [k, k, k]);

// A part built by itself keeps what it is called only when it is joined into another.
export const whole = (p) => new Part().join(p, Q, Q, [1, 1, 1]);
/* Geometry under the same name is built once. */
const made = new Map();
const shape = (key, part, shade = 1) => made.get(key) || made.set(key, whole(part()).build([0, 0, 0], shade)).get(key);

// ---------- the arch ----------
const SPRING = 3.0;
const arc = (X, H, t) => [Math.cos(t) * X, SPRING + Math.sin(t) * H];
const archOf = (hw) => ({ inner: (t) => arc(hw - 0.2, 0.66, t), outer: (t) => arc(hw + 0.36, 2.06, t) });
function proscenium(p, hw) {
  const { inner, outer } = archOf(hw), lerp = (t, f) => { const a = inner(t), b = outer(t); return [mix(a[0], b[0], f), mix(a[1], b[1], f)]; };
  p.thing({ name: "Gate", how: "press" }, () => {
    const n = 22, line = [...Array(n + 1)].map((_, i) => [...inner(Math.PI * (1 - i / n)), i && i < n ? 0 : 0.03]), back = [...Array(n + 3)].map((_, i) => [...outer(Math.PI * (i / (n + 2))), i && i < n + 2 ? 0 : 0.03]);
    p.add(plate([...line, ...back], 0.34, 0.05, { steps: 1, rim: 1, back: false }), IVORY, [0, 0, 0.22]);
    p.add(cord([...Array(17)].map((_, i) => [...inner(Math.PI * (1 - i / 16)), 0.39]), 0.062, 7), C.gold);
    p.add(cord([...Array(19)].map((_, i) => [...outer(Math.PI * (1 - i / 18)), 0.36]), 0.085, 7), C.gold);
  });
  // Carved along it: leaves in pairs toward the outer rim, little stars toward the inner one.
  const sprig = leafShape(0.27, 0.12, 0.045);
  p.thing({ name: "Star", how: "press" }, () => {
    for (const s of [-1, 1]) for (let k = 0; k < 7; k++) {
      const t = Math.PI / 2 + s * mix(0.3, 1.34, k / 6), [x, y] = lerp(t, 0.74), [x1, y1] = lerp(t - s * 0.03, 0.74), lean = (Math.atan2(y1 - y, x1 - x) * 180) / Math.PI;
      for (const a of [-34, 34]) { const turn = ((lean + a) * Math.PI) / 180; p.add(sprig, C.gold, [x + Math.cos(turn) * 0.1, y + Math.sin(turn) * 0.1, 0.41], [0, 0, lean + a]); }
      p.add(bud(0.04), C.cream, [x, y, 0.42], Q, 1, true);
      if (k < 6) { const u = Math.PI / 2 + s * mix(0.38, 1.3, k / 5), [a, b] = lerp(u, 0.22); p.add(starShape(k % 2 ? 0.065 : 0.095, 0.05), C.gold, [a, b, 0.41]); }
    }
  });
  // The round field at the top, where his star hangs, with its rays.
  p.thing({ name: "Star", how: "press" }, () => {
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; p.add(leafShape(i % 2 ? 0.16 : 0.24, 0.1), C.gold, [Math.cos(a) * 0.8, 4.3 + Math.sin(a) * 0.8, 0.4], [0, 0, (a * 180) / Math.PI]); }
    p.add(can(0.68, 0.1, 0.03, 32), C.navy, [0, 4.3, 0.4], [90, 0, 0]).add(ring(0.77, 0.65, 0.12, 0.04, 36), C.gold, [0, 4.3, 0.45], [90, 0, 0]);
  });
}
function column(p, x) {
  p.thing({ name: "Gate", how: "press" }, () => {
    p.add(box(0.6, 0.24, 0.66, 0.08), IVORY, [x, -0.95, 0.2]).add(ring(0.25, 0.16, 0.14, 0.06, 24), C.gold, [x, -0.76, 0.2]);
    const shaft = bend(lathe([[0.21, -0.72], [0.19, 0.6], [0.17, 2.7]], 36), ([a, b, c]) => { const k = 1 - 0.11 * Math.max(0, Math.cos(Math.atan2(a, c) * 12)); return [a * k, b, c * k]; });
    p.add(shaft, IVORY, [x, 0, 0.2]);
    for (const y of [-0.12, 2.7]) p.add(ring(0.235, 0.15, 0.09, 0.04, 24), C.gold, [x, y, 0.2]);
    p.add(lathe([[0, 2.73], [0.17, 2.73], [0.19, 2.86, 0.05], [0.26, 3.02, 0.02], [0.26, 3.08], [0, 3.08]], 24), C.gold, [x, 0, 0.2]);
    for (let i = -2; i <= 2; i++) { const a = i * 0.62; p.add(leafShape(0.24, 0.11), C.gold, [x + Math.sin(a) * 0.215, 2.86, 0.2 + Math.cos(a) * 0.215], [0, (a * 180) / Math.PI, 90]); }
  });
}

/** Where the two boxes hang (and two more where the screen is wide): [x, y, z, size]. */
const boxes = (side) => (side ? [[-5, 3.55, -0.3, 0.95], [5, 3.55, -0.3, 0.95], [-7.05, 1.75, -0.5, 0.95], [7.05, 1.75, -0.5, 0.95]] : [[-2.45, 4.3, 0.66, 0.52], [2.45, 4.3, 0.66, 0.52]]);
function balcony() {
  const p = new Part();
  p.thing({ name: "Window", how: "press" }, () => {
    p.add(plate([[-0.82, 0, 0.05], [0.82, 0, 0.05], [0.82, 0.95, 0.7], [-0.82, 0.95, 0.7]], 0.08, 0.02, LOW), WALL2, [0, 0.45, -0.45]);
    for (const s of [-1, 1]) p.add(can(0.07, 1.05, 0.02, 10), C.gold, [s * 0.84, 1, -0.38]).add(bud(0.12, 8), C.gold, [s * 0.84, 1.6, -0.38]).add(plate([[-0.3, 0, 0.02], [0.02, 0, 0.02], [-0.22, -0.55, 0.2], [-0.3, -0.62, 0.05]], 0.09, 0.025, LOW), VELVET, [s * 0.5, 1.66, -0.33], Q, [-s, 1, 1]);
    for (const x of [-0.5, 0, 0.5]) p.add(plate([[-0.27, 0.06, 0.02], [-0.2, -0.16, 0.15], [0, -0.24, 0.12], [0.2, -0.16, 0.15], [0.27, 0.06, 0.02]], 0.1, 0.03, LOW), x ? PLUM : VELVET, [x, 1.64, -0.32]);
    p.add(box(1.85, 0.14, 0.2, 0.05), C.gold, [0, 1.73, -0.32]).add(starShape(0.17, 0.08), C.gold, [0, 1.9, -0.3]);
    p.add(lathe([[0, -0.2], [0.34, -0.12, 0.12], [0.74, 0.04, 0.1], [0.9, 0.42, 0.03], [0.96, 0.5, 0.03], [0, 0.5]], 20, 0.5), IVORY, [0, 0, -0.2], [0, -90, 0], [0.62, 1, 1]);
    for (const [y, r, paint, thick] of [[0.56, 1.0, VELVET, 0.13], [0.46, 0.99, C.gold, 0.07], [0.08, 0.83, C.gold, 0.07]]) p.add(ring(r, r - 0.12, thick, 0.04, 20, 0.5, -0.25), paint, [0, y, -0.2], Q, [1, 1, 0.62]);
    for (const x of [-0.45, 0, 0.45]) p.add(starShape(x ? 0.1 : 0.14), C.gold, [x, 0.27, x ? 0.31 : 0.39], [0, x * 45, 0]);
    p.add(bud(0.13, 8), C.gold, [0, -0.25, -0.05]);
  });
  return p;
}

// ---------- the stage: its boards, its front, the columns and the arch ----------
function building(side) {
  const hw = half(side), p = new Part(), n = Math.round((2 * hw - 0.2) / 0.46), wide = 2 * hw - 0.06;
  p.thing({ name: "Stage", how: "press" }, () => { const board = box(0.447, 0.16, 3.9, 0.025, 1), pale = like(C.plank, "#c88a4c"); for (let i = 0; i < n; i++) p.add(board, i % 2 ? pale : C.plank, [(i - (n - 1) / 2) * 0.46, -0.08, -0.45]); });
  // The front of the stage: cream and gold, a teal field with a star and two leaves, a garland above.
  const panels = side ? 4 : 3, each = (wide - 0.3) / panels;
  p.thing({ name: "Stage", how: "press" }, () => { p.add(box(wide, 1.15, 0.18, 0.05), IVORY, [0, -0.74, 1.42]).add(box(wide + 0.08, 0.14, 0.28, 0.06), C.gold, [0, -0.16, 1.46]).add(box(wide + 0.08, 0.14, 0.28, 0.06), C.gold, [0, -1.29, 1.46]); });
  for (let i = 0; i < panels; i++) p.thing({ name: "Star", how: "press" }, () => {
    const x = (i - (panels - 1) / 2) * each;
    p.add(flat(each - 0.22, 0.72, 0.07, 0.3), WALL, [x, -0.74, 1.52]).add(starShape(0.23, 0.08), C.gold, [x, -0.76, 1.58]);
    for (const s of [-1, 1]) for (const [dx, dy, a] of [[0.36, -0.02, 18], [0.53, 0.09, 38], [0.51, -0.11, -8]]) if (dx < each / 2 - 0.1) p.add(leafShape(0.22, 0.1), C.gold, [x + s * dx, -0.76 + dy, 1.57], [0, 0, s > 0 ? a : 180 - a]);
    p.add(cord([[x - each / 2 + 0.06, -0.3, 1.58], [x - each / 4, -0.43, 1.6], [x, -0.47, 1.61], [x + each / 4, -0.43, 1.6], [x + each / 2 - 0.06, -0.3, 1.58]], 0.035), C.gold);
    p.add(bud(0.085, 8), C.gold, [x - each / 2 + 0.05, -0.3, 1.58]);
  });
  for (const s of [-1, 1]) {
    column(p, s * hw);
    p.thing({ name: "Light", how: "press" }, () => p.add(cord([[s * hw, 3.0, 0.3], [s * (hw + 0.03), 3.1, 0.56], [s * (hw + 0.07), 3.02, 0.64]], 0.035), C.gold));
    p.thing({ name: "Curtain" }, () => p.add(box(0.18, 4.6, 2.5, 0.05, 1), PLUM, [s * (hw + 0.17), 1.4, -1.25]));
  }
  p.thing({ name: "Stage" }, () => p.add(box(2 * hw + 0.44, 4.8, 0.1, 0.03, 1), like(C.felt, "#101a3a"), [0, 1.4, -2.5]));
  proscenium(p, hw);
  for (const s of [-1, 1]) moved(p, sandbag(s * (hw + 0.31), s < 0 ? 0.3 : 0.75, 0.5), Q);
  if (!side) { const b = balcony(); for (const [x, y, z, k] of boxes(side)) moved(p, b, [x, y, z], Q, k); }
  return p;
}
// A lantern on each column, which swings from its hook (where() says where), and a sandbag on its rope beside it.
const where = (hw) => (s) => [s * (hw + 0.07), 3.04, 0.64];
function lantern() {
  const p = new Part("Light", "swing").add(cord([[0, 0, 0], [0, -0.26, 0]], 0.02, 5, 0), C.gold).add(lathe([[0, -0.25], [0.05, -0.26], [0.16, -0.36, 0.02], [0.13, -0.4], [0, -0.4]], 16), C.gold);
  p.add(lathe([[0, -0.68], [0.09, -0.67], [0.135, -0.51, 0.12], [0.1, -0.38], [0, -0.38]], 14), C.lamp);
  for (let i = 0; i < 4; i++) { const a = ((i + 0.5) / 4) * TAU, out = (r, y) => [Math.sin(a) * r, y, Math.cos(a) * r]; p.add(cord([out(0.1, -0.67), out(0.145, -0.51), out(0.11, -0.38)], 0.018, 4), C.gold); }
  return p.add(lathe([[0, -0.78], [0.03, -0.75], [0.1, -0.7, 0.02], [0.09, -0.66], [0, -0.66]], 14), C.gold);
}
const sandbag = (x, y, z) => new Part("Sand", "swing").add(cord([[x, 5.6, z], [x, y + 0.56, z]], 0.035, 6, 0), like(C.linen, "#d8b478"))
  .add(lathe([[0, 0], [0.15, 0.01, 0.08], [0.2, 0.2, 0.14], [0.12, 0.43, 0.07], [0.055, 0.5], [0.095, 0.59, 0.02], [0, 0.57]], 20), like(C.linen, "#e6cfa2"), [x, y, z]).add(ring(0.085, 0.045, 0.05, 0.02, 14), VELVET, [x, y + 0.5, z]);

// ---------- the curtains ----------
// One half, hung from its outer top corner and reaching to the middle (s: -1 left, 1 right). Deep folds, darker in their valleys, warm from the footlights at the hem.
function curtain(s, hw) {
  const w = hw - 0.2, folds = Math.round(w / 0.4), p = new Part("Curtain", "press"), wave = (a) => { const f = a * folds * TAU; return Math.sin(f) + 0.28 * Math.sin(2 * f + 1); }, deep = (v) => mix(0.14, 0.07, v), low = (a) => -3.45 + 0.05 * Math.sin(a * folds * TAU), velvet = like(C.velvet, "#b9142a");
  const x = (a) => -s * w * a, z = (a, v) => wave(a) * deep(v);
  p.add(sheet(folds * 10, 7, (u, v) => { const a = s > 0 ? 1 - u : u; return [x(a), mix(low(a), 0.2, v), z(a, v)]; }, (px, y, pz, u, v) => { const a = s > 0 ? 1 - u : u, k = 0.66 + 0.3 * (wave(a) + 1.28), warm = (1 - v) ** 4; return [k * (1 + warm * 0.75), k * (1 + warm * 1.6), k * (1 + warm * 0.3)]; }), velvet);
  const along = [...Array(folds * 4 + 1)].map((_, i) => i / (folds * 4));
  p.add(cord(along.map((a) => [x(a), low(a) + 0.02, z(a, 0) + 0.015]), 0.045, 6, 1), C.gold);
  p.add(cord(along.map((a) => [x(a), low(a) + 0.3, z(a, 0.09) + 0.015]), 0.025, 5, 1), C.gold);
  p.add(cord([0.02, 0.35, 0.7, 1].map((v) => [x(1), mix(low(1), 0, v), z(1, v) + 0.02]), 0.035, 6, 1), C.gold);
  for (const a of along.filter((_, i) => i % 2)) p.add(bud(0.045), C.gold, [x(a), low(a) - 0.04, z(a, 0) + 0.01], Q, [0.8, 1.5, 0.8], true);
  return p;
}

// ---------- the footlights ----------
const shellLamp = () => {
  const fan = [[-0.075, 0, 0.02], [0.075, 0, 0.02], ...[...Array(11)].map((_, i) => { const a = (i / 10) * Math.PI, r = i % 2 ? 0.21 : 0.245; return [Math.cos(a) * r, 0.05 + Math.sin(a) * r, 0.025]; })];
  const p = new Part("Light").add(plate(fan, 0.075, 0.025, LOW), C.gold, [0, 0.02, 0], [-16, 0, 0]);
  for (let i = 1; i < 5; i++) { const a = (i / 5) * Math.PI; p.add(cord([[0, 0.05, 0.04], [Math.cos(a) * 0.2, 0.07 + Math.sin(a) * 0.185, -0.015]], 0.018, 4, 0), like(C.gold, "#ffe27a")); }
  return p.add(bud(0.075, 10), C.lamp, [0, 0.09, -0.09]).add(lathe([[0, -0.02], [0.14, -0.02], [0.11, 0.05, 0.02], [0, 0.06]], 14), C.gold, [0, 0, 0.02]);
};

// ---------- what is new in the house after a star of today, one more each time ----------
const BRIGHT = ["#ff5a4d", "#ffd23c", "#35b6ff", "#54d66a", "#ff8a5c"].map((c) => like(C.yellow, { c, g: 0.5 }));
const GIFTS = [
  // 1: a string of coloured lamps along the arch.
  (side) => { const p = new Part("Light"), { outer } = archOf(half(side)), way = [...Array(27)].map((_, i) => outer(Math.PI * (1 - (i + 0.5) / 27))); p.add(cord(way.map(([x, y]) => [x * 1.035, y + 0.09, 0.45]), 0.018, 4, 1), C.iron); way.forEach(([x, y], i) => Math.abs(x) > 0.7 && p.add(bud(0.09, 8), like(BRIGHT[i % 5], { g: 0.85 }), [x * 1.035, y + 0.02, 0.48], Q, [0.85, 1.2, 0.85], true)); return p; },
  // 2: two more in the first row, and balloons at its ends (in the house, not on the stage).
  (side) => { const p = new Part(), gap = side ? 2.5 : 1.95;
    for (const s of [-1, 1]) {
      if (s < 0 || side) moved(p, little(like(C.felt, s < 0 ? "#f08a3c" : "#8fd3c3")), [s * gap / 2, 0.12, -0.35], [0, 180, 0], 1.25); // Upright the right gap is the robot's.
      for (let i = 0; i < 3; i++) p.thing({ name: "Balloon", how: "sway" }, () => { const x = s * (gap * 1.45 + (i - 1) * 0.34), y = 1.05 + (i % 2) * 0.38; p.add(lathe([[0, -0.26], [0.06, -0.24], [0.2, 0.02, 0.2], [0.13, 0.22, 0.12], [0, 0.26]], 16), BRIGHT[(i + (s > 0 ? 2 : 0)) % 5], [x, y, -0.2]).add(cord([[x, -0.1, -0.2], [x + 0.04, y / 2, -0.2], [x, y - 0.25, -0.2]], 0.008, 4), C.cream); });
    }
    return p; },
  // 3: a golden star that shines on each column.
  (side) => { const p = new Part("Star"); for (const s of [-1, 1]) p.add(starShape(0.44, 0.12), like(C.gold, { g: 0.55 }), [s * half(side), 1.95, 0.55]).add(bud(0.11, 8), C.lamp, [s * half(side), 1.95, 0.63]); return p; },
  // 4: flowers all along the front of the stage.
  (side) => { const p = new Part("Flower"), hw = half(side); for (let x = -hw + 0.45, i = 0; x <= hw - 0.4; x += 0.42, i++) { const y = -0.24 - (i % 2) * 0.12; for (let j = 0; j < 5; j++) { const a = (j / 5) * TAU + i; p.add(bud(0.075), BRIGHT[i % 5], [x + Math.cos(a) * 0.09, y + Math.sin(a) * 0.09, 1.66], Q, [1, 1, 0.45], true); } p.add(bud(0.06), C.lamp, [x, y, 1.69]); p.add(leafShape(0.2, 0.1), C.leaf2, [x + 0.19, y - 0.07, 1.62], [0, 0, -20]); } return p; },
];

// ---------- the hall ----------
function walls(side) {
  const p = new Part("House"), top = side ? 4.75 : 6.3;
  p.add(brick(36, 18, 0.2), WALL, [0, 4, -3.4]);
  // Gold pilasters, and between them the wallpaper's little gold drops.
  p.thing({ name: "House", how: "press" }, () => { for (let x = -15.6; x <= 15.6; x += 2.6) p.add(flat(0.26, top + 1, 0.08, 0.08), like(C.gold, "#d99a2b"), [x, (top - 1) / 2, -3.28]); });
  const drop = bud(0.07);
  for (let x = -11.7; x <= 11.7; x += 2.6) for (let j = 0; j < 6; j++) for (const dx of [-0.6, 0.1, 0.8]) p.add(drop, like(C.gold, "#c9973a"), [x + dx + (j % 2) * 0.35, -0.1 + j * 0.95, -3.28], Q, [0.8, 1.6, 0.3], true);
  p.add(brick(36, 3.2, 0.1), PANEL, [0, -2.6, -3.24]).add(box(36, 0.2, 0.22, 0.06), C.gold, [0, -0.98, -3.18]);
  for (let x = -10.4; x <= 10.4; x += 2.6) p.add(flat(1.9, 1.5, 0.08, 0.3), like(C.wood, "#9a5c30"), [x + 1.3, -2.05, -3.18]);
  // The edge of the painted ceiling: a cream cornice, red swags with gold tassels.
  p.add(brick(36, 7, 0.14), IVORY, [0, top + 3.6, -3.12]).add(box(36, 0.3, 0.45, 0.1), C.gold, [0, top + 0.13, -3]);
  const swag = [[-0.62, 0.05, 0.02], [-0.45, -0.28, 0.25], [0, -0.46, 0.3], [0.45, -0.28, 0.25], [0.62, 0.05, 0.02]];
  for (let i = -10; i <= 10; i++) p.add(plate(swag, 0.09, 0.03, LOW), i % 2 ? VELVET : PLUM, [i * 1.2, top, -3.04]).add(bud(0.1, 8), C.gold, [i * 1.2 + 0.6, top - 0.02, -2.98]).add(lathe([[0, -0.34], [0.08, -0.32, 0.02], [0.02, -0.1], [0, -0.1]], 8), C.gold, [i * 1.2 + 0.6, top - 0.02, -2.98]);
  for (let i = -5; i <= 5; i++) p.add(starShape(0.24, 0.06), C.gold, [i * 2.4, top + 0.8, -3.04]);
  // Wall lamps, and where the screen is wide the boxes.
  const lamp = new Part("Light", "press").add(can(0.15, 0.06, 0.02, 14), C.gold, [0, 0, 0], [90, 0, 0]).add(cord([[0, 0, 0], [0, -0.04, 0.22], [0, 0.04, 0.26]], 0.028), C.gold).add(lathe([[0, 0.02], [0.13, 0.05, 0.03], [0.06, 0.1], [0, 0.1]], 12), C.gold, [0, 0, 0.26]).add(bud(0.12, 10), C.lamp, [0, 0.22, 0.26], Q, [1, 1.35, 1]);
  if (side) { const b = balcony(); for (const [x, y, z, k] of boxes(side)) moved(p, b, [x, y, z], [0, -Math.sign(x) * 16, 0], k); for (const s of [-1, 1]) for (const y of [0.9, 3.3]) moved(p, lamp, [s * 5.95, y, -3.1]); }
  else for (const s of [-1, 1]) for (const y of [1.4, 4.3]) moved(p, lamp, [s * 3.75, y, -3.1]);
  return p;
}
/* The floor of the house under the first row: rows of red seats, and in many of them a soft somebody. */
const SEATS = [-1.2, -2.35].flatMap((z, r) => [...Array(13)].map((_, n) => { const i = n - 6; return { x: i * 1.42 + (r % 2) * 0.7, z, i, taken: (i * 7 + r * 3 + 100) % 5 }; }));
const TAKEN = SEATS.filter((s) => s.taken < 3 && Math.abs(s.x) < 7);
const furs = [C.cream, like(C.felt, "#b8753d"), like(C.felt, "#8fb8c8"), like(C.felt, "#e3a86a"), like(C.felt, "#c9d6a0")];
const pear = () => lathe([[0, -0.3], [0.3, -0.26, 0.12], [0.33, 0.02, 0.2], [0.22, 0.36, 0.12], [0, 0.42]], 16);
function floor(side) {
  const p = new Part(), back = plate([[-0.56, -0.45, 0.06], [0.56, -0.45, 0.06], [0.54, 0.34, 0.3], [-0.54, 0.34, 0.3]], 0.2, 0.08, LOW), rim = cord([[-0.52, -0.3, 0], [-0.49, 0.2, 0], [-0.3, 0.33, 0], [0, 0.35, 0], [0.3, 0.33, 0], [0.49, 0.2, 0], [0.52, -0.3, 0]], 0.03, 5, 1), knob = bud(0.09, 8), body = pear();
  p.thing({ name: "House", how: "press" }, () => p.add(brick(36, 0.3, 9), CARPET, [0, -0.9, -2.4]));
  for (const s of SEATS) p.thing({ name: "Chair", how: "press" }, () => { p.add(back, s.i % 2 ? VELVET : PLUM, [s.x, -0.3, s.z]).add(rim, C.gold, [s.x, -0.3, s.z + 0.12]).add(knob, C.gold, [s.x + 0.71, 0.06, s.z]); });
  for (const s of TAKEN) p.thing({ name: s.taken % 2 ? "Sheep" : "Rabbit", how: "hop" }, () => p.add(body, furs[(s.i + 12) % 5], [s.x, -0.04, s.z - 0.16], Q, [0.82, 0.82, 0.7]));
  for (const s of TAKEN) if (s.taken % 2) moved(p, rowHead(1, furs[(s.i + 12) % 5]), [s.x, -0.02, s.z - 0.16], Q, 0.92);
  return moved(p, seats(side), Q);
}
function seats(side) {
  const p = new Part(), gap = side ? 2.5 : 1.95;
  for (const x of [-gap, 0, gap]) p.thing({ name: "Chair", how: "press" }, () => {
    p.add(plate([[-0.7, -0.45, 0.06], [0.7, -0.45, 0.06], [0.68, 0.34, 0.34], [-0.68, 0.34, 0.34]], 0.24, 0.1), PLUM, [x, -0.04, 0.45]);
    p.add(plate([[-0.56, -0.4, 0.06], [0.56, -0.4, 0.06], [0.54, 0.22, 0.28], [-0.54, 0.22, 0.28]], 0.08, 0.035, LOW), VELVET, [x, -0.04, 0.57]);
    p.add(cord([[-0.62, -0.35, 0], [-0.59, 0.14, 0], [-0.4, 0.3, 0], [0, 0.34, 0], [0.4, 0.3, 0], [0.59, 0.14, 0], [0.62, -0.35, 0]], 0.032, 6), C.gold, [x, -0.04, 0.58]);
    for (const [a, b] of [[-0.28, 0.02], [0, 0.1], [0.28, 0.02], [-0.14, -0.2], [0.14, -0.2]]) p.add(bud(0.045), C.gold, [x + a, b - 0.04, 0.62], Q, [1, 1, 0.5]);
    for (const s of [-1, 1]) p.add(box(0.17, 0.62, 0.62, 0.07), C.darkwood, [x + s * 0.8, -0.26, 0.2]).add(bud(0.12, 10), C.gold, [x + s * 0.8, 0.09, 0.45]);
  });
  return p;
}

// ---------- the audience ----------
const eyes = (p, y, z, gap = 0.11) => { for (const s of [-1, 1]) p.add(bud(0.042, 8), C.navy, [s * gap, y, z], Q, 1, true).add(bud(0.014), C.lamp, [s * gap - 0.012, y + 0.018, z + Math.sign(z) * 0.034], Q, 1, true); };
// A small one for the boxes: white felt that each gets its own colour over, face toward +z.
function little(fur = like(C.felt, "#ffffff")) {
  const p = new Part("Rabbit", "hop").add(pear(), fur, [0, 0.14, 0], Q, [0.85, 0.85, 0.75]).add(ball(0.27, 14), fur, [0, 0.58, 0]);
  for (const s of [-1, 1]) p.add(ball(1, 10), fur, [s * 0.12, 0.94, -0.02], [0, 0, -s * 14], [0.075, 0.23, 0.055]).add(ball(1, 8), like(C.felt, "#ffb3b0"), [s * 0.12, 0.93, 0.025], [0, 0, -s * 14], [0.035, 0.16, 0.03]);
  eyes(p, 0.63, 0.24, 0.095);
  return p.add(ball(1, 10), like(C.felt, "#fff3e0"), [0, 0.5, 0.22], Q, [0.13, 0.095, 0.09]).add(bud(0.035), C.pink, [0, 0.54, 0.31]).add(ring(0.19, 0.13, 0.08, 0.03, 16), C.yellow, [0, 0.38, 0]);
}
const arm = () => new Part("Rabbit", "hop").pair(ball(1, 8), like(C.felt, "#ffffff"), [0.27, 0.06, 0.1], [-20, 0, 34], [0.085, 0.2, 0.095]);
// The three in the first row, from behind: a rabbit, a sheep, an elephant. Their faces are on the far side (-z).
const WHO = [
  { name: "Rabbit", fur: like(C.felt, "#e9c9a0"), soft: like(C.felt, "#f6a09a"), scarf: C.yellow },
  { name: "Sheep", fur: like(C.felt, "#fff3df"), soft: like(C.felt, "#6b4a3a"), scarf: C.teal },
  { name: "Elephant", fur: like(C.felt, "#8aa7c4"), soft: like(C.felt, "#f2a9a0"), scarf: C.orange },
];
const body = ({ name, fur, scarf }) => new Part(name, "hop").add(pear(), fur, [0, 0.16, 0], Q, [1.06, 1.05, 0.88]).add(ring(0.25, 0.17, 0.11, 0.045, 20), scarf, [0, 0.47, 0]).add(plate([[-0.08, 0, 0.02], [0.08, 0, 0.02], [0.11, -0.3, 0.05], [-0.02, -0.32, 0.05]], 0.05, 0.018, LOW), scarf, [0.1, 0.45, 0.24], [-10, 0, 8]);
function head(i) {
  const { name, fur, soft } = WHO[i], p = new Part(name, "hop");
  if (i === 0) {
    p.add(ball(0.33, 20), fur, [0, 0.72, 0]);
    for (const s of [-1, 1]) { const way = [[s * 0.12, 0.94, 0], [s * 0.17, 1.22, 0.02], [s * (s < 0 ? 0.22 : 0.3), 1.43, s < 0 ? 0.02 : 0.1]]; p.add(tube(way, 0.085, 0.095, { sides: 12, smooth: 4 }), fur).add(tube(way.map(([x, y, z]) => [x, y + 0.01, z - 0.07]), 0.035, 0.045, { sides: 8, smooth: 3 }), soft); }
    p.add(bud(0.08, 8), fur, [0, 1.05, 0.05], Q, [1.2, 0.8, 1]);
  } else if (i === 1) {
    p.add(lump(0.35, { seg: 22, swell: 0.3, lumps: 24, seed: 2 }), fur, [0, 0.74, 0]);
    for (const s of [-1, 1]) p.add(ball(1, 12), soft, [s * 0.4, 0.72, -0.02], [0, 0, s * 24], [0.17, 0.085, 0.07]).add(cord([[s * 0.17, 1.02, 0], [s * 0.3, 1.1, 0.01], [s * 0.36, 0.98, -0.01], [s * 0.3, 0.94, -0.02]], 0.035, 7), like(C.plank, "#e0b074"));
  } else {
    p.add(ball(0.33, 20), fur, [0, 0.72, 0]);
    for (const s of [-1, 1]) p.add(plate([[0, -0.24, 0.12], [0.34, -0.18, 0.16], [0.4, 0.16, 0.18], [0.18, 0.34, 0.14], [-0.04, 0.2, 0.08]], 0.08, 0.035, { steps: 2, rim: 1 }), fur, [s * 0.22, 0.74, 0.02], [0, -s * 16, 0], [s, 1, 1]).add(plate([[0.06, -0.14, 0.09], [0.26, -0.11, 0.11], [0.3, 0.1, 0.12], [0.15, 0.22, 0.09], [0.04, 0.12, 0.05]], 0.02, 0.006, LOW), soft, [s * 0.22, 0.74, 0.07], [0, -s * 16, 0], [s, 1, 1]);
    for (let k = -1; k <= 1; k++) p.add(cord([[k * 0.05, 1.02, 0], [k * 0.1, 1.14 - Math.abs(k) * 0.03, 0.01]], 0.022, 5, 0), fur);
    p.add(tube([[0, 0.66, -0.3], [0, 0.5, -0.45], [0, 0.34, -0.43], [0, 0.3, -0.52]], 0.09, 0.055, { sides: 10, smooth: 3 }), fur);
  }
  eyes(p, 0.78, -0.295, 0.12);
  if (i < 2) p.add(ball(1, 10), like(C.felt, "#fff3e0"), [0, 0.64, -0.28], Q, [0.15, 0.11, 0.1]).add(bud(0.04, 8), i ? C.navy : C.pink, [0, 0.69, -0.38]);
  return p;
}
const paws = ({ name, fur, soft }) => new Part(name, "hop").pair(ball(1, 12), fur, [0.36, 0.05, -0.12], [20, 0, 30], [0.1, 0.22, 0.11]).pair(ball(0.095, 12), soft, [0.41, 0.22, -0.17]);
// The heads in the rows behind, many at once: two kinds, each in its own colour.
const rowHead = (kind, fur = like(C.felt, "#ffffff")) => {
  const p = new Part(kind ? "Sheep" : "Rabbit", "hop").add(kind ? lump(0.27, { seg: 14, swell: 0.3, lumps: 18 }) : ball(0.26, 14), fur, [0, 0.27, 0]);
  for (const s of [-1, 1]) if (kind) p.add(ball(1, 10), fur, [s * 0.29, 0.27, 0], [0, 0, s * 22], [0.14, 0.07, 0.06]);
  else p.add(ball(1, 10), fur, [s * 0.11, 0.62, 0], [0, 0, -s * 10], [0.07, 0.22, 0.05]).add(ball(1, 8), like(C.felt, "#ffb3b0"), [s * 0.11, 0.61, 0.04], [0, 0, -s * 10], [0.03, 0.15, 0.025]);
  return p;
};

// ---------- the whole house, made beside the page ----------
/** Everything that stands: one shape each. side: the wide screen. */
export function worldShapes(side) {
  const hw = half(side), out = { wood: whole(building(side)).build([0, 0, 0], 0.7), walls: whole(walls(side)).build([0, 0, 0], 0), rows: floor(side).build([0, 0, 0], 0.4) };
  [-1, 1].forEach((s, i) => (out["curtain" + i] = whole(curtain(s, hw)).build([0, 0, 0], 0)));
  // What a star of today brings, built into what is there already: one shape on the stage, and the first row once more.
  for (const [key, list] of [["new1", [0]], ["new3", [0, 2]], ["new4", [0, 2, 3]]]) out[key] = list.reduce((p, i) => moved(p, GIFTS[i](side), Q), new Part()).build([0, 0, 0], 0);
  out.rowsNew = moved(floor(side), GIFTS[1](side), Q).build([0, 0, 0], 0.4);
  return out;
}

// ---------- small things the game needs on the stage ----------
export const trolley = (app, up) => {
  const g = new Group();
  const put = (key, part) => { const m = new Mesh(shape(key, part), app.stage.paint.solid); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  put("th-deck", () => new Part("Table", "press").add(lathe([[0, 0.17], [0.56, 0.17, 0.03], [0.63, 0.29, 0.05], [0.6, 0.36, 0.02], [0, 0.36]], 32), IVORY).add(ring(0.645, 0.58, 0.075, 0.028, 32), C.gold, [0, 0.265, 0]).add(ring(0.44, 0.39, 0.012, 0.003, 32), C.gold, [0, 0.364, 0]));
  const axle = put("th-axle", () => { const p = new Part("Wheel").add(can(0.035, 1.24, 0.01, 8), C.navy, [0, 0, 0], [0, 0, 90]); for (const s of [-1, 1]) { p.add(can(0.165, 0.11, 0.04, 20), C.navy, [s * 0.62, 0, 0], [0, 0, 90]).add(can(0.065, 0.13, 0.02, 12), C.gold, [s * 0.63, 0, 0], [0, 0, 90]); for (let i = 0; i < 3; i++) p.add(box(0.125, 0.3, 0.035, 0.012, 0), C.plank, [s * 0.62, 0, 0], [i * 60, 0, 0], 1, true); } return p; });
  axle.position.y = 0.165; up.add(g); return { g, axle };
};
/* The card: cream, a navy rim, two brass eyes where the cords hold it. w × h. */
export function card(app, w, h) {
  const p = new Part().add(plate(rect(w + 0.16, h + 0.16, 0.24), 0.08, 0.03), C.navy, [0, 0, -0.04]).add(plate(rect(w, h, 0.18), 0.08, 0.03, { back: false }), like(C.cream, { g: 0.12 }), [0, 0, 0]);
  for (const s of [-1, 1]) p.add(ring(0.09, 0.045, 0.04, 0.012, 14), C.gold, [s * w * 0.38, h / 2 - 0.02, 0.06], [90, 0, 0]);
  const m = new Mesh(p.build([0, 0, 0], 0), app.stage.paint.solid); m.receiveShadow = false; m.userData.deaf = true; return m;
}
export const cords = () => new Part("Rope").add(can(0.022, 1, 0.005, 8), C.gold, [-1, 0.5, 0]).add(can(0.022, 1, 0.005, 8), C.gold, [1, 0.5, 0]);
export const lamp = () => new Part().add(plate(rect(1, 1, 0.3), 0.03, 0.01, { back: false }), like(C.yellow, { g: 0.45 }));
export const rope = () => { const p = new Part("Rope", "swing").add(cord([[0, 0, 0], [0, 2.3, 0]], 0.038, 8, 0), C.gold).add(lathe([[0, -0.3], [0.14, -0.3, 0.03], [0.07, -0.05, 0.04], [0.095, 0.03, 0.03], [0, 0.08]], 16), VELVET).add(ring(0.085, 0.04, 0.05, 0.02, 14), C.gold, [0, -0.05, 0]); for (let i = 0; i < 10; i++) p.add(ring(0.055, 0.03, 0.035, 0.012, 10), like(C.gold, "#ffe27a"), [0, 0.14 + i * 0.2, 0], [14, 0, 0], 1, true); return p; };
/* Where his things wait. Upright one long table in front of the stage; sideways two little side stages that belong to the house. */
export function shelves(app, spots, long) {
  const p = new Part("Table", "press");
  if (long) {
    const [, y, z] = spots[0];
    p.add(box(6.1, 0.2, 1.5, 0.08), IVORY, [0, y - 0.1, z]).add(box(6.16, 0.09, 1.56, 0.04, 1), C.gold, [0, y - 0.19, z]);
    for (let i = -5; i <= 5; i++) p.add(plate([[-0.27, 0.05, 0.02], [-0.2, -0.16, 0.14], [0, -0.23, 0.1], [0.2, -0.16, 0.14], [0.27, 0.05, 0.02]], 0.07, 0.025, LOW), WALL, [i * 0.54, y - 0.27, z + 0.7]).add(bud(0.045), C.gold, [i * 0.54, y - 0.46, z + 0.73]);
    for (const x of [-2.75, -0.98, 0.98, 2.75]) p.add(lathe([[0, -0.82], [0.1, -0.8, 0.03], [0.05, -0.68], [0.11, -0.42, 0.1], [0.07, -0.24], [0.1, -0.2], [0, -0.2]], 16), C.gold, [x, y, z + 0.45]);
  } else for (const x of new Set(spots.map((s) => s[0]))) {
    const floors = spots.filter((s) => s[0] === x), z = floors[0][2], low = -2.7, top = 3.45, w = 1.9;
    p.add(sheet(48, 6, (u, v) => [x + (u - 0.5) * w, mix(low, top, v), z - 0.86 + Math.sin(u * 7 * TAU) * mix(0.1, 0.06, v)], (a, b, c, u) => { const k = 0.7 + 0.45 * (Math.sin(u * 7 * TAU) + 1) / 2; return [k, k, k]; }), VELVET);
    for (const s of [-1, 1]) p.add(can(0.09, top - low, 0.03, 14), IVORY, [x + s * 1.02, (top + low) / 2, z - 0.72]).add(bud(0.15, 10), C.gold, [x + s * 1.02, top + 0.16, z - 0.72]).add(ring(0.13, 0.07, 0.08, 0.03, 16), C.gold, [x + s * 1.02, top - 0.1, z - 0.72]);
    p.add(plate([...[...Array(9)].map((_, i) => [Math.cos(Math.PI * (1 - i / 8)) * 0.82, top + Math.sin(Math.PI * (i / 8)) * 0.2, i && i < 8 ? 0 : 0.02]), ...[...Array(9)].map((_, i) => [Math.cos(Math.PI * (i / 8)) * 1.12, top + Math.sin(Math.PI * (i / 8)) * 0.62, i && i < 8 ? 0 : 0.02])], 0.2, 0.03, { steps: 1, rim: 1, back: false }), IVORY, [x, 0, z - 0.7]).add(starShape(0.2, 0.08), C.gold, [x, top + 0.42, z - 0.57]);
    for (const [, y] of floors) p.add(box(1.92, 0.16, 1.4, 0.07), IVORY, [x, y - 0.08, z - 0.1]).add(box(1.98, 0.09, 0.12, 0.04, 1), C.gold, [x, y - 0.08, z + 0.6]).add(lathe([[0, -0.55], [0.45, -0.4, 0.15], [0.9, -0.16, 0.05], [0.94, -0.15], [0, -0.15]], 24, 0.5), WALL, [x, y, z - 0.1], [0, -90, 0], [0.65, 1, 1]).add(starShape(0.14), C.gold, [x, y - 0.3, z + 0.54]);
  }
  const m = new Mesh(whole(p).build(), app.stage.paint.solid); m.receiveShadow = true; return m;
}

/** The house is made while he is still at home. */
export const ahead = (wide) => prebake(import.meta.url, "worldShapes", wide);

/* The place itself, and what the game moves in it. wideFirst: the screen is wide as he opens it. */
export async function theatre(app, wideFirst = false) {
  const group = new Group(), S = app.stage.paint.solid, house = solid(S.isMeshPhysicalMaterial), /* the same paint once more, so that the hall can grow dark */ M = new Matrix4(), white = new Color(1, 1, 1);
  const worlds = new Map(), here = import.meta.url, scenesAt = new URL("./theatre-scenes.js", import.meta.url).href;
  const world = async (side) => { if (!worlds.has(side)) { const w = await bake(here, "worldShapes", side); if (!worlds.has(side)) worlds.set(side, w); } return worlds.get(side); };
  const worldNow = (side) => worlds.get(side) || worlds.set(side, worldShapes(side)).get(side); // Turned before the other one was ready.
  await world(wideFirst);
  const part = (to = group, paint = S, shade = true) => { const m = new Mesh(undefined, paint); m.castShadow = m.receiveShadow = shade; to.add(m); return m; };
  const wood = part(), curtains = [-1, 1].map(() => part()), wall = part(group, house, false), hung = new Many(shape("th-lantern", lantern, 0), S, 2);
  hung.frustumCulled = false; hung.userData.name = "Light"; group.add(hung);
  // What is behind the curtain: drawn only while the curtain is apart.
  const behind = new Group(); behind.visible = false;
  const blind = part(behind, S, false), nearCut = part(behind, S, false), turner = part(behind, S, false), deep = part(behind), backWaves = part(behind, S, false), frontFlat = part(behind, S, false), stand = part(behind); group.add(behind);
  blind.position.set(0, 3.55, -2.36); stand.position.set(0, 0, -0.6);
  const bits = new Many(shape("th-bit-none", () => new Part().add(ball(0.01, 4), C.lamp), 0), S, 24), dummy = new Object3D(), tone = new Color(); bits.frustumCulled = false; behind.add(bits);
  // Shells along the edge: each blinks by its own colour.
  const feet = new Many(shape("th-shell", shellLamp), S, 9), footAt = [...Array(9)].map(() => new Vector3());
  feet.castShadow = true; feet.frustumCulled = false; feet.userData.name = "Light"; group.add(feet);
  // The house: the floor and the first row go where the screen wants them; the guests in it can be touched.
  const hall = new Group(); group.add(hall);
  const rows = part(hall, house, false), extra = part(group, S, false), gifts = [0, 1, 2, 3].map(() => Object.assign(new Object3D(), { visible: false })); // Which of the four are there.
  const guests = WHO.map((who, i) => {
    const g = part(hall, house, false), arms = part(g, house, false);
    g.geometry = shape("th-guest" + i, () => moved(body(who), head(i), Q), 0.6); arms.geometry = shape("th-paws" + i, () => paws(who)); arms.position.y = 0.3;
    return { g, arms, name: who.name, turn: 0, to: 0, clap: 0, look: 0 };
  });
  // Those in the boxes, all one shape, each its own colour; and the heads in the rows behind.
  const folk = new Many(shape("th-little", little, 0), house, 4), hands = new Many(shape("th-arm", arm, 0), house, 4);
  folk.frustumCulled = hands.frustumCulled = false; folk.userData.name = hands.userData.name = "Rabbit"; group.add(folk, hands);
  [C.cream, like(C.felt, "#f08a3c"), like(C.felt, "#7cc4f4"), like(C.felt, "#ffd27a")].forEach((paint, i) => { const c = new Color(paint.c); folk.setColorAt(i, c); hands.setColorAt(i, c); });
  const heads = [0].map((kind) => { const list = TAKEN.filter((s) => !(s.taken % 2)), m = new Many(shape("th-row" + kind, () => rowHead(kind), 0), house, list.length); m.frustumCulled = false; m.userData.name = kind ? "Sheep" : "Rabbit"; list.forEach((s, i) => m.setColorAt(i, new Color(furs[(s.i + 12) % 5].c))); m.list = list; hall.add(m); return m; });
  // His stars stay: a little golden one beside the medallion for each.
  const studs = new Many(shape("th-stud", () => new Part("Star").add(plate(star(0.25, 0.14, 0.03), 0.08, 0.03), like(C.gold, { g: 0.45 }))), S, 8), studAt = [...Array(8)].map((_, i) => new Vector3((i % 2 ? 1 : -1) * (1.08 + Math.floor(i / 2) * 0.52), 4.2 - Math.floor(i / 2) * 0.17, 0.8));
  studAt.forEach((a, i) => studs.setMatrixAt(i, M.makeTranslation(a.x, a.y, a.z))); studs.count = 0; studs.userData.name = "Star"; group.add(studs);
  // Light that is only added: what finds the actor, the footlights' glow on the hem, a pool for each thing that waits.
  const glows = () => unlit({ blending: AdditiveBlending, transparent: true, depthWrite: false });
  const beam = new Mesh(new Part().add(lathe([[1.05, 0.02], [0.14, 3.3]], 28), like(C.white, "#333333")).add(lathe([[0.02, 0.025], [1.05, 0.02]], 28), like(C.white, "#585858")).build([0, 0, 0], 0), glows());
  const hem = new Mesh(undefined, glows()), pool = new Mesh(undefined, glows());
  beam.visible = false; group.add(beam, hem, pool);
  const hemShape = (side) => { const X = half(side) - 0.2, gap = side ? 0.78 : 0.72, lit = (x) => 0.45 + 0.55 * Math.cos((Math.PI * x) / gap) ** 2; return shape("th-hem-" + side, () => new Part().add(sheet(56, 5, (u, v) => [(u * 2 - 1) * X, v * 1.15, 0.3], (x, y, z, u, v) => { const k = lit(x) * (1 - v) ** 2; return [k, k, k]; }), like(C.white, "#7a3c14")).add(sheet(56, 3, (u, v) => [(u * 2 - 1) * X, 0.012, 1.4 - v * 1.05], (x, y, z, u, v) => { const k = lit(x) * (1 - v); return [k, k, k]; }), like(C.white, "#5a3410")), 0); };
  /** Where the things wait: a pool of warm light under each. */
  const pools = (spots) => {
    const p = new Part();
    for (const [x, y, z] of spots) p.add(sheet(28, 4, (u, v) => [x + Math.cos(u * TAU) * 1.02 * v, y + 0.015, z + Math.sin(u * TAU) * 0.72 * v], (a, b, c, u, v) => { const k = 1 - v ** 2; return [k, k, k]; }), like(C.white, "#6e5a30")).add(lathe([[0.9, 0.02], [0.3, 2.1]], 24), like(C.white, "#0d0a05"), [x, y, z]);
    pool.geometry?.dispose(); pool.geometry = p.build([0, 0, 0], 0);
  };
  let side = wideFirst, name = "meadow", place_ = SCENES.meadow, seatsIn = [], gifted = 0, last = 0, joltWas = 0, stale = true, prepared = false;
  // The places behind the curtain are made beside the page, before he has read the first card.
  const scenes = new Map(), waiting = new Set();
  const ready = (next, wide) => { const key = next + wide; if (!scenes.has(key) && !waiting.has(key)) { waiting.add(key); bake(scenesAt, "sceneShapes", next, wide).then((w) => scenes.has(key) || scenes.set(key, w)).catch(() => {}).finally(() => waiting.delete(key)); } };
  const prepare = (wide) => { for (const n of Object.keys(SCENES)) ready(n, wide); };
  const show = (next = name) => {
    name = next; stale = false; place_ = SCENES[name]; beam.material.color.set(place_.beam); const key = name + side, w = scenes.get(key) || scenes.set(key, sceneShapes(name, side)).get(key);
    for (const [m, k] of [[blind, "blind"], [nearCut, "near"], [turner, "turner"], [deep, "deep"], [stand, "stand"], [bits, "bits"]]) m.geometry = w[k];
    stand.visible = false; bits.count = place_.n; bits.userData.name = place_.bit;
    for (let i = 0; i < place_.n; i++) bits.setColorAt(i, tone.set(place_.colours[i % place_.colours.length])); bits.instanceColor.needsUpdate = true;
    backWaves.visible = frontFlat.visible = !!place_.waves; if (place_.waves) { backWaves.geometry = w.back; frontFlat.geometry = w.front; }
  };
  const swings = [new Spring(0, 0.85, 0.05), new Spring(0, 0.92, 0.05)];
  /** Each picture: the thuds, the heads that turn to one another, what moves behind the curtain. up: the waves, 0 gone, 1 there. */
  const live = (time, who, up, open) => {
    const dt = clamp(time - last, 0, 0.05); last = time;
    // A thud: the picture's jolt gains strength only when something lands.
    const shaken = app.stage.eye.jolt, strength = Math.hypot(shaken.v, shaken.x * shaken.stiff * TAU);
    if (strength > joltWas + 0.3) { swings[0].kick(1.1); swings[1].kick(-0.9); } joltWas = strength;
    swings.forEach((w, i) => { dummy.position.set(...where(half(side))(i ? 1 : -1)); dummy.rotation.set(0, 0, w.step(dt) * 0.8 + Math.sin(time * 0.9 + i * 2) * 0.02); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); hung.setMatrixAt(i, dummy.matrix); }); hung.instanceMatrix.needsUpdate = true;
    guests.forEach((a, i) => {
      // Now and then one turns to the one beside it, and they look at each other.
      const beat = Math.floor((time + i * 1.3) / 3.4) % 4, to = beat === 1 ? [-0.85, 0.85, 0.8][i] : beat === 3 ? [-0.6, -0.85, 0.85][i] : 0;
      a.look += (to - a.look) * Math.min(1, dt * 3.5); // The game turns it so far.
    });
    curtains.forEach((c) => (c.scale.z = 1 + clamp(open) * 0.9)); // Drawn aside, the folds stand deeper.
    hem.visible = open < 0.9; pool.visible = open < 0.5; hem.scale.y = Math.max(0.05, 1 - clamp(open)); hem.material.color.setScalar(0.85 + Math.sin(time * 2.3) * 0.08);
    if (!prepared && time > 1) { prepared = true; prepare(side); } // The places are made while he reads his first card.
    behind.visible = open > 0.01; if (!behind.visible) return;
    if (stale) show();
    // The near layer rises into place before the far one, and then drifts against it.
    const X = half(side), slide = (1 - clamp(open)) ** 2;
    nearCut.position.set(-Math.sin(time * 0.43) * 0.1, -slide * 1.6, -2);
    place_.turn(time, X, turner);
    for (let i = 0; i < place_.n; i++) { dummy.position.set(0, 0, 0); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); place_.move(i, time, X, who, dummy); dummy.updateMatrix(); bits.setMatrixAt(i, dummy.matrix); }
    bits.instanceMatrix.needsUpdate = true;
    if (place_.waves) { frontFlat.visible = backWaves.visible = up > 0.02; const sea = Math.sin(time * 2.6); frontFlat.position.set(sea * 0.14, (up - 1) * 0.75 + sea * sea * 0.04, -0.12); backWaves.position.set(-sea * 0.2, (up - 1) * 0.95, -1.15); }
  };
  const furnish = () => { const w = worlds.get(side); if (!w) return; extra.visible = gifted > 0; extra.geometry = w[gifted > 3 ? "new4" : gifted > 2 ? "new3" : "new1"]; rows.geometry = gifted > 1 ? w.rowsNew : w.rows; };
  /** How much of what a star of today brought is there. */
  const gift = (n) => { gifted = Math.min(n, gifts.length); gifts.forEach((m, i) => (m.visible = i < gifted)); furnish(); };
  /** Upright or sideways: the opening, the curtain, the shells and the house around it. */
  const size = (next) => {
    side = next; const hw = half(side), w = worldNow(side);
    wood.geometry = w.wood; wall.geometry = w.walls; furnish();
    curtains.forEach((c, i) => { c.geometry = w["curtain" + i]; c.position.set((i ? 1 : -1) * (hw - 0.2), 3.5, 0.08); });
    hem.geometry = hemShape(side);
    feet.count = side ? 9 : 7; const gap = side ? 0.78 : 0.72;
    footAt.forEach((a, i) => { a.set((i - (feet.count - 1) / 2) * gap, 0, 1.45); feet.setMatrixAt(i, M.makeTranslation(a.x, a.y, a.z)); feet.setColorAt(i, white); });
    feet.instanceMatrix.needsUpdate = feet.instanceColor.needsUpdate = true;
    guests.forEach((a, i) => a.g.position.set((i - 1) * (side ? 2.5 : 1.95), -0.12, 0.05));
    seatsIn = boxes(side); folk.count = hands.count = seatsIn.length;
    stale = true; prepared = false; if (behind.visible) show();
  };
  /** Those in the boxes and in the rows, each picture. cheer: they clap, jump and bob. */
  const turnedBy = new Quaternion(), big = new Vector3(), at = new Vector3(), UP = new Vector3(0, 1, 0), seat = new Matrix4(), lift = new Matrix4(), clap = new Matrix4();
  const crowd = (time, cheer) => {
    seatsIn.forEach(([x, y, z, k], i) => {
      const jump = cheer ? Math.abs(Math.sin(time * 8 + i * 1.9)) * 0.3 * k : Math.sin(time * 1.6 + i * 2.1) * 0.02;
      seat.compose(at.set(x - Math.sign(x) * 0.08 * k, y + 0.36 * k + jump, z - 0.02), turnedBy.setFromAxisAngle(UP, -Math.sign(x) * (side ? 0.55 : 0.3) + Math.sin(time * 0.7 + i * 3) * 0.25), big.setScalar(1.15 * k)); folk.setMatrixAt(i, seat);
      clap.makeRotationX(cheer ? -1.1 - Math.abs(Math.sin(time * 13 + i)) * 0.8 : 0); hands.setMatrixAt(i, seat.multiply(lift.makeTranslation(0, 0.22, 0)).multiply(clap));
    });
    folk.instanceMatrix.needsUpdate = hands.instanceMatrix.needsUpdate = true;
    for (const m of heads) {
      m.list.forEach((s, i) => {
        const n = s.x * 1.7 + s.z, jump = cheer ? Math.abs(Math.sin(time * 9 + n)) * 0.22 : Math.sin(time * 1.4 + n) * 0.015, turn = clamp((Math.sin(time * 0.45 + n * 2.3) - 0.55) * 4) * (i % 2 ? 0.85 : -0.85);
        dummy.position.set(s.x, jump - 0.02, s.z - 0.16); dummy.rotation.set(0, turn, turn * 0.15); dummy.scale.setScalar(0.92); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    }
  };
  /** The house lights: 1 up, 0 down. Warm either way, never black. */
  const lights = (k) => { house.color.setRGB(0.34 + 0.76 * k, 0.3 + 0.72 * k, 0.32 + 0.68 * k); house.glow.value = 0.45 + 0.55 * k; };
  lights(1);
  const place = { group, light: { sky: ["#3f6a6c", "#14343a"], ground: "#8a655c", sun: ["#ffe9cb", 3.1, [2.5, 6, 7]], lamps: [[[-5, 4, 4], 2.2, 2.5], [[0, 2, 5], 1.4, 3]], shade: 6 }, floor: { size: 8, high: () => 0 }, spots: {}, toys: [] };
  world(!wideFirst).catch(() => {});
  const close = () => { house.dispose(); for (const m of [beam, hem, pool]) m.material.dispose(); for (const set of [...scenes.values(), ...worlds.values()]) for (const g of Object.values(set)) g.dispose?.(); beam.geometry.dispose(); pool.geometry?.dispose(); };
  return { place, group, curtains, feet, footAt, blind, stand, show, live, scene: () => place_, where: () => name, size, pools, hall, gift, gifts, guests, crowd, lights, studs, studAt, beam, close };
}
