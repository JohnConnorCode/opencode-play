/* A plant with broad leaves in a clay pot: a great flower grows out of it and opens. */
import { C, like } from "../engine/colors.js";
import { Part, ball, can, lathe, plate, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const CLAY = like(like(C.orange, "#e2702c"), { r: 0.55 }), DEEP = like(like(C.deep, "#b84e14"), { r: 0.6 }), SOIL = like(C.brown, "#4a2a12"), LEAF = like(C.green, "#37a82c"), LIGHT = like(C.green, "#6fcf3c"), PETAL = like(C.pink, "#ff5fa2"), HEART = like(C.yellow, "#ffcf1f");
const SOILY = 0.36, BUD = [0, 0.82, 0.02];
const leaf = (long, wide) => plate([[0, 0, 0.012], [wide, long * 0.45, long * 0.4], [0, long, 0.008], [-wide, long * 0.45, long * 0.4]], 0.022, 0.007, { rim: 1, steps: 4 });
export default {
  parts() {
    const pot = new Part(), leaves = new Part(), flower = new Part();
    pot.add(lathe([[0, 0], [0.21, 0, 0.02], [0.28, 0.33, 0.01], [0.24, 0.35], [0, SOILY]], 22), CLAY);
    pot.add(ring(0.32, 0.24, 0.1, 0.022, 22), CLAY, [0, 0.36, 0]).add(ring(0.262, 0.22, 0.03, 0, 22), DEEP, [0, 0.15, 0]);
    pot.add(lathe([[0, 0.37], [0.25, 0.37], [0, 0.42]], 16), SOIL);
    // Broad leaves all round, two greens, and a straight stem with a bud.
    for (const [turn, lean, long, paint] of [[-78, 52, 0.46, LEAF], [80, 48, 0.48, LEAF], [-34, 30, 0.42, LIGHT], [38, 34, 0.4, LIGHT], [180, 40, 0.42, LEAF], [-130, 46, 0.4, LIGHT], [132, 46, 0.4, LIGHT]]) {
      const a = (turn * Math.PI) / 180;
      const one = new Part().add(leaf(long, long * 0.27), paint, [0, 0, 0], [lean, 0, 0], 1, true);
      leaves.join(one, [Math.sin(a) * 0.04, 0.4, Math.cos(a) * 0.04], [0, turn, 0]);
    }
    leaves.add(can(0.022, 0.42, 0, 8), LEAF, [0, 0.6, 0], [0, 0, 0], 1, true);
    // The flower: a tight little bud at rest, which grows large and rises.
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; flower.add(ball(1, 8), PETAL, [Math.cos(a) * 0.026, BUD[1] + Math.sin(a) * 0.026, BUD[2]], [0, 0, (a * 180) / Math.PI], [0.026, 0.016, 0.012], true); }
    flower.add(ball(1, 10), HEART, [0, BUD[1], BUD[2] + 0.008], [0, 0, 0], [0.019, 0.019, 0.013], true);
    flower.add(ball(1, 8), LIGHT, [0, BUD[1] - 0.01, BUD[2] - 0.004], [0, 0, 0], [0.04, 0.052, 0.012], true);
    return { pot, leaves, flower };
  },
  from: { leaves: [0, 0.4, 0], flower: BUD },
  act(p, t) {
    const grow = ease.back(ramp(t, 0.1, 0.52)) - ease.inOut(ramp(t, 0.74, 0.96)), all = Math.sin(Math.PI * t), sway = Math.sin(t * Math.PI * 6) * all;
    p.leaves.scale.set(1 + 0.12 * grow, 1 + 0.16 * grow, 1 + 0.12 * grow);
    p.leaves.rotation.z = 0.04 * sway;
    p.flower.position.set(-0.03 * sway, BUD[1] + 0.18 * grow, BUD[2] + 0.1 * grow);
    p.flower.scale.setScalar(1 + 6 * grow);
    p.flower.rotation.z = Math.PI * ease.inOut(ramp(t, 0.1, 0.52)) + Math.PI * ease.inOut(ramp(t, 0.56, 0.96));
  },
  long: 2.4, sound: "grow", view: [0, 16],
};
