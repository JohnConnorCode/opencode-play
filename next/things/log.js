/* A log, rings on its cut ends and a leaf on a twig: it rolls forward and back. */
import { C, like } from "../engine/colors.js";
import { Part, box, can, plate, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const BARK = C.brown, DARK = like(C.brown, "#643818"), WOOD = like(C.skin, "#f0c381"), RING = like(C.brown, "#b97c40"), GREEN = C.green;
const R = 0.25, SIDE = [0, 0, 90];
export default {
  parts() {
    const trunk = new Part(), grass = new Part();
    trunk.add(can(R, 1.04, 0.06, 28), BARK, [0, R, 0], SIDE);
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2, long = 0.3 + ((i * 7) % 5) * 0.1;
      trunk.add(box(long, 0.028, 0.04, 0, 0), DARK, [((i * 3) % 5) * 0.08 - 0.16, R + Math.cos(a) * (R - 0.015), Math.sin(a) * (R - 0.015)], [(a * 180) / Math.PI, 0, 0], 1, true);
    }
    for (const s of [-1, 1]) {
      trunk.add(can(R - 0.04, 0.02, 0.008, 24), WOOD, [s * 0.52, R, 0], SIDE);
      for (const r of [0.15, 0.085]) trunk.add(ring(r, r - 0.022, 0.014, 0, 16), RING, [s * 0.533, R, 0], SIDE, 1, true);
      trunk.add(can(0.025, 0.014, 0, 10), RING, [s * 0.533, R, 0], SIDE);
    }
    trunk.add(can(0.075, 0.2, 0.02, 14), BARK, [-0.2, 2 * R + 0.06, 0], [0, 0, 22]).add(can(0.055, 0.02, 0.006, 14), WOOD, [-0.24, 2 * R + 0.16, 0], [0, 0, 22]);
    const leaf = plate([[0, -0.02], [0.13, -0.09, 0.1], [0.28, 0, 0.02], [0.13, 0.1, 0.1]], 0.025, 0.01, { rim: 1 });
    trunk.add(leaf, GREEN, [-0.21, 2 * R + 0.14, 0], [0, 0, 30]);
    for (const x of [-0.42, 0.4]) for (const [dx, tilt, h] of [[-0.05, 24, 0.16], [0, 0, 0.23], [0.05, -24, 0.17]])
      grass.add(plate([[-0.03, 0], [0.03, 0], [0.004, h, 0.01]], 0.025, 0.008, { rim: 1 }), GREEN, [x + dx, 0.013, -0.3], [0, 0, tilt]);
    return { grass, trunk };
  },
  from: { trunk: [0, R, 0] },
  act(p, t) {
    const z = -0.06 * Math.sin(Math.PI * ramp(t, 0, 0.18)) + 0.38 * (ease.inOut(ramp(t, 0.14, 0.52)) - ease.back(ramp(t, 0.58, 1)));
    p.trunk.position.z = z;
    p.trunk.rotation.x = z / R;
  },
  long: 2, sound: "roll", view: [38, 20],
};
