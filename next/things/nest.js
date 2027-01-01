/* A nest of twigs on a branch with three blue eggs: the eggs dance round and one hops high. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, box, can, lathe, plate, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const STRAW = like(C.skin, "#c98a35"), TWIG = like(C.brown, "#8a5420"), PALE = like(like(C.yellow, "#e8b658"), { r: 0.8 }), BARK = like(C.brown, "#6b4220"), LEAF = like(C.green, "#47b033"), EGG = like(C.mint, "#5fd0d8"), SPECK = like(C.deepteal, "#1f6f86");
const Y = 0.36;
function egg(part, at, lean) {
  const e = new Part();
  e.add(lathe([[0, -0.15], [0.105, -0.09, 0.07], [0.108, 0.02, 0.08], [0.06, 0.13, 0.05], [0, 0.15]], 14), EGG);
  for (const [a, y] of [[0.2, 0.02], [-0.6, -0.05], [0.8, 0.07], [-0.1, 0.09]]) e.add(ball(1, 5), SPECK, [Math.sin(a) * 0.098 * (1 - Math.max(0, y) * 2), y, Math.cos(a) * 0.1 * (1 - Math.max(0, y) * 2)], [0, (a * 180) / Math.PI, 0], [0.018, 0.02, 0.01], true);
  part.join(e, at, lean);
}
export default {
  parts() {
    const nest = new Part(), pair = new Part(), one = new Part();
    // A branch across, on a stub of trunk, with leaves.
    nest.add(can(0.09, 0.16, 0.02, 10), BARK, [0, 0.08, 0]).add(can(0.055, 1.08, 0.015, 9), BARK, [0, 0.14, 0], [0, 0, 90]);
    for (const [x, z, turn] of [[-0.52, 0.08, 34], [0.52, 0.06, -30], [0.45, -0.08, 26]]) nest.add(plate([[0, -0.11, 0.008], [0.07, 0, 0.07], [0, 0.13, 0.008], [-0.07, 0, 0.07]], 0.02, 0.006, { rim: 1, steps: 3 }), LEAF, [x, 0.24, z], [-30, 0, turn]);
    nest.add(lathe([[0, 0.16], [0.26, 0.17, 0.05], [0.44, 0.38, 0.1], [0.38, 0.45, 0.04], [0.27, 0.36, 0.04], [0, 0.3]], 20), STRAW);
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4, y = 0.22 + (i % 6) * 0.042, r = 0.34 + Math.min(y - 0.17, 0.19) * 0.55;
      nest.add(box(0.24, 0.022, 0.022, 0, 0), [TWIG, PALE, TWIG][i % 3], [Math.sin(a) * r, y, Math.cos(a) * r], [(i % 5) * 7 - 14, (a * 180) / Math.PI, (i % 7) * 9 - 27], 1, true);
    }
    egg(pair, [-0.16, Y + 0.14, 0.04], [0, 0, 14]);
    egg(pair, [0.16, Y + 0.14, 0.03], [0, 0, -16]);
    egg(one, [0, Y + 0.17, 0.12], [8, 0, 0]);
    return { nest, pair, one };
  },
  from: { pair: [0, Y + 0.14, 0], one: [0, Y + 0.17, 0.12] },
  act(p, t) {
    const all = Math.sin(Math.PI * t), hop = Math.sin(Math.PI * ramp(t, 0.14, 0.56)), again = Math.sin(Math.PI * ramp(t, 0.58, 0.8)), wig = Math.sin(t * Math.PI * 14) * all;
    p.one.position.y = Y + 0.17 + 0.4 * hop + 0.16 * again;
    p.one.rotation.z = -Math.PI * 2 * ease.inOut(ramp(t, 0.14, 0.56)) + 0.25 * wig * (1 - hop);
    p.pair.position.y = Y + 0.14 + 0.07 * Math.abs(Math.sin(t * Math.PI * 6)) * all;
    p.pair.rotation.y = Math.PI * 2 * ease.inOut(ramp(t, 0.2, 0.86));
    p.nest.rotation.z = 0.03 * Math.sin(t * Math.PI * 7) * all;
  },
  long: 2.2, sound: "peep", view: [0, 26],
};
