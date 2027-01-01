/* A red brick with three holes and a builder's trowel: the brick slams down and the dust flies. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, plate, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const CLAY = like(like(C.deep, "#d9532c"), { r: 0.8 }), BAKE = like(like(C.dark, "#a8381a"), { r: 0.8 }), HOLE = like(C.brown, "#4a1508"), MORTAR = like(like(C.cream, "#e8ddc4"), { r: 0.8 }), STEEL = like(C.steel, "#d8dee8"), WOOD = C.yellow, NAVY = C.navy, DUST = like(C.skin, "#f0d2a8");
const AT = [-0.08, 0, -0.09], W = 0.84, H = 0.34, D = 0.42, ROOT = [0.4, 0.04, 0.23];
export default {
  parts() {
    const brick = new Part(), trowel = new Part(), dust = new Part();
    brick.add(box(W, H, D, 0.035, 2), CLAY, [0, H / 2, 0]);
    for (const x of [-0.25, 0, 0.25]) brick.add(ring(0.095, 0.072, 0.014, 0, 16), BAKE, [x, H + 0.002, 0], [0, 0, 0], 1, true).add(can(0.074, 0.008, 0, 16), HOLE, [x, H + 0.001, 0], [0, 0, 0], 1, true);
    // Specks of the baked clay.
    for (const [x, y] of [[-0.33, 0.1], [-0.18, 0.24], [0.02, 0.13], [0.2, 0.22], [0.32, 0.09], [-0.02, 0.27], [-0.3, 0.26]]) brick.add(ball(1, 6), BAKE, [x, y, D / 2], [0, 0, x * 90], [0.028, 0.016, 0.008], true);
    // A dab of mortar on its top, and the trowel lying in front with its handle up.
    for (const [x, z, r] of [[-0.36, 0.08, 0.07], [-0.3, -0.04, 0.055]]) brick.add(ball(1, 8), MORTAR, [x, H, z], [0, 0, 0], [r, 0.035, r], true);
    trowel.add(plate([[-0.3, 0, 0.008], [-0.04, -0.14, 0.04], [0.04, -0.1, 0.02], [0.04, 0.1, 0.02], [-0.04, 0.14, 0.04]], 0.022, 0.006, { rim: 1, steps: 3 }), STEEL, [0.3, 0.015, 0.25], [-90, 0, 0]);
    trowel.add(box(0.12, 0.022, 0.03, 0, 0), NAVY, [0.37, 0.05, 0.25], [0, 0, 32]).add(can(0.042, 0.2, 0.016, 10), WOOD, [0.5, 0.1, 0.25], [0, 0, -76]);
    for (const [x, z, r] of [[-0.34, 0.14, 0.08], [0.3, 0.16, 0.07], [-0.36, -0.14, 0.07], [0.34, -0.14, 0.08], [0, 0.18, 0.06]]) dust.add(ball(r, 8), DUST, [x * 0.8, r, z * 0.8], [0, 0, 0], 1, true);
    const on = (part) => new Part().join(part, AT);
    return { brick: on(brick), trowel, dust: new Part().join(dust, AT, [0, 0, 0], 0.5) };
  },
  from: { brick: AT, trowel: ROOT, dust: AT },
  act(p, t) {
    const up = ease.out(ramp(t, 0.04, 0.34)) - ease.in(ramp(t, 0.4, 0.54)), slam = Math.sin(Math.PI * ramp(t, 0.54, 0.68)), puff = Math.sin(Math.PI * ramp(t, 0.52, 0.94)), tap = Math.sin(Math.PI * ramp(t, 0.7, 0.82)) + Math.sin(Math.PI * ramp(t, 0.82, 0.94));
    p.brick.position.set(AT[0], 0.45 * up, AT[2]);
    p.brick.rotation.z = 0.3 * Math.sin(Math.PI * ramp(t, 0.1, 0.52)) * up;
    p.brick.scale.set(1 + 0.08 * slam, 1 - 0.14 * slam, 1 + 0.08 * slam);
    p.dust.scale.set(1 + 1.7 * puff, 1 + 1.6 * puff, 1 + 1.6 * puff);
    p.trowel.position.y = ROOT[1] + 0.14 * tap;
    p.trowel.rotation.z = 0.25 * tap;
  },
  long: 2.2, sound: "thud", view: [16, 26],
};
