/* A bed with a teddy asleep in it: he sits up, has a stretch, and lies down again. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, plate, rect, star } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const WOOD = like(C.orange, "#e0812c"), CREAM = like(C.cream, { r: 0.6 }), WHITE = like(C.white, { r: 0.7 }), TEAL = like(C.teal, { r: 0.6 }), YELLOW = C.yellow, BEAR = like(C.brown, "#a86a34"), PALE = like(C.skin, "#e9b878"), EYE = like(C.glass, "#10131f");
const WAIST = [0, 0.43, -0.1], COVER = [0, 0.38, 0.14];
export default {
  parts() {
    const body = new Part(), teddy = new Part(), blanket = new Part();
    body.add(box(0.72, 0.13, 1.02, 0.045, 1), WOOD, [0, 0.23, 0]);
    body.add(box(0.66, 0.13, 0.96, 0, 0), WHITE, [0, 0.345, 0]);
    for (const s of [-1, 1]) {
      for (const [z, h] of [[-0.52, 0.86], [0.52, 0.56]]) body.add(can(0.055, h, 0.025, 8), WOOD, [s * 0.37, h / 2, z]).add(ball(0.072, 8), YELLOW, [s * 0.37, h + 0.035, z]);
    }
    body.add(plate([[-0.34, 0.2, 0.02], [0.34, 0.2, 0.02], [0.34, 0.66, 0.08], [0, 0.8, 0.25], [-0.34, 0.66, 0.08]], 0.075, 0.03, { rim: 1, steps: 2 }), WOOD, [0, 0, -0.52]);
    body.add(plate(rect(0.68, 0.27, 0.05), 0.075, 0.03, { rim: 1, steps: 2 }), WOOD, [0, 0.33, 0.52]);
    body.add(plate(star(0.085, 0.043, 0.012), 0.02, 0.008, { rim: 1, back: false }), CREAM, [0, 0.62, -0.475]);
    body.add(box(0.48, 0.13, 0.25, 0.062, 1), CREAM, [0, 0.46, -0.36]);
    // Teddy, lying on his back with his head on the pillow.
    teddy.add(ball(1, 12), BEAR, [0, 0.45, -0.17], [0, 0, 0], [0.14, 0.085, 0.15]);
    teddy.add(ball(0.145, 14), BEAR, [0, 0.57, -0.34]);
    for (const s of [-1, 1]) {
      teddy.add(ball(0.06, 10), BEAR, [s * 0.12, 0.57, -0.46]).add(ball(0.032, 8), PALE, [s * 0.116, 0.605, -0.452]);
      teddy.add(ball(1, 8), EYE, [s * 0.055, 0.706, -0.345], [0, 0, 0], [0.023, 0.018, 0.028], true);
      teddy.add(ball(1, 10), BEAR, [s * 0.17, 0.47, -0.13], [0, -s * 25, 0], [0.05, 0.05, 0.13]);
    }
    teddy.add(ball(1, 10), PALE, [0, 0.695, -0.265], [0, 0, 0], [0.068, 0.038, 0.055]).add(ball(0.022, 8), EYE, [0, 0.733, -0.28]);
    blanket.add(box(0.73, 0.15, 0.66, 0.07, 1), TEAL, [0, 0.425, 0.17]);
    blanket.add(box(0.75, 0.05, 0.13, 0.024, 1), CREAM, [0, 0.5, -0.11]);
    for (const [x, z] of [[-0.2, 0.08], [0.18, 0.14], [-0.02, 0.36], [0.24, 0.38]]) blanket.add(ball(1, 8), YELLOW, [x, 0.497, z], [0, 0, 0], [0.048, 0.012, 0.048], true);
    return { body, teddy, blanket };
  },
  from: { teddy: WAIST, blanket: COVER },
  act(p, t) {
    const up = ease.back(ramp(t, 0.18, 0.42)) - ease.inOut(ramp(t, 0.72, 0.94)), breath = Math.sin(Math.PI * ramp(t, 0, 0.2)) + Math.sin(Math.PI * ramp(t, 0.84, 1));
    p.teddy.rotation.set(1.25 * up, 0, 0.22 * Math.sin(ramp(t, 0.44, 0.7) * Math.PI * 4));
    p.teddy.position.y = WAIST[1] + 0.05 * up;
    p.blanket.scale.y = 1 + 0.4 * breath - 0.2 * up;
  },
  long: 2.8, sound: "snore", view: [36, 30],
};
