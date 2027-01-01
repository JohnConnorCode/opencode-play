/* A bottle of milk with a cow patch label and a full glass beside it: the bottle tips and pours. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, plate, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const MILK = C.white, GLASS = like(like(C.sky, "#a9dcf2"), { r: 0.05 }), CAP = C.blue, LABEL = C.blue, COW = C.ink, WHITE = C.white, STRAW = C.red;
const HOLD = [-0.2, 0.42, 0], CUP = [0.28, 0, 0.08];
export default {
  parts() {
    const glass = new Part(), bottle = new Part(), pour = new Part();
    // The glass: blue rims, milk to nearly the top, a straw.
    const [x, , z] = CUP;
    glass.add(lathe([[0, 0], [0.16, 0, 0.03], [0.19, 0.42, 0.012], [0.175, 0.43], [0.165, 0.39], [0, 0.39]], 20), MILK, CUP);
    glass.add(ring(0.165, 0.13, 0.035, 0, 18), GLASS, [x, 0.018, z]).add(ring(0.205, 0.18, 0.045, 0.012, 22), GLASS, [x, 0.44, z]);
    for (const a of [-0.7, 0.7]) glass.add(box(0.016, 0.4, 0.012, 0, 0), GLASS, [x + Math.sin(a) * 0.18, 0.22, z + Math.cos(a) * 0.18], [0, (a * 180) / Math.PI, a > 0 ? -4 : 4], 1, true);
    glass.add(can(0.022, 0.34, 0, 8), STRAW, [x + 0.1, 0.52, z - 0.02], [0, 0, -18], 1, true);
    // The bottle, white with milk, a blue cap and a label with cow patches.
    const b = new Part();
    b.add(lathe([[0, 0], [0.2, 0, 0.04], [0.21, 0.08, 0.04], [0.21, 0.55, 0.1], [0.11, 0.74, 0.08], [0.1, 0.86, 0.02], [0, 0.86]], 24), MILK);
    b.add(ring(0.12, 0.085, 0.035, 0.01, 18), GLASS, [0, 0.86, 0]).add(can(0.105, 0.075, 0.018, 18), CAP, [0, 0.905, 0]);
    b.add(ring(0.214, 0.19, 0.26, 0, 24), LABEL, [0, 0.3, 0]);
    b.add(ball(1, 14), WHITE, [0, 0.31, 0.205], [0, 0, 0], [0.13, 0.11, 0.025], true);
    for (const [dx, dy, sx, sy] of [[-0.055, 0.035, 0.05, 0.04], [0.06, -0.02, 0.045, 0.055], [-0.03, -0.055, 0.035, 0.028]]) b.add(ball(1, 7), COW, [dx, 0.31 + dy, 0.225], [0, 0, dx * 500], [sx, sy, 0.012], true);
    bottle.join(b, [HOLD[0], 0, 0]);
    // The stream waits inside the bottle's neck.
    pour.add(can(0.01, 0.1, 0, 8), MILK, [HOLD[0], 0.76, 0]); // It hangs below its own point, to be drawn long downward.
    return { glass, bottle, pour };
  },
  from: { bottle: HOLD, pour: [HOLD[0], 0.81, 0] },
  act(p, t) {
    const tip = ease.inOut(ramp(t, 0.06, 0.36)) - ease.inOut(ramp(t, 0.66, 0.94)), flow = Math.min(1, Math.sin(Math.PI * ramp(t, 0.32, 0.72)) * 2.5);
    const a = -1.75 * tip, bx = HOLD[0] + 0.14 * tip, by = HOLD[1] + 0.38 * tip;
    p.bottle.position.set(bx, by, 0.06 * tip);
    p.bottle.rotation.z = a;
    // The stream runs from the lip of the tipped bottle down into the glass.
    const lip = [bx - Math.sin(a) * (0.93 - HOLD[1]), by + Math.cos(a) * (0.93 - HOLD[1])], long = Math.max(0.1, lip[1] - 0.38);
    const on = flow > 0 ? Math.min(1, flow) : 0;
    p.pour.position.set(HOLD[0] + (lip[0] + 0.03 - HOLD[0]) * on, 0.81 + (lip[1] - 0.81) * on, 0.08 * on);
    p.pour.scale.set(1 + 3 * on, 1 + (long / 0.1 - 1) * on, 1 + 3 * on);
  },
  long: 2.4, sound: "pour", view: [0, 14],
};
