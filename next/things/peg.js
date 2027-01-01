/* A clothes peg: pinched at the legs, its jaws gape, then snap. */
import { C, like } from "../engine/colors.js";
import { Part, box, can, plate, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const WOOD = like(C.skin, "#eab467"), PALE = like(C.skin, "#f4c67e"), STEEL = like(C.steel, "#aeb8c6");
const Y = 0.62;
// One wooden half, the left one; the right one is its mirror picture.
const half = [[-0.3, 0, 0.05], [-0.14, 0, 0.04], [-0.022, 0.52, 0.03], [-0.085, 0.6, 0.04], [-0.022, 0.68, 0.03], [-0.008, 1.08, 0.015], [-0.11, 1.08, 0.06], [-0.19, 0.66, 0.12]];
export default {
  parts() {
    const spring = new Part(), left = new Part(), right = new Part();
    left.add(plate(half, 0.19, 0.035), WOOD);
    right.add(plate(half.map(([x, y, r]) => [-x, y, r]).reverse(), 0.19, 0.035), PALE);
    for (let i = 0; i < 3; i++) { left.add(box(0.07, 0.016, 0.2, 0.006, 1), PALE, [-0.038, 0.9 + i * 0.055, 0], [0, 0, 0], 1, true); right.add(box(0.07, 0.016, 0.2, 0.006, 1), WOOD, [0.038, 0.9 + i * 0.055, 0], [0, 0, 0], 1, true); }
    for (const z of [-0.12, 0.12]) spring.add(ring(0.12, 0.075, 0.045, 0.018, 24), STEEL, [0, Y, z], [90, 0, 0]);
    spring.add(can(0.045, 0.3, 0.012, 12), STEEL, [0, Y, 0], [90, 0, 0]);
    for (const s of [-1, 1]) spring.add(box(0.035, 0.32, 0.035, 0.012, 1), STEEL, [s * 0.14, 0.72, 0.11], [0, 0, s * 16]);
    return { spring, left, right };
  },
  from: { spring: [0, Y, 0], left: [0, Y, 0], right: [0, Y, 0] },
  act(p, t) {
    const pinch = (a, b) => ease.inOut(ramp(t, a, a + 0.18)) - ease.in(ramp(t, b, b + 0.07));
    const open = pinch(0.06, 0.34) + pinch(0.5, 0.78), jump = 0.07 * open + 0.06 * (Math.sin(Math.PI * ramp(t, 0.4, 0.52)) + Math.sin(Math.PI * ramp(t, 0.84, 0.96)));
    for (const m of [p.spring, p.left, p.right]) m.position.y = Y + jump;
    p.left.rotation.z = 0.2 * open;
    p.right.rotation.z = -0.2 * open;
  },
  long: 1.8, sound: "snap", view: [24, 12],
};
