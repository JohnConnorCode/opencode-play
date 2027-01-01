/* A fat pen on a sheet of paper: it draws a wavy line. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, ring } from "../engine/shape.js";
import { ease, ramp, mix } from "../engine/move.js";
const BLUE = C.blue, CREAM = C.cream, PAPER = like(C.white, { r: 0.7 }), INK = C.navy, STEEL = C.steel, ORANGE = C.orange;
// Pivot around the grip so the barrel stays under the guide as the nib travels.
const grip = (x, lift = 0) => Math.atan2(x, 0.51 - lift);
const LEFT = -0.44, RIGHT = 0.08, wave = (x) => 0.2 + 0.085 * Math.sin((x - LEFT) * 19);
export default {
  parts() {
    const paper = new Part(), line = new Part(), pen = new Part();
    paper.add(box(1.04, 0.035, 0.76, 0.015, 1), PAPER, [0, 0.018, 0]);
    for (let i = 0; i < 28; i++) {
      const x = mix(LEFT, RIGHT, i / 28), next = mix(LEFT, RIGHT, (i + 1) / 28), dz = wave(next) - wave(x);
      line.add(box(Math.hypot(next - x, dz) + 0.035, 0.016, 0.042, 0, 0), INK, [(x + next) / 2, 0.042, (wave(x) + wave(next)) / 2], [0, (-Math.atan2(dz, next - x) * 180) / Math.PI, 0], 1, true);
    }
    // The pen, built upright with its point at the bottom, then leaned.
    const up = new Part();
    up.add(lathe([[0, 0], [0.022, 0.012, 0.01], [0.04, 0.07], [0, 0.07]], 12), STEEL);
    up.add(lathe([[0, 0.065], [0.042, 0.07], [0.095, 0.24, 0.015], [0, 0.24]], 16), CREAM);
    up.add(can(0.105, 0.68, 0.025, 18), BLUE, [0, 0.58, 0]);
    up.add(ring(0.112, 0.095, 0.07, 0.012, 18), STEEL, [0, 0.27, 0]).add(ring(0.112, 0.095, 0.05, 0.012, 18), ORANGE, [0, 0.86, 0]);
    up.add(can(0.108, 0.12, 0.035, 18), ORANGE, [0, 0.98, 0]).add(ball(0.052, 10), STEEL, [0, 1.06, 0]);
    up.add(box(0.045, 0.36, 0.05, 0.018, 1), STEEL, [0, 0.8, 0.13]).add(box(0.045, 0.05, 0.06, 0.012, 1), STEEL, [0, 0.96, 0.11]);
    pen.join(up, [RIGHT, 0.045, wave(RIGHT)], [-14, 0, grip(RIGHT) * 180 / Math.PI]);
    return { paper, line, pen };
  },
  from: { line: [LEFT, 0, 0], pen: [RIGHT, 0.045, wave(RIGHT)] },
  act(p, t) {
    // Up and back to the start, then it writes the line anew.
    const back = ease.inOut(ramp(t, 0.02, 0.22)), write = ease.inOut(ramp(t, 0.28, 0.92));
    const x = t < 0.25 ? mix(RIGHT, LEFT, back) : mix(LEFT, RIGHT, write), lift = Math.sin(Math.PI * ramp(t, 0.02, 0.26)) * 0.2;
    p.line.scale.x = t < 0.25 ? 1 - ramp(t, 0.02, 0.2) * 0.999 : 0.001 + 0.999 * write;
    p.pen.position.set(x, 0.045 + lift + Math.sin(Math.PI * ramp(t, 0.92, 1)) * 0.07, wave(x));
    p.pen.rotation.z = grip(x, lift) - grip(RIGHT) + 0.14 * Math.sin(write * Math.PI * 10) * Math.sin(Math.PI * write);
  },
  long: 2.6, sound: "scribble", view: [12, 30],
};
