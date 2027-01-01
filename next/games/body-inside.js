/* What is inside the doll: round, clean, glowing softly, nothing cut and no blood to be afraid of. Everything stands where it stands in a child: his heart a little to the doll's left (+x, as he looks at it on the right),
   the liver on the doll's right, the stomach and spleen on its left, the right kidney a little lower than the left, the large gut a frame round the small one.
   insideShapes() is pure: it is made beside the page (forge.js). Each part is one mesh round its own middle; bones and muscles of arms and legs hang on their own joints (body-doll.js). */
import { Part, ball, box, bend, can, lathe, plate, ring, sheet, tube } from "../engine/shape.js";
import { C, like, tone } from "../engine/colors.js";

const glow = (paint, hex, g = 0.12) => like(like(paint, hex), { g });
const HEART = glow(C.pink, "#e8455a"), HEART2 = glow(C.pink, "#f26d76"), BLUE = glow(C.blue, "#4a86d8"), RED = glow(C.red, "#e24b52"), LUNG = glow(C.pink, "#f49aa8"), AIRWAY = glow(C.cream, "#ffe1d6"), LIVER = glow(C.felt, "#a9503c"),
  STOMACH = glow(C.pink, "#f0906a"), GUT = glow(C.pink, "#f4a3a0"), COLON = glow(C.pink, "#d87f86"), KIDNEY = glow(C.felt, "#b85a55"), PEE = glow(C.yellow, "#ffd96a"), BILE = glow(C.leaf2, "#9ac44a"), PANCREAS = glow(C.yellow, "#eec078"),
  SPLEEN = glow(C.felt, "#96508a"), BRAIN = glow(C.pink, "#eaa0c4"), BRAIN2 = glow(C.pink, "#d884ae"), BONE = glow(C.cream, "#f7ecd2", 0.12), GRISTLE = glow(C.cream, "#dfe9ee", 0.12), MUSCLE = glow(C.red, "#e0565c"), TENDON = glow(C.cream, "#f6e0d2"), NERVE = glow(C.yellow, "#ffd83a", 0.45);

/** Where each part has its middle, in the doll's own measure. */
export const AT = { brain: [0, 5.42, -0.02], eyes: [0, 4.95, 0.62], nerves: [0, 3.7, -0.3], lungs: [0, 3.32, -0.02], heart: [0.1, 3.14, 0.25], liver: [-0.3, 2.66, 0.14], stomach: [0.32, 2.62, 0.12], spleen: [0.62, 2.66, -0.12], pancreas: [0.14, 2.42, 0.02], kidneys: [-0.56, 2.36, -0.24], intestines: [0, 2.14, 0.14], bladder: [0, 1.92, 0.42], bones: [0, 3.2, -0.3], muscles: [1.12, 3.2, 0], diaphragm: [0, 2.82, 0] };

/* A lump with its own shape: a ball pushed about, fine enough to stay round. */
const blob = (rx, ry, rz, push = (x, y, z) => 1, seg = 32) => bend(ball(1, seg), ([x, y, z]) => { const k = push(x, y, z); return [x * rx * k, y * ry * k, z * rz * k]; });
const path = (p, points, r0, r1, paint, sides = 10, smooth = 6) => p.add(tube(points, r0, r1, { sides, smooth }), paint);
/* A branching tree, thinner at every fork. */
function tree(p, at, dir, long, r, depth, paint, bend_ = 0.6) {
  const to = [at[0] + dir[0] * long, at[1] + dir[1] * long, at[2] + dir[2] * long];
  path(p, [at, [(at[0] + to[0]) / 2 + dir[1] * 0.02, (at[1] + to[1]) / 2, (at[2] + to[2]) / 2 + 0.015], to], r, r * 0.72, paint, 5, 2);
  if (depth) for (const s of [-1, 1]) { const c = Math.cos(s * bend_), n = Math.sin(s * bend_); tree(p, to, [dir[0] * c - dir[1] * n, dir[0] * n + dir[1] * c, dir[2] * 0.6], long * 0.74, r * 0.7, depth - 1, paint, bend_); }
}

function heart() {
  const p = new Part();
  // Two lower rooms together, pointed down to the doll's left; the two upper ones like ears above them.
  p.add(blob(0.17, 0.22, 0.14, (x, y) => (y < 0 ? 1 - 0.34 * y * y : 1)), HEART, [0.03, -0.04, 0], [0, 0, 38]);
  p.add(blob(0.11, 0.1, 0.09), HEART2, [-0.11, 0.08, 0.02]).add(blob(0.09, 0.09, 0.08), HEART2, [0.1, 0.11, -0.02]);
  path(p, [[0.0, 0.08, 0], [-0.02, 0.25, 0.01], [0.06, 0.31, -0.03], [0.13, 0.22, -0.09], [0.1, -0.02, -0.13]], 0.055, 0.045, RED); // The great artery, over and down.
  for (const x of [-0.03, 0.03, 0.09]) path(p, [[x, 0.29, -0.01], [x * 1.3, 0.4, -0.01]], 0.022, 0.018, RED, 6, 1);
  path(p, [[0.03, 0.06, 0.1], [0.04, 0.18, 0.08], [0.12, 0.21, -0.02]], 0.047, 0.038, BLUE); // To the lungs.
  path(p, [[-0.11, 0.38, 0], [-0.12, 0.14, 0.01]], 0.043, 0.043, BLUE); path(p, [[-0.12, -0.03, -0.02], [-0.12, -0.24, -0.06]], 0.043, 0.04, BLUE); // Back from head and legs.
  path(p, [[-0.06, 0.08, 0.13], [0.0, -0.05, 0.145], [0.08, -0.16, 0.1]], 0.013, 0.007, RED, 6, 3); path(p, [[0.0, -0.05, 0.145], [-0.05, -0.12, 0.12]], 0.009, 0.005, RED, 6, 2);
  return p;
}
/** side: -1 the doll's right (three lobes), 1 its left (two, with room for the heart). */
function lung(side) {
  const p = new Part(), R = side < 0, shape = (x, y, z) => { const inner = -x * side; return (1 - 0.16 * Math.max(0, y) - (R ? 0 : 0.2 * Math.max(0, inner) * Math.max(0, 0.4 - Math.abs(y + 0.25)))) * (inner > 0.5 ? 1 - (inner - 0.5) * 0.35 : 1); };
  p.add(blob(0.27, 0.47, 0.22, shape, 26), LUNG, [side * 0.35, 0, 0]);
  // The clefts between the lobes.
  const cleft = (y0, y1) => path(p, [[side * 0.14, y1, 0.19], [side * 0.34, (y0 + y1) / 2, 0.232], [side * 0.56, y0, 0.14]], 0.011, 0.011, HEART2, 6, 4);
  cleft(0.12, -0.14); if (R) cleft(0.08, 0.1);
  tree(p, [side * 0.12, 0.14, 0.2], [side * 0.72, -0.5, 0.1], 0.15, 0.034, 3, AIRWAY); tree(p, [side * 0.14, 0.14, 0.2], [side * 0.55, 0.8, 0.02], 0.1, 0.024, 2, AIRWAY);
  return p;
}
function lungs() {
  const p = new Part();
  p.join(lung(-1)).join(lung(1));
  // The windpipe with its rings, and the fork.
  path(p, [[0, 0.68, 0.08], [0, 0.3, 0.16]], 0.055, 0.055, GRISTLE, 14, 1);
  for (let i = 0; i < 5; i++) p.add(ring(0.066, 0.05, 0.03, 0.012, 20), AIRWAY, [0, 0.62 - i * 0.07, 0.085 + i * 0.015], [10, 0, 0]);
  for (const s of [-1, 1]) path(p, [[0, 0.3, 0.16], [s * 0.1, 0.17, 0.2], [s * 0.14, 0.13, 0.2]], 0.045, 0.034, GRISTLE, 10, 3);
  return p;
}
const diaphragm = () => new Part().add(sheet(28, 6, (u, v) => { const a = u * Math.PI * 2, k = 1 - v * 0.98; return [Math.sin(a) * 0.74 * k, -0.26 * k * k + 0.02, Math.cos(a) * 0.42 * k]; }), MUSCLE).add(tube([...Array(24)].map((_, i) => { const a = (i / 24) * Math.PI * 2; return [Math.sin(a) * 0.74, -0.24, Math.cos(a) * 0.42]; }), 0.022, 0.022, { closed: true, sides: 8, smooth: 2 }), TENDON);
function liver() {
  const p = new Part();
  // A wide wedge, thick on the doll's right, thin toward its left.
  p.add(bend(ball(1, 36), ([x, y, z]) => { const k = (x + 1) / 2; return [x * 0.44, y * (0.2 - 0.12 * k) + 0.05 * k - (y < 0 ? 0.04 * (1 - k) : 0), z * (0.24 - 0.08 * k)]; }), LIVER, [0, 0, 0]);
  path(p, [[0.12, 0.13, 0.12], [0.13, 0.02, 0.19], [0.1, -0.1, 0.14]], 0.011, 0.009, TENDON, 6, 4);
  p.add(blob(0.055, 0.09, 0.055, (x, y) => 1 - 0.3 * Math.max(0, y)), BILE, [-0.05, -0.16, 0.13], [0, 0, -30]);
  return p;
}
function stomach() {
  const p = new Part();
  // A bag like a J: in from above, round at the doll's left, out low toward the middle.
  path(p, [[-0.14, 0.24, -0.04], [0.02, 0.19, 0], [0.13, 0.07, 0.02], [0.14, -0.07, 0.03], [0.02, -0.17, 0.05], [-0.16, -0.15, 0.06]], 0.06, 0.05, STOMACH, 16);
  p.add(blob(0.165, 0.19, 0.13), STOMACH, [0.07, 0.03, 0.01], [0, 0, 24]).add(blob(0.15, 0.1, 0.11), STOMACH, [0.0, -0.12, 0.035], [0, 0, 22]);
  for (let i = 0; i < 3; i++) path(p, [[0.0 + i * 0.05, 0.16 - i * 0.04, 0.12], [0.14 + i * 0.015, 0.0 - i * 0.05, 0.135 - i * 0.008], [0.05 + i * 0.02, -0.12 - i * 0.015, 0.14]], 0.008, 0.006, TENDON, 6, 4);
  path(p, [[-0.16, -0.15, 0.06], [-0.24, -0.18, 0.04], [-0.27, -0.26, 0.02]], 0.04, 0.04, GUT, 12);
  return p;
}
const spleen = () => new Part().add(blob(0.09, 0.16, 0.08, (x, y) => 1 - 0.12 * x * x), SPLEEN, [0, 0, 0], [0, 0, 22]).add(tube([[-0.06, 0.03, 0.03], [-0.13, 0.0, 0.04], [-0.2, -0.04, 0.03]], 0.018, 0.018, { sides: 8 }), BLUE);
function pancreas() {
  const p = new Part(), pts = [[-0.28, -0.04, 0], [-0.14, -0.01, 0.04], [0.04, 0.01, 0.04], [0.2, 0.05, 0], [0.33, 0.09, -0.04]];
  path(p, pts, 0.062, 0.035, PANCREAS, 14);
  for (let i = 0; i < 16; i++) { const t = i / 15, j = Math.min(3, Math.floor(t * 4)), k = t * 4 - j, a = pts[j], b = pts[j + 1]; p.add(ball(0.035 - t * 0.012, 8), PANCREAS, [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + (i % 2 ? 0.035 : -0.03), a[2] + (b[2] - a[2]) * k + 0.025]); }
  path(p, pts, 0.012, 0.01, BILE, 6, 4);
  return p;
}
function kidneys() {
  const p = new Part();
  for (const s of [-1, 1]) {
    const y = s < 0 ? -0.05 : 0.04, x = s * 0.56;
    p.add(blob(0.115, 0.175, 0.09, (a, b) => 1 - 0.34 * Math.max(0, -a * s - 0.35) * Math.max(0, 1 - Math.abs(b) * 1.6)), KIDNEY, [x, y, 0], [0, 0, s * 8]);
    path(p, [[x - s * 0.09, y + 0.04, 0.02], [s * 0.18, y + 0.08, 0.0]], 0.02, 0.02, RED, 8, 1); path(p, [[x - s * 0.09, y - 0.02, 0.04], [s * 0.18, y + 0.0, 0.02]], 0.022, 0.022, BLUE, 8, 1);
    path(p, [[x - s * 0.09, y - 0.05, 0.02], [s * 0.34, y - 0.24, 0.1], [s * 0.17, y - 0.42, 0.28], [s * 0.09, -0.49, 0.46]], 0.02, 0.018, PEE, 8);
  }
  return p;
}
function intestines() {
  const p = new Part(), loops = [];
  // The small gut: loop on loop in the middle.
  for (let r = 0; r < 4; r++) { const y = 0.13 - r * 0.085, side = r % 2 ? -1 : 1; for (let i = 0; i <= 8; i++) { const t = i / 8, x = side * (-0.29 + t * 0.58); loops.push([x, y + Math.sin(t * Math.PI * 4 + r) * 0.045, 0.06 + Math.cos(t * Math.PI * 4 + r * 2) * 0.07]); } }
  path(p, loops, 0.052, 0.052, GUT, 8, 3);
  // The large one round it, with its little bags: up on the doll's right, across, down on its left, and out.
  const frame = [[-0.44, -0.18, 0.02], [-0.46, -0.03, 0.04], [-0.45, 0.14, 0.04], [-0.3, 0.2, 0.12], [-0.05, 0.19, 0.17], [0.2, 0.2, 0.14], [0.43, 0.24, 0.04], [0.47, 0.08, 0.04], [0.45, -0.1, 0.04], [0.3, -0.22, 0.06], [0.08, -0.2, 0.08], [0.0, -0.28, 0.02], [0, -0.37, -0.02]];
  path(p, frame, 0.074, 0.055, COLON, 10, 3);
  for (let i = 0; i < 10; i++) { const a = frame[i], b = frame[i + 1]; for (const k of [0.25, 0.75]) p.add(ball(0.079, 8), COLON, [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], [0, 0, 0], [1, 1, 0.92]); }
  p.add(ball(0.09, 14), COLON, [-0.44, -0.2, 0.02]); path(p, [[-0.44, -0.25, 0.04], [-0.38, -0.31, 0.06]], 0.022, 0.018, COLON, 8, 1);
  return p;
}
const bladder = () => new Part().add(blob(0.15, 0.13, 0.11, (x, y) => 1 - 0.14 * Math.max(0, y) * Math.max(0, 1 - Math.abs(x))), PEE).add(tube([[0, -0.11, 0], [0, -0.2, -0.01]], 0.028, 0.022, { sides: 8 }), PEE);
function brain() {
  const p = new Part(), fold = (x, y, z) => 1 + 0.075 * Math.sin(x * 13 + Math.sin(y * 7) * 2.2) * Math.sin(y * 11 + Math.sin(z * 9) * 2) * Math.sin(z * 12 + Math.sin(x * 8) * 2) + 0.05 * Math.sin((x + y) * 17) * Math.sin((z - y) * 15);
  for (const s of [-1, 1]) {
    const half = bend(ball(1, 40), ([x, y, z]) => { const k = fold(x * s + 0.3, y, z), flat = y < 0 ? 0.75 : 1; return [(x * s > -0.82 ? x : -0.82 * s) * 0.3 * k, y * 0.34 * k * flat, z * 0.52 * k]; });
    half.tint = new Float32Array(half.attributes.position.count * 3); const a = half.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) { const d = fold(a[i] / 0.3 + 0.3, a[i + 1] / 0.34, a[i + 2] / 0.52), k = Math.max(0.72, Math.min(1.12, 1 + (d - 1) * 3)); half.tint.set([k, k, k], i); }
    p.add(half, BRAIN, [s * 0.265, 0.03, 0]);
  }
  p.add(blob(0.25, 0.14, 0.17, (x, y) => 1 + 0.06 * Math.sin(y * 26)), BRAIN2, [0, -0.2, -0.3]);
  path(p, [[0, -0.12, -0.08], [0, -0.26, -0.14], [0, -0.38, -0.2]], 0.075, 0.055, BRAIN2, 14);
  return p;
}
/* The message threads from the eyes to the back of the brain; the eyes themselves are the doll's own. */
const eyes = () => { const p = new Part(); for (const s of [-1, 1]) path(p, [[s * 0.3, 0, -0.04], [s * 0.18, 0.06, -0.3], [s * 0.06, 0.2, -0.45], [s * 0.1, 0.34, -0.72], [s * 0.16, 0.36, -0.94]], 0.028, 0.028, NERVE, 8); return p; };
function nerves() {
  const p = new Part(), rel = (y, z = 0) => [0, y - AT.nerves[1], z];
  path(p, [rel(5.12, 0.1), rel(4.6, 0.02), rel(4.1, -0.04), rel(3.2, -0.08), rel(2.3, -0.06)], 0.045, 0.028, NERVE, 8);
  for (const s of [-1, 1]) {
    path(p, [rel(3.95), [s * 0.45, 3.82 - AT.nerves[1], 0.04], [s * 0.8, 3.72 - AT.nerves[1], 0.22]], 0.022, 0.018, NERVE, 6);
    for (let i = 0; i < 4; i++) { const y = 3.55 - i * 0.26; path(p, [rel(y, -0.06), [s * 0.3, y - 0.06 - AT.nerves[1], -0.02], [s * 0.58, y - 0.2 - AT.nerves[1], 0.14]], 0.013, 0.008, NERVE, 5, 4); }
    path(p, [rel(2.45, -0.06), [s * 0.22, 2.1 - AT.nerves[1], 0], [s * 0.42, 1.82 - AT.nerves[1], 0.22]], 0.026, 0.02, NERVE, 6);
  }
  return p;
}
/* Spine, ribs, collar bones and hips: an open cage, so that nothing inside is hidden. */
function bones() {
  const p = new Part(), M = AT.bones, at = (x, y, z) => [x - M[0], y - M[1], z - M[2]];
  for (let i = 0; i < 14; i++) { const y = 2.06 + i * 0.145; p.add(can(0.075 + (i < 6 ? 0.012 : 0), 0.095, 0.035, 12), BONE, at(0, y, -0.36)).add(ball(0.035, 6), BONE, at(0, y, -0.45)).add(can(0.072, 0.04, 0.015, 10), GRISTLE, at(0, y + 0.072, -0.36)); }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) { const y = 3.78 - i * 0.165, w = [0.55, 0.66, 0.73, 0.75, 0.73, 0.67][i]; path(p, [at(s * 0.08, y, -0.37), at(s * w * 0.72, y - 0.03, -0.32), at(s * w, y - 0.1, -0.05), at(s * w * 0.88, y - 0.19, 0.2)], 0.033, 0.024, BONE, 6, 4); }
    path(p, [at(s * 0.07, 3.84, 0.36), at(s * 0.32, 3.9, 0.32), at(s * 0.6, 3.82, 0.2), at(s * 0.82, 3.8, 0.02)], 0.04, 0.045, BONE, 10); p.add(ball(0.058, 12), BONE, at(s * 0.82, 3.8, 0.02));
    // The hip bone like a butterfly's wing.
    const wing = [[0, -0.05, 0.05], [0.2, -0.16, 0.08], [0.45, 0.02, 0.1], [0.44, 0.3, 0.14], [0.24, 0.36, 0.1], [0.04, 0.16, 0.08]].map(([a, b, r]) => [a * s, b, r]);
    p.add(plate(s > 0 ? wing : wing.reverse(), 0.09, 0.04, { steps: 2 }), BONE, at(s * 0.06, 2.0, -0.26), [0, s * 16, 0]);
    p.add(ball(0.075, 14), BONE, at(s * 0.4, 1.93, -0.06));
  }
  p.add(box(0.09, 0.66, 0.05, 0.022), GRISTLE, at(0, 3.45, -0.3)).add(blob(0.11, 0.17, 0.08), BONE, at(0, 2.0, -0.33));
  return p;
}
/* A long bone from its joint: a shaft, and knobs at both ends. */
export function longBone(p, from, to, r = 0.055, paint = BONE) {
  const d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]], at = (k) => [from[0] + d[0] * k, from[1] + d[1] * k, from[2] + d[2] * k];
  const small = r < 0.03; // Fingers and toes are too little to need more than a few faces.
  p.add(tube([at(0.08), at(0.3), at(0.7), at(0.92)], r * 0.82, r * 0.82, { sides: small ? 5 : 10, smooth: small ? 1 : 3 }), paint);
  for (const k of [0.07, 0.93]) for (const s of [-1, 1]) p.add(ball(r * 1.12, small ? 6 : 12), paint, [at(k)[0] + s * r * 0.55, at(k)[1], at(k)[2]]);
  return p;
}
/* A muscle: a spindle with pale ends. Around its own middle, lying along y. */
export const muscle = (long, r) => new Part().add(lathe([[0, -long / 2], [r * 0.5, -long * 0.34, 0.05], [r, -long * 0.02, 0.1], [r * 0.62, long * 0.3, 0.08], [0, long / 2]], 18), MUSCLE).add(tube([[0, long * 0.42, 0], [0, long * 0.62, 0]], r * 0.2, r * 0.14, { sides: 8 }), TENDON).add(tube([[0, -long * 0.42, 0], [0, -long * 0.62, 0]], r * 0.2, r * 0.14, { sides: 8 }), TENDON);

/** The bones and muscles of one limb piece, from its joint. kind: upper, fore, thigh, shin; to: where its other end is. */
export function limb(kind, to, s) {
  const p = new Part(), [x, y] = to;
  if (kind === "upper") longBone(p, [0, 0, 0], [x, y, 0], 0.062);
  if (kind === "fore") { longBone(p, [s * 0.04, 0, 0], [x + s * 0.045, y, 0], 0.04); longBone(p, [-s * 0.05, 0, 0], [x - s * 0.04, y, 0], 0.036);
    for (let i = 0; i < 4; i++) longBone(p, [x + (i - 1.5) * 0.05, y - 0.08, 0], [x + (i - 1.5) * 0.085 + s * 0.02, y - 0.34, 0.01], 0.019); for (let i = 0; i < 5; i++) p.add(ball(0.03, 8), BONE, [x + (i - 2) * 0.04, y - 0.06, 0]); longBone(p, [x - s * 0.08, y - 0.08, 0.02], [x - s * 0.17, y - 0.22, 0.08], 0.022); }
  if (kind === "thigh") { longBone(p, [0, 0, 0], [x, y, 0], 0.08); p.join(muscle(0.56, 0.095), [x * 0.5 - s * 0.02, y * 0.5, 0.13]); }
  if (kind === "shin") { p.add(ball(0.075, 14), BONE, [0, 0, 0.16], [0, 0, 0], [1, 1.1, 0.6]); longBone(p, [-s * 0.02, -0.02, 0], [x - s * 0.02, y, 0], 0.062); longBone(p, [s * 0.11, -0.08, -0.03], [x + s * 0.08, y, -0.03], 0.033);
    p.join(muscle(0.4, 0.07), [x * 0.3 + s * 0.02, y * 0.34, -0.14]);
    for (let i = 0; i < 4; i++) longBone(p, [x + (i - 1.5) * 0.04, y - 0.1, 0.04], [x + (i - 1.5) * 0.08, y - 0.16, 0.34], 0.02); p.add(blob(0.09, 0.06, 0.11), BONE, [x, y - 0.09, -0.02]); }
  return p;
}

/* Each with its name, which it says when touched. */
const named = (made) => (p) => { for (const x of made().pieces) p.pieces.push({ ...x, of: p.group }); }; // One thing, however it was put together.
const MADE = {
  brain: () => new Part().thing({ name: "Brain" }, named(brain)), eyes: () => new Part().thing({ name: "Eyes" }, named(eyes)), nerves: () => new Part().thing({ name: "Nerves" }, named(nerves)),
  lungs: () => new Part().thing({ name: "Lungs" }, named(lungs)), heart: () => new Part().thing({ name: "Heart" }, named(heart)), liver: () => new Part().thing({ name: "Liver" }, named(liver)),
  stomach: () => new Part().thing({ name: "Tummy" }, named(stomach)), spleen: () => new Part().thing({ name: "Spleen" }, named(spleen)), pancreas: () => new Part().thing({ name: "Pancreas" }, named(pancreas)),
  kidneys: () => new Part().thing({ name: "Kidneys" }, named(kidneys)), intestines: () => new Part().thing({ name: "Gut" }, named(intestines)), bladder: () => new Part().thing({ name: "Bladder" }, named(bladder)),
  bones: () => new Part().thing({ name: "Bones" }, named(bones)), diaphragm: () => new Part().thing({ name: "Muscle" }, named(diaphragm)),
};
/** The arm and leg pieces and how far each reaches from its joint. */
const LIMBS = { armL: ["upper", [0.24, -0.77], 1], armR: ["upper", [-0.24, -0.77], -1], foreL: ["fore", [0.2, -0.66], 1], foreR: ["fore", [-0.2, -0.66], -1], legL: ["thigh", [0.02, -0.85], 1], legR: ["thigh", [-0.02, -0.85], -1], shinL: ["shin", [0.008, -0.84], 1], shinR: ["shin", [-0.008, -0.84], -1] };
export function insideShapes() {
  const all = Object.fromEntries(Object.entries(MADE).map(([k, f]) => [k, f().build(k === "kidneys" ? [-0.56, 0, 0] : [0, 0, 0], 0.55)]));
  for (const [k, [kind, to, s]] of Object.entries(LIMBS)) all["in_" + k] = new Part().thing({ name: "Bone" }, named(() => limb(kind, to, s))).build([0, 0, 0], 0.55);
  all.biceps = new Part().thing({ name: "Muscle" }, named(() => muscle(0.34, 0.075))).build([0, 0, 0], 0.55);
  return all;
}
