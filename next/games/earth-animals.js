/* Who stands on the globe: toy animals, round and bright, each about one unit high, its feet at 0, its front to +z. They are only seen small, so they are made of few steps (earth-world.js thins them further). */
import { Part, ball, box, can, lathe, plate, ring, tube } from "../engine/shape.js";
import { C, like } from "../engine/colors.js";

const PI = Math.PI;
const eye = (p, x, y, z, r = 0.05) => p.add(ball(r, 9), C.ink, [x, y, z]).add(ball(r * 0.36, 5), C.white, [x + r * 0.3, y + r * 0.35, z + r * 0.8]);
const eyes = (p, x, y, z, r) => { eye(p, -x, y, z, r); eye(p, x, y, z, r); };
const oval = (p, paint, at, size, turn = [0, 0, 0], seg = 14) => p.add(ball(1, seg), paint, at, turn, size);
const legs = (p, paint, x, front, back, high, r, foot) => { for (const s of [-1, 1]) for (const z of [front, back]) { p.add(can(r, high, r * 0.6, 9), paint, [s * x, high / 2, z]); if (foot) oval(p, foot, [s * x, 0.035, z + r * 0.35], [r * 1.15, 0.045, r * 1.4], [0, 0, 0], 8); } };
const soft = (paint, hex) => ({ ...like(paint, hex), r: 0.62 });

export function giraffe() {
  const hide = soft(C.yellow, "#ffbe3d"), spot = soft(C.wood, "#a4551f"), p = new Part("Giraffe");
  legs(p, hide, 0.13, 0.14, -0.22, 0.48, 0.05, spot);
  oval(p, hide, [0, 0.55, -0.05], [0.22, 0.18, 0.3]);
  p.add(tube([[0, 0.6, 0.14], [0, 0.95, 0.24], [0, 1.24, 0.26]], 0.085, 0.058, { sides: 9 }), hide);
  oval(p, hide, [0, 1.3, 0.31], [0.11, 0.1, 0.15], [12, 0, 0]); oval(p, C.cream, [0, 1.26, 0.43], [0.072, 0.062, 0.07]);
  for (const s of [-1, 1]) { p.add(can(0.018, 0.12, 0.008, 6), spot, [s * 0.05, 1.43, 0.27]).add(ball(0.032, 7), spot, [s * 0.05, 1.5, 0.27]); oval(p, hide, [s * 0.13, 1.35, 0.25], [0.07, 0.04, 0.02], [0, 0, s * 25], 8); }
  eyes(p, 0.07, 1.33, 0.42, 0.028);
  for (const [x, y, z, r] of [[0.2, 0.6, 0.05, 0.07], [-0.21, 0.55, -0.12, 0.075], [0.18, 0.5, -0.2, 0.055], [-0.19, 0.62, 0.08, 0.05], [0.04, 0.73, -0.14, 0.07], [-0.05, 0.56, 0.25, 0.055], [0.075, 0.85, 0.24, 0.04], [-0.07, 1.03, 0.28, 0.037], [0.055, 1.14, 0.3, 0.03]]) oval(p, spot, [x, y, z], [r * 0.8, r, r * 0.8], [0, 0, 0], 7);
  p.add(tube([[0, 0.6, -0.32], [0, 0.42, -0.4]], 0.018, 0.014, { sides: 6 }), hide).add(ball(0.045, 7), spot, [0, 0.39, -0.41]);
  return p;
}
export function lion() {
  const fur = soft(C.yellow, "#f5ae34"), mane = soft(C.orange, "#c4601a"), p = new Part("Lion");
  legs(p, fur, 0.15, 0.12, -0.3, 0.3, 0.07, fur);
  oval(p, fur, [0, 0.4, -0.12], [0.23, 0.2, 0.34]);
  for (let i = 0; i < 13; i++) { const a = (i / 13) * PI * 2; oval(p, mane, [Math.cos(a) * 0.26, 0.66 + Math.sin(a) * 0.26, 0.19], [0.12, 0.12, 0.09], [0, 0, 0], 8); }
  oval(p, mane, [0, 0.66, 0.11], [0.3, 0.3, 0.14]);
  oval(p, fur, [0, 0.65, 0.27], [0.22, 0.21, 0.17]); oval(p, C.cream, [0, 0.56, 0.4], [0.12, 0.085, 0.08]);
  oval(p, C.ink, [0, 0.61, 0.475], [0.045, 0.032, 0.025], [0, 0, 0], 8); eyes(p, 0.085, 0.71, 0.42, 0.036);
  for (const s of [-1, 1]) oval(p, fur, [s * 0.17, 0.86, 0.27], [0.065, 0.065, 0.035], [0, 0, 0], 9);
  p.add(tube([[0, 0.42, -0.42], [0.12, 0.3, -0.56], [0.24, 0.48, -0.52]], 0.028, 0.024, { sides: 7 }), fur).add(ball(0.075, 9), mane, [0.25, 0.52, -0.5]);
  return p;
}
export function tiger() {
  const fur = soft(C.orange, "#ff8a1f"), p = new Part("Tiger");
  legs(p, fur, 0.14, 0.14, -0.28, 0.28, 0.065, C.cream);
  oval(p, fur, [0, 0.4, -0.08], [0.22, 0.19, 0.34]);
  for (const z of [-0.28, -0.14, 0, 0.14]) { const k = Math.sqrt(1 - ((z + 0.08) / 0.34) ** 2); p.add(ring(0.205, 0.17, 0.045, 0.012, 18, 0.56, 0.22), C.ink, [0, 0.4, z], [-90, 0, 0], [k * 1.1, 1, k * 0.95]); }
  oval(p, fur, [0, 0.66, 0.27], [0.23, 0.2, 0.18]); oval(p, C.cream, [0, 0.58, 0.41], [0.13, 0.085, 0.07]);
  oval(p, C.pink, [0, 0.625, 0.48], [0.04, 0.028, 0.022], [0, 0, 0], 8); eyes(p, 0.09, 0.71, 0.42, 0.038);
  for (const s of [-1, 1]) {
    oval(p, fur, [s * 0.17, 0.85, 0.24], [0.075, 0.075, 0.035], [0, 0, 0], 9); oval(p, C.ink, [s * 0.17, 0.85, 0.27], [0.035, 0.035, 0.012], [0, 0, 0], 7);
    for (const y of [0.66, 0.6]) p.add(box(0.1, 0.024, 0.02, 0.008, 1), C.ink, [s * 0.19, y, 0.37], [0, s * 42, s * 8]);
  }
  for (const [x, t] of [[-0.05, -20], [0, 0], [0.05, 20]]) p.add(box(0.022, 0.09, 0.02, 0.008, 1), C.ink, [x, 0.815, 0.385], [-35, 0, t]);
  p.add(tube([[0, 0.44, -0.4], [0, 0.4, -0.6], [0, 0.62, -0.66]], 0.042, 0.038, { sides: 8 }), fur).add(ball(0.05, 8), C.ink, [0, 0.64, -0.655]);
  return p;
}
export function panda() {
  const white = soft(C.white, "#f8f8f6"), black = soft(C.ink, "#1d2230"), p = new Part("Panda");
  oval(p, white, [0, 0.36, 0], [0.3, 0.33, 0.26]);
  for (const s of [-1, 1]) {
    oval(p, black, [s * 0.2, 0.12, 0.14], [0.13, 0.11, 0.18], [0, s * 20, 0]); oval(p, white, [s * 0.21, 0.12, 0.31], [0.055, 0.055, 0.015], [0, 0, 0], 8);
    oval(p, black, [s * 0.25, 0.46, 0.1], [0.09, 0.2, 0.1], [-25, 0, s * 22]);
  }
  oval(p, white, [0, 0.82, 0.03], [0.27, 0.23, 0.22]);
  for (const s of [-1, 1]) { oval(p, black, [s * 0.19, 1.02, 0], [0.09, 0.09, 0.055], [0, 0, 0], 10); oval(p, black, [s * 0.095, 0.84, 0.215], [0.07, 0.09, 0.03], [0, s * 18, s * 30], 10); eye(p, s * 0.09, 0.845, 0.245, 0.026); }
  oval(p, white, [0, 0.75, 0.21], [0.095, 0.07, 0.06]); oval(p, black, [0, 0.775, 0.27], [0.042, 0.028, 0.022], [0, 0, 0], 8);
  p.add(tube([[-0.34, 0.2, 0.28], [0.02, 0.5, 0.33], [0.36, 0.8, 0.28]], 0.034, 0.03, { sides: 8 }), C.green);
  for (const [x, y, t] of [[0.36, 0.84, 40], [0.29, 0.86, 100], [0.4, 0.77, -20]]) oval(p, C.leaf2, [x, y, 0.29], [0.1, 0.03, 0.02], [0, 0, t], 8);
  for (const s of [-1, 1]) oval(p, black, [s * 0.17 + 0.02, 0.45 + s * 0.11, 0.32], [0.075, 0.07, 0.06], [0, 0, 0], 9);
  return p;
}
export function bear() {
  const fur = soft(C.wood, "#8a4f27"), nose = soft(C.plank, "#d9a46a"), p = new Part("Bear");
  legs(p, fur, 0.17, 0.14, -0.26, 0.28, 0.09, fur);
  oval(p, fur, [0, 0.44, -0.08], [0.29, 0.27, 0.37]);
  oval(p, fur, [0, 0.75, 0.25], [0.23, 0.21, 0.19]); oval(p, nose, [0, 0.68, 0.43], [0.11, 0.085, 0.09]);
  oval(p, C.ink, [0, 0.715, 0.515], [0.042, 0.03, 0.025], [0, 0, 0], 8); eyes(p, 0.085, 0.8, 0.42, 0.03);
  for (const s of [-1, 1]) { oval(p, fur, [s * 0.17, 0.95, 0.22], [0.075, 0.075, 0.045], [0, 0, 0], 10); oval(p, nose, [s * 0.17, 0.95, 0.26], [0.04, 0.04, 0.012], [0, 0, 0], 7); }
  oval(p, fur, [0, 0.52, -0.45], [0.08, 0.08, 0.07], [0, 0, 0], 8);
  return p;
}
export function bison() {
  const wool = soft(C.bark, "#6b4228"), dark = soft(C.bark, "#43291a"), horn = soft(C.cream, "#f2e2bc"), p = new Part("Bison");
  legs(p, dark, 0.15, 0.14, -0.3, 0.26, 0.06, C.ink);
  oval(p, wool, [0, 0.45, -0.18], [0.21, 0.2, 0.33]);
  oval(p, dark, [0, 0.58, 0.08], [0.31, 0.33, 0.25]);
  oval(p, dark, [0, 0.48, 0.34], [0.19, 0.23, 0.15]); oval(p, wool, [0, 0.37, 0.45], [0.12, 0.085, 0.07]);
  eyes(p, 0.1, 0.54, 0.47, 0.03);
  for (const s of [-1, 1]) { p.add(tube([[s * 0.15, 0.63, 0.36], [s * 0.27, 0.66, 0.37], [s * 0.29, 0.8, 0.37]], 0.038, 0.008, { sides: 8 }), horn); oval(p, C.ink, [s * 0.04, 0.38, 0.515], [0.018, 0.022, 0.012], [0, 0, 0], 6); }
  oval(p, dark, [0, 0.27, 0.38], [0.07, 0.1, 0.05]);
  p.add(tube([[0, 0.5, -0.5], [0, 0.3, -0.58]], 0.018, 0.015, { sides: 6 }), wool).add(ball(0.045, 7), dark, [0, 0.27, -0.59]);
  return p;
}
export function eagle() {
  const brown = soft(C.wood, "#6d3f1e"), head = soft(C.white, "#f8f6f0"), beak = C.yellow, p = new Part("Eagle");
  p.add(can(0.07, 0.24, 0.02, 9), C.stone, [0, 0.12, -0.02]);
  oval(p, brown, [0, 0.46, 0], [0.19, 0.25, 0.17]);
  oval(p, head, [0, 0.76, 0.06], [0.14, 0.135, 0.13]);
  p.add(tube([[0, 0.76, 0.17], [0, 0.755, 0.26], [0, 0.69, 0.275]], 0.05, 0.012, { sides: 8 }), beak); eyes(p, 0.07, 0.8, 0.165, 0.027);
  for (const s of [-1, 1]) {
    const wing = [[0.1, -0.02, 0.05], [0.4, 0.1, 0.04], [0.66, 0.3, 0.03], [0.55, 0.3, 0.02], [0.62, 0.42, 0.02], [0.47, 0.37, 0.02], [0.48, 0.5, 0.02], [0.3, 0.33, 0.06], [0.09, 0.22, 0.04]];
    p.add(plate(s > 0 ? wing.map(([x, y, r]) => [x, y, r]) : [...wing].reverse().map(([x, y, r]) => [-x, y, r]), 0.05, 0.018), brown, [0, 0.4, -0.04]);
    p.add(tube([[s * 0.07, 0.27, 0.04], [s * 0.07, 0.23, 0.08]], 0.025, 0.02, { sides: 6 }), beak);
  }
  oval(p, head, [0, 0.24, -0.14], [0.14, 0.06, 0.09], [35, 0, 0]);
  return p;
}
export function llama() {
  const wool = soft(C.cream, "#f6e2c0"), dark = soft(C.plank, "#b98a5a"), p = new Part("Llama");
  legs(p, wool, 0.12, 0.13, -0.2, 0.36, 0.05, dark);
  oval(p, wool, [0, 0.49, -0.05], [0.22, 0.19, 0.3]);
  p.add(tube([[0, 0.55, 0.14], [0, 0.82, 0.22], [0, 0.99, 0.22]], 0.1, 0.082, { sides: 10 }), wool);
  oval(p, wool, [0, 1.04, 0.25], [0.12, 0.12, 0.13]); oval(p, dark, [0, 0.99, 0.37], [0.075, 0.065, 0.06]);
  for (const s of [-1, 1]) p.add(tube([[s * 0.07, 1.12, 0.23], [s * 0.11, 1.27, 0.22], [s * 0.07, 1.36, 0.23]], 0.038, 0.014, { sides: 8 }), wool);
  eyes(p, 0.065, 1.08, 0.36, 0.028);
  p.add(ring(0.225, 0.19, 0.19, 0.012, 16, 0.6, 0.2), C.red, [0, 0.49, -0.07], [-90, 0, 0], [1.02, 1, 0.88]).add(ring(0.233, 0.19, 0.04, 0.01, 16, 0.6, 0.2), C.yellow, [0, 0.49, -0.07], [-90, 0, 0], [1.02, 1, 0.88]);
  oval(p, wool, [0, 0.55, -0.36], [0.07, 0.09, 0.07], [0, 0, 0], 8);
  return p;
}
export function toucan() {
  const black = soft(C.ink, "#1c2130"), p = new Part("Toucan");
  p.add(tube([[-0.42, 0.16, 0], [0.42, 0.22, 0]], 0.06, 0.052, { sides: 9 }), C.bark); oval(p, C.leaf, [0.45, 0.27, 0], [0.13, 0.04, 0.09], [0, 0, 25], 9);
  oval(p, black, [0, 0.47, -0.02], [0.2, 0.27, 0.19], [12, 0, 0]);
  oval(p, C.white, [0, 0.55, 0.11], [0.14, 0.16, 0.1]); oval(p, C.yellow, [0, 0.65, 0.12], [0.12, 0.09, 0.09]);
  oval(p, black, [0, 0.76, 0.02], [0.15, 0.14, 0.14]);
  p.add(tube([[0, 0.76, 0.12], [0.05, 0.76, 0.34], [0.13, 0.68, 0.5]], 0.085, 0.024, { sides: 10 }), C.orange).add(ball(0.035, 8), C.red, [0.132, 0.678, 0.505]);
  for (const s of [-1, 1]) { oval(p, C.sky, [s * 0.085, 0.8, 0.12], [0.05, 0.05, 0.025], [0, s * 35, 0], 9); eye(p, s * 0.09, 0.8, 0.14, 0.027); oval(p, black, [s * 0.19, 0.44, -0.03], [0.05, 0.2, 0.12], [15, 0, s * 8]); p.add(can(0.022, 0.08, 0.008, 6), C.blue, [s * 0.07, 0.24, 0.02]); }
  oval(p, black, [0, 0.14, -0.16], [0.07, 0.17, 0.04], [28, 0, 0], 9); oval(p, C.red, [0, 0.25, -0.06], [0.08, 0.05, 0.07], [0, 0, 0], 8);
  return p;
}
export function reindeer() {
  const fur = soft(C.wood, "#9a673d"), pale = soft(C.cream, "#efe0c4"), horn = soft(C.plank, "#d9b283"), p = new Part("Reindeer");
  legs(p, fur, 0.11, 0.12, -0.24, 0.4, 0.045, C.ink);
  oval(p, fur, [0, 0.5, -0.07], [0.19, 0.18, 0.3]); oval(p, pale, [0, 0.55, 0.15], [0.14, 0.15, 0.11]);
  p.add(tube([[0, 0.55, 0.13], [0, 0.76, 0.24]], 0.095, 0.075, { sides: 9 }), pale);
  oval(p, fur, [0, 0.82, 0.29], [0.12, 0.12, 0.14]); oval(p, pale, [0, 0.77, 0.42], [0.075, 0.065, 0.07]);
  oval(p, C.ink, [0, 0.79, 0.485], [0.042, 0.03, 0.022], [0, 0, 0], 8); eyes(p, 0.07, 0.86, 0.39, 0.027);
  for (const s of [-1, 1]) {
    oval(p, fur, [s * 0.14, 0.88, 0.24], [0.08, 0.035, 0.025], [0, 0, s * 30], 8);
    p.add(tube([[s * 0.06, 0.92, 0.27], [s * 0.2, 1.11, 0.22], [s * 0.21, 1.3, 0.25]], 0.028, 0.012, { sides: 7 }), horn);
    p.add(tube([[s * 0.17, 1.07, 0.23], [s * 0.32, 1.16, 0.25]], 0.018, 0.01, { sides: 6 }), horn).add(tube([[s * 0.12, 1.0, 0.25], [s * 0.1, 1.11, 0.36]], 0.018, 0.01, { sides: 6 }), horn);
  }
  oval(p, pale, [0, 0.55, -0.36], [0.06, 0.075, 0.055], [0, 0, 0], 8);
  return p;
}
export function kangaroo() {
  const fur = soft(C.orange, "#c9773a"), pale = soft(C.cream, "#f3dcb4"), p = new Part("Kangaroo");
  oval(p, fur, [0, 0.45, -0.04], [0.2, 0.3, 0.21], [20, 0, 0]); oval(p, pale, [0, 0.42, 0.12], [0.13, 0.2, 0.09], [16, 0, 0]);
  p.add(tube([[0, 0.3, -0.16], [0, 0.08, -0.42], [0, 0.07, -0.72]], 0.1, 0.03, { sides: 9 }), fur);
  for (const s of [-1, 1]) {
    oval(p, fur, [s * 0.17, 0.27, -0.04], [0.09, 0.17, 0.15], [-25, 0, 0]); oval(p, fur, [s * 0.16, 0.055, 0.13], [0.07, 0.05, 0.22], [0, s * 8, 0], 10);
    p.add(tube([[s * 0.14, 0.58, 0.08], [s * 0.15, 0.45, 0.23], [s * 0.07, 0.44, 0.28]], 0.042, 0.028, { sides: 7 }), fur);
    oval(p, fur, [s * 0.09, 1.08, 0.03], [0.055, 0.16, 0.035], [0, 0, -s * 14], 9); oval(p, C.pink, [s * 0.09, 1.08, 0.06], [0.028, 0.11, 0.012], [0, 0, -s * 14], 8);
  }
  oval(p, fur, [0, 0.83, 0.1], [0.14, 0.14, 0.14]); oval(p, pale, [0, 0.78, 0.23], [0.075, 0.065, 0.085]);
  oval(p, C.ink, [0, 0.8, 0.31], [0.035, 0.026, 0.022], [0, 0, 0], 8); eyes(p, 0.075, 0.88, 0.21, 0.029);
  // A little one looks out of the pouch.
  oval(p, fur, [0, 0.41, 0.24], [0.075, 0.075, 0.07], [0, 0, 0], 10); for (const s of [-1, 1]) oval(p, fur, [s * 0.05, 0.49, 0.22], [0.024, 0.055, 0.015], [0, 0, -s * 18], 6);
  eyes(p, 0.033, 0.43, 0.3, 0.016); oval(p, pale, [0, 0.34, 0.2], [0.12, 0.05, 0.09], [0, 0, 0], 10);
  return p;
}
export function seal() {
  const skin = soft(C.stone, "#8795aa"), belly = soft(C.stone, "#c9d3e0"), p = new Part("Seal");
  oval(p, skin, [0, 0.19, -0.14], [0.21, 0.18, 0.38], [-8, 0, 0]);
  oval(p, skin, [0, 0.38, 0.13], [0.19, 0.24, 0.19], [24, 0, 0]); oval(p, belly, [0, 0.33, 0.23], [0.13, 0.17, 0.1], [20, 0, 0]);
  oval(p, skin, [0, 0.62, 0.22], [0.17, 0.155, 0.16]); oval(p, belly, [0, 0.56, 0.36], [0.1, 0.07, 0.06]);
  oval(p, C.ink, [0, 0.59, 0.42], [0.038, 0.028, 0.022], [0, 0, 0], 8); eyes(p, 0.075, 0.66, 0.35, 0.038);
  for (const s of [-1, 1]) {
    for (const y of [0.575, 0.54]) p.add(tube([[s * 0.06, y, 0.4], [s * 0.21, y - 0.01, 0.37]], 0.006, 0.004, { sides: 5 }), C.ink);
    oval(p, skin, [s * 0.2, 0.09, 0.13], [0.13, 0.035, 0.075], [0, -s * 25, -s * 14], 9); oval(p, skin, [s * 0.09, 0.09, -0.55], [0.07, 0.03, 0.14], [0, s * 30, 0], 9);
  }
  return p;
}
/** It leaps: its middle at 0, its beak to +z. */
export function dolphin() {
  const skin = soft(C.blue, "#5e93c8"), belly = soft(C.sky, "#dbeeff"), p = new Part("Dolphin");
  oval(p, skin, [0, 0, 0], [0.19, 0.2, 0.46]); oval(p, belly, [0, -0.06, 0.04], [0.155, 0.15, 0.4]);
  p.add(tube([[0, -0.02, 0.38], [0, -0.04, 0.56]], 0.075, 0.035, { sides: 9 }), skin).add(tube([[0, -0.02, -0.36], [0, 0.03, -0.58]], 0.1, 0.04, { sides: 9 }), skin);
  p.add(plate([[-0.14, 0, 0.02], [0.1, 0, 0.03], [-0.08, 0.2, 0.03]], 0.045, 0.015), skin, [0, 0.17, -0.02], [0, -90, 0]);
  for (const s of [-1, 1]) { oval(p, skin, [s * 0.11, 0.035, -0.64], [0.13, 0.025, 0.07], [0, s * 30, 0], 9); oval(p, skin, [s * 0.2, -0.09, 0.14], [0.11, 0.025, 0.06], [0, -s * 30, -s * 35], 9); eye(p, s * 0.145, 0.04, 0.3, 0.032); }
  return p;
}

/* What stands there beside them. */
export function pyramid() {
  const stone = soft(C.sand, "#ecc272"), shade = soft(C.sand, "#dcaa5c"), p = new Part("Pyramid");
  const one = (x, z, r, h) => { p.add(lathe([[0, 0], [r, 0, 0.02], [0, h]], 4), stone, [x, 0, z], [0, 45, 0]); for (let i = 1; i < 4; i++) p.add(box(r * 1.42 * (1 - i / 4) + 0.02, 0.014, r * 1.42 * (1 - i / 4) + 0.02, 0.005, 1), shade, [x, (h * i) / 4, z]); };
  one(0, 0, 0.56, 0.66); one(0.5, 0.3, 0.28, 0.34); one(-0.45, 0.34, 0.2, 0.24);
  return p;
}
export function tower() {
  const iron = soft(C.iron, "#8d6a4f"), p = new Part("Tower");
  for (const x of [-1, 1]) for (const z of [-1, 1]) p.add(tube([[x * 0.3, 0, z * 0.3], [x * 0.14, 0.36, z * 0.14], [x * 0.06, 0.82, z * 0.06], [x * 0.02, 1.2, z * 0.02]], 0.05, 0.022, { sides: 6 }), iron);
  for (const [y, w] of [[0.36, 0.38], [0.7, 0.22], [1.06, 0.13]]) p.add(box(w, 0.055, w, 0.02, 1), iron, [0, y, 0]);
  p.add(tube([[-0.24, 0.12, 0.24], [0, 0.29, 0.2], [0.24, 0.12, 0.24]], 0.025, 0.025, { sides: 6 }), iron).add(can(0.014, 0.26, 0.005, 6), iron, [0, 1.3, 0]).add(ball(0.035, 7), C.lamp, [0, 1.45, 0]);
  return p;
}
export function wall() {
  const stone = soft(C.stone, "#d8c4a0"), green = C.grass, p = new Part("Wall"), line = (t) => [-0.85 + 1.7 * t, 0.09 + 0.1 * Math.sin(t * PI * 2.2), 0.18 * Math.sin(t * PI * 1.6)];
  for (const [x, z, r] of [[-0.5, 0.1, 0.34], [0.3, -0.05, 0.42]]) oval(p, green, [x, 0, z], [r, 0.2, r * 0.7], [0, 0, 0], 12);
  for (let i = 0; i < 16; i++) { const [x, y, z] = line((i + 0.5) / 16), [u, v, w] = line((i + 1.5) / 16), turn = [0, (Math.atan2(-(w - z), u - x) * 180) / PI, (Math.atan2(v - y, u - x) * 180) / PI]; p.add(box(0.13, 0.11, 0.1, 0.015, 1), stone, [x, y + 0.07, z], turn); if (i % 2) p.add(box(0.05, 0.05, 0.11, 0.012, 1), stone, [x, y + 0.14, z], turn); }
  for (const t of [0.12, 0.55, 0.95]) { const [x, y, z] = line(t); p.add(box(0.19, 0.3, 0.19, 0.025, 1), stone, [x, y + 0.14, z]).add(lathe([[0, 0], [0.16, 0], [0, 0.11]], 4), C.red, [x, y + 0.29, z], [0, 45, 0]); }
  return p;
}
export function statue() {
  const green = soft(C.mint, "#6fc2a8"), stone = soft(C.stone, "#d8cfc0"), p = new Part("Statue");
  p.add(box(0.42, 0.14, 0.42, 0.025, 1), stone, [0, 0.07, 0]).add(box(0.29, 0.28, 0.29, 0.025, 1), stone, [0, 0.27, 0]);
  p.add(lathe([[0, 0], [0.16, 0, 0.02], [0.085, 0.42, 0.04], [0.06, 0.5, 0.04], [0, 0.52]], 12), green, [0, 0.41, 0]);
  p.add(ball(0.082, 10), green, [0, 0.99, 0]); eyes(p, 0.03, 1.0, 0.07, 0.014);
  for (let i = 0; i < 7; i++) { const a = ((i - 3) / 3) * 1.35; p.add(lathe([[0, 0], [0.018, 0], [0, 0.11]], 6), green, [Math.sin(a) * 0.07, 1.02 + Math.cos(a) * 0.05, 0], [0, 0, (-a * 180) / PI]); }
  p.add(tube([[0.05, 0.86, 0], [0.16, 1.02, 0], [0.18, 1.17, 0]], 0.035, 0.028, { sides: 7 }), green).add(can(0.045, 0.06, 0.012, 9), stone, [0.18, 1.2, 0]).add(ball(0.055, 9), C.amber, [0.18, 1.28, 0], [0, 0, 0], [1, 1.35, 1]);
  p.add(box(0.1, 0.14, 0.035, 0.01, 1), stone, [-0.11, 0.74, 0.09], [10, -15, 25]);
  return p;
}
export function lighthouse() {
  const p = new Part("Lighthouse"), rock = soft(C.stone, "#a9b0bd");
  oval(p, rock, [0, 0.03, 0], [0.32, 0.13, 0.3], [0, 0, 0], 12);
  for (let i = 0; i < 4; i++) p.add(can(0.19 - i * 0.022, 0.19, 0.012, 14, 0.168 - i * 0.022), i % 2 ? C.white : C.red, [0, 0.2 + i * 0.19, 0]);
  p.add(can(0.15, 0.04, 0.012, 14), C.iron, [0, 0.88, 0]).add(can(0.085, 0.14, 0.012, 12), C.lamp, [0, 0.97, 0]).add(lathe([[0, 0], [0.13, 0, 0.012], [0.035, 0.09, 0.02], [0, 0.13]], 14), C.red, [0, 1.04, 0]);
  p.add(box(0.07, 0.11, 0.03, 0.012, 1), C.navy, [0, 0.16, 0.185]);
  return p;
}
export function volcano() {
  const rock = soft(C.rock, "#8c5a3c"), lava = { ...like(C.orange, "#ff5a14"), g: 0.8 }, p = new Part("Volcano");
  p.add(lathe([[0, 0], [0.52, 0, 0.03], [0.3, 0.3, 0.2], [0.15, 0.56, 0.04], [0.09, 0.53, 0.02], [0, 0.52]], 16), rock);
  p.add(can(0.105, 0.03, 0.01, 14), lava, [0, 0.54, 0]);
  for (const [a, l] of [[0.3, 0.3], [-0.6, 0.2], [2.4, 0.25]]) p.add(tube([[Math.sin(a) * 0.14, 0.555, Math.cos(a) * 0.14], [Math.sin(a) * (0.19 + l * 0.4), 0.55 - l, Math.cos(a) * (0.19 + l * 0.4)]], 0.035, 0.015, { sides: 6 }), lava);
  return p;
}
export function redrock() {
  const stone = soft(C.rock, "#c4532c"), p = new Part("Red rock");
  p.add(lathe([[0, 0], [0.5, 0, 0.03], [0.4, 0.22, 0.13], [0.2, 0.3, 0.1], [0, 0.31]], 16), stone, [0, 0, 0], [0, 0, 0], [1.15, 1, 0.62]);
  for (let i = -3; i <= 3; i++) p.add(tube([[i * 0.13, 0.02, 0.3 - i * i * 0.008], [i * 0.11, 0.24, 0.2 - i * i * 0.006]], 0.018, 0.014, { sides: 5 }), soft(C.rock, "#9c3c20"));
  return p;
}
/** At sea and in the air: their middles near 0, their fronts to +z. */
export function ship() {
  const p = new Part("Ship");
  p.add(lathe([[0, -0.12], [0.13, -0.1, 0.06], [0.2, 0.05, 0.02], [0, 0.07]], 14), C.wood, [0, 0.07, 0], [0, 0, 0], [0.82, 1, 2.2]);
  p.add(can(0.018, 0.75, 0.006, 8), C.wood, [0, 0.48, 0.06]).add(can(0.015, 0.52, 0.005, 7), C.wood, [0, 0.36, -0.24]);
  p.add(plate([[-0.25, -0.2, 0.05], [0.25, -0.2, 0.05], [0.19, 0.2, 0.04], [-0.19, 0.2, 0.04]], 0.035, 0.014), C.linen, [0, 0.55, 0.09]);
  p.add(plate([[-0.17, -0.13, 0.04], [0.17, -0.13, 0.04], [0.13, 0.13, 0.03], [-0.13, 0.13, 0.03]], 0.03, 0.012), C.linen, [0, 0.42, -0.21]);
  p.add(plate([[0, -0.05, 0.01], [0.17, 0, 0.02], [0, 0.06, 0.01]], 0.015, 0.005), C.red, [0.02, 0.87, 0.06]);
  return p;
}
export function plane() {
  const p = new Part("Plane");
  oval(p, C.white, [0, 0, 0], [0.1, 0.1, 0.44]); oval(p, C.sky, [0, 0.055, 0.29], [0.07, 0.055, 0.08], [0, 0, 0], 10);
  p.add(box(0.92, 0.035, 0.17, 0.016, 2), C.red, [0, -0.01, 0.03]).add(box(0.34, 0.03, 0.1, 0.014, 1), C.red, [0, 0.02, -0.36]);
  p.add(plate([[-0.1, 0, 0.02], [0.05, 0, 0.02], [-0.07, 0.2, 0.03]], 0.035, 0.012), C.red, [0, 0.05, -0.36], [0, -90, 0]);
  for (const s of [-1, 1]) oval(p, C.steel, [s * 0.24, -0.055, 0.07], [0.045, 0.045, 0.09], [0, 0, 0], 8);
  return p;
}
/* His presents: what each star leaves on the globe. */
export function flag(paint = C.red) {
  const p = new Part("Flag");
  p.add(can(0.022, 0.8, 0.008, 8), C.wood, [0, 0.4, 0]).add(ball(0.045, 9), C.gold, [0, 0.82, 0]);
  p.add(plate([[0, -0.13, 0.015], [0.4, -0.1, 0.03], [0.34, 0.02, 0.02], [0.4, 0.14, 0.03], [0, 0.12, 0.015]], 0.028, 0.011), paint, [0.02, 0.66, 0]).add(ball(0.055, 8), C.yellow, [0.18, 0.66, 0.012], [0, 0, 0], [1, 1, 0.3]);
  return p;
}
export function satellite() {
  const p = new Part("Satellite");
  p.add(can(0.13, 0.26, 0.04, 12), C.gold, [0, 0, 0]).add(lathe([[0, 0], [0.13, 0.05, 0.03], [0.15, 0.09, 0.012], [0.11, 0.08, 0.012], [0, 0.035]], 16), C.steel, [0, 0.13, 0]).add(ball(0.03, 7), C.stop, [0, 0.25, 0]);
  for (const s of [-1, 1]) { p.add(box(0.13, 0.025, 0.025, 0.008, 1), C.steel, [s * 0.18, 0, 0]).add(box(0.34, 0.2, 0.025, 0.01, 1), C.blue, [s * 0.4, 0, 0]); for (const x of [-0.085, 0, 0.085]) p.add(box(0.012, 0.19, 0.03, 0.005, 1), C.white, [s * 0.4 + x, 0, 0]); }
  return p;
}
export function balloon() {
  const p = new Part("Balloon");
  p.add(lathe([[0, -0.1], [0.11, -0.05, 0.06], [0.3, 0.22, 0.2], [0.24, 0.48, 0.2], [0, 0.56]], 16), C.red).add(ring(0.305, 0.27, 0.09, 0.02, 16), C.yellow, [0, 0.23, 0]);
  p.add(box(0.14, 0.11, 0.14, 0.03, 1), C.wood, [0, -0.28, 0]);
  for (const x of [-1, 1]) for (const z of [-1, 1]) p.add(tube([[x * 0.065, -0.23, z * 0.065], [x * 0.085, -0.04, z * 0.085]], 0.007, 0.007, { sides: 5 }), C.ink);
  return p;
}
export function rainbow() {
  const p = new Part("Rainbow");
  [C.red, C.orange, C.yellow, C.green, C.blue, C.violet].forEach((paint, i) => p.add(ring(0.72 - i * 0.065, 0.655 - i * 0.065, 0.07, 0.02, 30, 0.5, 0.25), paint, [0, 0, 0], [90, 0, 0]));
  for (const s of [-1, 1]) for (const [x, y, r] of [[0.52, 0, 0.14], [0.38, -0.02, 0.1], [0.66, -0.02, 0.1]]) p.add(ball(r, 10), C.white, [s * x, y, 0]);
  return p;
}
export function rocket() {
  const p = new Part("Rocket");
  p.add(lathe([[0, -0.3], [0.12, -0.28, 0.03], [0.16, -0.02, 0.2], [0.11, 0.24, 0.1], [0, 0.4]], 14), C.white).add(ball(0.065, 10), C.sky, [0, 0.06, 0.13], [0, 0, 0], [1, 1, 0.5]).add(ring(0.085, 0.06, 0.03, 0.01, 14), C.red, [0, 0.06, 0.15], [90, 0, 0]);
  for (const s of [-1, 1]) p.add(plate([[0, 0, 0.02], [0.16, -0.16, 0.03], [0.14, -0.02, 0.03], [0, 0.16, 0.02]].map(([x, y, r]) => [s * x, y, r])[s > 0 ? "slice" : "reverse"](), 0.05, 0.018), C.red, [s * 0.11, -0.2, 0]);
  p.add(lathe([[0, 0.24], [0.085, 0.08, 0.05], [0.07, 0, 0.02], [0, 0]], 10), C.amber, [0, -0.54, 0]);
  return p;
}
export function submarine() {
  const p = new Part("Submarine");
  oval(p, C.yellow, [0, 0, 0], [0.19, 0.19, 0.4]); p.add(can(0.09, 0.14, 0.035, 12), C.yellow, [0, 0.21, 0]).add(can(0.018, 0.14, 0.006, 6), C.steel, [0, 0.33, 0.02]).add(box(0.036, 0.036, 0.09, 0.012, 1), C.steel, [0, 0.4, 0.05]);
  for (const z of [-0.12, 0.08, 0.26]) for (const s of [-1, 1]) p.add(ball(0.05, 8), C.sky, [s * 0.165, 0.02, z], [0, 0, 0], [0.45, 1, 1]);
  p.add(box(0.035, 0.2, 0.07, 0.012, 1), C.red, [0, 0, -0.43]).add(box(0.24, 0.03, 0.07, 0.012, 1), C.red, [0, 0, -0.41]);
  return p;
}
