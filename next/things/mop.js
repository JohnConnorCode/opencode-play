/* A string mop in a puddle: it swishes left and right and the drops fly. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, can, lathe, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const YARN = like(C.cream, { r: 0.8 }), TINT = like(like(C.teal, "#2bb8b0"), { r: 0.8 }), WOOD = like(C.yellow, "#f0a83a"), RED = C.red, WATER = like(like(C.sky, "#52c4ee"), { r: 0.08 });
const HEAD = [0, 0.3, 0];
export default {
  parts() {
    const puddle = new Part(), mop = new Part(), drops = new Part();
    puddle.add(lathe([[0, 0], [0.42, 0, 0.012], [0.38, 0.026, 0.012], [0, 0.03]], 28), WATER, [0.02, 0, 0.04], [0, 0, 0], [1.15, 1, 0.9]);
    // Thick strands that leave the head and lie down on the floor.
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2, far = 0.3 + (i % 3) * 0.05;
      const strand = bend(lathe([[0, 0], ...[0, 1, 2, 3, 4, 5].map((k) => [0.038, k / 5]), [0, 1]], 5), ([x, y, z]) => {
        const out = 0.07 + (far - 0.07) * y, high = 0.34 * (1 - y) ** 2 + 0.05;
        return [Math.sin(a) * (out - z) + Math.cos(a) * x, high + z * 0.3, Math.cos(a) * (out - z) - Math.sin(a) * x];
      });
      mop.add(strand, i % 4 ? YARN : TINT, [0, 0, 0], [0, 0, 0], 1, true);
    }
    mop.add(can(0.13, 0.11, 0.04, 16), RED, [0, 0.4, 0]);
    mop.add(can(0.038, 0.72, 0.015, 10), WOOD, [0.115, 0.75, 0], [0, 0, -18]);
    mop.add(ring(0.065, 0.03, 0.05, 0.015, 12), RED, [0.235, 1.12, 0], [90, -18, 0]);
    // The drops lie in the puddle until they are flung.
    for (const [x, z] of [[-0.32, 0.14], [-0.14, 0.3], [0.18, 0.3], [0.34, 0.1]]) drops.add(ball(1, 8), WATER, [x, 0.03, z], [0, 0, 0], [0.018, 0.028, 0.018], true);
    return { puddle, mop, drops };
  },
  from: { mop: HEAD, drops: [0, 0.03, 0] },
  act(p, t) {
    const go = Math.sin(Math.PI * ramp(t, 0.04, 0.96)), swing = Math.sin(ease.inOut(t) * Math.PI * 6) * go;
    p.mop.position.set(0.24 * swing, HEAD[1] + 0.05 * Math.abs(swing), 0);
    p.mop.rotation.set(0, 0.5 * swing, 0.16 * swing);
    const fly = Math.sin(Math.PI * ramp(t, 0.22, 0.8));
    p.drops.position.y = 0.03 + 0.5 * fly;
    p.drops.scale.setScalar(1 + 1.1 * fly);
    p.drops.rotation.y = 1.6 * fly;
    p.puddle.scale.set(1 + 0.1 * go, 1, 1 + 0.1 * go);
  },
  long: 2.4, sound: "splosh", view: [18, 18],
};
