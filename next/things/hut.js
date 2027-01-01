/* A round hut under a tall straw roof: the roof hops up and somebody looks out. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, box, can, lathe, plate, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const WALL = like(C.skin, "#d98d4a"), BAND = like(C.brown, "#8a4a1e"), STRAW = like(C.yellow, { r: 0.8 }), DRY = like(like(C.yellow, "#d9931a"), { r: 0.8 }), DARK = like(C.ink, "#3a1f0e"), SKIN = like(C.brown, "#a8683f"), EYE = like(C.glass, "#10131f"), WHITE = C.white, RED = C.red, GREEN = like(like(C.green, "#47b033"), { r: 0.6 });
const RIM = 0.48;
export default {
  parts() {
    const hut = new Part(), roof = new Part(), friend = new Part();
    hut.add(lathe([[0, 0], [0.38, 0], [0.36, RIM], [0.3, RIM], [0, RIM - 0.02]], 18, 1, 1), WALL);
    for (const y of [0.06, 0.4]) hut.add(ring(0.39, 0.35, 0.035, 0, 14), BAND, [0, y, 0]);
    // An open doorway with a round top, and two small windows.
    hut.add(plate([[-0.11, 0, 0.005], [0.11, 0, 0.005], [0.11, 0.25, 0.1], [-0.11, 0.25, 0.1]], 0.05, 0.012, { rim: 1, steps: 3 }), DARK, [0, 0.03, 0.355]);
    for (const s of [-1, 1]) hut.add(box(0.03, 0.32, 0.05, 0, 0), BAND, [s * 0.125, 0.17, 0.365]).add(can(0.055, 0.03, 0, 9), DARK, [s * 0.262, 0.27, 0.262], [90, s * 45, 0]).add(ring(0.066, 0.05, 0.03, 0, 9), BAND, [s * 0.265, 0.27, 0.265], [90, s * 45, 0]);
    // The roof: three skirts of straw with ragged edges, and a knot on top.
    for (const [r, y, h] of [[0.57, 0.44, 0.26], [0.45, 0.6, 0.25], [0.31, 0.76, 0.27]]) {
      roof.add(bend(lathe([[0.01, y + 0.04], [r, y], [r * 0.3, y + h], [0.01, y + h + 0.01]], 30, 1, 1), ([px, py, pz]) => {
        const a = Math.atan2(px, pz), low = Math.hypot(px, pz) > r * 0.9 ? 1 : 0;
        return [px * (1 + 0.035 * low * Math.cos(a * 15)), py - 0.02 * low * (1 + Math.cos(a * 15)), pz * (1 + 0.035 * low * Math.cos(a * 15))];
      }), y > 0.5 && y < 0.7 ? DRY : STRAW, [0, 0, 0], [0, 0, 0], 1, true);
    }
    roof.add(ball(0.05, 7), BAND, [0, 1.03, 0]).add(lathe([[0, 0], [0.04, 0.02], [0.075, 0.09], [0, 0.1]], 8), DRY, [0, 1.04, 0]);
    friend.add(ball(0.17, 10), SKIN, [0, RIM - 0.19, 0.04]);
    for (const s of [-1, 1]) friend.add(ball(0.045, 6), WHITE, [s * 0.065, RIM - 0.14, 0.18]).add(ball(0.025, 6), EYE, [s * 0.063, RIM - 0.14, 0.22], [0, 0, 0], 1, true);
    friend.add(ring(0.06, 0.042, 0.016, 0, 10, 0.4, -0.2), DARK, [0, RIM - 0.2, 0.2], [90, 0, 0], 1, true);
    friend.add(ring(0.172, 0.12, 0.05, 0, 12), RED, [0, RIM - 0.08, 0.04]);
    return { hut, roof, friend };
  },
  from: { roof: [0, RIM, 0], friend: [0, RIM - 0.19, 0.04] },
  act(p, t) {
    const open = ease.back(ramp(t, 0.12, 0.36)) - ease.in(ramp(t, 0.7, 0.86)), thud = Math.sin(Math.PI * ramp(t, 0.86, 1)), shake = Math.sin(t * Math.PI * 26) * Math.sin(Math.PI * ramp(t, 0, 0.14));
    p.roof.position.set(0, RIM + 0.34 * open - 0.035 * thud, 0);
    p.roof.rotation.z = 0.14 * Math.sin(ramp(t, 0.34, 0.7) * Math.PI * 3) + 0.04 * shake;
    p.friend.position.y = RIM - 0.19 + 0.27 * (ease.back(ramp(t, 0.24, 0.44)) - ease.inOut(ramp(t, 0.62, 0.78)));
    p.friend.rotation.y = 0.5 * Math.sin(ramp(t, 0.4, 0.68) * Math.PI * 3);
    p.hut.scale.set(1 + 0.02 * thud, 1 - 0.03 * thud, 1 + 0.02 * thud);
  },
  long: 2.2, sound: "knock", view: [0, 16],
};
