/* A table lamp: the cord is tugged, and it lights up with rays. */
import { C as PAINT, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const SHADE = PAINT.orange, CREAM = PAINT.cream, TEAL = PAINT.teal, NAVY = PAINT.navy, STEEL = PAINT.steel, LIT = like(like(PAINT.warm, "#ffd94a"), { r: 0.6 }), BULB = like(PAINT.cream, { g: 0.12 });
const C = 0.79;
export default {
  parts() {
    const lamp = new Part(), glow = new Part(), rays = new Part();
    lamp.add(can(0.27, 0.06, 0.025, 24), NAVY, [0, 0.03, 0]);
    lamp.add(lathe([[0, 0.06], [0.13, 0.06, 0.03], [0.21, 0.2, 0.15], [0.14, 0.36, 0.1], [0.055, 0.42, 0.03], [0, 0.42]], 20, 1, 1), TEAL);
    lamp.add(can(0.032, 0.3, 0, 10), STEEL, [0, 0.55, 0]).add(ball(0.085, 12), BULB, [0, 0.58, 0]);
    lamp.add(lathe([[0.42, 0.58], [0.45, 0.58, 0.012], [0.27, 1.0, 0.012], [0.235, 1.0, 0.008], [0.415, 0.595, 0.008], [0.42, 0.58]], 28), SHADE);
    lamp.add(ring(0.458, 0.425, 0.045, 0, 24), CREAM, [0, 0.592, 0]).add(ring(0.28, 0.228, 0.035, 0, 18), CREAM, [0, 0.995, 0]);
    lamp.add(ball(0.05, 10), NAVY, [0, 1.02, 0]).add(can(0.012, 0.05, 0, 8), STEEL, [0, 0.98, 0]);
    lamp.add(box(0.012, 0.24, 0.012, 0, 0), STEEL, [0.25, 0.49, 0.31]).add(ball(0.035, 8), CREAM, [0.25, 0.36, 0.31]);
    // The light waits between the two walls of the shade, a hair inside the outer one.
    glow.add(lathe([[0.436, 0.6], [0.258, 1.0 - 0.012]], 28), LIT, [0, 0, 0], [0, 0, 0], 1, true);
    for (const a of [-12, 28, 68, 112, 152, 192]) rays.add(box(0.07, 0.022, 0.022, 0, 0), LIT, [Math.cos((a * Math.PI) / 180) * 0.155, C + Math.sin((a * Math.PI) / 180) * 0.155, 0], [0, 0, a], 1, true);
    return { lamp, glow, rays };
  },
  from: { glow: [0, C, 0], rays: [0, C, 0] },
  act(p, t) {
    const on = ease.out(ramp(t, 0.18, 0.26)) - ease.inOut(ramp(t, 0.8, 0.94)), pop = ease.back(ramp(t, 0.2, 0.42)) - ease.inOut(ramp(t, 0.78, 0.92));
    const tug = Math.sin(Math.PI * ramp(t, 0.02, 0.2));
    p.lamp.scale.set(1 + 0.03 * tug, 1 - 0.05 * tug, 1 + 0.03 * tug);
    p.glow.position.y = p.rays.position.y = C * (1 - 0.05 * tug);
    p.glow.scale.setScalar(1 + 0.065 * Math.min(1, on * 1.5));
    p.rays.scale.setScalar(1 + 2.4 * pop + 0.18 * pop * Math.sin(t * 34));
    p.rays.rotation.z = 0.2 * Math.sin(t * Math.PI * 4) * pop;
  },
  long: 2.6, sound: "click", view: [14, 10],
};
