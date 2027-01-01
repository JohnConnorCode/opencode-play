/* A present with a great bow: its lid pops and a star flies up. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, plate, ring, star } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const PAPER = C.teal, DOT = C.cream, RED = C.red, DEEP = C.dark, GOLD = like(C.yellow, { g: 0.12 });
const LID = [0, 0.56, 0];
export default {
  parts() {
    const present = new Part(), lid = new Part(), prize = new Part();
    present.add(box(0.74, 0.56, 0.62, 0.035, 2), PAPER, [0, 0.28, 0]);
    present.add(box(0.17, 0.565, 0.64, 0.012, 1), RED, [0, 0.283, 0]);
    for (const s of [-1, 1]) for (const [x, y] of [[0.24, 0.4], [0.23, 0.14]]) present.add(ball(1, 10), DOT, [s * x, y, 0.31], [0, 0, 0], [0.05, 0.05, 0.012], true);
    lid.add(box(0.82, 0.16, 0.7, 0.04, 2), PAPER, [0, 0.62, 0]);
    lid.add(box(0.19, 0.17, 0.72, 0.015, 1), RED, [0, 0.62, 0]).add(box(0.83, 0.17, 0.17, 0.015, 1), RED, [0, 0.62, 0]);
    // The bow: two wide loops, a knot and two ends.
    for (const s of [-1, 1]) {
      lid.add(ring(0.17, 0.095, 0.13, 0.04, 18), RED, [s * 0.17, 0.83, 0], [90, -s * 26, 0], [1.15, 1, 0.82]);
      lid.add(plate([[-0.05, 0, 0.01], [0.05, 0, 0.01], [0.085, -0.25, 0.01], [0.01, -0.2, 0.02], [-0.06, -0.25, 0.01]], 0.03, 0.01, { rim: 1 }), DEEP, [s * 0.05, 0.74, 0.13], [-62, 0, s * 42]);
    }
    lid.add(ball(1, 14), DEEP, [0, 0.775, 0.02], [0, 0, 0], [0.095, 0.085, 0.1]);
    prize.add(plate(star(0.17, 0.09, 0.025), 0.08, 0.03, { rim: 1 }), GOLD, [0, 0.33, 0]);
    return { present, lid, prize };
  },
  from: { lid: LID, prize: [0, 0.33, 0] },
  act(p, t) {
    const shake = Math.sin(ramp(t, 0, 0.26) * Math.PI * 6) * Math.sin(Math.PI * ramp(t, 0, 0.26));
    const up = ease.back(ramp(t, 0.24, 0.44)) - ease.in(ramp(t, 0.72, 0.88)), thud = Math.sin(Math.PI * ramp(t, 0.88, 1));
    p.present.rotation.z = 0.07 * shake; p.present.scale.set(1 + 0.04 * thud, 1 - 0.06 * thud, 1 + 0.04 * thud);
    p.lid.position.set(0.22 * up, LID[1] * (1 - 0.06 * thud) + 0.3 * up, 0);
    p.lid.rotation.z = -0.5 * up + 0.07 * shake;
    const fly = Math.sin(Math.PI * ramp(t, 0.3, 0.8));
    p.prize.position.y = 0.33 + 0.52 * fly;
    p.prize.rotation.y = Math.PI * 4 * ease.inOut(ramp(t, 0.3, 0.8));
    p.prize.scale.setScalar(1 + 0.25 * fly);
  },
  long: 2.2, sound: "tada", view: [20, 18],
};
