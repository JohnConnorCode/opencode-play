/* A rug, half rolled up, with a fringe: something small runs about under it. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const RED = like(like(C.red, "#d8332b"), { r: 0.8 }), CREAM = like(C.cream, { r: 0.8 }), TEAL = like(C.teal, { r: 0.8 }), GOLD = like(C.yellow, { r: 0.8 }), NAVY = like(C.navy, { r: 0.8 });
const ROLL = [-0.36, 0.19, 0], D = 0.82, END = 0.5;
export default {
  parts() {
    const rug = new Part(), roll = new Part(), lump = new Part();
    const flat = (x0, x1, d, y, paint) => rug.add(box(x1 - x0, 0.024, d, 0, 0), paint, [(x0 + x1) / 2, y, 0], [0, 0, 0], 1, true);
    flat(-0.36, END, D, 0.012, RED); flat(-0.3, END - 0.05, D - 0.1, 0.018, CREAM); flat(-0.24, END - 0.1, D - 0.2, 0.024, RED);
    for (const [x, s, paint] of [[0.08, 0.26, NAVY], [0.08, 0.19, GOLD], [0.08, 0.11, TEAL]]) rug.add(box(s, 0.02, s, 0, 0), paint, [x, 0.031 + (0.26 - s) * 0.03, 0], [0, 45, 0], 1, true);
    for (let i = 0; i < 11; i++) {
      const z = -D / 2 + 0.035 + (i / 10) * (D - 0.07);
      rug.add(can(0.016, 0.14, 0, 6), i % 2 ? CREAM : GOLD, [END + 0.065, 0.016, z], [0, 0, 90], 1, true);
    }
    // The roll lies toward him, so that its coil shows.
    const [x, y] = ROLL;
    roll.add(can(0.185, D, 0.02, 24), RED, [x, y, 0], [90, 0, 0]);
    for (const [r, paint] of [[0.165, CREAM], [0.125, TEAL], [0.085, CREAM], [0.048, RED]]) roll.add(can(r, 0.01, 0, 22), paint, [x, y, D / 2 + 0.004 + (0.165 - r) * 0.06], [90, 0, 0], 1, true);
    for (const z of [-0.3, 0.3]) roll.add(ring(0.192, 0.17, 0.07, 0, 24), GOLD, [x, y, z], [90, 0, 0], 1, true);
    lump.add(ball(1, 14), RED, [-0.12, 0.012, 0.02], [0, 0, 0], [0.13, 0.012, 0.13], true);
    return { rug, roll, lump };
  },
  from: { roll: ROLL, lump: [-0.12, 0.012, 0.02] },
  act(p, t) {
    const run = ramp(t, 0.06, 0.9), up = Math.sin(Math.PI * run);
    // The lump runs to the far end, turns about and comes back.
    p.lump.position.set(-0.12 + 0.46 * Math.sin(Math.PI * ease.inOut(run)), 0.012 + 0.07 * Math.min(1, up * 3), 0.02 + 0.2 * Math.sin(run * Math.PI * 4));
    p.lump.scale.set(1, 1 + 8 * Math.min(1, up * 3), 1);
    p.roll.rotation.z = 0.22 * Math.sin(t * Math.PI * 6) * Math.sin(Math.PI * t);
  },
  long: 2.2, sound: "rustle", view: [0, 30],
};
