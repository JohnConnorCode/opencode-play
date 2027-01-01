/* What the races are built of, beyond the kit: the towers and what stands on them, the board's pictures, the ramp and what is jumped over, the arch, the flags, the animals.
   Shapes only (Part): nothing here touches the page, so the other worker can make the land with them too. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, brick, can, lathe, plate, rect, ring, sheet, star, tube } from "../engine/shape.js";
import { fit, ink } from "../engine/print.js";
import { places } from "./race-rules.js";

const UP = [90, 0, 0], PI = Math.PI;
export const CLOTH = [like(C.felt, "#12918b"), like(C.felt, "#f4661b"), like(C.felt, "#7a5bd0")];
const DOTS = [C.red, C.blue, C.teal, C.orange, C.violet];

// ---------- amounts, to be read from the front ----------
const dot = (r, kind) => (kind === 1 ? plate(star(r * 1.25, r * 0.66, r * 0.16), r * 0.8, r * 0.2, { back: false }) : kind === 2 ? ring(r * 1.05, r * 0.42, r * 0.7, r * 0.18, 6) : lathe([[r, 0], [r * 0.93, r * 0.45, 0.6], [r * 0.55, r * 0.78], [0, r * 0.9]]));
const dotOn = (p, shape, paint, at, kind) => p.add(shape, paint, at, kind === 1 ? [0, 0, 0] : UP);
/** Where n things lie, five to a row: [[x, y], …] and how big one may be. */
export function grid(n, w, h, across = Math.min(5, Math.max(1, n))) {
  const rows = Math.ceil(n / across), r = Math.min(w / across, h / rows, 0.8) * 0.42, step = r / 0.42;
  return { r, at: [...Array(n)].map((_, i) => [(((i % across) - (Math.min(across, n - Math.floor(i / across) * across) - 1) / 2) * step), ((rows - 1) / 2 - Math.floor(i / across)) * step]) };
}
// A rod of ten: one bar with nine grooves. A cube alone is as wide as the rod.
function rod(p, u, x, y, z, paint) {
  p.add(box(u * 0.92, u * 9.9, u * 0.8, u * 0.2, 1), paint, [x, y, z]);
  for (let i = 1; i < 10; i++) p.add(brick(u * 0.95, u * 0.09, u * 0.06), C.navy, [x, y + (i - 5) * u * 0.98, z + u * 0.4]);
}
const cube = (p, u, x, y, z, paint) => p.add(box(u * 0.92, u * 0.92, u * 0.8, u * 0.2, 1), paint, [x, y, z]);
/** Tens as rods, ones as cubes in a column beside them. */
export function rods(p, n, cx, cy, w, h, z = 0) {
  const tens = Math.floor(n / 10), ones = n % 10, cols = tens + Math.ceil(ones / 5), u = Math.min(h / 10, w / (cols * 1.3 + 0.6));
  let x = cx - (cols * 1.3 + (tens && ones ? 0.6 : 0)) * u / 2 + u * 0.65;
  for (let i = 0; i < tens; i++, x += u * 1.3) rod(p, u, x, cy, z, C.blue);
  if (tens) x += u * 0.6;
  for (let i = 0; i < ones; i++) cube(p, u, x + Math.floor(i / 5) * u * 1.3, cy + (i % 5 - 2) * u * 1.15, z, C.orange);
  return p;
}
/** Thousands as big cubes, hundreds as plates, tens as rods, ones as cubes: each pile staggered, the biggest first. */
export function piles(p, n, cx, cy, w, h, z = 0) {
  const d = places(n), wide = [10, 10, 1.2, 1.2], cols = d.map((k, i) => (k ? wide[i] + (k - 1) * (i < 2 ? 2.4 : 1.5) : 0)).filter(Boolean), u = Math.min(h / 15, w / (cols.reduce((a, b) => a + b, 0) + (cols.length - 1) * 2));
  let x = cx - (cols.reduce((a, b) => a + b, 0) + (cols.length - 1) * 2) * u / 2;
  d.forEach((k, i) => {
    if (!k) return;
    for (let j = 0; j < k; j++) {
      const back = (k - 1 - j), zz = z - back * u * 0.3;
      if (i < 2) {
        const px = x + u * (5 + j * 2.4), py = cy + u * (back * 1.6 - (k - 1) * 0.8);
        p.add(box(u * 10, u * 10, u * (i ? 0.9 : 2.4), u * 0.5, 1), i ? C.green : C.red, [px, py, zz]);
        if (!i) p.add(sheet(1, 1, (a, b) => [px - u * 5 + a * u * 10 + b * u * 2, py + u * 5 + b * u * 1.6, zz - b * u]), C.dark);
        for (const s of [-1, 1]) p.add(brick(u * 9.4, u * 0.22, u * 0.1), C.cream, [px, py + s * u * 1.7, zz + u * (i ? 0.47 : 1.22)]).add(brick(u * 0.22, u * 9.4, u * 0.1), C.cream, [px + s * u * 1.7, py, zz + u * (i ? 0.47 : 1.22)]);
      } else if (i === 2) rod(p, u * 1.2, x + u * (0.6 + j * 1.5), cy, zz, C.blue);
      else cube(p, u * 1.4, x + u * 0.6, cy + (j - (k - 1) / 2) * u * 2, z, C.orange);
    }
    x += (wide[i] + (k - 1) * (i < 2 ? 2.4 : 1.5) + 2) * u;
  });
  return p;
}
/** An amount as it lies on a plate w wide and h high. */
export function amount(p, n, cx, cy, w, h, { z = 0, kind = 0, paint = DOTS[0] } = {}) {
  if (n > 99) return piles(p, n, cx, cy, w, h, z);
  if (n > 20) return rods(p, n, cx, cy, w, h, z);
  const g = grid(n, w, h), shape = dot(g.r, kind);
  g.at.forEach(([x, y]) => dotOn(p, shape, paint, [cx + x, cy + y, z], kind));
  return p;
}
/** A number in the very middle of a board wide × tall, bold: laid a few times, a hair apart. */
export function numeral(p, n, x, y, z, wide, tall, { high = 9, bold = 0.02, paint = C.navy } = {}) {
  const [l, r, low, top] = ink(String(n)), size = Math.min(high, wide / (r - l), tall / (top - low)), one = fit(String(n), wide, tall, { high: size, paint, thick: 0.08, round: 0.01 }), b = bold * size;
  for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) p.join(one, [x + dx * b, y + dy * b, z]);
  return p;
}

// ---------- a tower: three soft blocks, and its answer on a plate in front ----------
export const TALL = 2.34;
export const blocks = (i) => [[1.96, 0.82, 1.3, 0.41], [1.84, 0.78, 1.22, 1.21], [1.72, 0.7, 1.14, 1.95]].map(([w, h, d, y], k) => ({ y, part: new Part("Box").add(box(w, h, d, 0.22, 2), CLOTH[(i + (k === 1 ? 1 : 0)) % 3]).add(box(w * 0.2, h * 1.03, d * 1.03, 0.06, 1), C.linen, [(k - 1) * w * 0.3, 0, 0]), w, h, d }));
/** The plate and what stands on it, its middle at 0. form: how the answer is shown. */
export function face(n, form, kind) {
  const p = new Part("Box").add(plate(rect(1.72, 1.5, 0.3), 0.12, 0.045), C.navy).add(plate(rect(1.58, 1.36, 0.25), 0.05, 0.018, { back: false }), C.cream, [0, 0, 0.05]);
  if (form === "show" || form === "more") amount(p, n, 0, 0, 1.4, 1.16, { z: 0.09, kind });
  else if (form === "rods") rods(p, n, 0, 0, 1.4, 1.18, 0.14);
  else if (form === "pile") piles(p, n, 0, 0, 1.44, 1.2, 0.14);
  else numeral(p, n, 0, 0, 0.09, 1.3, 1, { high: 1.1 });
  return p;
}

// ---------- the board over the road ----------
export const BOARD = { wide: 7.1, high: 2.7, y: 4.65 };
export function frame() {
  const { wide: w, high: h, y } = BOARD, p = new Part("Sign");
  p.add(plate(rect(w, h, 0.55), 0.18, 0.06), C.navy, [0, y, 0]).add(plate(rect(w - 0.26, h - 0.26, 0.45), 0.06, 0.02, { back: false }), C.cream, [0, y, 0.1]);
  for (const s of [-1, 1]) {
    p.add(can(0.15, y + h / 2 + 0.3, 0.04), C.post, [s * 4.05, (y + h / 2 + 0.3) / 2, -0.05]).add(ball(0.21), C.brass, [s * 4.05, y + h / 2 + 0.38, -0.05]).add(lathe([[0, 0], [0.34, 0, 0.05], [0.24, 0.22, 0.08], [0, 0.26]]), C.stone, [s * 4.05, 0, -0.05]);
    for (const dy of [h / 2 - 0.3, -h / 2 + 0.3]) p.add(tube([[s * 4.05, y + dy + 0.25, 0], [s * 3.75, y + dy + 0.04, 0.06], [s * (w / 2 - 0.2), y + dy, 0.1]], 0.04, 0.04, { smooth: 3 }), C.plank).add(ball(0.08), C.brass, [s * (w / 2 - 0.2), y + dy, 0.14]);
  }
  return p;
}
const tile = (p, x, y, w, h, paint, z = 0.15) => p.add(plate(rect(w, h, 0.22), 0.07, 0.025, { back: false }), paint, [x, y, z]);
/** What the board asks, its middle at [0, 0]. q: one question of race-rules.js. */
export function question(q, kind) {
  const p = new Part("Sign"), Z = 0.19;
  if (q.form === "count") amount(p, q.n, 0, 0, 6, 2.1, { z: Z, kind });
  else if (q.form === "show" || q.form === "rods" || q.form === "pile") numeral(p, q.n, 0, 0, Z, 5.6, 1.7, { high: 2.1 });
  else if (q.form === "tens") rods(p, q.n, 0, 0, 6, 2.15, 0.24);
  else if (q.form === "big") piles(p, q.n, 0, 0, 6.2, 2.15, 0.24);
  else if (q.form === "join") {
    q.shown.forEach((n, i) => amount(p, n, i ? 1.75 : -1.75, 0, 2.5, 2, { z: Z, kind, paint: DOTS[i] }));
    p.add(box(0.7, 0.2, 0.12, 0.09, 1), C.navy, [0, 0, Z]).add(box(0.2, 0.7, 0.12, 0.09, 1), C.navy, [0, 0, Z]);
  } else if (q.form === "less") {
    // All there were; the gone ones are only hollow places, struck through.
    const [all, gone] = q.shown, g = grid(all, 6, 2.1, Math.min(10, all > 10 ? Math.ceil(all / 2) : all)), shape = dot(g.r, 0);
    g.at.forEach(([x, y], i) => { if (i < all - gone) dotOn(p, shape, DOTS[0], [x, y, Z], 0); else p.add(ring(g.r, g.r * 0.72, 0.05, 0.015), C.slate, [x, y, Z], UP).add(box(g.r * 2.5, g.r * 0.34, 0.08, g.r * 0.15, 1), C.navy, [x, y, Z + 0.05], [0, 0, 45]); });
  } else if (q.form === "more") {
    // Stairs, and a star on the highest: the most.
    [0.6, 1.1, 1.65].forEach((h, i) => p.add(box(0.9, h, 0.14, 0.16, 2), DOTS[i + 1], [(i - 1) * 1.05 - 0.3, h / 2 - 1.05, Z]));
    p.add(plate(star(0.45, 0.24, 0.07), 0.12, 0.04), C.gold, [1.85, 0.55, Z + 0.03]);
  } else if (q.form === "row") q.shown.forEach((n, i) => {
    const x = (i - 1.5) * 1.58;
    tile(p, x, 0, 1.42, 1.5, n === null ? C.orange : C.white);
    if (n === null) tile(p, x, 0, 1.12, 1.2, like(C.cream, "#ffd9a8"), 0.18); else numeral(p, n, x, 0, 0.22, 1.1, 1.05, { high: 1.15 });
  });
  return p;
}

/** Where to point while the board is counted out to him: [[x, y, the number to say or null], …], in the measure of question(). */
export function spots(q) {
  const run = (list, from = 0) => list.map(([x, y], i) => [x, y, from + i + 1]);
  if (q.form === "count" && q.n <= 20) return run(grid(q.n, 6, 2.1).at);
  if (q.form === "join") return q.shown.flatMap((n, i) => run(grid(n, 2.5, 2).at.map(([x, y]) => [x + (i ? 1.75 : -1.75), y]), i ? q.shown[0] : 0));
  if (q.form === "less") { const all = q.shown[0]; return run(grid(all, 6, 2.1, Math.min(10, all > 10 ? Math.ceil(all / 2) : all)).at.slice(0, q.n)); }
  if (q.form === "row") return q.shown.map((n, i) => [(i - 1.5) * 1.58, 0, n]);
  return [];
}

// ---------- the ramp, and what he jumps over ----------
export const RAMP = { long: 2.6, high: 0.95 };
export function ramp() {
  const { long, high } = RAMP, p = new Part("Road"), y = (v) => high * v * v * 0.5 + high * v * 0.5;
  for (let i = 0; i < 3; i++) {
    const x0 = (i - 1.5) * 2.3, at = (u, v) => [x0 + 0.05 + u * 2.2, y(v) + 0.04, -v * long];
    p.add(sheet(1, 7, at), C.plank).add(tube([0, 0.25, 0.5, 0.75, 1].map((v) => at(0, v)), 0.08, 0.08, { smooth: 3 }), C.red).add(tube([0, 0.25, 0.5, 0.75, 1].map((v) => at(1, v)), 0.08, 0.08, { smooth: 3 }), C.red);
    for (const v of [0.3, 0.55, 0.8]) for (const s of [-1, 1]) p.add(box(0.62, 0.05, 0.14, 0.02, 1), C.cream, [x0 + 1.15 + s * 0.24, y(v) + 0.07, -v * long], [(Math.atan(high * (v + 0.5) / long) * 180) / PI, s * 32, 0]);
    p.add(box(2.1, high * 0.9, 0.2, 0.09, 1), C.deep, [x0 + 1.15, high * 0.45, -long]);
  }
  return p;
}
const eye = (p, x, y, z, r) => p.add(ball(r), C.white, [x, y, z]).add(ball(r * 0.55), C.ink, [x, y, z + r * 0.6]);
/** A round old car, seen from its side as it stands across the road, with a face. */
export function car(paint, p = new Part("Car", "hop")) {
  p.add(box(2.3, 0.56, 0.98, 0.27, 2), paint, [0, 0.55, 0]).add(box(1.2, 0.55, 0.9, 0.26, 2), paint, [-0.12, 1.02, 0]);
  for (const s of [-1, 1]) {
    p.add(plate(rect(0.44, 0.3, 0.14), 0.05, 0.015, { back: false }), C.glass, [-0.12 + s * 0.25, 1.05, 0.45]);
    for (const x of [-0.7, 0.7]) p.add(can(0.3, 0.2, 0.08), C.rubber, [x, 0.3, s * 0.45], UP);
  }
  for (const x of [-0.7, 0.7]) p.add(can(0.13, 0.05, 0.02), C.brushed, [x, 0.3, 0.57], UP);
  {
  }
  eye(p, 0.55, 0.69, 0.47, 0.13); eye(p, 0.93, 0.69, 0.45, 0.13);
  p.add(tube([[0.52, 0.46, 0.5], [0.75, 0.37, 0.52], [0.98, 0.46, 0.48]], 0.035, 0.035, { smooth: 4 }), C.ink);
  return p;
}
export function snowman(p = new Part("Snowman", "hop")) {
  p.add(ball(0.55), C.snow, [0, 0.45, 0]).add(ball(0.38), C.snow, [0, 1.12, 0]).add(ball(0.27), C.snow, [0, 1.6, 0]).add(lathe([[0.09, 0], [0.04, 0.22], [0, 0.34, 0.02]]), C.orange, [0, 1.58, 0.24], UP);
  eye(p, -0.1, 1.7, 0.22, 0.05); eye(p, 0.1, 1.7, 0.22, 0.05);
  for (const y of [1.2, 0.98]) p.add(ball(0.05, 6), C.ink, [0, y, 0.37]);
  return p.add(ring(0.27, 0.19, 0.11, 0.05), C.felt, [0, 1.37, 0]).add(can(0.19, 0.24, 0.06), C.navy, [0, 1.94, 0]).add(can(0.3, 0.06, 0.02), C.navy, [0, 1.82, 0]);
}
export function egg(paint, p = new Part("Egg", "hop")) {
  p.add(lathe([[0, 0], [0.42, 0.08, 0.2], [0.58, 0.5, 0.4], [0.45, 1.02, 0.3], [0.2, 1.3, 0.15], [0, 1.36]]), C.cream);
  for (const [a, y, r] of [[0.1, 0.55, 0.15], [1.2, 0.9, 0.11], [-1, 0.85, 0.13], [-0.55, 0.3, 0.09], [0.8, 0.28, 0.1]]) { const R = y > 0.7 ? 0.5 : 0.54; p.add(ball(r), paint, [Math.sin(a) * R, y, Math.cos(a) * R], [0, (a * 180) / PI, 0], [1, 1, 0.34]); }
  return p;
}

// ---------- animals of the roadside ----------
export function cow(p = new Part("Cow", "hop")) {
  p.add(box(1.25, 0.72, 0.72, 0.3, 2), C.white, [0, 0.75, 0]).add(box(0.52, 0.52, 0.56, 0.2, 2), C.white, [0.72, 1.12, 0.12]).add(box(0.24, 0.26, 0.46, 0.11, 1), C.pink, [0.96, 1.0, 0.14]);
  for (const x of [-0.42, 0.42]) for (const z of [-0.22, 0.22]) p.add(can(0.11, 0.5, 0.04), C.white, [x, 0.27, z]).add(can(0.12, 0.12, 0.03), C.navy, [x, 0.06, z]);
  for (const [x, y, z, r] of [[-0.25, 0.95, 0.33, 0.22], [0.2, 0.62, 0.34, 0.16], [-0.45, 1.06, 0, 0.2], [0.05, 0.95, -0.33, 0.2]]) p.add(ball(r), C.navy, [x, y, z], [0, 0, 0], Math.abs(y - 1.06) < 0.01 ? [1, 0.3, 1] : [1, 0.85, 0.3]);
  for (const s of [-1, 1]) { eye(p, 0.78 + s * 0.11, 1.22, 0.38, 0.065); p.add(lathe([[0.05, 0], [0.03, 0.14], [0, 0.2, 0.02]]), C.brass, [0.66, 1.34, 0.12 + s * 0.17]).add(ball(0.11), C.pink, [0.55, 1.28, 0.12 + s * 0.32], [0, 0, 0], [0.6, 0.45, 1]); }
  return p.add(tube([[-0.6, 0.95, 0], [-0.8, 0.8, 0], [-0.78, 0.45, 0]], 0.035, 0.025, { smooth: 3 }), C.white).add(ball(0.08), C.navy, [-0.78, 0.42, 0]);
}
export function penguin(p = new Part("Penguin", "hop")) {
  p.add(lathe([[0, 0.08], [0.3, 0.12, 0.12], [0.36, 0.45, 0.3], [0.24, 0.9, 0.2], [0.2, 1.08], [0, 1.22]]), C.navy).add(ball(0.27), C.white, [0, 0.52, 0.14], [0, 0, 0], [0.95, 1.4, 0.72]).add(lathe([[0.08, 0], [0.04, 0.12], [0, 0.18, 0.02]]), C.orange, [0, 0.94, 0.2], UP);
  for (const s of [-1, 1]) { eye(p, s * 0.09, 1.04, 0.16, 0.052); p.add(ball(0.13), C.navy, [s * 0.36, 0.6, 0], [0, 0, s * 24], [0.4, 1.9, 0.8]).add(ball(0.12), C.orange, [s * 0.15, 0.07, 0.14], [0, 0, 0], [0.9, 0.5, 1.3]); }
  return p;
}
export function cactus(p = new Part("Plant", "sway")) {
  const green = like(C.moss, "#3f9a55"), arm = (pts, r) => p.add(tube(pts, r, r, { smooth: 3, caps: true }), green).add(ball(r), green, pts[pts.length - 1]);
  arm([[0, 0, 0], [0, 1.7, 0]], 0.27); arm([[0.1, 0.75, 0], [0.65, 0.85, 0], [0.68, 1.4, 0]], 0.17); arm([[-0.1, 1.0, 0], [-0.6, 1.08, 0], [-0.62, 1.55, 0]], 0.15);
  return p.add(ball(0.11), C.pink, [0, 2.0, 0]);
}
export function igloo(p = new Part("Igloo", "hop")) {
  p.add(lathe([[1.5, 0], [1.45, 0.5, 0.5], [1.1, 1.05, 0.5], [0.55, 1.35, 0.3], [0, 1.42]]), C.snow);
  for (const [r, y] of [[1.47, 0.45], [1.16, 0.98], [0.62, 1.32]]) p.add(ring(r + 0.02, r - 0.05, 0.05, 0.015), C.sky, [0, y, 0]);
  return p.add(box(0.9, 0.8, 0.8, 0.3, 2), C.snow, [0, 0.36, 1.4]).add(plate(rect(0.55, 0.6, 0.27), 0.08, 0.02, { back: false }), C.hole, [0, 0.33, 1.79]);
}

// ---------- the arch at the finish, the flags at the start ----------
const foot = (p, x) => p.add(lathe([[0, 0], [0.55, 0, 0.07], [0.4, 0.32, 0.12], [0, 0.4]]), C.stone, [x, 0, 0]);
export function arch() {
  const p = new Part("Flag");
  for (const s of [-1, 1]) {
    p.add(can(0.24, 5.2, 0.08), C.white, [s * 4.2, 2.6, 0]);
    for (let y = 0.5; y < 5; y += 0.9) p.add(ring(0.27, 0.22, 0.4, 0.05), C.red, [s * 4.2, y, 0]);
    p.add(ball(0.33), C.gold, [s * 4.2, 5.45, 0]);
    foot(p, s * 4.2);
  }
  for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) p.add(box(0.52, 0.42, 0.14, 0.07, 1), (i + j) % 2 ? C.ink : C.white, [-3.9 + i * 0.52, 4.45 + j * 0.42, 0.03 * ((i + j) % 2)]);
  return p;
}
/** The plate for his number, standing on top of the arch. */
export function score(n) {
  const w = Math.max(3, String(n).length * 0.95 + 1.1), p = new Part("Sign");
  p.add(plate(rect(w, 1.9, 0.55), 0.2, 0.07), C.gold).add(plate(rect(w - 0.24, 1.66, 0.45), 0.07, 0.025, { back: false }), C.cream, [0, 0, 0.1]);
  return numeral(p, n, 0, 0, 0.17, w - 0.6, 1.35, { high: 2.3 });
}
export const FLAGS = [C.green, C.red, C.sky, C.navy, C.violet];
/** One flag of the start, hanging from a rod; with face: his robot on it, in the robot's colour. */
export function flag(i, robot, up = 0) {
  const p = new Part("Flag", "hop");
  p.add(plate([[-0.62, 0.55], [-0.62, -0.5, 0.06], [0, -0.82, 0.1], [0.62, -0.5, 0.06], [0.62, 0.55]].reverse(), 0.09, 0.035), FLAGS[i]).add(can(0.07, 1.42, 0.03), C.post, [0, 0.62, 0], [0, 0, 90]);
  if (up > 0.66) for (const x of [-0.45, 0.45]) p.add(can(0.022, up - 0.6, 0), C.navy, [x, (up + 0.6) / 2, 0]);
  if (!robot) return p.add(ring(0.33, 0.25, 0.06, 0.02), C.cream, [0, -0.04, 0.06], UP);
  p.add(box(0.82, 0.68, 0.2, 0.22, 2), { ...C.cream, c: robot }, [0, -0.04, 0.08]).add(box(0.64, 0.24, 0.08, 0.1, 1), C.ink, [0, 0.02, 0.19]).add(box(0.3, 0.09, 0.07, 0.04, 1), C.cream, [0, -0.24, 0.19]);
  for (const s of [-1, 1]) p.add(ball(0.065), C.glow, [s * 0.17, 0.02, 0.23]).add(can(0.04, 0.2, 0.015), C.steel, [s * 0.3, 0.38, 0.08]).add(ball(0.065), C.gold, [s * 0.3, 0.5, 0.08]);
  return p;
}
/** The rod the flags hang from, on two posts. */
export function gantry() {
  const p = new Part("Flag");
  for (const s of [-1, 1]) foot(p.add(can(0.14, 5.3, 0.05), C.post, [s * 4.25, 2.65, 0]).add(ball(0.22), C.gold, [s * 4.25, 5.4, 0]), s * 4.25);
  return p.add(tube([[-4.25, 5.0, 0], [0, 4.82, 0], [4.25, 5.0, 0]], 0.055, 0.055, { smooth: 6 }), C.navy);
}
export const nut = () => new Part("Nut").add(lathe([[0.15, -0.07], [0.28, -0.09], [0.34, -0.05], [0.34, 0.05], [0.28, 0.09], [0.15, 0.07], [0.15, -0.07]], 6), C.gold, [0, 0, 0], [90, 0, 0]).build();
export function trophy() {
  const p = new Part("Star", "hop").add(lathe([[0, 0], [0.34, 0, 0.05], [0.3, 0.12, 0.05], [0.09, 0.2], [0.09, 0.45], [0.36, 0.62, 0.1], [0.45, 1.05, 0.04], [0.38, 1.06], [0.3, 0.7], [0, 0.6]]), C.gold);
  for (const s of [-1, 1]) p.add(tube([[s * 0.4, 0.98, 0], [s * 0.66, 0.92, 0], [s * 0.6, 0.66, 0], [s * 0.3, 0.6, 0]], 0.045, 0.045, { smooth: 5 }), C.gold);
  return p.add(plate(star(0.17, 0.09, 0.03), 0.06, 0.02), C.cream, [0, 0.83, 0.43]);
}

// ---------- the friendly dragon: its body and one wing ----------
export function dragon() {
  const green = like(C.teal, "#2fa86a"), belly = like(C.yellow, "#ffd977"), p = new Part("Dragon", "hop");
  p.add(tube([[-2.2, 0.25, 0], [-1.3, -0.05, 0], [-0.3, 0, 0], [0.6, 0.15, 0], [1.05, 0.8, 0]], 0.1, 0.34, { smooth: 6, caps: true }), green).add(ball(0.62), green, [-0.05, 0, 0], [0, 0, 0], [1.4, 0.95, 0.95]).add(ball(0.46), belly, [0.05, -0.2, 0.06], [0, 0, 0], [1.45, 0.82, 1]);
  p.add(ball(0.46), green, [1.25, 1.05, 0]).add(box(0.62, 0.36, 0.5, 0.17, 2), green, [1.65, 0.92, 0]).add(plate(star(0.26, 0.13, 0.05), 0.07, 0.02), C.orange, [-2.3, 0.3, 0], [0, 0, 20]);
  for (const s of [-1, 1]) {
    eye(p, 1.42, 1.24, s * 0.3 - (s < 0 ? 0.1 : -0.0), 0.14);
    p.add(lathe([[0.1, 0], [0.06, 0.22], [0, 0.38, 0.03]]), C.cream, [1.05, 1.4, s * 0.22], [s * 12, 0, 28]).add(ball(0.05), C.ink, [1.95, 1.02, s * 0.14]).add(ball(0.17), green, [0.2, -0.55, s * 0.34], [0, 0, 0], [1.2, 0.8, 0.8]);
  }
  for (const [x, y] of [[-1.5, 0.2], [-0.9, 0.42], [-0.25, 0.66], [0.45, 0.72]]) p.add(lathe([[0.14, 0], [0.07, 0.17], [0, 0.26, 0.04]]), C.orange, [x, y, 0], [0, 0, 18]);
  return p;
}
export function wing() {
  const out = [[0, 0.06], [-0.1, -0.2], [0.4, 0.55, 0.08], [0.05, 0.62], [0.0, 1.15, 0.08], [-0.45, 0.95], [-0.72, 1.35, 0.08], [-0.95, 0.75], [-1.45, 0.85, 0.1], [-1.05, 0.1, 0.1]].reverse();
  return new Part("Dragon").add(plate([[0.35, -0.05, 0.1], [0.25, 0.8, 0.2], [-0.35, 1.55, 0.1], [-0.65, 0.95, 0.05], [-1.25, 1.05, 0.08], [-1.1, 0.5, 0.05], [-1.45, 0.15, 0.08], [-0.5, -0.1, 0.1]], 0.07, 0.025), like(C.orange, "#ff8a3c")).add(tube([[0.3, 0, 0], [0.2, 0.8, 0], [-0.35, 1.52, 0]], 0.08, 0.03, { smooth: 5 }), like(C.teal, "#2fa86a"));
}
