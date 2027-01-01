/* A big shining pot lid with an arched wooden handle, leaning against the open pot of soup it belongs to: it hops on with a clang, wobbles, and hops off. */
import { C, like } from "../engine/colors.js";
import { Part, ball, can, lathe, ring, tube } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const RED = like(C.red, { r: 0.1 }), STEEL = like(C.steel, "#e4eaf2"), WOOD = like(C.orange, "#d98a35"), POT = C.cream, BAND = C.teal, DARK = like(C.navy, "#31405f"), SOUP = like(C.deep, { r: 0.2 }), PEA = C.green, WHITE = like(like(C.white, "#ffffff"), { g: 0.12 });
// The pot stands behind and to the right; the lid rests tipped toward him with its lower edge on the floor.
const POTAT = [0.21, 0, -0.2], H = 0.42, TIP = 46, R = 0.4;
const A = (TIP * Math.PI) / 180, LEAN = [-0.17, R * Math.sin(A) + 0.02 * Math.cos(A), 0.13], ON = [POTAT[0], H + 0.012, POTAT[2]];
export default {
  parts() {
    const pot = new Part(), lid = new Part(), l = new Part();
    pot.add(lathe([[0, 0], [0.27, 0, 0.06], [0.3, H, 0.015], [0.26, H], [0.25, H - 0.1], [0, H - 0.1]]), POT, POTAT);
    pot.add(ring(0.31, 0.275, 0.09, 0.02), BAND, [POTAT[0], 0.18, POTAT[2]], [0, 0, 0], 1, true);
    pot.add(ring(0.325, 0.262, 0.045, 0.018), STEEL, [POTAT[0], H - 0.008, POTAT[2]]);
    pot.add(can(0.256, 0.02, 0), SOUP, [POTAT[0], H - 0.075, POTAT[2]]);
    for (const [x, z] of [[0.07, -0.08], [-0.04, -0.14], [0.12, 0.04]]) pot.add(ball(0.036), PEA, [POTAT[0] + x, H - 0.062, POTAT[2] + z], [0, 0, 0], 1, true);
    for (const s of [-1, 1]) pot.add(tube([[s * 0.29, H - 0.07, -0.085], [s * 0.38, H - 0.075, -0.05], [s * 0.38, H - 0.075, 0.05], [s * 0.29, H - 0.07, 0.085]], 0.028, 0.028, { sides: 8 }), DARK, [POTAT[0], 0, POTAT[2]]);
    // The lid: a high red dome, a thick steel rim, an arched handle of wood on two steel feet, and a shine.
    l.add(lathe([[0, -0.015], [R - 0.03, -0.015], [R - 0.04, 0.035, 0.02], [0.28, 0.13, 0.15], [0, 0.17]], undefined, 1, 3), RED);
    l.add(ring(R, R - 0.065, 0.056, 0.024), STEEL);
    for (const s of [-1, 1]) l.add(can(0.038, 0.07, 0.012), STEEL, [s * 0.13, 0.17, 0]);
    l.add(tube([[-0.15, 0.19, 0], [-0.11, 0.29, 0], [0, 0.32, 0], [0.11, 0.29, 0], [0.15, 0.19, 0]], 0.047, 0.047, { sides: 10 }), WOOD);
    l.add(ball(1, 8), WHITE, [-0.2, 0.118, 0.11], [0, 0, -22], [0.085, 0.012, 0.035], true);
    lid.join(l, LEAN, [TIP, 0, 0]);
    return { pot, lid };
  },
  from: { lid: LEAN },
  act(p, t) {
    const on = ease.inOut(ramp(t, 0.06, 0.36)) - ease.inOut(ramp(t, 0.7, 0.96)), arc = Math.sin(Math.PI * ramp(t, 0.06, 0.36)) + Math.sin(Math.PI * ramp(t, 0.7, 0.96));
    const clang = 1 - ramp(t, 0.36, 0.66), ringing = t > 0.36 && t < 0.66 ? clang * clang : 0;
    p.lid.position.set(LEAN[0] + (ON[0] - LEAN[0]) * on, LEAN[1] + (ON[1] - LEAN[1]) * on + 0.36 * arc, LEAN[2] + (ON[2] - LEAN[2]) * on);
    // Flat on the pot, it rolls round on its rim like a dropped coin before it lies still.
    p.lid.rotation.set(-A * on + 0.2 * ringing * Math.sin(t * 60), 0, 0.2 * ringing * Math.cos(t * 60));
    p.pot.scale.set(1 + 0.05 * ringing * Math.abs(Math.sin(t * 60)), 1, 1 + 0.05 * ringing * Math.abs(Math.sin(t * 60)));
  },
  long: 2.2, sound: "clank", view: [-14, 24],
};
