/* A toy drum with two sticks: they beat by turns and the drum jumps. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const RED = C.red, SKIN = C.cream, GOLD = like(C.brass, "#ffc02a"), NAVY = C.navy, WOOD = like(C.skin, "#d98a3a");
const R = 0.43, TOP = 0.55, GRIP = [0.47, 0.98, 0.05];
export default {
  parts() {
    const drum = new Part(), right = new Part(), left = new Part();
    drum.add(can(R, TOP - 0.06, 0.02, 30), RED, [0, TOP / 2, 0]);
    drum.add(can(R - 0.02, 0.02, 0, 24), SKIN, [0, TOP - 0.01, 0]);
    for (const y of [0.05, TOP - 0.035]) drum.add(ring(R + 0.035, R - 0.025, 0.085, 0, 30), NAVY, [0, y, 0]);
    // The cords run up and down in a zigzag, with a brass knob at every turn.
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2, b = ((i + 0.5) / 10) * Math.PI * 2;
      for (const [from, to, up] of [[a, b, 1], [b, a + Math.PI / 5, -1]]) {
        const mid = (from + to) / 2, run = 2 * R * Math.sin(Math.abs(to - from) / 2), rise = TOP - 0.17;
        drum.add(box(Math.hypot(run, rise), 0.028, 0.02, 0, 0), SKIN, [Math.sin(mid) * (R + 0.006), TOP / 2 + 0.01, Math.cos(mid) * (R + 0.006)], [0, (mid * 180) / Math.PI, (Math.atan2(rise, run) * 180 * up) / Math.PI], 1, true);
      }
      for (const [at, y] of [[a, 0.11], [b, TOP - 0.09]]) drum.add(box(0.048, 0.048, 0.048, 0, 0), GOLD, [Math.sin(at) * (R + 0.015), y, Math.cos(at) * (R + 0.015)], [0, (at * 180) / Math.PI, 45], 1, true);
    }
    for (const [part, s] of [[right, 1], [left, -1]]) {
      // From the hand down to the soft head that rests on the skin.
      const hand = [s * GRIP[0], GRIP[1], GRIP[2]], tip = [-s * 0.08, TOP + 0.085, 0.05 + s * 0.07], d = tip.map((v, i) => v - hand[i]), long = Math.hypot(...d);
      part.add(can(0.032, long, 0.012, 10), WOOD, hand.map((v, i) => v + d[i] / 2), [0, 0, (-Math.atan2(d[0], d[1]) * 180) / Math.PI]);
      part.add(ball(0.085, 12), GOLD, tip).add(ball(0.045, 8), WOOD, hand);
    }
    return { drum, right, left };
  },
  from: { right: GRIP, left: [-GRIP[0], GRIP[1], GRIP[2]] },
  act(p, t) {
    const go = ease.inOut(ramp(t, 0, 0.12)) - ease.inOut(ramp(t, 0.86, 1)), beat = Math.sin(ramp(t, 0.1, 0.9) * Math.PI * 6);
    const hit = Math.pow(Math.abs(beat), 0.4) * Math.sign(beat);
    // Each stick goes high while the other one strikes.
    p.right.rotation.z = -go * (0.3 - 0.3 * hit);
    p.left.rotation.z = go * (0.3 + 0.3 * hit);
    const thump = go * (1 - Math.abs(beat)) ** 2;
    p.drum.scale.set(1 + 0.05 * thump, 1 - 0.07 * thump, 1 + 0.05 * thump);
    p.right.position.y = p.left.position.y = GRIP[1] - 0.038 * thump;
  },
  long: 2.2, sound: "drum", view: [8, 22],
};
