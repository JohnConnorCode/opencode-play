/* A big yoyo with a star on it, hanging from its loop: it runs down the string and up again. */
import { C as PAINT, like } from "../engine/colors.js";
import { Part, ball, can, lathe, plate, ring, star } from "../engine/shape.js";
import { Vector3 } from "../engine/three.js";
import { ease, ramp } from "../engine/move.js";
const RED = PAINT.red, YELLOW = PAINT.yellow, CREAM = PAINT.cream, NAVY = PAINT.navy, TEAL = PAINT.teal, STRING = like(PAINT.white, { r: 0.6 }), DARK = like(PAINT.navy, "#31405f");
// Turned a third to the side, so that both halves and the string between them show.
const TURN = 34, AXIS = new Vector3(Math.sin((TURN * Math.PI) / 180), 0, Math.cos((TURN * Math.PI) / 180));
const TOP = 1.05, C = [0, 0.56, 0], R = 0.33, DOWN = 0.21; // It can run this far down before it touches the floor.
export default {
  parts() {
    const stand = new Part(), string = new Part(), yoyo = new Part(), y = new Part();
    // A little gallows to hang from.
    stand.add(can(0.2, 0.06, 0.02, 22), TEAL, [-0.36, 0.03, -0.14]).add(can(0.03, 1.08, 0.008, 10), TEAL, [-0.36, 0.58, -0.14]);
    stand.add(can(0.026, 0.39, 0.008, 10), TEAL, [-0.18, 1.11, -0.14], [0, 0, 90]).add(can(0.022, 0.16, 0.006, 8), TEAL, [0, 1.11, -0.07], [90, 0, 0]).add(ball(0.045, 10), YELLOW, [-0.36, 1.13, -0.14]);
    stand.add(ring(0.04, 0.022, 0.025, 0, 14), YELLOW, [0, TOP, 0], [0, 0, 90]);
    string.add(can(0.015, TOP - C[1], 0, 6), DARK, [0, (TOP + C[1]) / 2, 0], [0, 0, 0], 1, true);
    // Two round halves with the axle between them.
    for (const s of [-1, 1]) {
      y.add(lathe([[0, 0], [R * 0.8, 0, 0.02], [R, 0.05, 0.05], [R * 0.92, 0.11, 0.05], [R * 0.6, 0.13, 0.03], [0, 0.13]], 26, 1, 2), RED, [0, 0, s * 0.055], [s * 90, 0, 0]);
    }
    y.add(can(0.07, 0.12, 0, 14), NAVY, [0, 0, 0], [90, 0, 0]);
    y.add(ring(0.22, 0.17, 0.02, 0.006, 26), CREAM, [0, 0, 0.187], [90, 0, 0]);
    y.add(plate(star(0.15, 0.072, 0.012), 0.03, 0.008, { rim: 1 }), YELLOW, [0, 0, 0.195]);
    yoyo.join(y, C, [0, TURN, 0]);
    const over = (part) => new Part().join(part, [0.1, 0, 0]);
    return { stand: over(stand), string: over(string), yoyo: over(yoyo) };
  },
  from: { string: [0.1, TOP, 0], yoyo: [0.1, C[1], 0] },
  act(p, t) {
    // Down, a moment at the bottom where it spins, up again, and a small bounce.
    const go = ease.in(ramp(t, 0.04, 0.34)) - ease.out(ramp(t, 0.56, 0.84)), bounce = Math.sin(Math.PI * ramp(t, 0.86, 1));
    const low = DOWN * go + 0.05 * bounce;
    p.yoyo.position.y = C[1] - low;
    p.yoyo.quaternion.setFromAxisAngle(AXIS, -Math.PI * 2 * (2 * ease.in(ramp(t, 0.04, 0.34)) + 3 * ramp(t, 0.34, 0.56) + 2 * ease.out(ramp(t, 0.56, 0.84))));
    p.string.scale.y = 1 + low / (TOP - C[1]);
  },
  long: 2.2, sound: "zip", view: [0, 12],
};
