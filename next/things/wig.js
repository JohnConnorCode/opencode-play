/* A curly chestnut wig on a sleeping shop head with rosy cheeks and a smile: it jumps off and lands again, and the eyebrows go up. */
import { C, like } from "../engine/colors.js";
import { Part, ball, can, lathe, ring, tube } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const HEAD = C.cream, HAIR = like(C.dark, "#a8481a"), LIT = like(C.deep, "#c9641f"), BROW = like(C.brown, "#5a3218"), BASE = C.teal, CHEEK = C.pink, LIP = C.red;
const CAP = [0, 0.78, 0];
export default {
  parts() {
    const stand = new Part(), brows = new Part(), wig = new Part();
    stand.add(can(0.25, 0.09, 0.03, 20), BASE, [0, 0.045, 0]).add(can(0.085, 0.24, 0.02, 14), HEAD, [0, 0.2, 0]);
    stand.add(lathe([[0, 0.27], [0.14, 0.3, 0.06], [0.24, 0.52, 0.15], [0.25, 0.74, 0.15], [0.17, 0.92, 0.12], [0, 0.96]], 18, 1, 2), HEAD);
    // A friendly shop head: eyes shut happily, rosy cheeks, a smile.
    for (const s of [-1, 1]) {
      brows.add(tube([[s * 0.05, 0.735, 0.255], [s * 0.095, 0.752, 0.25], [s * 0.14, 0.738, 0.228]], 0.014, 0.011, { sides: 6, smooth: 3 }), BROW, [0, 0, 0], [0, 0, 0], 1, true);
      stand.add(tube([[s * 0.055, 0.648, 0.25], [s * 0.095, 0.672, 0.252], [s * 0.135, 0.65, 0.234]], 0.014, 0.012, { sides: 6, smooth: 3 }), BROW, [0, 0, 0], [0, 0, 0], 1, true);
      stand.add(ball(1, 8), CHEEK, [s * 0.14, 0.565, 0.21], [0, s * 34, 0], [0.042, 0.032, 0.014], true);
    }
    stand.add(tube([[-0.07, 0.515, 0.236], [0, 0.485, 0.25], [0.07, 0.515, 0.236]], 0.015, 0.015, { sides: 6, smooth: 3 }), LIP, [0, 0, 0], [0, 0, 0], 1, true);
    stand.add(ball(1, 8), HEAD, [0, 0.6, 0.253], [0, 0, 0], [0.026, 0.075, 0.035], true);
    // The wig: a cap full of curls, long at the sides.
    wig.add(lathe([[0.265, 0.78], [0.26, 0.86, 0.08], [0.17, 0.98, 0.1], [0, 1.0]], 16), HAIR);
    const curls = [];
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; curls.push([Math.sin(a) * 0.19, 0.95, Math.cos(a) * 0.18, 0.11]); }
    for (let i = 0; i < 5; i++) { const a = -1.3 + (i / 4) * 2.6; curls.push([Math.sin(a) * 0.2, 0.84 + 0.02 * (i % 2), Math.cos(a) * 0.2 - 0.04 * (i === 2 ? 0 : 1) + 0.03, 0.08]); }
    for (const s of [-1, 1]) for (const [x, y, z, r] of [[0.31, 0.82, 0.03, 0.12], [0.33, 0.65, 0.02, 0.115], [0.31, 0.48, 0.03, 0.105], [0.21, 0.68, -0.18, 0.13]]) curls.push([s * x, y, z, r]);
    curls.push([0, 1.02, 0, 0.11], [0, 0.82, -0.23, 0.13], [0, 0.62, -0.22, 0.11]);
    curls.forEach(([x, y, z, r], i) => wig.add(ball(r, 7), i % 3 ? HAIR : LIT, [x, y, z], [i * 17, i * 31, 0], 1, true));
    return { stand, brows, wig };
  },
  from: { wig: CAP },
  act(p, t) {
    const up = Math.sin(Math.PI * ramp(t, 0.14, 0.62)), land = Math.sin(Math.PI * ramp(t, 0.62, 0.78)), lift = Math.sin(Math.PI * ramp(t, 0.16, 0.7));
    p.wig.position.y = CAP[1] + 0.3 * up - 0.04 * land;
    p.wig.rotation.set(0, Math.PI * 2 * ease.inOut(ramp(t, 0.18, 0.6)), 0.12 * Math.sin(t * Math.PI * 6) * Math.sin(Math.PI * t));
    p.wig.scale.set(1 + 0.07 * land, 1 - 0.09 * land, 1 + 0.07 * land);
    // The eyebrows go up in surprise.
    p.brows.position.y = 0.055 * lift;
  },
  long: 2.2, sound: "boing", view: [0, 12],
};
