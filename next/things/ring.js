/* A gold ring with a great jewel, on a cushion: it rises, spins and sparkles. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, plate, ring, star } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const GOLD = like(C.brass, "#ffc22c"), JEWEL = like(like(C.mint, "#3fe0e8"), { r: 0.02, g: 0.12 }), PALE = like(like(C.glow, "#d8fbff"), { r: 0.02, g: 0.45 }), RED = like(like(C.red, "#d8262e"), { r: 0.7 }), SPARK = like(C.lamp, "#fff6b0");
const MID = [0, 0.47, 0], GEM = [0, 0.93, 0];
export default {
  parts() {
    const cushion = new Part(), band = new Part(), spark = new Part();
    cushion.add(box(0.82, 0.2, 0.6, 0.095, 2), RED, [0, 0.1, 0]);
    for (const x of [-0.39, 0.39]) for (const z of [-0.28, 0.28]) cushion.add(ball(0.05, 8), GOLD, [x, 0.09, z]);
    band.add(ring(0.31, 0.225, 0.11, 0.045, 28), GOLD, MID, [90, 0, 0]);
    band.add(can(0.085, 0.09, 0.02, 16, 0.125), GOLD, [0, 0.79, 0]);
    // The jewel, cut with flat faces: point down in its setting, a wide table on top.
    band.add(lathe([[0, 0.81], [0.175, 0.95]], 8), JEWEL).add(lathe([[0.175, 0.95], [0.105, 1.04]], 8), PALE).add(lathe([[0.105, 1.04], [0, 1.04]], 8), JEWEL);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; band.add(box(0.035, 0.14, 0.035, 0.012, 1), GOLD, [Math.sin(a) * 0.14, 0.89, Math.cos(a) * 0.14], [Math.cos(a) * 30, 0, -Math.sin(a) * 30]); }
    // Sparkles, hidden inside the jewel until it shines.
    for (const a of [20, 90, 160, 215, 325]) spark.add(plate(star(0.034, 0.009, 0.002, 4), 0.012, 0.003, { rim: 1, steps: 1, back: false }), SPARK, [Math.cos((a * Math.PI) / 180) * 0.075, GEM[1] + 0.02 + Math.sin((a * Math.PI) / 180) * 0.055, 0], [0, 0, 0], 1, true);
    return { cushion, band, spark };
  },
  from: { band: MID, spark: GEM },
  act(p, t) {
    const up = Math.sin(Math.PI * ramp(t, 0.1, 0.8)), squash = Math.sin(Math.PI * ramp(t, 0, 0.14)) + Math.sin(Math.PI * ramp(t, 0.78, 0.94));
    p.cushion.scale.set(1 + 0.04 * squash, 1 - 0.1 * squash, 1 + 0.04 * squash);
    p.band.position.y = MID[1] + 0.16 * up - 0.02 * squash;
    p.band.rotation.y = Math.PI * 4 * ease.inOut(ramp(t, 0.1, 0.8));
    const burst = ease.out(ramp(t, 0.5, 0.74)) - ease.inOut(ramp(t, 0.82, 0.98));
    p.spark.position.y = GEM[1] + 0.16 * up - 0.02 * squash;
    p.spark.scale.setScalar(1 + 3.4 * burst + 0.5 * burst * Math.sin(t * 50));
    p.spark.rotation.z = 0.5 * burst;
  },
  long: 2.6, sound: "ting", view: [14, 14],
};
