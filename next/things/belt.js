/* A belt with a great gold buckle: it pulls itself tight and pops wide again. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const LEATHER = like(C.brown, "#a8581e"), EDGE = like(C.brown, "#7a3a0e"), STITCH = like(C.cream, "#ffe2a8"), GOLD = like(C.brass, "#ffc22a"), HOLE = like(C.brown, "#3a1a06");
const R = 0.48, H = 0.24, Y = 0.175, FLAT = 0.66; // The loop is round, pressed a little flat from front to back.
const on = (a, r = R) => [Math.sin(a) * r, Y, Math.cos(a) * r * FLAT];
export default {
  parts() {
    const strap = new Part(), buckle = new Part(), end = new Part();
    const band = (r, inner, h, y, paint) => strap.add(ring(r, inner, h, 0, 28), paint, [0, y, 0], [0, 0, 0], [1, 1, FLAT], true);
    band(R, R - 0.05, H, Y, LEATHER);
    for (const s of [-1, 1]) band(R + 0.006, R - 0.052, 0.035, Y + s * (H / 2 - 0.012), EDGE);
    for (let i = 0; i < 30; i++) for (const s of [-1, 1]) {
      const a = (i / 30) * Math.PI * 2;
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.7) continue;
      strap.add(box(0.034, 0.014, 0.008, 0, 0), STITCH, [...on(a, R + 0.004).map((v, k) => (k === 1 ? Y + s * 0.065 : v))], [0, (a * 180) / Math.PI, 0], 1, true);
    }
    // The buckle: a big square frame with round corners, and its pin.
    const z = R * FLAT + 0.035;
    for (const s of [-1, 1]) buckle.add(box(0.36, 0.065, 0.07, 0.028, 1), GOLD, [-0.02, Y + s * 0.145, z]).add(box(0.065, 0.35, 0.07, 0.028, 1), GOLD, [-0.02 + s * 0.15, Y + 0.0, z]);
    buckle.add(box(0.24, 0.036, 0.04, 0.016, 1), GOLD, [0.04, Y, z + 0.035], [0, 0, 0]);
    // The free end, through the buckle and out to the side, with its holes.
    end.add(box(0.52, H - 0.05, 0.045, 0.02, 1), LEATHER, [0.3, Y, z - 0.005], [0, 10, 0]).add(can((H - 0.05) / 2, 0.045, 0.014, 16), LEATHER, [0.555, Y, z - 0.05], [90, 0, 0]);
    for (let i = 0; i < 4; i++) end.add(can(0.022, 0.012, 0, 8), HOLE, [0.24 + i * 0.085, Y, z + 0.022 - i * 0.015], [90, 10, 0], 1, true);
    const over = (part) => new Part().join(part, [-0.015, 0, 0]);
    return { strap: over(strap), buckle: over(buckle), end: over(end) };
  },
  from: { strap: [-0.015, 0, 0], buckle: [-0.015, 0, R * FLAT], end: [-0.015, 0, R * FLAT] },
  act(p, t) {
    const tight = ease.inOut(ramp(t, 0.04, 0.34)) - ease.back(ramp(t, 0.56, 0.74)), jump = 0.16 * Math.sin(Math.PI * ramp(t, 0.6, 0.86)), k = 1 - 0.24 * tight;
    p.strap.scale.set(k, 1 + 0.1 * tight, k);
    p.strap.position.set(-0.015, jump, 0);
    p.buckle.position.set(-0.015, jump - 0.1 * Y * tight, R * FLAT * k);
    p.end.position.set(-0.015 + 0.22 * tight, jump, R * FLAT * k);
    p.end.rotation.z = 0.25 * Math.sin(t * Math.PI * 12) * Math.sin(Math.PI * ramp(t, 0.6, 1));
  },
  long: 2.2, sound: "snap", view: [0, 28],
};
