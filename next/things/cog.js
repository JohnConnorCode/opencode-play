/* Two cogs on a stand: the big one turns and drives the little one the other way. */
import { C } from "../engine/colors.js";
import { Part, ball, box, can, plate } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const YELLOW = C.yellow, TEAL = C.teal, NAVY = C.navy, STEEL = C.steel, ORANGE = C.orange;
// A wheel with n teeth around a pitch circle of radius r, the first tooth at angle `first`.
const teeth = (n, r, first) => Array.from({ length: n * 4 }, (_, i) => {
  const k = Math.floor(i / 4), j = i % 4, a = first + ((k + [-0.33, -0.17, 0.17, 0.33][j]) / n) * Math.PI * 2, out = r + (j === 1 || j === 2 ? 0.058 : -0.047);
  return [Math.cos(a) * out, Math.sin(a) * out, 0.016];
});
const BIG = [-0.18, 0.48, 0], TILT = 0.55, SMALL = [BIG[0] + 0.567 * Math.cos(TILT), BIG[1] + 0.567 * Math.sin(TILT), 0];
export default {
  parts() {
    const stand = new Part(), big = new Part(), small = new Part();
    stand.add(box(0.94, 0.1, 0.44, 0.045, 1), NAVY, [0.03, 0.05, -0.07]);
    for (const [at, h] of [[BIG, BIG[1]], [SMALL, SMALL[1]]]) {
      stand.add(box(0.11, h, 0.09, 0.04, 1), NAVY, [at[0], h / 2 + 0.03, -0.14]);
      stand.add(can(0.038, 0.24, 0.008, 10), STEEL, [at[0], at[1], -0.07], [90, 0, 0]);
    }
    const holes = (r, far, n) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return Array.from({ length: 8 }, (_, k) => { const b = -(k / 8) * Math.PI * 2; return [Math.cos(a) * far + Math.cos(b) * r, Math.sin(a) * far + Math.sin(b) * r, r]; }); });
    big.add(plate(teeth(12, 0.34, TILT), 0.13, 0.022, { rim: 1, steps: 1, holes: holes(0.08, 0.18, 4) }), YELLOW, BIG);
    big.add(can(0.085, 0.19, 0.03, 11), ORANGE, BIG, [90, 0, 0]).add(ball(0.045, 7), STEEL, [BIG[0], BIG[1], 0.1]);
    small.add(plate(teeth(8, 0.227, TILT + Math.PI + Math.PI / 8), 0.13, 0.022, { rim: 1, steps: 1, holes: holes(0.042, 0.108, 3) }), TEAL, SMALL);
    small.add(can(0.06, 0.19, 0.025, 10), ORANGE, SMALL, [90, 0, 0]).add(ball(0.033, 8), STEEL, [SMALL[0], SMALL[1], 0.1]);
    return { stand, big, small };
  },
  from: { big: BIG, small: SMALL },
  act(p, t) {
    const turn = Math.PI * 2 * (2 * ease.inOut(ramp(t, 0.08, 1)) - 0.03 * Math.sin(Math.PI * ramp(t, 0, 0.16)));
    p.big.rotation.z = turn;
    p.small.rotation.z = -turn * 1.5;
  },
  long: 2.6, sound: "clank", view: [14, 10],
};
