/* A long park bench with green slats and black iron arms: it rocks on its legs and the slats jump one after another. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const SLAT = like(C.green, "#2f9c4a"), IRON = like(C.iron, "#22304e"), CAP = C.yellow;
const SEAT = 0.34, X = 0.52;
export default {
  parts() {
    const frame = new Part(), seat = new Part(), back = new Part();
    for (const s of [-1, 1]) {
      // Each end: two curved legs, the arm rest with its curl, and the back's upright.
      frame.add(box(0.07, SEAT, 0.07, 0.022, 1), IRON, [s * X, SEAT / 2, 0.17], [-8, 0, 0]).add(box(0.07, 0.78, 0.07, 0.022, 1), IRON, [s * X, 0.39, -0.19], [-10, 0, 0]);
      frame.add(box(0.06, 0.05, 0.42, 0.018, 1), IRON, [s * X, SEAT - 0.04, -0.01]);
      frame.add(box(0.085, 0.05, 0.4, 0.022, 1), IRON, [s * X, SEAT + 0.2, 0.01]).add(box(0.055, 0.2, 0.055, 0.018, 1), IRON, [s * X, SEAT + 0.09, 0.14]);
      frame.add(ring(0.065, 0.028, 0.085, 0.018, 14), IRON, [s * X, SEAT + 0.17, 0.215], [0, 0, 90]);
      frame.add(ball(0.05, 8), CAP, [s * X, 0.79, -0.265]);
    }
    for (let i = 0; i < 3; i++) seat.add(box(1.1, 0.045, 0.105, 0.018, 1), SLAT, [0, SEAT, -0.11 + i * 0.13]);
    for (let i = 0; i < 3; i++) back.add(box(1.1, 0.1, 0.045, 0.018, 1), SLAT, [0, SEAT + 0.15 + i * 0.13, -0.19 - i * 0.022], [-10, 0, 0]);
    return { frame, seat, back };
  },
  from: { seat: [0, SEAT, 0], back: [0, SEAT + 0.28, -0.21] },
  act(p, t) {
    const rock = Math.sin(ramp(t, 0.04, 0.6) * Math.PI * 4) * (1 - ramp(t, 0.3, 0.6)), one = Math.sin(Math.PI * ramp(t, 0.5, 0.74)), two = Math.sin(Math.PI * ramp(t, 0.64, 0.9));
    p.frame.rotation.z = 0.11 * rock;
    p.frame.position.set(0, X * Math.abs(Math.sin(0.11 * rock)), 0);
    for (const [m, y, z, up] of [[p.seat, SEAT, 0, one], [p.back, SEAT + 0.28, -0.21, two]]) {
      const a = 0.11 * rock;
      m.rotation.z = a + 0.12 * Math.sin(t * Math.PI * 10) * up;
      m.position.set(-y * Math.sin(a), y * Math.cos(a) + X * Math.abs(Math.sin(a)) + 0.24 * up, z);
    }
  },
  long: 2.2, sound: "creak", view: [22, 18],
};
