/* A red apple with its leaf: it hops, and a little worm looks out.
   New sound "crunch": one crisp bite into an apple. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, can, lathe, plate } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const RED = C.red, STALK = C.brown, LEAF = like(C.green, "#47b033"), WORM = like(C.green, "#a8d92e"), EYE = like(C.glass, "#10131f"), WHITE = C.white;
const TOP = [0, 0.78, 0], HOLE = [0.14, 0.34, 0.2];
export default {
  parts() {
    const apple = new Part(), leaf = new Part(), worm = new Part();
    apple.add(lathe([[0, 0.045], [0.13, 0, 0.09], [0.37, 0.14, 0.2], [0.47, 0.47, 0.26], [0.39, 0.77, 0.2], [0.2, 0.86, 0.14], [0.06, 0.8, 0.05], [0, 0.79]], 30, 1, 3), RED);
    leaf.add(can(0.028, 0.24, 0.008, 10), STALK, [0.015, 0.9, 0], [0, 0, -12]);
    leaf.add(plate([[0, 0], [0.16, -0.12, 0.13], [0.38, 0.04, 0.012], [0.19, 0.15, 0.13]], 0.03, 0.012, { steps: 4, rim: 1 }), LEAF, [0.04, 0.9, 0.01], [-18, 0, 16]);
    // The worm waits inside; only its head will come out, to the right of the middle.
    const [x, y, z] = HOLE;
    for (let i = 0; i < 3; i++) worm.add(ball(0.06 - i * 0.003, 10), WORM, [x - i * 0.022, y - i * 0.012, z - 0.055 * (2 - i)], [0, 0, 0], 1, true);
    worm.add(ball(0.085, 14), WORM, [x, y + 0.015, z + 0.03]);
    for (const s of [-1, 1]) worm.add(ball(0.028, 8), WHITE, [x + s * 0.033, y + 0.045, z + 0.095]).add(ball(0.015, 6), EYE, [x + s * 0.033, y + 0.045, z + 0.122], [0, 0, 0], 1, true);
    return { apple, leaf, worm };
  },
  from: { leaf: TOP, worm: HOLE },
  act(p, t) {
    const squat = Math.sin(Math.PI * ramp(t, 0, 0.14)) + Math.sin(Math.PI * ramp(t, 0.4, 0.52)), hop = 0.2 * Math.sin(Math.PI * ramp(t, 0.12, 0.42));
    const out = ease.back(ramp(t, 0.46, 0.64)) - ease.inOut(ramp(t, 0.82, 0.96));
    p.apple.position.y = hop;
    p.apple.scale.set(1 + 0.07 * squat, 1 - 0.1 * squat, 1 + 0.07 * squat);
    p.leaf.position.y = TOP[1] * (1 - 0.1 * squat) + hop;
    p.leaf.rotation.z = 0.3 * Math.sin(t * Math.PI * 8) * Math.sin(Math.PI * t);
    p.worm.position.set(HOLE[0] + 0.14 * out, HOLE[1] * (1 - 0.1 * squat) + hop, HOLE[2] + 0.3 * out);
    p.worm.rotation.y = 0.7 * Math.sin(ramp(t, 0.6, 0.84) * Math.PI * 3);
  },
  long: 2.2, sound: "crunch", view: [0, 16],
};
