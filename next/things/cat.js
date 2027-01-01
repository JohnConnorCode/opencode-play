/* An orange cat, sitting: it tips its head to him, hops and swishes its tail. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, box, lathe, plate } from "../engine/shape.js";
import { Vector3 } from "../engine/three.js";
import { ease, ramp } from "../engine/move.js";
const FUR = like(like(C.orange, "#f58a1f"), { r: 0.6 }), DARK = like(like(C.deep, "#c85a0c"), { r: 0.6 }), CREAM = like(C.cream, { r: 0.6 }), PINK = like(C.pink, "#f6827c"), EYE = like(C.glass, "#10131f"), GLINT = like(like(C.white, "#ffffff"), { g: 0.12 }), LINE = like(C.brown, "#4a2410");
// The tail: a soft rope along a curve from a through b to c.
const tail = (a, b, c, r) => bend(lathe([[0, 0], ...Array.from({ length: 11 }, (_, i) => [1, i / 10]), [0, 1]], 10), ([x, y, z]) => {
  const at = new Vector3(...a.map((v, i) => (1 - y) ** 2 * v + 2 * y * (1 - y) * b[i] + y * y * c[i])), way = new Vector3(...a.map((v, i) => (1 - y) * (b[i] - v) + y * (c[i] - b[i]))).normalize();
  const n = new Vector3(0, 0, 1).addScaledVector(way, -way.z).normalize(), m = n.clone().cross(way);
  return at.addScaledVector(n, x * r).addScaledVector(m, z * r).toArray();
});
const NECK = [0, 0.55, 0.02], X = -0.07;
export default {
  parts() {
    const body = new Part(), head = new Part(), swish = new Part();
    body.add(ball(1, 18), FUR, [X, 0.32, -0.02], [-8, 0, 0], [0.25, 0.31, 0.23]);
    body.add(ball(1, 14), CREAM, [X, 0.33, 0.12], [-8, 0, 0], [0.155, 0.22, 0.12]);
    for (const s of [-1, 1]) {
      body.add(ball(1, 12), FUR, [X + s * 0.19, 0.15, -0.02], [0, 0, 0], [0.13, 0.15, 0.2]);
      body.add(ball(1, 10), FUR, [X + s * 0.085, 0.19, 0.19], [0, 0, 0], [0.062, 0.18, 0.062]);
      body.add(ball(1, 10), CREAM, [X + s * 0.09, 0.05, 0.23], [0, 0, 0], [0.085, 0.05, 0.1]);
    }
    head.add(ball(1, 20), FUR, [X, 0.74, 0.04], [0, 0, 0], [0.3, 0.25, 0.24]);
    for (const s of [-1, 1]) {
      const ear = [[-0.13, 0, 0.03], [0.13, 0, 0.03], [s * 0.05, 0.25, 0.035]], inner = [[-0.07, 0.03, 0.02], [0.07, 0.03, 0.02], [s * 0.033, 0.17, 0.02]];
      head.add(plate(ear, 0.08, 0.03, { rim: 1 }), FUR, [X + s * 0.17, 0.88, 0.03], [0, 0, -s * 14]);
      head.add(plate(inner, 0.02, 0.008, { rim: 1, back: false }), PINK, [X + s * 0.17, 0.88, 0.078], [0, 0, -s * 14]);
      head.add(ball(1, 12), EYE, [X + s * 0.11, 0.77, 0.26], [0, 0, 0], [0.05, 0.065, 0.035], true);
      head.add(ball(0.017, 8), GLINT, [X + s * 0.11 + 0.018, 0.8, 0.292], [0, 0, 0], 1, true);
      head.add(ball(1, 10), CREAM, [X + s * 0.06, 0.66, 0.245], [0, 0, 0], [0.08, 0.06, 0.06]);
      for (const [y, a] of [[0.685, 8], [0.645, -8]]) head.add(box(0.2, 0.011, 0.011, 0, 0), LINE, [X + s * 0.23, y, 0.25], [0, s * 14, s * a], 1, true);
    }
    head.add(ball(1, 10), PINK, [X, 0.695, 0.305], [0, 0, 0], [0.038, 0.028, 0.022], true);
    for (const [x, y, a] of [[-0.085, 0.925, 14], [0, 0.945, 0], [0.085, 0.925, -14]]) head.add(box(0.033, 0.1, 0.03, 0, 0), DARK, [X + x, y, 0.19], [-36, 0, a], 1, true);
    swish.add(tail([X + 0.08, 0.1, -0.17], [X + 0.6, -0.02, -0.12], [X + 0.46, 0.62, -0.06], 0.07), FUR, [0, 0, 0], [0, 0, 0], 1, true);
    swish.add(ball(0.07, 12), CREAM, [X + 0.46, 0.62, -0.06]);
    return { body, head, swish };
  },
  from: { head: NECK, swish: [X + 0.08, 0.1, -0.17] },
  act(p, t) {
    const hop = Math.sin(Math.PI * ramp(t, 0.5, 0.74)) * 0.14, duck = Math.sin(Math.PI * ramp(t, 0.36, 0.52)) * 0.08 + Math.sin(Math.PI * ramp(t, 0.74, 0.9)) * 0.06;
    const tip = ease.back(ramp(t, 0.04, 0.3)) - ease.inOut(ramp(t, 0.78, 1));
    p.body.position.y = hop; p.body.scale.y = 1 - duck;
    p.head.position.y = NECK[1] * (1 - duck) + hop;
    p.head.rotation.z = 0.28 * tip;
    p.swish.position.y = 0.1 + hop;
    p.swish.rotation.z = 0.42 * Math.sin(t * Math.PI * 6) * Math.sin(Math.PI * t);
  },
  long: 2, sound: "cat", view: [18, 12],
};
