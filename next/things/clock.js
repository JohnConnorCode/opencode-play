/* An alarm clock with two bells on top and two feet: it rings and jumps about. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, plate, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const CASE = C.red, FACE = C.white, NAVY = C.navy, GOLD = like(C.brass, "#ffc22a"), TEAL = C.teal;
const MID = [0, 0.5, 0], R = 0.36, TOP = [0, 0.86, 0];
const hand = (len, wide, z, turn) => new Part().join(new Part().add(plate([[-wide, -0.035, 0.008], [wide, -0.035, 0.008], [wide * 0.75, len, 0.008], [0, len + 0.04, 0.004], [-wide * 0.75, len, 0.008]], 0.014, 0.004, { rim: 1, steps: 1 }), NAVY, [0, 0, 0], [0, 0, 0], 1, true), [MID[0], MID[1], z], [0, 0, turn]);
export default {
  parts() {
    const clock = new Part(), bells = new Part(), hands = new Part();
    clock.add(can(R + 0.05, 0.24, 0.06, 28), CASE, [0, MID[1], -0.02], [90, 0, 0]);
    clock.add(ring(R + 0.012, R - 0.035, 0.05, 0.016, 28), GOLD, [0, MID[1], 0.11], [90, 0, 0]);
    clock.add(can(R - 0.02, 0.02, 0.003, 28), FACE, [0, MID[1], 0.1], [90, 0, 0]);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, big = i % 3 === 0, r = R - 0.095; clock.add(box(big ? 0.032 : 0.018, big ? 0.075 : 0.038, 0.008, 0, 0), big ? NAVY : TEAL, [Math.sin(a) * r, MID[1] + Math.cos(a) * r, 0.115], [0, 0, (-a * 180) / Math.PI], 1, true); }
    for (const s of [-1, 1]) clock.add(can(0.035, 0.18, 0.008, 9), GOLD, [s * 0.24, 0.1, -0.02], [0, 0, s * 34]).add(ball(0.05, 10), GOLD, [s * 0.295, 0.048, -0.02]).add(can(0.028, 0.14, 0.006, 8), GOLD, [s * 0.215, 0.87, -0.02], [0, 0, -s * 30]);
    // Two great bells, the hammer between them and the bow they hang under.
    for (const s of [-1, 1]) bells.add(lathe([[0, 0], [0.17, 0, 0.012], [0.155, 0.07, 0.06], [0.09, 0.14, 0.06], [0, 0.16]], 18), GOLD, [s * 0.255, 0.9, -0.02], [0, 0, -s * 30]).add(ball(0.032, 8), GOLD, [s * 0.345, 1.055, -0.02]);
    bells.add(can(0.018, 0.17, 0.004, 8), NAVY, [0, 0.95, -0.02]).add(ball(0.055, 12), NAVY, [0, 1.05, -0.02]);
    const h = hand(0.21, 0.02, 0.135, -60).join(hand(0.14, 0.028, 0.15, 58), [0, 0, 0]);
    h.add(can(0.038, 0.03, 0.008, 12), CASE, [0, MID[1], 0.165], [90, 0, 0], 1, true);
    hands.join(h, [0, 0, 0]);
    return { clock, bells, hands };
  },
  from: { bells: TOP, hands: MID },
  act(p, t) {
    const ringing = Math.min(1, Math.sin(Math.PI * ramp(t, 0.1, 0.9)) * 3), buzz = Math.sin(t * Math.PI * 44) * ringing, jump = Math.abs(Math.sin(ramp(t, 0.18, 0.82) * Math.PI * 3)) * 0.16;
    for (const m of [p.clock, p.bells, p.hands]) m.position.x = 0.02 * buzz;
    p.clock.position.y = jump;
    p.bells.position.y = TOP[1] + jump + 0.025 * Math.abs(buzz);
    p.bells.rotation.z = 0.09 * buzz;
    p.hands.position.y = MID[1] + jump;
    p.hands.rotation.z = -Math.PI * 2 * ease.inOut(ramp(t, 0.1, 0.9));
  },
  long: 2.2, sound: "bell", view: [0, 14],
};
