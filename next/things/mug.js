/* A big thick mug with a great handle, cocoa and marshmallows, steaming. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, lathe, plate, ring, star } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const BODY = C.orange, CREAM = C.cream, COCOA = like(C.brown, "#6a3414"), MALLOW = like(C.white, { r: 0.7 }), PINK = like(like(C.pink, "#ffb3c0"), { r: 0.7 }), STEAM = like(C.white, { r: 0.8, g: 0.12 }), GOLD = C.yellow;
const R = 0.33, H = 0.74;
export default {
  parts() {
    const mug = new Part(), mallows = new Part(), steam = new Part();
    mug.add(lathe([[0, 0], [R - 0.02, 0, 0.04], [R, 0.1, 0.05], [R, H, 0.035], [R - 0.07, H, 0.035], [R - 0.075, H - 0.09], [0, H - 0.09]], 24), BODY);
    mug.add(ring(R + 0.006, R - 0.02, 0.15, 0, 24), CREAM, [0, 0.36, 0]);
    mug.add(ring(R - 0.001, R - 0.075, 0.036, 0.016, 22), CREAM, [0, H - 0.008, 0]);
    mug.add(lathe([[0, H - 0.088], [R - 0.07, H - 0.088], [0, H - 0.072]], 16), COCOA, [0, 0, 0], [0, 0, 0], 1, true);
    mug.add(plate(star(0.085, 0.042, 0.01), 0.03, 0.008, { rim: 1 }), GOLD, [0, 0.36, R + 0.012]);
    // The handle: thick, and as tall as the mug.
    mug.add(ring(0.25, 0.14, 0.14, 0.05, 18, 0.56, -0.03), BODY, [R - 0.04, 0.39, 0], [90, 0, 0]);
    for (const [x, z, paint, turn] of [[-0.11, 0.07, MALLOW, 20], [0.1, 0.02, PINK, -30], [-0.01, -0.12, MALLOW, 55]]) mallows.add(box(0.12, 0.09, 0.12, 0.038, 1), paint, [x, H - 0.035, z], [8, turn, 10], 1, true);
    // Soft puffs, small as they wait under the cocoa; they rise and swell when he touches it.
    for (const [x, y, r] of [[-0.09, 0.56, 0.05], [0.08, 0.54, 0.058], [0.0, 0.58, 0.042]]) steam.add(ball(r), STEAM, [x, y, 0], [0, 0, 0], 1, true);
    const left = (part) => new Part().join(part, [-0.05, 0, 0]);
    return { mug: left(mug), mallows: left(mallows), steam: left(steam) };
  },
  from: { steam: [-0.05, 0.56, 0] },
  act(p, t) {
    const tip = Math.sin(Math.PI * ramp(t, 0.08, 0.5)), jump = Math.sin(Math.PI * ramp(t, 0.5, 0.82)), all = Math.sin(Math.PI * t);
    // It tips toward him, as if to drink, on its front edge.
    const a = 0.36 * tip, e = R - 0.02;
    p.mug.rotation.x = a;
    p.mug.position.set(0, e * Math.sin(a), e * (1 - Math.cos(a)));
    p.mallows.rotation.x = a;
    p.mallows.position.set(0, e * Math.sin(a) + 0.2 * jump, e * (1 - Math.cos(a)));
    const rise = Math.sin(Math.PI * ramp(t, 0.06, 0.98));
    p.steam.position.set(-0.05 + 0.04 * Math.sin(t * Math.PI * 6) * rise, 0.56 + 0.5 * rise, 0.14 * tip);
    p.steam.scale.setScalar(1 + 0.8 * rise);
    p.steam.rotation.y = 0.6 * Math.sin(t * Math.PI * 4) * all;
  },
  long: 2.2, sound: "slurp", view: [0, 20],
};
