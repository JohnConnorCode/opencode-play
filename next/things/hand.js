/* A hand held up open, all five fingers: it waves, then gives a big high five. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, ring, tube } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const SKIN = C.skin, LINE = like(C.skin, "#d98f63"), NAIL = like(like(C.pink, "#ffc9bd"), { r: 0.2 }), SLEEVE = like(C.red, { r: 0.6 }), CUFF = like(C.cream, { r: 0.55 }), GOLD = like(C.yellow, { g: 0.12 }), STAR = C.yellow;
const WRIST = [0, 0.3, 0];
export default {
  parts() {
    const arm = new Part(), hand = new Part(), stars = new Part();
    arm.add(can(0.19, 0.22, 0.045), SLEEVE, [0, 0.11, 0]).add(ring(0.215, 0.17, 0.08, 0.035), CUFF, [0, 0.245, 0]).add(ball(0.04), STAR, [0, 0.12, 0.19]);
    hand.add(can(0.118, 0.16, 0.03), SKIN, [0, 0.33, 0]);
    // A soft round palm, with the ball of the thumb.
    hand.add(box(0.4, 0.34, 0.15, 0.075, 3), SKIN, [0, 0.525, 0]).add(ball(1, 14), SKIN, [-0.11, 0.455, 0.03], [0, 0, 35], [0.085, 0.125, 0.07]).add(ball(1, 14), SKIN, [0, 0.43, 0], [0, 0, 0], [0.165, 0.11, 0.085]);
    // Four fingers, spread like a fan, and the thumb out to the side: each round all the way, a little bent toward him.
    for (const [x, long, turn, r] of [[-0.152, 0.25, 11, 0.049], [-0.052, 0.31, 3.5, 0.053], [0.053, 0.33, -3, 0.054], [0.154, 0.27, -10, 0.049]]) {
      const a = (turn * Math.PI) / 180, at = (d, z) => [x - Math.sin(a) * d, 0.65 + Math.cos(a) * d, z];
      hand.add(tube([at(-0.03, 0), at(long * 0.5, 0.008), at(long, 0.02)], r, r * 0.92, { sides: 12, smooth: 3 }), SKIN);
      hand.add(ball(1, 8), NAIL, at(long - 0.005, 0.02 + r * 0.82), [0, 0, turn], [r * 0.55, r * 0.8, r * 0.3], true);
      hand.add(box(r * 1.3, 0.009, 0.008, 0, 0), LINE, at(long * 0.48, 0.008 + r * 0.96), [0, 0, turn], 1, true);
    }
    hand.add(tube([[-0.12, 0.46, 0.02], [-0.25, 0.54, 0.03], [-0.33, 0.66, 0.035]], 0.07, 0.054, { sides: 12, smooth: 3 }), SKIN).add(ball(1, 8), NAIL, [-0.325, 0.655, 0.085], [0, 0, 36], [0.03, 0.044, 0.016], true);
    for (const [x, y, turn, w] of [[-0.02, 0.55, 8, 0.21], [-0.065, 0.48, -50, 0.17]]) hand.add(box(w, 0.012, 0.01, 0, 0), LINE, [x, y, 0.076], [0, 0, turn], 1, true);
    for (const [x, y] of [[-0.42, 0.14], [0.4, 0.2], [0.02, 0.36]]) for (const [w, h] of [[0.15, 0.036], [0.036, 0.15]]) stars.add(box(w * 0.1, h * 0.1, 0.002, 0, 0), GOLD, [x * 0.1, y * 0.1, 0], [0, 0, 0], 1, true);
    // A little to the side of the arm, so that the whole hand stands over the middle.
    const over = (part) => new Part().join(part, [0.07, 0, 0]);
    return { arm: over(arm), hand: over(hand), stars: over(new Part().join(stars, [0, 0.7, 0])) };
  },
  from: { hand: [0.07, WRIST[1], 0], stars: [0.07, 0.7, 0] },
  act(p, t) {
    const wave = Math.sin(ramp(t, 0.04, 0.54) * Math.PI * 4), five = Math.sin(Math.PI * ramp(t, 0.58, 0.82)), pop = Math.sin(Math.PI * ramp(t, 0.68, 0.98));
    p.hand.rotation.z = 0.36 * wave;
    p.hand.position.set(0.07, WRIST[1], 0.14 * five);
    p.hand.scale.setScalar(1 + 0.2 * five);
    p.stars.position.set(0.07, 0.7 + 0.1 * pop, 0.22 * pop);
    p.stars.scale.setScalar(1 + 9 * pop);
  },
  long: 2.2, sound: "clap", view: [0, 12],
};
