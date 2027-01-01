/* A big golden key standing up: it turns, as in a lock. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const GOLD = like(C.brass, "#ffbe1e"), DEEP = like(C.brass, "#e2930c"), TEAL = C.teal, RED = C.red, SPARK = like(C.lamp, "#fff4b0");
const MID = [0, 0.66, 0], FAR = 10; // The sparkles wait inside the stem, ten times small.
export default {
  parts() {
    const stand = new Part(), key = new Part(), shine = new Part();
    // The stand: a foot and a post with a cradle that the key rests in.
    stand.add(can(0.26, 0.11, 0.035, 26), TEAL, [0.1, 0.055, 0]).add(can(0.065, 0.45, 0.012, 14), TEAL, [0.2, 0.33, 0]).add(ring(0.1, 0.07, 0.075, 0.012, 16), TEAL, [0.2, 0.66, 0], [0, 0, 90]);
    // The round bow with its hole, the long stem and the two teeth.
    key.add(ring(0.27, 0.13, 0.13, 0.045, 28), GOLD, [-0.2, 0.66, 0], [90, 0, 0]);
    key.add(can(0.065, 0.6, 0.02, 14), GOLD, [0.23, 0.66, 0], [0, 0, 90]).add(ball(0.072, 10), GOLD, [0.53, 0.66, 0]);
    key.add(can(0.095, 0.06, 0.018, 16), DEEP, [0.1, 0.66, 0], [0, 0, 90]);
    key.add(box(0.1, 0.22, 0.09, 0.022, 1), GOLD, [0.47, 0.52, 0]).add(box(0.085, 0.14, 0.09, 0.022, 1), GOLD, [0.33, 0.56, 0]);
    key.add(ball(0.045, 10), RED, [-0.2, 0.86, 0.05], [0, 0, 0], [1, 1, 0.8]);
    for (const [x, y] of [[-0.45, 0.98], [0.25, 0.96], [0.55, 0.36]]) for (const [w, h] of [[0.13, 0.026], [0.026, 0.13]]) shine.add(box(w / FAR, h / FAR, 0.002, 0, 0), SPARK, [x / FAR, 0.66 + (y - 0.66) / FAR, 0.008], [0, 0, 0], 1, true);
    return { stand, key, shine };
  },
  from: { shine: MID },
  act(p, t) {
    const up = ease.inOut(ramp(t, 0, 0.18)) - ease.inOut(ramp(t, 0.82, 1)), turn = ease.back(ramp(t, 0.22, 0.46)) - ease.back(ramp(t, 0.56, 0.8));
    // It turns about its own long middle line, so that its teeth go up and over.
    p.key.position.set(0, 0.66 - 0.66 * Math.cos(Math.PI * turn) + 0.1 * up, -0.66 * Math.sin(Math.PI * turn));
    p.key.rotation.x = Math.PI * turn;
    p.shine.scale.setScalar(1 + (FAR - 1) * Math.sin(Math.PI * ramp(t, 0.4, 0.8)));
  },
  long: 2.0, sound: "click", view: [8, 14],
};
