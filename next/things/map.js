/* A treasure map with two folds, rolled on a wooden rod at each side: mountains, a palm, a boat on a lake, a compass and the red way to the cross. It folds shut and springs open. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, plate, rect, star } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const SAND = like(C.skin, "#f7d999"), SHADE = like(C.skin, "#e9c377"), SEA = like(C.sky, "#23a7c2"), GREEN = C.green, RED = C.red, BROWN = C.brown, ROD = like(C.brown, "#9a5c2a"), KNOB = C.yellow, ROCK = like(C.brown, "#a9784a"), PEAK = C.white, SAIL = C.white, INK = C.navy;
const W = 0.36, H = 0.9;
// Things drawn on the paper stand a little proud of it.
const dot = (p, x, y, paint, rx, ry) => p.add(ball(1, 10), paint, [x, y, 0.028], [0, 0, 0], [rx, ry, 0.014], true);
const dash = (p, x, y, a) => p.add(box(0.075, 0.032, 0.014, 0, 0), RED, [x, y, 0.03], [0, 0, a], 1, true);
export default {
  parts() {
    const middle = new Part(), left = new Part(), right = new Part();
    // A peak with snow on it, half raised out of the paper.
    const peak = (p, x, y, k) => p.add(plate([[-0.1, 0, 0.014], [0.1, 0, 0.014], [0.012, 0.15, 0.02], [-0.012, 0.15, 0.02]], 0.03, 0.01, { rim: 1 }), ROCK, [x, y, 0.028], [0, 0, 0], k, true).add(plate([[-0.042, 0.088, 0.006], [-0.012, 0.102, 0.006], [0.01, 0.084, 0.006], [0.044, 0.09, 0.006], [0.012, 0.148, 0.016], [-0.012, 0.148, 0.016]], 0.012, 0.004, { rim: 1 }), PEAK, [x, y, 0.046], [0, 0, 0], k, true);
    const sheet = (w) => plate(rect(w, H, 0.035), 0.04, 0.012, { rim: 1 });
    middle.add(sheet(W), SHADE, [0, H / 2, 0]);
    left.add(sheet(W), SAND, [-W, H / 2, 0]);
    right.add(sheet(W), SAND, [W, H / 2, 0]);
    for (const [part, s] of [[left, -1], [right, 1]]) {
      part.add(can(0.036, H, 0.016), ROD, [s * 0.522, H / 2 + 0.008, 0]);
      for (const y of [0.042, H - 0.012]) part.add(ball(0.042), KNOB, [s * 0.522, y, 0]);
    }
    peak(middle, -0.045, 0.59, 0.95); peak(middle, 0.075, 0.57, 0.72);
    // A little boat on the lake, and the rose of the winds.
    left.add(plate([[-0.045, -0.04, 0.012], [0.045, -0.04, 0.012], [0.07, 0, 0.012], [-0.07, 0, 0.012]], 0.022, 0.007, { rim: 1 }), INK, [-0.38, 0.205, 0.042], [0, 0, 0], 1, true).add(plate([[0, 0, 0.006], [0.06, 0.005, 0.006], [0, 0.085, 0.008]], 0.016, 0.005, { rim: 1 }), SAIL, [-0.382, 0.212, 0.046], [0, 0, 0], 1, true);
    right.add(plate(star(0.085, 0.022, 0.006, 4), 0.02, 0.006, { rim: 1 }), INK, [0.33, 0.66, 0.026], [0, 0, 0], 1, true).add(ball(0.018), RED, [0.33, 0.66, 0.042], [0, 0, 0], 1, true);
    dot(left, -0.36, 0.66, GREEN, 0.12, 0.09); dot(left, -0.31, 0.7, GREEN, 0.07, 0.08);
    left.add(box(0.03, 0.13, 0.014, 0, 0), BROWN, [-0.4, 0.76, 0.035], [0, 0, 10], 1, true); for (const a of [-55, 0, 55]) dot(left, -0.41 - Math.sin(a / 57) * 0.05, 0.83 + Math.cos(a / 57) * 0.02, GREEN, 0.06, 0.028);
    dot(left, -0.38, 0.19, SEA, 0.13, 0.085);
    for (const [x, y, a] of [[-0.38, 0.55, -70], [-0.33, 0.44, -45], [-0.23, 0.39, -5]]) dash(left, x, y, a);
    for (const [x, y, a] of [[-0.12, 0.42, 30], [-0.02, 0.49, 30], [0.08, 0.47, -35]]) dash(middle, x, y, a);
    dot(middle, 0.0, 0.8, SEA, 0.075, 0.045); dot(middle, 0, 0.18, GREEN, 0.09, 0.055);
    for (const [x, y, a] of [[0.23, 0.39, 0], [0.33, 0.42, 30]]) dash(right, x, y, a);
    for (const a of [45, -45]) right.add(box(0.24, 0.065, 0.03, 0.012, 1), RED, [0.39, 0.55, 0.035], [0, 0, a], 1, true);
    dot(right, 0.4, 0.2, SEA, 0.12, 0.08); dot(right, 0.34, 0.8, GREEN, 0.07, 0.05);
    return { middle, left, right };
  },
  from: { left: [-W / 2, 0, 0], right: [W / 2, 0, 0] },
  act(p, t) {
    const shut = ease.inOut(ramp(t, 0.06, 0.4)) - ease.back(ramp(t, 0.55, 0.88)), hop = Math.sin(Math.PI * ramp(t, 0.52, 0.76)) * 0.18;
    for (const m of [p.middle, p.left, p.right]) m.position.y = hop;
    // The left fold goes a hair further in front than the right one, so that they do not cross.
    p.left.rotation.y = -shut * 2.8; p.right.rotation.y = shut * 2.55;
    p.left.position.z = 0.05 * Math.max(0, shut);
    p.middle.rotation.z = 0.06 * Math.sin(t * Math.PI * 8) * Math.sin(Math.PI * ramp(t, 0.6, 1));
  },
  long: 2.4, sound: "paper", view: [8, 12],
};
