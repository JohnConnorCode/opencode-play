/* A fox with tall ears, a sharp nose and a great white-tipped brush: it crouches and pounces. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, can, lathe, plate } from "../engine/shape.js";
import { Vector3 } from "../engine/three.js";
import { ramp } from "../engine/move.js";
const FUR = like(C.orange, { r: 0.55 }), CREAM = like(C.cream, { r: 0.6 }), DARK = like(C.ink, "#3a2016"), EYE = like(C.glass, "#10131f"), GLINT = like(like(C.white, "#ffffff"), { g: 0.12 });
const NECK = [-0.18, 0.55, 0.03], ROOT = [-0.08, 0.15, -0.18];
// A piece of the brush, from u0 to u1 along its curve: thin at the root, fat in the middle, pointed at the end.
const brush = (u0, u1) => bend(lathe([[0, 0], ...Array.from({ length: 9 }, (_, i) => [1, i / 8]), [0, 1]], 12), ([x, y, z]) => {
  const u = u0 + (u1 - u0) * y, a = ROOT, b = [0.58, -0.01, -0.3], c = [0.3, 0.76, -0.1];
  const at = new Vector3(...a.map((v, i) => (1 - u) ** 2 * v + 2 * u * (1 - u) * b[i] + u * u * c[i])), way = new Vector3(...a.map((v, i) => (1 - u) * (b[i] - v) + u * (c[i] - b[i]))).normalize();
  const n = new Vector3(0, 0, 1).addScaledVector(way, -way.z).normalize(), m = n.clone().cross(way), r = 0.01 + 0.135 * Math.sin(Math.PI * Math.min(0.99, 0.08 + 0.91 * u)) ** 0.8;
  return at.addScaledVector(n, x * r).addScaledVector(m, z * r).toArray();
});
export default {
  parts() {
    const body = new Part(), head = new Part(), tail = new Part();
    const X = NECK[0];
    body.add(ball(1, 13), FUR, [X, 0.33, -0.03], [-16, 0, 0], [0.19, 0.29, 0.19]);
    body.add(ball(1, 11), CREAM, [X, 0.36, 0.09], [-14, 0, 0], [0.12, 0.21, 0.1]);
    for (const s of [-1, 1]) {
      body.add(ball(1, 10), FUR, [X + s * 0.15, 0.14, -0.04], [0, 0, 0], [0.1, 0.14, 0.17]);
      body.add(can(0.046, 0.3, 0.02, 10), DARK, [X + s * 0.075, 0.17, 0.15]);
      body.add(ball(1, 8), DARK, [X + s * 0.078, 0.04, 0.19], [0, 0, 0], [0.062, 0.04, 0.085]);
    }
    head.add(ball(1, 14), FUR, [X, 0.71, 0.04], [0, 0, 0], [0.22, 0.18, 0.18]);
    head.add(lathe([[0, 0], [0.125, 0, 0.04], [0.035, 0.24, 0.02], [0, 0.25]], 14), FUR, [X, 0.69, 0.14], [96, 0, 0]);
    head.add(lathe([[0, 0], [0.1, 0, 0.03], [0.028, 0.23, 0.02], [0, 0.24]], 12), CREAM, [X, 0.65, 0.14], [96, 0, 0]);
    head.add(ball(0.045, 9), EYE, [X, 0.67, 0.4]);
    for (const s of [-1, 1]) {
      // Cheek ruffs that stick out sideways, and very tall ears with dark tips.
      head.add(plate([[-0.1, -0.07, 0.03], [0.1, -0.07, 0.04], [0.09, 0.08, 0.04]].map(([x, y, r]) => [s * x, y, r])[s > 0 ? "slice" : "reverse"](), 0.09, 0.03, { rim: 1 }), CREAM, [X + s * 0.19, 0.66, 0.07], [0, 0, -s * 4]);
      head.add(plate([[-0.11, 0, 0.03], [0.11, 0, 0.03], [s * 0.04, 0.33, 0.025]], 0.075, 0.026, { rim: 1 }), FUR, [X + s * 0.14, 0.81, 0.02], [0, 0, -s * 15]);
      head.add(plate([[-0.05, 0, 0.012], [0.05, 0, 0.012], [s * 0.017, 0.14, 0.012]], 0.085, 0.02, { rim: 1 }), DARK, [X + s * 0.202, 1.01, 0.02], [0, 0, -s * 15]);
      head.add(plate([[-0.055, 0.02, 0.02], [0.055, 0.02, 0.02], [s * 0.022, 0.19, 0.02]], 0.02, 0.006, { rim: 1, back: false }), CREAM, [X + s * 0.14, 0.82, 0.062], [0, 0, -s * 15]);
      head.add(ball(1, 10), EYE, [X + s * 0.092, 0.75, 0.205], [0, 0, s * 24], [0.034, 0.042, 0.022], true).add(ball(0.011, 6), GLINT, [X + s * 0.092 + 0.012, 0.767, 0.228], [0, 0, 0], 1, true);
    }
    tail.add(brush(0, 0.72), FUR, [0, 0, 0], [0, 0, 0], 1, true).add(brush(0.72, 1), CREAM, [0, 0, 0], [0, 0, 0], 1, true);
    return { body, head, tail };
  },
  from: { head: NECK, tail: ROOT },
  act(p, t) {
    const crouch = Math.sin(Math.PI * ramp(t, 0, 0.3)), leap = Math.sin(Math.PI * ramp(t, 0.28, 0.66)), land = Math.sin(Math.PI * ramp(t, 0.66, 0.82));
    const y = 0.36 * leap, z = 0.2 * Math.sin(Math.PI * ramp(t, 0.28, 0.95)), low = 0.16 * crouch + 0.1 * land;
    p.body.position.set(0, y, z); p.body.scale.y = 1 - low; p.body.rotation.x = 0.16 * leap;
    p.head.position.set(NECK[0], NECK[1] * (1 - low) * Math.cos(0.16 * leap) + y, NECK[2] + z + NECK[1] * Math.sin(0.16 * leap));
    p.head.rotation.x = 0.3 * leap - 0.1 * crouch;
    p.tail.position.set(ROOT[0], ROOT[1] + y, ROOT[2] + z);
    p.tail.rotation.z = 0.34 * Math.sin(ramp(t, 0.05, 1) * Math.PI * 6) * Math.sin(Math.PI * t);
  },
  long: 2, sound: "yip", view: [22, 12],
};
