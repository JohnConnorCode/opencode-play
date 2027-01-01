/* A leg, all by itself: short trousers, a striped sock, a trainer. It bends its knee and hops, twice, and stamps. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const SKIN = like(C.skin, "#e0a070"), BLUE = like(like(C.blue, "#1d6f9e"), { r: 0.75 }), DEEP = like(like(C.navy, "#155478"), { r: 0.75 }), WHITE = like(C.cream, { r: 0.7 }), RED = C.red, GOLD = C.yellow, CUFF = C.cream, BELT = C.brown, PLASTER = like(C.skin, "#f8d9a8"), PAD = C.cream;
const KNEE = 0.6, LOW = 0.15;
export default {
  parts() {
    const thigh = new Part(), shin = new Part(), foot = new Part();
    // From the knee up: a thigh, and over it one leg of a pair of short trousers with a turned-up cuff, a belt with its buckle and a pocket.
    thigh.add(lathe([[0, 0.53], [0.095, 0.535, 0.05], [0.122, 0.6], [0.118, 0.68], [0.138, 0.82], [0, 0.85]]), SKIN).add(ball(1, 10), SKIN, [0, 0.605, 0.055], [0, 0, 0], [0.08, 0.088, 0.068]);
    thigh.add(lathe([[0, 0.76], [0.178, 0.755, 0.025], [0.152, 1.11, 0.03], [0, 1.13]]), BLUE).add(ring(0.19, 0.15, 0.085, 0.022), CUFF, [0, 0.8, 0]).add(ring(0.172, 0.13, 0.075, 0.02), BELT, [0, 1.11, 0]);
    thigh.add(box(0.095, 0.085, 0.028, 0.012, 1), GOLD, [0, 1.11, 0.167]).add(box(0.045, 0.04, 0.02, 0.008, 1), BELT, [0, 1.11, 0.182]);
    for (const [x, y, turn, long] of [[0.075, 1.005, -38, 0.14], [0, 0.94, 0, 0.19]]) thigh.add(box(0.014, long, 0.014, 0.005, 1), DEEP, [x, y, Math.sqrt(Math.max(0, (0.166 - (y - 0.95) * 0.072) ** 2 - x * x))], [-4, 0, turn], 1, true);
    // A plaster across the knee: two round ends and a pad.
    thigh.add(box(0.14, 0.05, 0.02, 0.01, 1), PLASTER, [0, 0.605, 0.124], [0, 0, 24]).add(box(0.05, 0.052, 0.012, 0.005, 1), PAD, [0, 0.605, 0.134], [0, 0, 24], 1, true);
    // The calf, the sock with its stripes.
    shin.add(lathe([[0, 0.4], [0.12, 0.41], [0.12, 0.46], [0.102, 0.57], [0.09, 0.65, 0.04], [0, 0.67]], 18), SKIN, [0, 0, -0.012]);
    shin.add(lathe([[0, 0.12], [0.088, 0.13, 0.02], [0.094, 0.26], [0.13, 0.4, 0.02], [0.124, 0.432, 0.012], [0, 0.435]], 18), WHITE, [0, 0, -0.012]);
    for (const [y, r] of [[0.392, 0.1345], [0.336, 0.12], [0.28, 0.107]]) shin.add(lathe([[r - 0.008, y - 0.019], [r + 0.003, y - 0.015], [r + 0.004, y + 0.016]], 18), RED, [0, 0, -0.012]);
    // The trainer: a thick pale sole, a round white toe, laces, a tab at the heel.
    foot.add(box(0.27, 0.07, 0.5, 0.03, 1), WHITE, [0, 0.036, 0.072]).add(ball(0.13, 14), RED, [0, 0.09, 0.15], [0, 0, 0], [0.96, 0.78, 1.35]).add(box(0.235, 0.17, 0.27, 0.06, 1), RED, [0, 0.135, -0.02]).add(ring(0.12, 0.08, 0.05, 0.02, 12), WHITE, [0, 0.225, -0.015], [-6, 0, 0]);
    foot.add(ball(0.112, 12), WHITE, [0, 0.07, 0.26], [0, 0, 0], [1, 0.62, 0.7]).add(box(0.06, 0.09, 0.03, 0, 1), WHITE, [0, 0.19, -0.165]);
    for (let i = 0; i < 3; i++) foot.add(can(0.012, 0.13, 0.004, 6), WHITE, [0, 0.206 - i * 0.012, 0.085 + i * 0.05], [0, 0, 90]);
    return { thigh, shin, foot };
  },
  from: { thigh: [0, KNEE, 0], shin: [0, LOW, 0], foot: [0, 0, 0] },
  act(p, t) {
    // Down into the knee, up in the air, down again; the last time it lands with a stamp.
    const hop = (a) => Math.sin(Math.PI * ramp(t, a + 0.1, a + 0.26)), bend = (a) => Math.sin(Math.PI * ramp(t, a, a + 0.12)) + 0.7 * Math.sin(Math.PI * ramp(t, a + 0.24, a + 0.36));
    const k = 0.62 * (bend(0.04) + bend(0.42)), y = 0.3 * hop(0.04) + 0.42 * hop(0.42), kick = 0.7 * hop(0.42), turn = Math.PI * 2 * ease.inOut(ramp(t, 0.5, 0.7));
    p.foot.position.set(0, y, 0); p.foot.rotation.set(-0.35 * kick, turn, 0);
    p.shin.position.set(0, LOW + y, 0); p.shin.rotation.set(k, turn, 0, "YXZ");
    const l = KNEE - LOW, z = Math.sin(k) * l; p.thigh.position.set(z * Math.sin(turn), LOW + y + Math.cos(k) * l, z * Math.cos(turn)); p.thigh.rotation.set(-k, turn, 0, "YXZ");
  },
  long: 2, sound: "steps", view: [28, 10],
};
