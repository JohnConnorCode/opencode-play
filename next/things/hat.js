/* A top hat: it jumps off and tips, and a star was under it. */
import { C, like } from "../engine/colors.js";
import { Part, box, lathe, plate, ring, star } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const NAVY = C.navy, ORANGE = C.orange, GOLD = like(C.yellow, { g: 0.12 });
export default {
  parts() {
    const hat = new Part(), prize = new Part();
    hat.add(lathe([[0.3, 0.03], [0.5, 0, 0.03], [0.58, 0.05, 0.035], [0.56, 0.12, 0.02], [0.5, 0.085, 0.03], [0.34, 0.085, 0.03], [0.335, 0.3], [0.37, 0.84, 0.05], [0.28, 0.87, 0.1], [0, 0.87]], 30), NAVY);
    hat.add(ring(0.357, 0.32, 0.17, 0.02, 30), ORANGE, [0, 0.19, 0], [0, 0, 0], 1, true);
    hat.add(box(0.16, 0.14, 0.04, 0.02, 1), GOLD, [0, 0.19, 0.355]).add(box(0.07, 0.06, 0.02, 0, 0), ORANGE, [0, 0.19, 0.376]);
    prize.add(plate(star(0.22, 0.12, 0.035), 0.09, 0.035), GOLD, [0, 0.26, 0]);
    return { hat, prize };
  },
  from: { hat: [0, 0.1, 0], prize: [0, 0.26, 0] },
  act(p, t) {
    const squat = Math.sin(Math.PI * ramp(t, 0, 0.14)), up = ease.back(ramp(t, 0.12, 0.36)) - ease.in(ramp(t, 0.7, 0.86)), land = Math.sin(Math.PI * ramp(t, 0.86, 1));
    p.hat.scale.set(1 + 0.08 * (squat + land), 1 - 0.12 * (squat + land), 1 + 0.08 * (squat + land));
    p.hat.position.set(0.14 * up, 0.1 + 0.52 * up, -0.05 * up);
    p.hat.rotation.z = -0.45 * up + 0.08 * up * Math.sin(t * 24);
    const spin = ramp(t, 0.24, 0.72);
    p.prize.rotation.y = Math.PI * 4 * ease.inOut(spin);
    p.prize.position.y = 0.26 + 0.22 * Math.sin(Math.PI * spin);
  },
  long: 2.2, sound: "tada", view: [20, 16],
};
