/* A table fan: it spins up and its ribbons fly. */
import { C } from "../engine/colors.js";
import { Part, box, can, lathe, plate, ring, ball } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const TEAL = C.teal, ORANGE = C.orange, CREAM = C.cream, NAVY = C.navy, YELLOW = C.yellow, STEEL = C.steel;
const Y = 0.69;
export default {
  parts() {
    const body = new Part(), blades = new Part(), ribbons = new Part();
    body.add(lathe([[0, 0], [0.3, 0, 0.03], [0.26, 0.09, 0.05], [0.08, 0.13, 0.03], [0, 0.13]], 24), NAVY);
    body.add(can(0.055, 0.5, 0.02, 14), NAVY, [0, 0.36, -0.09]);
    body.add(lathe([[0, 0], [0.1, 0, 0.05], [0.16, 0.14, 0.08], [0.13, 0.2, 0.02], [0, 0.2]], 18), ORANGE, [0, Y, -0.24], [90, 0, 0]);
    body.add(ring(0.425, 0.37, 0.07, 0.025, 32), TEAL, [0, Y, 0.08], [90, 0, 0]);
    for (const a of [45, 135]) body.add(box(0.8, 0.022, 0.022, 0.01, 1), STEEL, [0, Y, -0.04], [0, 0, a]);
    for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; body.add(box(0.026, 0.026, 0.14, 0.01, 1), STEEL, [Math.cos(a) * 0.4, Y + Math.sin(a) * 0.4, 0.02], [0, 0, 0], 1, true); }
    const petal = plate([[-0.045, 0.04], [0.05, 0.04, 0.04], [0.2, 0.2, 0.12], [0.14, 0.34, 0.12], [-0.09, 0.34, 0.12], [-0.11, 0.17, 0.1]], 0.035, 0.014, { steps: 3, rim: 1 });
    for (let i = 0; i < 3; i++) blades.add(petal, YELLOW, [0, Y, 0.05], [0, 0, i * 120]);
    blades.add(can(0.09, 0.09, 0.035, 20), ORANGE, [0, Y, 0.07], [90, 0, 0]).add(ball(0.035, 10), CREAM, [0, Y, 0.12]);
    for (const [x, paint, long] of [[-0.1, ORANGE, 0.31], [0.1, YELLOW, 0.27]])
      ribbons.add(plate([[-0.06, -long], [0, -long + 0.07], [0.06, -long], [0.045, -long / 2, 0.06], [0.055, 0, 0.01], [-0.045, 0, 0.01], [-0.07, -long / 2, 0.06]], 0.016, 0.006, { rim: 1 }), paint, [x, Y - 0.36, 0.13]);
    return { body, blades, ribbons };
  },
  from: { blades: [0, Y, 0.06], ribbons: [0, Y - 0.36, 0.13] },
  act(p, t) {
    const up = ease.inOut(ramp(t, 0.06, 0.3)) - ease.inOut(ramp(t, 0.72, 1));
    p.blades.rotation.z = -Math.PI * 2 * 7 * ease.inOut(t);
    p.ribbons.rotation.set(-up * (1.3 + 0.2 * Math.sin(t * 46)), 0, up * 0.16 * Math.sin(t * 33));
    p.body.rotation.z = up * 0.012 * Math.sin(t * 90);
  },
  long: 2.4, sound: "fan", view: [22, 10],
};
