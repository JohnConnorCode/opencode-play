/* A flag on a pole: it runs out in the wind and ripples. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, brick, can, plate, star } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const RED = C.orange, CREAM = C.cream, WOOD = like(C.skin, "#d98a3a"), GOLD = like(C.brass, "#ffc02a"), NAVY = C.navy;
const X = -0.27, Y = 0.83, HALF = 0.36, HIGH = 0.46;
// Cloth from x0 to x1 (counted from the pole), lying in soft waves: short strips, so that each one follows the curve.
const wave = (x) => 0.085 * Math.sin((x / (HALF * 2)) * Math.PI * 2);
const cloth = (part, x0, x1) => {
  for (let i = 0, w = (x1 - x0) / 5; i < 5; i++) part.add(bend(brick(w + 0.004, HIGH, 0.022), ([x, y, z]) => { const at = x0 + (i + 0.5) * w + x; return [X + at, Y + y, z + wave(at)]; }), RED, [0, 0, 0], [0, 0, 0], 1, true);
};
export default {
  parts() {
    const pole = new Part(), near = new Part(), far = new Part();
    pole.add(can(0.19, 0.08, 0.03, 22), NAVY, [X, 0.04, 0]).add(can(0.1, 0.06, 0.02, 16), NAVY, [X, 0.1, 0]);
    pole.add(can(0.032, 1.04, 0.01, 12), WOOD, [X, 0.6, 0]).add(ball(0.065, 12), GOLD, [X, 1.12, 0]);
    cloth(near, 0, HALF);
    cloth(far, HALF - 0.008, HALF * 2);
    near.add(plate(star(0.14, 0.07, 0.02), 0.062, 0.008, { rim: 1 }), CREAM, [X + 0.21, Y, wave(0.21)], [0, 13, 0], 1, true);
    return { pole, near, far };
  },
  from: { near: [X, Y, 0], far: [X + HALF, Y, 0] },
  act(p, t) {
    const wind = ease.inOut(ramp(t, 0, 0.18)) - ease.inOut(ramp(t, 0.82, 1)), a = 0.5 * wind * Math.sin(t * Math.PI * 9), b = 0.75 * wind * Math.sin(t * Math.PI * 9 - 1.4);
    p.near.rotation.y = a;
    // The far half hangs on the end of the near one and follows a moment later.
    p.far.position.set(X + HALF * Math.cos(a) + wave(HALF) * Math.sin(a), Y, -HALF * Math.sin(a) + wave(HALF) * Math.cos(a));
    p.far.rotation.y = a + b;
    p.pole.rotation.z = 0.02 * wind * Math.sin(t * Math.PI * 18);
  },
  long: 2.6, sound: "flap", view: [24, 10],
};
