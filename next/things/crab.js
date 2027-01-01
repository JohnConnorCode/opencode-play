/* A crab with two big claws: it snaps them and scuttles sideways. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, plate, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const RED = like(C.red, "#f4481f"), DEEP = like(C.red, "#c92c10"), PALE = like(C.skin, "#ffc28a"), WHITE = C.white, EYE = like(C.glass, "#10131f"), INK = like(C.brown, "#5a1408");
const ARM = [0.27, 0.33, 0.1];
export default {
  parts() {
    const crab = new Part(), right = new Part(), left = new Part();
    crab.add(ball(1, 18), RED, [0, 0.36, -0.04], [0, 0, 0], [0.38, 0.21, 0.27]);
    crab.add(ball(1, 14), PALE, [0, 0.31, 0.02], [0, 0, 0], [0.31, 0.15, 0.24]);
    for (const s of [-1, 1]) {
      crab.add(box(0.05, 0.24, 0.05, 0.02, 1), RED, [s * 0.11, 0.6, 0.11], [0, 0, -s * 12]);
      crab.add(ball(0.085, 10), WHITE, [s * 0.14, 0.74, 0.12]).add(ball(0.05, 8), EYE, [s * 0.14, 0.74, 0.185]).add(ball(0.015, 6), WHITE, [s * 0.14 + 0.018, 0.765, 0.232]);
      for (const [z, turn, high] of [[0.1, -18, 0.02], [-0.06, 6, 0], [-0.2, 30, -0.02]]) {
        crab.add(box(0.26, 0.065, 0.065, 0.028, 1), DEEP, [s * 0.37, 0.27 + high, z - turn * 0.002], [0, s * turn, s * 8]);
        crab.add(box(0.075, 0.29, 0.06, 0, 0), DEEP, [s * 0.49, 0.14, z - turn * 0.0045], [0, s * turn, s * 18]);
      }
    }
    crab.add(ring(0.13, 0.108, 0.02, 0, 10, 0.3, -0.15), INK, [0, 0.475, 0.232], [90, 0, 0], 1, true);
    for (const [part, s] of [[right, 1], [left, -1]]) {
      part.add(box(0.18, 0.09, 0.09, 0.04, 1), RED, [s * 0.33, 0.4, 0.14], [0, -s * 20, s * 48]);
      // A big round pincer with a wedge bitten out of it, so it is a claw from far away.
      const claw = [[-0.08, -0.17, 0.08], [0.13, -0.14, 0.1], [0.19, 0.05, 0.1], [0.11, 0.24, 0.045], [0.03, 0.03, 0.02], [-0.05, 0.22, 0.045], [-0.17, 0.05, 0.1]];
      part.add(plate(s > 0 ? claw : claw.map(([x, y, r]) => [-x, y, r]).reverse(), 0.13, 0.032, { steps: 3 }), RED, [s * 0.4, 0.6, 0.18], [0, 0, -s * 16]);
    }
    return { crab, right, left };
  },
  from: { right: ARM, left: [-ARM[0], ARM[1], ARM[2]] },
  act(p, t) {
    const all = Math.sin(Math.PI * t), walk = Math.sin(ramp(t, 0.1, 0.9) * Math.PI * 2), x = 0.24 * walk, step = Math.abs(Math.sin(t * Math.PI * 14));
    const up = ease.back(ramp(t, 0.02, 0.2)) - ease.inOut(ramp(t, 0.82, 1)), snap = Math.abs(Math.sin(ramp(t, 0.16, 0.84) * Math.PI * 4));
    p.crab.position.set(x, 0.035 * step * all, 0);
    p.crab.rotation.z = 0.07 * Math.sin(t * Math.PI * 14) * all;
    for (const [m, s] of [[p.right, 1], [p.left, -1]]) {
      m.position.set(s * ARM[0] + x, ARM[1] + 0.035 * step * all + 0.05 * up, ARM[2]);
      m.rotation.z = s * (0.34 * up - 0.3 * snap * up);
      m.scale.setScalar(1 + 0.12 * snap * up);
    }
  },
  long: 2.2, sound: "snip", view: [6, 20],
};
