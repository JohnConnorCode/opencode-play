/* A tent with a flag: its flaps swing wide, and a lantern shines inside. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, plate, ring } from "../engine/shape.js";
import { Vector3 } from "../engine/three.js";
import { ease, ramp } from "../engine/move.js";
const CLOTH = like(C.orange, { r: 0.55 }), FLAP = like(like(C.yellow, "#ffa32a"), { r: 0.55 }), DARK = like(C.navy, { r: 0.8 }), FLOOR = like(C.teal, { r: 0.6 }), WOOD = like(C.skin, "#d98a3a"), GLOW = like(C.warm, "#ffd45c"), NAVY = C.navy;
const W = 0.5, H = 0.86, LEAN = 0.3;
const flap = (s) => [[s * W * 0.84, 0.035, 0.45], [0, H - 0.04, 0.45]];
export default {
  parts() {
    const tent = new Part(), right = new Part(), left = new Part();
    tent.add(box(W * 2, 0.03, 0.82, 0.012, 1), FLOOR, [0, 0.015, 0]);
    const a = (Math.atan2(H, W) * 180) / Math.PI, long = Math.hypot(W, H);
    for (const s of [-1, 1]) {
      tent.add(box(long, 0.045, 0.84, 0.02, 1), CLOTH, [(s * W) / 2, H / 2 + 0.014, 0], [0, 0, -s * a]);
    }
    const front = [[-W + 0.02, 0.02, 0.02], [W - 0.02, 0.02, 0.02], [0, H - 0.02, 0.03]];
    tent.add(plate(front, 0.03, 0.01, { rim: 1 }), DARK, [0, 0, 0.385]).add(plate(front, 0.03, 0.01, { rim: 1 }), CLOTH, [0, 0, -0.39]);
    tent.add(can(0.028, 0.24, 0.008, 8), WOOD, [0, H + 0.08, 0.36]).add(plate([[0, 0, 0.01], [0.2, 0.055, 0.02], [0, 0.12, 0.01]], 0.025, 0.008, { rim: 1 }), FLOOR, [0.02, H + 0.08, 0.36]);
    // The lantern.
    tent.add(can(0.07, 0.035, 0.01, 12), NAVY, [0, 0.06, 0.42]).add(ball(1, 12), GLOW, [0, 0.14, 0.42], [0, 0, 0], [0.065, 0.075, 0.065]).add(can(0.055, 0.035, 0.01, 12), NAVY, [0, 0.22, 0.42]).add(ring(0.045, 0.032, 0.012, 0, 10), NAVY, [0, 0.27, 0.42], [90, 0, 0]);
    for (const [part, s] of [[right, 1], [left, -1]]) {
      const shape = [[s * W * 0.87, 0.03, 0.02], [s * 0.16, 0.03, 0.04], [0, H - 0.04, 0.02]];
      part.add(plate(s > 0 ? [...shape].reverse() : shape, 0.028, 0.01, { rim: 1 }), FLAP, [0, 0, 0.45]);
    }
    return { tent, right, left };
  },
  from: { right: flap(1)[0], left: flap(-1)[0] },
  act(p, t) {
    const open = ease.back(ramp(t, 0.14, 0.42)) - ease.inOut(ramp(t, 0.7, 0.92)), puff = Math.sin(Math.PI * ramp(t, 0, 0.16)) + Math.sin(Math.PI * ramp(t, 0.9, 1));
    // Each flap turns on its own slanting seam.
    for (const [m, s] of [[p.right, 1], [p.left, -1]]) {
      const [from, to] = flap(s);
      m.quaternion.setFromAxisAngle(new Vector3(...to).sub(new Vector3(...from)).normalize(), s * 2.1 * open + s * LEAN * Math.sin(t * 30) * open * 0.3);
    }
    p.tent.scale.set(1 + 0.04 * puff, 1 - 0.05 * puff, 1);
  },
  long: 2.6, sound: "zip", view: [18, 14],
};
