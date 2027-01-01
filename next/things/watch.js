/* A big wrist watch on its strap: the hands run round and the bell-button clicks. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, plate, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const CASE = like(C.brass, "#ffbe1e"), FACE = C.white, STRAP = C.red, STITCH = like(C.cream, "#ffe2b8"), NAVY = C.navy, TEAL = C.teal, HOLE = like(like(C.dark, "#7a140c"), { r: 0.7 });
const MID = [0, 0.6, 0.09], R = 0.31;
const hand = (len, wide, z, turn) => new Part().join(new Part().add(plate([[-wide, -0.035, 0.008], [wide, -0.035, 0.008], [wide * 0.75, len, 0.008], [0, len + 0.04, 0.004], [-wide * 0.75, len, 0.008]], 0.014, 0.004, { rim: 1, steps: 1 }), NAVY, [0, 0, 0], [0, 0, 0], 1, true), [MID[0], MID[1], z], [0, 0, turn]);
export default {
  parts() {
    const watch = new Part(), long = hand(0.2, 0.019, 0.172, -60), short = hand(0.13, 0.027, 0.156, 58);
    // The strap: up to its buckle, down to the floor, where it lies curled like round a wrist.
    for (const [y, h] of [[1.0, 0.24], [0.21, 0.26]]) {
      watch.add(box(0.29, h, 0.08, 0.03, 2), STRAP, [0, y, 0]);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) watch.add(box(0.018, 0.045, 0.01, 0, 0), STITCH, [s * 0.11, y - h / 2 + 0.05 + i * (h - 0.1) / 2, 0.044], [0, 0, 0], 1, true);
    }
    for (let i = 0; i < 3; i++) watch.add(can(0.02, 0.012, 0.003, 10), HOLE, [0, 1.09 - i * 0.07, 0.042], [90, 0, 0], 1, true);
    watch.add(box(0.33, 0.1, 0.36, 0.035, 2), STRAP, [0, 0.05, -0.1]);
    watch.add(box(0.37, 0.035, 0.11, 0.012, 1), CASE, [0, 1.12, 0]);
    // The case, the face with its twelve marks, and the winding knob.
    watch.add(can(R + 0.06, 0.15, 0.04, 30), CASE, [MID[0], MID[1], 0.05], [90, 0, 0]);
    watch.add(ring(R + 0.045, R - 0.015, 0.05, 0.016, 30), CASE, [MID[0], MID[1], 0.14], [90, 0, 0]);
    watch.add(can(R, 0.03, 0.004, 30), FACE, [MID[0], MID[1], 0.125], [90, 0, 0]);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, big = i % 3 === 0, r = R - 0.065; watch.add(box(big ? 0.028 : 0.016, big ? 0.07 : 0.035, 0.008, 0, 0), big ? STRAP : TEAL, [MID[0] + Math.sin(a) * r, MID[1] + Math.cos(a) * r, 0.143], [0, 0, (-a * 180) / Math.PI], 1, true); }
    watch.add(can(0.055, 0.09, 0.016, 14), CASE, [R + 0.09, MID[1], 0.05], [0, 0, 90]);
    long.add(can(0.035, 0.03, 0.008, 14), STRAP, [MID[0], MID[1], 0.18], [90, 0, 0], 1, true);
    return { watch, long, short };
  },
  from: { long: MID, short: MID },
  act(p, t) {
    const tick = Math.sin(Math.PI * ramp(t, 0.86, 1)), go = ease.inOut(ramp(t, 0.04, 0.86));
    // At rest both hands stand as on a clock at ten past ten.
    p.long.rotation.z = -go * Math.PI * 6;
    p.short.rotation.z = -go * Math.PI * 2;
    p.watch.rotation.z = 0.045 * Math.sin(t * Math.PI * 16) * tick;
  },
  long: 2.2, sound: "tick", view: [0, 12],
};
