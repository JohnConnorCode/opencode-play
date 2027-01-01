/* A jacket front with a great zip: the big pull runs down, the jacket opens, and it zips up again. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, plate, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const CLOTH = like(C.orange, { r: 0.55 }), DEEP = like(C.deep, { r: 0.6 }), SHIRT = like(C.cream, { r: 0.7 }), TAPE = like(C.navy, { r: 0.6 }), METAL = like(C.steel, "#d8dee8"), GOLD = like(C.brass, "#ffc02a");
const LOW = 0.1, TOP = 0.98, TEETH = 14;
// One half of the jacket, drawn closed: hem, side with its arm, shoulder, collar.
const front = [[0, 0, 0.006], [0.35, 0, 0.05], [0.35, 0.52, 0.03], [0.5, 0.35, 0.05], [0.58, 0.44, 0.05], [0.39, 0.88, 0.1], [0.19, 0.98, 0.05], [0, 0.98, 0.01]];
export default {
  parts() {
    const coat = new Part(), flap = new Part(), pull = new Part();
    // What shows when it is open: the lining and a striped shirt.
    coat.add(plate(front.map(([x, y, r]) => [x * 0.96, y, r]).concat(front.slice(1, -1).map(([x, y, r]) => [-x * 0.96, y, r]).reverse()), 0.05, 0.012, { rim: 1, steps: 2 }), DEEP, [0, 0, -0.06]);
    coat.add(plate([[-0.2, 0.06, 0.02], [0.2, 0.06, 0.02], [0.2, 0.93, 0.02], [-0.2, 0.93, 0.02]], 0.02, 0.006, { rim: 1, steps: 1 }), SHIRT, [0, 0, -0.025]);
    for (let i = 0; i < 6; i++) coat.add(box(0.38, 0.05, 0.012, 0, 0), TAPE, [0, 0.16 + i * 0.13, -0.012], [0, 0, 0], 1, true);
    // The left half stays; the right one swings open.
    for (const [part, s] of [[coat, -1], [flap, 1]]) {
      const half = s > 0 ? front : front.map(([x, y, r]) => [-x, y, r]).reverse();
      part.add(plate(half, 0.07, 0.025, { rim: 1, steps: 2 }), CLOTH, [0, 0, 0.02]);
      part.add(box(0.06, 0.9, 0.02, 0, 0), TAPE, [s * 0.033, 0.5, 0.062], [0, 0, 0], 1, true);
      // The teeth of the two sides fit into each other.
      for (let i = 0; i < TEETH; i++) part.add(box(0.05, 0.028, 0.03, 0, 0), METAL, [s * 0.015, 0.1 + (i + (s > 0 ? 0.5 : 0)) * 0.06, 0.085], [0, 0, 0], 1, true);
      part.add(box(0.19, 0.04, 0.03, 0, 0), TAPE, [s * 0.21, 0.3, 0.064], [0, 0, s * 18]);
      part.add(plate([[s * 0.04, 0.99, 0.01], [s * 0.25, 1.0, 0.04], [s * 0.19, 0.86, 0.03]].sort(() => s), 0.04, 0.012, { rim: 1, steps: 1 }), DEEP, [0, 0, 0.075]);
    }
    // The slider and its big ring to pull.
    pull.add(box(0.11, 0.1, 0.07, 0.022, 2), GOLD, [0, TOP - 0.1, 0.115]).add(box(0.04, 0.09, 0.025, 0, 0), GOLD, [0, TOP - 0.18, 0.155]);
    pull.add(ring(0.078, 0.042, 0.035, 0.012, 18), GOLD, [0, TOP - 0.29, 0.155], [90, 0, 0]);
    return { coat, flap, pull };
  },
  act(p, t) {
    const down = ease.inOut(ramp(t, 0.04, 0.42)) - ease.inOut(ramp(t, 0.56, 0.94)), a = -0.34 * down;
    p.pull.position.y = -0.55 * down;
    p.pull.rotation.z = 0.2 * Math.sin(t * Math.PI * 10) * Math.sin(Math.PI * t);
    // The half swings away about its own lower inner corner.
    p.flap.rotation.z = a;
    p.flap.position.set(LOW * Math.sin(a) + 0.02 * down, LOW * (1 - Math.cos(a)), 0.02 * down);
  },
  long: 2.2, sound: "zip", view: [0, 12],
};
