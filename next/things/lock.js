/* A great padlock with a key hole: the hoop springs open, turns, and clicks shut. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, plate, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const BODY = like(C.brass, "#ffbe1e"), DEEP = like(C.brass, "#d98d0c"), STEEL = like(C.steel, "#d8dee8"), HOLE = like(C.hole, "#1a1208");
const H = 0.62, LEG = [-0.23, H, 0];
export default {
  parts() {
    const body = new Part(), hoop = new Part();
    body.add(box(0.78, H, 0.3, 0.11, 3), BODY, [0, H / 2, 0]);
    body.add(box(0.64, H - 0.16, 0.02, 0.01, 1), DEEP, [0, H / 2, 0.146]);
    body.add(box(0.58, H - 0.22, 0.02, 0.008, 1), BODY, [0, H / 2, 0.157]);
    // The key hole: a round top and a slot that widens downward.
    body.add(can(0.085, 0.02, 0.004, 20), HOLE, [0, H / 2 + 0.06, 0.17], [90, 0, 0], 1, true);
    body.add(plate([[-0.065, -0.11, 0.012], [0.065, -0.11, 0.012], [0.03, 0.06, 0.004], [-0.03, 0.06, 0.004]], 0.02, 0.004, { rim: 1, steps: 1 }), HOLE, [0, H / 2, 0.17], [0, 0, 0], 1, true);
    for (const [x, y] of [[-0.24, 0.14], [0.24, 0.14], [-0.24, H - 0.14], [0.24, H - 0.14]]) body.add(ball(1, 8), DEEP, [x, y, 0.17], [0, 0, 0], [0.032, 0.032, 0.016], true);
    // The hoop: two legs and a half ring over them.
    hoop.add(ring(0.3, 0.16, 0.13, 0.055, 24, 0.5, -0.25), STEEL, [0, H + 0.2, 0], [-90, 0, 0]);
    for (const s of [-1, 1]) hoop.add(can(0.068, 0.3, 0.01, 14), STEEL, [s * 0.23, H + 0.07, 0]);
    return { body, hoop };
  },
  from: { hoop: LEG },
  act(p, t) {
    const up = ease.back(ramp(t, 0.16, 0.32)) - ease.in(ramp(t, 0.74, 0.86)), turn = ease.inOut(ramp(t, 0.34, 0.5)) - ease.inOut(ramp(t, 0.58, 0.74)), shake = Math.sin(t * Math.PI * 30) * Math.sin(Math.PI * ramp(t, 0, 0.16)), click = Math.sin(Math.PI * ramp(t, 0.86, 1));
    p.body.rotation.z = 0.04 * shake;
    p.body.scale.set(1 + 0.04 * click, 1 - 0.06 * click, 1 + 0.04 * click);
    p.hoop.position.set(LEG[0], H * (1 - 0.06 * click) + 0.17 * up, 0);
    p.hoop.rotation.y = -1.9 * turn;
  },
  long: 2.2, sound: "lock", view: [14, 14],
};
