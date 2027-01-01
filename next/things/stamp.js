/* A rubber stamp and the paper it has printed a red star on: up, down with a bang, and another star. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, plate, ring, star } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const WOOD = like(C.orange, "#d98a35"), DEEP = like(C.brown, "#a8611f"), RUBBER = like(C.red, { r: 0.6 }), DARK = like(like(C.dark, "#8f1a12"), { r: 0.7 }), PAPER = like(C.white, { r: 0.6 }), INK = like(C.red, "#e0182f"), LINE = like(like(C.sky, "#35b8cf"), { r: 0.6 }), GOLD = like(C.brass, "#ffc02a");
const HOLD = [-0.16, 0.035, -0.04], NEXT = [0.3, 0.04, 0.15];
const mark = (r, at, paint) => [plate(star(r, r * 0.45, 0.012), 0.008, 0.002, { rim: 1, steps: 1 }), paint, at, [-90, 0, 0], 1, true];
export default {
  parts() {
    const paper = new Part(), stamp = new Part(), print = new Part();
    paper.add(box(1.1, 0.03, 0.78, 0, 0), PAPER, [0, 0.015, 0.02]);
    for (const z of [-0.28, -0.2]) paper.add(box(0.3, 0.004, 0.02, 0, 0), LINE, [0.3, 0.033, z], [0, 0, 0], 1, true);
    paper.add(...mark(0.17, NEXT.map((v, i) => (i === 1 ? 0.036 : v)), INK)).add(ring(0.215, 0.19, 0.008, 0, 28), INK, [NEXT[0], 0.033, NEXT[2]], [0, 0, 0], 1, true);
    // The stamp: rubber under a wooden block, a waist and a great knob for his fist.
    stamp.add(can(0.22, 0.07, 0.012, 24), RUBBER, [0, 0.035, 0]).add(can(0.235, 0.11, 0.025, 24), WOOD, [0, 0.125, 0]).add(ring(0.24, 0.2, 0.03, 0, 24), GOLD, [0, 0.155, 0]);
    stamp.add(lathe([[0, 0.17], [0.15, 0.18, 0.04], [0.07, 0.28, 0.05], [0.065, 0.4, 0.04], [0.12, 0.46], [0, 0.47]], 18), DEEP);
    stamp.add(ball(1, 16), WOOD, [0, 0.55, 0], [0, 0, 0], [0.17, 0.14, 0.17]);
    stamp.add(...mark(0.1, [0, 0.19, 0.17], RUBBER));
    // The new print hides inside the paper until the stamp has been.
    print.add(plate(star(0.02, 0.009, 0.001), 0.002, 0, { rim: 1, steps: 1 }), INK, [0, 0, 0], [-90, 0, 0], 1, true);
    return { paper, stamp: new Part().join(stamp, HOLD), print: new Part().join(print, [-0.16, 0.015, -0.04]) };
  },
  from: { stamp: HOLD, print: [-0.16, 0.015, -0.04] },
  act(p, t) {
    const up = ease.out(ramp(t, 0.04, 0.3)) - ease.in(ramp(t, 0.34, 0.46)), again = ease.out(ramp(t, 0.56, 0.72)) - ease.inOut(ramp(t, 0.8, 1)), slam = Math.sin(Math.PI * ramp(t, 0.46, 0.6)), shown = ramp(t, 0.46, 0.52) - ramp(t, 0.84, 0.98);
    p.stamp.position.set(HOLD[0], HOLD[1] + 0.45 * up + 0.4 * again, HOLD[2]);
    p.stamp.rotation.z = 0.2 * up - 0.25 * again;
    p.stamp.scale.set(1 + 0.08 * slam, 1 - 0.12 * slam, 1 + 0.08 * slam);
    p.print.position.y = 0.015 + 0.022 * shown;
    p.print.scale.set(1 + 9 * shown, 1, 1 + 9 * shown);
  },
  long: 2.2, sound: "stomp", view: [0, 28],
};
