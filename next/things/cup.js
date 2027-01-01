/* A wide teacup on its saucer, with a spoon: a gold rim, dots all round and a curled ear of a handle. It lifts, tips toward him, and steams. Low and wide, so that it is never taken for the tall mug. */
import { C, like } from "../engine/colors.js";
import { Part, ball, can, lathe, ring, tube } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const TEAL = C.teal, CREAM = C.cream, ROSE = C.red, GOLD = like(C.brass, { r: 0.2 }), SPOON = C.steel, STEAM = like(C.white, { r: 0.8, g: 0.12 }), DOT = C.white;
const X = -0.02, CUP = [X, 0.12, 0], TOP = 0.56;
// The bowl of the cup: how far out it is at each height.
const wall = (y) => 0.19 + 0.2 * Math.sin(((y - 0.13) / (TOP - 0.13)) * 1.35);
export default {
  parts() {
    const saucer = new Part(), cup = new Part(), steam = new Part();
    saucer.add(lathe([[0, 0], [0.3, 0, 0.02], [0.52, 0.085, 0.02], [0.5, 0.12, 0.015], [0.3, 0.055, 0.03], [0, 0.055]]), CREAM, [X, 0, 0]);
    saucer.add(ring(0.522, 0.478, 0.024, 0.01), ROSE, [X, 0.104, 0]);
    // The spoon lies on the saucer, its bowl toward him.
    saucer.add(tube([[0.3, 0.09, -0.3], [0.4, 0.105, -0.05], [0.4, 0.09, 0.2]], 0.018, 0.022, { sides: 8 }), SPOON).add(ball(1, 8), SPOON, [0.375, 0.085, 0.27], [0, -15, 0], [0.058, 0.022, 0.085]);
    cup.add(lathe([[0, 0.075], [0.19, 0.075, 0.02], [0.17, 0.13, 0.02], [wall(0.24), 0.24, 0.1], [wall(0.36), 0.36, 0.12], [wall(0.48), 0.48, 0.12], [0.425, TOP, 0.015], [0.405, TOP + 0.022, 0.014], [0.375, TOP - 0.01, 0.02], [0.34, TOP - 0.07], [0, TOP - 0.07]]), TEAL, [X, 0, 0]);
    cup.add(can(0.352, 0.02, 0), like(C.brown, "#b4641c"), [X, TOP - 0.055, 0]);
    cup.add(ring(0.418, 0.388, 0.026, 0.012), GOLD, [X, TOP + 0.01, 0], [0, 0, 0], 1, true);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.25, r = wall(0.37) + 0.002; cup.add(ball(1, 8), DOT, [X + Math.sin(a) * r, 0.37, Math.cos(a) * r], [0, (a * 180) / Math.PI, 0], [0.046, 0.046, 0.012], true); }
    // The ear: a curl that comes out of the rim and goes back into the belly.
    cup.add(tube([[X + 0.38, 0.49, 0], [X + 0.52, 0.5, 0], [X + 0.54, 0.34, 0], [X + 0.4, 0.26, 0], [X + 0.3, 0.24, 0]], 0.048, 0.036, { sides: 10 }), TEAL);
    // Three soft puffs; they wait under the tea and rise when it is stirred up.
    for (const [x, y, r] of [[-0.09, 0.42, 0.055], [0.07, 0.4, 0.062], [-0.01, 0.44, 0.04]]) steam.add(ball(r), STEAM, [X + x, y, 0], [0, 0, 0], 1, true);
    return { saucer, cup, steam };
  },
  from: { cup: CUP, steam: [X, 0.42, 0] },
  act(p, t) {
    const up = ease.back(ramp(t, 0.06, 0.34)) - ease.inOut(ramp(t, 0.66, 0.9));
    p.cup.position.y = CUP[1] + 0.3 * up;
    p.cup.rotation.set(0.6 * up, 0, 0.06 * Math.sin(t * Math.PI * 8) * up);
    const rise = Math.sin(Math.PI * ramp(t, 0.08, 0.98));
    p.steam.position.y = 0.42 + 0.3 * up + 0.34 * rise;
    p.steam.rotation.y = Math.PI * 2 * ease.inOut(t);
    p.steam.scale.setScalar(1 + 0.6 * rise);
  },
  long: 2.4, sound: "slurp", view: [14, 30],
};
