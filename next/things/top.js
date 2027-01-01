/* A spinning top: it spins fast, wobbles round and stands again. */
import { C } from "../engine/colors.js";
import { Part, ball, can, lathe } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const ORANGE = C.orange, TEAL = C.teal, CREAM = C.cream, YELLOW = C.yellow, NAVY = C.navy, STEEL = C.steel;
export default {
  parts() {
    const body = new Part();
    body.add(lathe([[0, 0], [0.035, 0.012, 0.02], [0.05, 0.11], [0, 0.11]], 14), STEEL);
    body.add(lathe([[0, 0.09], [0.06, 0.1], [0.36, 0.3, 0.1], [0.5, 0.45, 0.03], [0, 0.45]], 30), ORANGE);
    body.add(lathe([[0, 0.45], [0.525, 0.45, 0.02], [0.525, 0.55, 0.02], [0, 0.55]], 30), CREAM);
    body.add(lathe([[0, 0.55], [0.5, 0.55, 0.02], [0.4, 0.66, 0.1], [0.09, 0.73, 0.03], [0, 0.73]], 30), TEAL);
    body.add(can(0.055, 0.2, 0.015, 12), NAVY, [0, 0.82, 0]).add(ball(0.09, 14), YELLOW, [0, 0.95, 0]);
    // Spots and stripes show that it turns.
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; body.add(ball(1, 8), i % 2 ? TEAL : ORANGE, [Math.sin(a) * 0.52, 0.5, Math.cos(a) * 0.52], [0, (a * 180) / Math.PI, 0], [0.05, 0.045, 0.018], true); }
    for (let i = 0; i < 3; i++) body.add(ball(1, 8), CREAM, [Math.sin(i * 2.094) * 0.31, 0.675, Math.cos(i * 2.094) * 0.31], [0, i * 120, 0], [0.05, 0.02, 0.14], true);
    return { body };
  },
  act(p, t) {
    const lean = 0.3 * Math.sin(Math.PI * ramp(t, 0.2, 1)) * (0.4 + 0.6 * ramp(t, 0.4, 0.9)), round = Math.PI * 2 * 4 * ease.inOut(t);
    p.body.rotation.set(lean * Math.cos(round), Math.PI * 2 * 11 * ease.inOut(t), lean * Math.sin(round), "ZXY");
    p.body.position.y = 0.16 * Math.sin(Math.PI * ramp(t, 0, 0.14));
  },
  long: 2.8, sound: "whirr", view: [20, 18],
};
