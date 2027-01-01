/* What stands in the workshop beside the robot: the big lever, the crate of the next job, the boxes with words. */
import { Part, ball, box, can, disc, lathe, plate, rect, ring, star } from "../engine/shape.js";
import { C, like } from "../engine/colors.js";
import { fit, word, wide } from "../engine/print.js";

const WOOD = like(C.plank, "#cf9150"), PALE = like(C.plank, "#e3b071"), WOODZ = like(C.beam, "#cf9150"), PALEZ = like(C.beam, "#e3b071"); // The boards of a crate, along x and along z.
export const foot = () => { const p = new Part().add(box(1.06, 0.16, 0.9, 0.05), C.navy, [0, 0.08, 0]).add(box(0.74, 0.86, 0.56, 0.12, 3), C.yellow, [0, 0.55, -0.02]); for (const s of [-1, 1]) p.add(can(0.27, 0.12, 0.03, 28), C.navy, [s * 0.42, 0.86, 0], [0, 0, 90]).add(can(0.11, 0.18, 0.03, 18), C.steel, [s * 0.44, 0.86, 0], [0, 0, 90]); for (let i = 0; i < 5; i++) p.add(plate([[-0.06, -0.09], [0.02, -0.09], [0.07, 0.09], [-0.01, 0.09]], 0.02, 0, { rim: 0, back: false, steps: 1 }), C.ink, [-0.24 + i * 0.12, 0.24, 0.265], [0, 0, 0], 1, true); return p.add(plate(rect(0.5, 0.36, 0.06), 0.03, 0.01), C.cream, [0, 0.56, 0.265]).add(plate([[-0.13, -0.08, 0.02], [0.13, -0.08, 0.02], [0, 0.12, 0.03]], 0.03, 0.006, { back: false }), C.red, [0, 0.57, 0.285]); };
export const stick = () => new Part().add(can(0.2, 0.62, 0.04, 26), C.iron, [0, 0, 0], [0, 0, 90]).add(can(0.075, 1.02, 0.02, 18), C.steel, [0, 0, 0.56], [90, 0, 0]).add(ball(0.24, 26), C.red, [0, 0, 1.12]).add(ring(0.12, 0.07, 0.1, 0.02, 20), C.iron, [0, 0, 0.9], [90, 0, 0]);

/** A wooden crate, open on top. On its front a star, or a word on a cream plate: he reads it from two metres away. */
export const W = 1.1, H = 0.78, D = 0.86;
export const high = (text) => Math.min(0.66, (0.66 * 0.88) / wide(text, 0.66));
export const chest = (text, em = text && high(text)) => {
  const p = new Part();
  for (const z of [-1, 1]) for (let i = 0; i < 3; i++) p.add(box(W, H / 3 - 0.014, 0.07, 0.018, 1), i % 2 ? PALE : WOOD, [0, (i + 0.5) * (H / 3), z * (D / 2 - 0.035)]);
  for (const x of [-1, 1]) for (let i = 0; i < 3; i++) p.add(box(0.07, H / 3 - 0.014, D - 0.1, 0.018, 1), i % 2 ? WOODZ : PALEZ, [x * (W / 2 - 0.035), (i + 0.5) * (H / 3), 0]);
  for (const x of [-1, 1]) for (const z of [-1, 1]) p.add(box(0.13, H + 0.02, 0.13, 0.03), C.navy, [x * (W / 2 - 0.02), H / 2, z * (D / 2 - 0.02)]);
  p.add(box(W - 0.1, 0.05, D - 0.1, 0, 0), C.ink, [0, 0.05, 0]);
  if (!text) return p.add(plate(star(0.27, 0.15, 0.035), 0.07, 0.025), C.yellow, [0, H / 2, D / 2 + 0.03]);
  p.add(plate(rect(W + 0.02, H - 0.08, 0.09), 0.05, 0.018), C.cream, [0, H / 2, D / 2 + 0.035]);
  return p.join(word(text, { high: em, paint: C.ink, thick: 0.03, round: 0.008 }), [0, H / 2 - 0.01, D / 2 + 0.06]);
};
export const cover = () => { const p = new Part(); for (let i = 0; i < 3; i++) p.add(box(1.14, 0.08, 0.28, 0.022, 1), i % 2 ? WOOD : PALE, [0, 0.04, 0.16 + i * 0.29]); for (const x of [-1, 1]) p.add(box(0.12, 0.05, 0.9, 0.02, 1), C.navy, [x * 0.44, 0.1, 0.45]); return p; };
/** An open pot of paint, some of it on the outside, with its brush. */
export const paint = (color) => { const c = like({ ...C.tint, r: 0.18 }, color); return new Part().add(lathe([[0, 0.02], [0.38, 0.02, 0.03], [0.4, 0.62], [0.43, 0.64, 0.015], [0.43, 0.69, 0.015], [0.37, 0.69], [0.36, 0.5], [0, 0.5]], 30), C.steel).add(can(0.355, 0.03, 0.01, 28), c, [0, 0.6, 0]).add(ring(0.408, 0.39, 0.3, 0.01, 30), c, [0, 0.33, 0]).add(ball(0.09, 14), c, [0.12, 0.66, 0.4], [0, 0, 0], [1, 1.6, 0.5]).add(ball(0.07, 14), c, [-0.05, 0.6, 0.41], [0, 0, 0], [1, 2, 0.5]).add(ball(0.06, 12), c, [-0.2, 0.67, 0.37], [0, 0, 0], [1, 1.3, 0.5]).add(can(0.045, 0.75, 0.02, 14), like(C.post, "#cf9150"), [0.16, 0.95, -0.08], [-8, 0, -24]).add(box(0.2, 0.14, 0.09, 0.02), C.steel, [0.05, 0.64, -0.03], [-8, 0, -24]); };
/** The light that runs along under his finger, letter by letter. */
export const mark = () => new Part().add(plate(rect(1, 0.56, 0.08), 0.02, 0.006, { back: false }), like({ ...C.yellow, r: 0.5, g: 0.25 }, "#ffcf3f"));

/** A letter to hold, or two that make one sound. */
export const B = 0.92;
export const block = (text, paint) => { const p = new Part().add(box(B, B, 0.52, 0.12, 3), paint, [0, B / 2, 0]).add(plate(rect(B - 0.16, B - 0.16, 0.09), 0.03, 0.012), C.cream, [0, B / 2, 0.262]), h = Math.min(0.94, (0.94 * 0.7) / wide(text, 0.94)); return p.join(word(text, { high: h, paint: C.ink, thick: 0.035, round: 0.01 }), [0, B / 2 - (/[gjpqy]/.test(text) ? -0.05 : /[bdfhklt]/.test(text) ? 0.06 : 0), 0.275]); };
export const COLORS = [C.yellow, C.teal, C.orange, like(C.red, "#e8503a"), C.blue, like(C.green, "#7cbf3a")];
/** Where the letters go: one frame for each sound, and a lamp above each. */
export const SLOT = 1.08;
/** Two steel cables with eyes: on a screen held sideways the shelf hangs from the roof. x: half as wide as the shelf. */
export const slings = (x) => { const p = new Part(); for (const s of [-1, 1]) p.add(can(0.028, 9, 0, 8), C.ink, [s * (x - 0.25), B + 4.93, -0.4]).add(ring(0.13, 0.08, 0.07, 0.02, 16), C.steel, [s * (x - 0.25), B + 0.36, -0.4], [90, 0, 0]); return p; };
export const rail = (n) => {
  const p = new Part(), w = n * SLOT + 0.16;
  p.add(box(w, 0.2, 0.86, 0.06), C.navy, [0, 0.1, 0]).add(box(w, B + 0.14, 0.1, 0.05), C.navy, [0, 0.2 + (B + 0.1) / 2, -0.36]);
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * SLOT; p.add(plate(rect(B + 0.02, B + 0.02, 0.1), 0.03, 0.01, { back: false }), C.hole, [x, 0.2 + B / 2, -0.3]).add(plate(rect(B * 0.5, 0.045, 0.02), 0.02, 0.006, { back: false }), C.cream, [x, 0.34, -0.28]).add(can(0.075, 0.06, 0.02, 14), C.steel, [x, 0.28 + B, -0.36]); }
  for (let i = 0; i <= n; i++) p.add(box(0.1, B * 0.62, 0.16, 0.03), C.steel, [(i - n / 2) * SLOT, 0.2 + B * 0.31, -0.24]);
  for (let i = 0; i < n * 3; i++) p.add(plate([[-0.1, -0.05], [0.04, -0.05], [0.1, 0.05], [-0.04, 0.05]], 0.015, 0, { rim: 0, back: false, steps: 1 }), C.yellow, [-w / 2 + 0.24 + (i * (w - 0.48)) / (n * 3 - 1), 0.1, 0.432], [0, 0, 0], 1, true);
  return p;
};
/** A thick cable on the floor, through these points. */
export const hose = (pts, r = 0.06) => { const p = new Part(); for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz); p.add(can(r, l + r, 0, 8), C.ink, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [90, 0, (Math.atan2(-dx, dz) * 180) / Math.PI], 1, true); } return p; };
export const bulb = () => new Part().add(ball(0.085, 14), like(C.lamp, "#ffe27a"));

/** Bolts and what they go into: a card with a number, and holes in rows of five. */
export const bolt = () => new Part().add(can(0.19, 0.13, 0.03, 6), C.steel, [0, 0, 0.09], [90, 0, 0]).add(can(0.085, 0.3, 0.015, 10), C.iron, [0, 0, -0.06], [90, 0, 0]).add(box(0.2, 0.045, 0.03, 0, 0), C.ink, [0, 0, 0.152]);
/** The holes from left to right, five in a row, ten in a frame. all: 5, 10, 20, or 60 and 100: then the frames stand in two columns. */
export const holes = (all) => { if (all > 20) { const p = all > 60 ? 0.2 : 0.24; return [...Array(all)].map((_, i) => { const f = Math.floor(i / 10), j = i % 10; return [((f % 2) - 0.5) * (5 * p + 0.09) + ((j % 5) - 2) * p, ((all / 20 - 1) / 2 - Math.floor(f / 2)) * (2 * p + 0.09) + (j < 5 ? 0.5 : -0.5) * p, p]; }); } const p = all > 10 ? 0.44 : 0.53, rows = all / 5; return [...Array(all)].map((_, i) => [((i % 5) - 2) * p, ((rows - 1) / 2 - Math.floor(i / 5)) * p - (all > 10 ? (i < 10 ? -0.05 : 0.05) : 0), p]); };
export const card = (text, all) => {
  const p = new Part(), at = holes(all), step = at[0][2], tens = all > 20, h = tens ? (all / 20) * (2 * step + 0.09) + 0.24 : Math.max(1.05, (all / 5) * step + 0.36), w = tens ? 10 * step + 0.33 : 5 * step + 0.26, left = -w / 2 - 0.68;
  p.add(plate(rect(w, h, 0.12), 0.1, 0.03), C.navy, [0, 0, 0]);
  if (tens) for (let i = 0; i < all; i += 10) p.add(plate(rect(5 * step + 0.03, 2 * step + 0.03, 0.05), 0.02, 0.006, { back: false }), like({ ...C.navy, r: 0.55 }, "#3a4f7c"), [at[i][0] + 2 * step, at[i][1] - step / 2, 0.035]);
  for (const [x, y] of at) if (tens) p.add(plate(disc(step * 0.34, 14), 0.01, 0, { rim: 0, back: false, steps: 1 }), C.hole, [x, y, 0.062]); else p.add(ring(step * 0.4, step * 0.29, 0.05, 0.012, 20), C.iron, [x, y, 0.05], [90, 0, 0]).add(plate(disc(step * 0.31, 16), 0.01, 0, { rim: 0, back: false, steps: 1 }), C.hole, [x, y, 0.056]);
  for (const s of [-1, 1]) p.add(box(0.12, 0.5, 0.12, 0.02), C.iron, [s * (w / 2 - 0.3), -h / 2 - 0.2, -0.04]).add(box(0.3, 0.1, 0.5, 0.03), C.navy, [s * (w / 2 - 0.3), -h / 2 - 0.42, 0]);
  p.add(plate(rect(1.24, 1.24, 0.14), 0.1, 0.03), C.yellow, [left, 0, 0.02]).add(plate(rect(1.08, 1.08, 0.1), 0.03, 0.01, { back: false }), C.cream, [left, 0, 0.08]);
  return p.join(fit(text, 0.94, 0.9, { high: 1.15, paint: C.ink, thick: 0.03, round: 0.01 }), [left, 0, 0.1]);
};
export const rings = (n, all) => { const p = new Part(); for (const [x, y, s] of holes(all).slice(0, n)) p.add(ring(s * 0.46, s * 0.39, 0.04, 0.015, n > 20 ? 12 : 22), like(C.warm, "#ffcf3f"), [x, y, 0.07], [90, 0, 0]); return p; };
/** A bucket full of bolts, and a rack with strips of ten. */
export const bucket = () => { const p = new Part().add(lathe([[0, 0], [0.42, 0, 0.05], [0.56, 0.72, 0.03], [0.6, 0.78, 0.02], [0.52, 0.78, 0.02], [0.4, 0.1, 0.04], [0, 0.1]], 28), C.teal).add(ring(0.6, 0.53, 0.07, 0.02, 28), C.cream, [0, 0.76, 0]); for (const [x, y, z, a, b] of [[-0.24, 0.72, 0.1, 40, 10], [0.2, 0.74, 0.2, -30, 60], [0, 0.8, -0.12, 80, 30], [0.28, 0.72, -0.15, 20, -40], [-0.18, 0.74, -0.24, -60, 20], [0.02, 0.76, 0.28, 60, -20], [-0.36, 0.66, -0.05, 15, 70]]) p.join(bolt(), [x, y, z], [a, b, 0]); return p; };
export const strip = () => { const p = new Part().add(box(5 * 0.44 + 0.02, 2 * 0.44 - 0.04, 0.05, 0.02), C.yellow, [0, 0, -0.02]); for (let i = 0; i < 10; i++) p.join(bolt(), [((i % 5) - 2) * 0.44, i < 5 ? 0.22 : -0.22, 0], [0, 0, 0], 0.82); return p; };

/** What the next star brings, as a dark shape on a short rod below the star: he sees that something is coming, and guesses what. */
export const shadow = (name) => {
  const c = like({ ...C.navy, r: 0.55 }, "#1a2644"), p = new Part().add(can(0.018, 0.42, 0, 8), C.steel, [0, 0.42, -0.02]);
  if (name === "siren") p.add(can(0.3, 0.1, 0.03, 24), c, [0, -0.18, 0]).add(lathe([[0.25, 0], [0.25, 0.22, 0.12], [0, 0.42]], 24), c, [0, -0.14, 0]);
  else if (name === "jet") { for (const s of [-1, 1]) p.add(lathe([[0, 0], [0.1, 0, 0.02], [0.12, 0.1, 0.04], [0.12, 0.5, 0.05], [0, 0.72, 0.05]], 18), c, [s * 0.14, -0.38, 0]).add(plate((s > 0 ? (l) => l : (l) => l.map(([x, y, r]) => [-x, y, r]).reverse())([[0, -0.2, 0.03], [0.5, -0.3, 0.05], [0.5, -0.12, 0.05], [0, 0.18, 0.03]]), 0.05, 0.015), c, [s * 0.2, -0.04, 0]); }
  else if (name === "fist") { p.add(box(0.46, 0.4, 0.3, 0.1), c, [0, -0.1, 0]).add(can(0.14, 0.2, 0.03, 16), c, [0, -0.38, 0]).add(box(0.13, 0.3, 0.16, 0.06), c, [-0.27, -0.06, 0.06], [0, 0, 18]); for (let i = 0; i < 4; i++) p.add(box(0.1, 0.18, 0.2, 0.045), c, [-0.17 + i * 0.113, 0.14, 0.05]); }
  else p.add(lathe([[0, 0], [0.27, 0, 0.03], [0.29, 0.44], [0.32, 0.46, 0.012], [0.32, 0.5, 0.012], [0, 0.5]], 24), c, [0, -0.4, 0]).add(can(0.035, 0.42, 0.015, 10), c, [0.12, 0.22, 0], [0, 0, -24]).add(name === "gold" ? plate(star(0.17, 0.09, 0.02), 0.04, 0.012) : ball(0.07, 12), C.yellow, [0, -0.15, 0.3]);
  return p;
};
