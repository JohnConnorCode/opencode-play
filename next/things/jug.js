/* A fat jug of orange juice with a beak of a spout and a great ear of a handle, an orange on its belly, and a glass beside it: the jug tips and pours. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, can, lathe, ring, tube } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const CREAM = C.cream, TEAL = C.teal, JUICE = like(like(C.yellow, "#ff9a12"), { r: 0.12 }), GLASS = like(like(C.white, "#bfe6f4"), { r: 0.04 }), PEEL = C.orange, LEAF = C.green, STRAW = C.red;
const PIVOT = [-0.14, 0.5, 0], GX = 0.42, SPOUT = [0.38, 0.35], RIM = 0.87;
// The rim is drawn out into a beak on the side of the glass.
const beak = (g) => bend(g, ([x, y, z]) => { const h = Math.max(0, (y - 0.68) / 0.19), far = Math.hypot(x, z), side = far > 0 ? Math.max(0, x / far) ** 6 : 0; return [x + 0.14 * h * h * side, y + 0.012 * h * side, z * (1 - 0.45 * h * side)]; });
export default {
  parts() {
    const glass = new Part(), jug = new Part(), stream = new Part();
    // The glass: juice up to two thirds, clear above it, with a straw.
    glass.add(lathe([[0, 0], [0.11, 0, 0.02], [0.128, 0.2], [0, 0.2]]), JUICE, [GX, 0, 0]);
    glass.add(lathe([[0.127, 0.195], [0.143, 0.31, 0.01], [0.128, 0.318, 0.008], [0.116, 0.2], [0.1, 0.2]]), GLASS, [GX, 0, 0]);
    glass.add(tube([[GX - 0.02, 0.1, 0.02], [GX + 0.07, 0.38, 0.03], [GX + 0.125, 0.47, 0.04]], 0.016, 0.016, { sides: 8 }), STRAW);
    const x = PIVOT[0];
    jug.add(beak(lathe([[0, 0], [0.19, 0, 0.04], [0.34, 0.2, 0.2], [0.33, 0.42, 0.2], [0.19, 0.64, 0.14], [0.235, RIM, 0.015], [0.215, RIM + 0.014, 0.01], [0.185, RIM - 0.02, 0.012], [0.15, 0.76], [0, 0.76]])), CREAM, [x, 0, 0]);
    jug.add(can(0.163, 0.012, 0), JUICE, [x, 0.815, 0]);
    jug.add(ring(0.352, 0.31, 0.05, 0.022), TEAL, [x, 0.17, 0], [0, 0, 0], 1, true).add(ring(0.215, 0.18, 0.045, 0.02), TEAL, [x, 0.64, 0], [0, 0, 0], 1, true);
    // An orange with its leaf, big on the belly: what is in the jug.
    jug.add(ball(1, 14), PEEL, [x, 0.36, 0.322], [0, 0, 0], [0.115, 0.115, 0.05], true).add(ball(1, 8), LEAF, [x + 0.055, 0.475, 0.335], [0, 0, 32], [0.075, 0.034, 0.018], true).add(ball(0.016), like(C.brown, "#5a3418"), [x, 0.46, 0.355], [0, 0, 0], 1, true);
    jug.add(tube([[x - 0.19, 0.8, 0], [x - 0.36, 0.8, 0], [x - 0.43, 0.6, 0], [x - 0.385, 0.4, 0], [x - 0.27, 0.3, 0]], 0.055, 0.048, { sides: 10 }), TEAL);
    // The pouring juice waits inside the glass.
    stream.add(can(0.034, 0.16, 0.012), JUICE, [GX, 0.1, 0], [0, 0, 0], 1, true);
    return { glass, jug, stream };
  },
  from: { jug: PIVOT, stream: [GX, 0.02, 0] },
  act(p, t) {
    const tip = ease.inOut(ramp(t, 0.08, 0.34)) - ease.inOut(ramp(t, 0.72, 0.94)), back = Math.sin(Math.PI * ramp(t, 0, 0.14));
    const turn = -0.75 * tip + 0.1 * back, y = PIVOT[1] + 0.2 * tip;
    p.jug.position.y = y; p.jug.rotation.z = turn;
    const pour = ease.inOut(ramp(t, 0.3, 0.4)) - ease.inOut(ramp(t, 0.68, 0.76)), mouth = y + SPOUT[0] * Math.sin(turn) + SPOUT[1] * Math.cos(turn);
    p.stream.position.y = 0.02 + 0.23 * Math.min(1, pour * 3);
    p.stream.scale.set(1 + 0.15 * pour * Math.sin(t * 70), 1 + pour * ((mouth - 0.25) / 0.16 - 1), 1);
    p.glass.scale.y = 1 + 0.12 * Math.sin(Math.PI * ramp(t, 0.66, 0.9));
  },
  long: 2.6, sound: "pour", view: [6, 16],
};
