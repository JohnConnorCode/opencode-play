/* A wooden chair with a red cushion and a heart in its back: it hops and rocks. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, plate } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const WOOD = like(C.orange, "#d98a35"), DEEP = like(C.brown, "#a8611f"), CUSHION = like(C.red, { r: 0.7 }), BUTTON = C.yellow, HEART = C.red;
const SEAT = 0.5, W = 0.3;
export default {
  parts() {
    const chair = new Part(), cushion = new Part();
    // Four legs; the two behind go on up to hold the back.
    for (const x of [-W, W]) {
      chair.add(can(0.045, SEAT, 0.015, 12, 0.052), WOOD, [x, SEAT / 2, 0.26]).add(ball(0.052, 8), DEEP, [x, 0.04, 0.26], [0, 0, 0], [1, 0.7, 1], true);
      chair.add(can(0.045, 1.08, 0.015, 12, 0.052), WOOD, [x, 0.54, -0.27]).add(ball(0.07, 12), DEEP, [x, 1.11, -0.27]);
      chair.add(can(0.022, 0.5, 0, 8), DEEP, [x, 0.17, 0], [90, 0, 0]);
    }
    chair.add(can(0.022, 0.6, 0, 8), DEEP, [0, 0.17, 0], [0, 0, 90]);
    chair.add(box(0.74, 0.09, 0.66, 0.03, 2), WOOD, [0, SEAT, 0]);
    // The back: a curved top rail, a lower rail and a broad middle board with a heart.
    chair.add(plate([[-0.32, -0.08, 0.03], [0.32, -0.08, 0.03], [0.32, 0.05, 0.05], [0, 0.13, 0.3], [-0.32, 0.05, 0.05]], 0.065, 0.022, { rim: 1, steps: 3 }), WOOD, [0, 0.99, -0.27]);
    chair.add(box(0.6, 0.06, 0.05, 0.018, 1), WOOD, [0, 0.69, -0.27]);
    chair.add(box(0.26, 0.26, 0.04, 0.016, 1), WOOD, [0, 0.815, -0.27]);
    chair.add(plate([[0, -0.085, 0.01], [0.095, 0.02, 0.05], [0.05, 0.075, 0.045], [0, 0.035, 0.008], [-0.05, 0.075, 0.045], [-0.095, 0.02, 0.05]], 0.03, 0.01, { rim: 1, steps: 3 }), HEART, [0, 0.82, -0.245]);
    cushion.add(box(0.6, 0.11, 0.52, 0.05, 3), CUSHION, [0, SEAT + 0.085, 0.04]);
    cushion.add(ball(0.035, 10), BUTTON, [0, SEAT + 0.14, 0.04], [0, 0, 0], [1, 0.5, 1], true);
    return { chair, cushion };
  },
  from: { cushion: [0, SEAT + 0.085, 0.04] },
  act(p, t) {
    const hop = 0.13 * Math.sin(Math.PI * ramp(t, 0.08, 0.34)), rock = Math.sin(ramp(t, 0.34, 0.82) * Math.PI * 4) * (1 - ramp(t, 0.34, 0.82));
    const puff = Math.sin(Math.PI * ramp(t, 0.34, 0.62)), squat = Math.sin(Math.PI * ramp(t, 0, 0.1));
    // It rocks on its front or back feet.
    const a = 0.2 * rock, edge = a > 0 ? 0.3 : -0.3;
    p.chair.rotation.x = a;
    p.chair.position.set(0, hop + edge * Math.sin(a), edge * (1 - Math.cos(a)));
    p.chair.scale.set(1, 1 - 0.06 * squat, 1);
    const y = SEAT + 0.085, z = 0.04;
    p.cushion.rotation.x = a;
    p.cushion.position.set(0, y * Math.cos(a) - z * Math.sin(a) + p.chair.position.y + 0.22 * puff - 0.03 * squat, y * Math.sin(a) + z * Math.cos(a) + p.chair.position.z);
  },
  long: 2.2, sound: "creak", view: [24, 16],
};
