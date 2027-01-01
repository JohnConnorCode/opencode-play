/* A little puppy in its basket, all ears and paws: it chases its tail round and round. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, box, lathe, ring } from "../engine/shape.js";
import { Vector3 } from "../engine/three.js";
import { ease, ramp } from "../engine/move.js";
const COAT = like(like(C.yellow, "#f6c568"), { r: 0.7 }), EAR = like(C.brown, "#c9832f"), CREAM = like(C.cream, { r: 0.75 }), NOSE = like(C.hole, "#1a1210"), WHITE = like(like(C.white, "#ffffff"), { g: 0.12 }), TONGUE = like(C.pink, "#f46a7a"), WICKER = like(C.brown, "#a8682f"), DARK = like(C.brown, "#7d4a1e"), CUSHION = like(C.teal, { r: 0.8 }), BALL = C.red;
const SIT = [0, 0.2, 0];
export default {
  parts() {
    const basket = new Part(), pup = new Part(), toy = new Part();
    basket.add(lathe([[0, 0], [0.4, 0], [0.49, 0.25], [0.44, 0.25], [0.37, 0.06], [0, 0.06]], 18), WICKER);
    for (const [r, y] of [[0.43, 0.09], [0.47, 0.18]]) basket.add(ring(r + 0.008, r - 0.02, 0.028, 0, 18), DARK, [0, y, 0]);
    basket.add(ring(0.51, 0.43, 0.05, 0.02, 18), WICKER, [0, 0.265, 0]);
    basket.add(lathe([[0, 0.06], [0.37, 0.06], [0.3, 0.19, 0.08], [0, 0.21]], 14), CUSHION);
    pup.add(ball(1, 12), COAT, [0, 0.36, -0.07], [0, 0, 0], [0.22, 0.2, 0.22]);
    const y = 0.64;
    pup.add(ball(1, 12), COAT, [0, y, 0.08], [0, 0, 0], [0.26, 0.23, 0.22]);
    pup.add(ball(1, 10), CREAM, [0, y - 0.085, 0.26], [0, 0, 0], [0.135, 0.095, 0.1]);
    pup.add(ball(1, 8), NOSE, [0, y - 0.045, 0.362], [0, 0, 0], [0.052, 0.038, 0.03], true);
    pup.add(ball(1, 8), TONGUE, [0, y - 0.175, 0.31], [20, 0, 0], [0.045, 0.06, 0.018], true);
    for (const s of [-1, 1]) {
      pup.add(ball(1, 8), NOSE, [s * 0.1, y + 0.04, 0.275], [0, s * 22, 0], [0.047, 0.056, 0.026], true).add(ball(0.017, 6), WHITE, [s * 0.1 + 0.015, y + 0.064, 0.303], [0, 0, 0], 1, true);
      // Great floppy ears, and great paws over the rim.
      pup.add(ball(1, 9), EAR, [s * 0.285, y - 0.05, 0.05], [0, 0, s * 24], [0.095, 0.21, 0.065]);
      pup.add(ball(1, 9), CREAM, [s * 0.17, 0.3, 0.45], [12, s * 8, 0], [0.11, 0.075, 0.12]);
      for (const d of [-0.035, 0.035]) pup.add(box(0.012, 0.075, 0.012, 0, 0), EAR, [s * 0.17 + d, 0.305, 0.562], [0, 0, 0], 1, true);
    }
    pup.add(ball(1, 8), EAR, [0.1, y + 0.1, 0.25], [0, 24, 0], [0.085, 0.07, 0.035], true);
    pup.add(bend(lathe([[0, 0], ...Array.from({ length: 6 }, (_, i) => [1, i / 5]), [0, 1]], 6), ([px, py, pz]) => {
      const u = Math.min(1, Math.max(0, py)), r = 0.055 - 0.03 * u;
      return new Vector3(0.05 * u + px * r, 0.34 + 0.34 * u, -0.27 - 0.13 * Math.sin(u * 2.6) + pz * r).toArray();
    }), COAT, [0, 0, 0], [0, 0, 0], 1, true);
    toy.add(ball(0.11, 10), BALL, [0.47, 0.11, 0.36]).add(ring(0.113, 0.1, 0.035, 0, 12), CREAM, [0.47, 0.11, 0.36], [30, 0, 20], 1, true);
    return { basket, pup, toy };
  },
  from: { pup: SIT, toy: [0.47, 0.11, 0.36] },
  act(p, t) {
    const all = Math.sin(Math.PI * t), turn = ease.inOut(ramp(t, 0.1, 0.82)), hop = 0.12 * Math.abs(Math.sin(ramp(t, 0.1, 0.82) * Math.PI * 4));
    p.pup.rotation.y = Math.PI * 4 * turn;
    p.pup.rotation.z = 0.14 * Math.sin(t * Math.PI * 9) * all;
    p.pup.position.set(0, SIT[1] + hop, 0);
    p.toy.position.y = 0.11 + 0.18 * Math.abs(Math.sin(ramp(t, 0.5, 1) * Math.PI * 2)) * (1 - 0.4 * ramp(t, 0.5, 1));
    p.toy.rotation.z = -Math.PI * 2 * ease.inOut(ramp(t, 0.5, 1));
  },
  long: 2.2, sound: "yip", view: [8, 20],
};
