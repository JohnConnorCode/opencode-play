/* A friendly bat with wide scalloped wings: it flaps, leaps up, turns head over heels and lands. */
import { C, like } from "../engine/colors.js";
import { Part, ball, can, lathe, plate, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const FUR = like(like(C.navy, "#3a3350"), { r: 0.65 }), SKIN = like(C.navy, "#565a8c"), BONE = C.navy, PINK = like(C.pink, "#f59aa0"), EYE = like(C.glass, "#10131f"), WHITE = like(C.white, { g: 0.12 });
// The right wing, from its root: a leading edge up to the tip and three scallops below.
const WING = [[0, -0.08, 0.02], [0.1, -0.19, 0.01], [0.19, -0.07, 0.03], [0.3, -0.19, 0.01], [0.39, -0.03, 0.03], [0.52, -0.1, 0.008], [0.55, 0.3, 0.02], [0.3, 0.27, 0.12], [0, 0.11, 0.03]];
const ROOT = [0.14, 0.34, -0.04], W = 0.8; // W: how wide the wings are drawn.
function wing(s) {
  const w = new Part(), [x, y, z] = ROOT;
  const shape = WING.map(([a, b, r]) => [s * a * W, b, r]);
  w.add(plate(s > 0 ? shape : shape.reverse(), 0.028, 0.008, { rim: 1, steps: 2 }), SKIN, [s * x, y, z], [0, 0, 0], 1, true);
  for (const [wx, ty] of [[0.54, 0.29], [0.39, -0.01], [0.19, -0.05]]) {
    const tx = wx * W;
    const long = Math.hypot(tx, ty - 0.06), turn = (Math.atan2(ty - 0.06, s * tx) * 180) / Math.PI - 90;
    w.add(can(0.012, long, 0, 6), BONE, [s * (x + tx / 2), y + (ty + 0.06) / 2, z + 0.02], [0, 0, turn], 1, true);
  }
  return w;
}
export default {
  parts() {
    const bat = new Part();
    bat.add(ball(1, 14), FUR, [0, 0.29, 0], [0, 0, 0], [0.17, 0.23, 0.15]);
    bat.add(ball(1, 16), FUR, [0, 0.55, 0.02], [0, 0, 0], [0.2, 0.18, 0.17]);
    for (const s of [-1, 1]) {
      bat.add(lathe([[0, 0], [0.085, 0.03, 0.04], [0, 0.27]], 10), FUR, [s * 0.13, 0.65, 0], [0, 0, -s * 20]);
      bat.add(lathe([[0, 0], [0.05, 0.02, 0.02], [0, 0.18]], 8), PINK, [s * 0.14, 0.685, 0.05], [0, 0, -s * 20], 1, true);
      bat.add(ball(1, 10), WHITE, [s * 0.08, 0.575, 0.165], [0, s * 22, 0], [0.058, 0.066, 0.03], true).add(ball(1, 8), EYE, [s * 0.077, 0.57, 0.19], [0, s * 20, 0], [0.034, 0.042, 0.018], true).add(ball(0.011, 5), WHITE, [s * 0.077 + 0.014, 0.592, 0.21], [0, 0, 0], 1, true);
      bat.add(lathe([[0, 0], [0.017, 0.006], [0, 0.05]], 6), WHITE, [s * 0.033, 0.475, 0.173], [180, 0, 0], 1, true);
      bat.add(ball(1, 8), PINK, [s * 0.085, 0.035, 0.07], [0, 0, 0], [0.065, 0.035, 0.085], true).add(can(0.022, 0.09, 0, 6), BONE, [s * 0.08, 0.09, 0.03]);
    }
    bat.add(ball(1, 8), PINK, [0, 0.515, 0.19], [0, 0, 0], [0.028, 0.02, 0.02], true);
    bat.add(ring(0.055, 0.04, 0.012, 0, 10, 0.4, -0.2), WHITE, [0, 0.51, 0.175], [90, 0, 0], 1, true);
    return { bat, right: wing(1), left: wing(-1) };
  },
  from: { right: ROOT, left: [-ROOT[0], ROOT[1], ROOT[2]] },
  act(p, t) {
    const all = Math.sin(Math.PI * t), leap = 0.26 * Math.sin(Math.PI * ramp(t, 0.2, 0.86));
    const flap = Math.sin(t * Math.PI * 12) * Math.min(1, all * 2.5), a = Math.PI * 2 * ease.inOut(ramp(t, 0.36, 0.72));
    // Head over heels about its own middle.
    const mid = 0.4, c = Math.cos(a), s = Math.sin(a);
    p.bat.rotation.x = a;
    p.bat.position.set(0, leap + mid - mid * c, -mid * s);
    for (const [m, side] of [[p.right, 1], [p.left, -1]]) {
      const y = ROOT[1] - mid, z = ROOT[2];
      m.position.set(side * ROOT[0], leap + mid + y * c - z * s, y * s + z * c);
      m.rotation.set(a, -side * 0.5 * flap, side * 0.35 * flap);
    }
  },
  long: 2.2, sound: "flutter", view: [0, 14],
};
