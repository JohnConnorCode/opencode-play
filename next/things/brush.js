/* A hand brush with a long handle and thick bristles: it sweeps to and fro and the crumbs fly. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const BACK = C.red, DEEP = C.dark, HAIR = like(like(C.yellow, "#ffd873"), { r: 0.65 }), DARK = like(like(C.yellow, "#d9931a"), { r: 0.65 }), CREAM = C.cream, CRUMB = like(C.brown, "#8a5424");
const TURN = 18;
export default {
  parts() {
    const brush = new Part(), crumbs = new Part(), b = new Part();
    // Long bristles in tufts, splayed toward the ends; they are what it stands on.
    for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) {
      const x = -0.44 + i * 0.087, z = -0.085 + j * 0.085;
      b.add(box(0.052, 0.33, 0.052, 0, 0), (i + j) % 2 ? DARK : HAIR, [x + (i - 3) * 0.014, 0.165, z * 1.25], [(1 - j) * 6, 0, (i - 3) * 5], 1, true);
    }
    b.add(box(0.66, 0.11, 0.3, 0.052, 3), BACK, [-0.18, 0.37, 0]);
    b.add(box(0.56, 0.02, 0.31, 0.008, 1), CREAM, [-0.18, 0.34, 0]);
    // The handle, up and out, with a hole to hang it by.
    b.add(box(0.44, 0.075, 0.13, 0.035, 2), BACK, [0.33, 0.435, 0], [0, 0, 16]);
    b.add(ring(0.085, 0.038, 0.07, 0.022, 18), BACK, [0.58, 0.507, 0], [90, 0, 0]);
    brush.join(b, [0, 0, 0], [0, -TURN, 0], 0.98);
    for (const [x, z, r] of [[-0.5, 0.2, 0.04], [-0.38, 0.29, 0.028], [0.16, 0.27, 0.035], [0.3, 0.2, 0.026], [0.05, 0.3, 0.022]]) crumbs.add(ball(r, 6), CRUMB, [x, r * 0.8, z], [x * 90, z * 200, 0], 1, true);
    return { brush, crumbs };
  },
  act(p, t) {
    const all = Math.sin(Math.PI * t), sweep = Math.sin(ramp(t, 0.06, 0.9) * Math.PI * 6) * Math.min(1, all * 2.5), fly = Math.sin(Math.PI * ramp(t, 0.16, 0.86));
    p.brush.position.set(0.14 * sweep, 0.02 * Math.abs(sweep), 0);
    p.brush.rotation.z = -0.09 * sweep;
    p.crumbs.position.set(-0.1 * fly, 0.2 * fly * Math.abs(Math.sin(t * Math.PI * 9)), 0.05 * fly);
  },
  long: 2.2, sound: "swish", view: [8, 14],
};
