/* A bright vest with big buttons on its hanger: it swings and a button flips. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, box, can, lathe, plate, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const CLOTH = like(C.teal, { r: 0.6 }), LINING = like(C.deepteal, { r: 0.75 }), TRIM = C.yellow, BUTTON = C.orange, CREAM = C.cream, WOOD = like(C.brown, "#c9853f"), STEEL = C.steel, NAVY = C.navy;
const HOOK = [0, 1.05, 0.06], F = 0.08; // F: everything stands this far forward.
// One front of the vest: shoulder, arm hole, side, hem, the point, the opening up to the neck.
const front = [[0.012, 0.05, 0.02], [0.1, -0.015, 0.02], [0.35, 0.06, 0.05], [0.33, 0.5, 0.06], [0.22, 0.6, 0.07], [0.2, 0.86, 0.03], [0.1, 0.9, 0.02], [0.012, 0.52, 0.03]];
const side = (s) => (s > 0 ? front.map(([x, y, r]) => [x, y, r]) : front.map(([x, y, r]) => [-x, y, r]).reverse());
export default {
  parts() {
    const stand = new Part(), vest = new Part(), button = new Part();
    // The stand: a foot and a post behind, with a peg for the hook.
    stand.add(can(0.24, 0.07, 0.025, 24), NAVY, [0, 0.035, -0.12]).add(can(0.028, 1.06, 0.008, 10), NAVY, [0, 0.58, -0.12]).add(ball(0.045, 10), TRIM, [0, 1.13, -0.12]);
    stand.add(can(0.018, 0.12, 0.005, 8), NAVY, [0, 1.05, -0.07], [90, 0, 0]);
    vest.add(plate([[-0.33, 0.06, 0.05], [0.33, 0.06, 0.05], [0.31, 0.52, 0.06], [0.21, 0.62, 0.06], [0.2, 0.87, 0.03], [-0.2, 0.87, 0.03], [-0.21, 0.62, 0.06], [-0.31, 0.52, 0.06]], 0.05, 0.015, { rim: 1, steps: 2 }), LINING, [0, 0.08, -0.035]);
    for (const s of [-1, 1]) {
      vest.add(plate(side(s), 0.07, 0.025, { rim: 1, steps: 2 }), CLOTH, [0, 0.08, 0.02]);
      vest.add(box(0.035, 0.42, 0.02, 0.008, 1), TRIM, [s * 0.058, 0.79, 0.058], [0, 0, -s * 13]);
      vest.add(box(0.19, 0.035, 0.03, 0.01, 1), TRIM, [s * 0.2, 0.3, 0.055]);
    }
    for (const y of [0.22, 0.54]) vest.add(can(0.052, 0.035, 0.012, 15), BUTTON, [0.065, y, 0.068], [90, 0, 0]).add(ring(0.022, 0.01, 0.01, 0, 8), NAVY, [0.065, y, 0.088], [90, 0, 0], 1, true);
    button.add(can(0.062, 0.035, 0.012, 18), BUTTON, [0.065, 0.39, 0.07], [90, 0, 0]);
    for (const [x, y] of [[-0.018, 0], [0.018, 0]]) button.add(ball(0.011, 6), NAVY, [0.065 + x, 0.39 + y, 0.09], [0, 0, 0], 1, true);
    button.add(box(0.036, 0.008, 0.006, 0, 0), CREAM, [0.065, 0.39, 0.096], [0, 0, 0], 1, true);
    // The hanger: two wooden arms and the metal hook over the peg.
    for (const s of [-1, 1]) vest.add(box(0.27, 0.045, 0.06, 0.02, 2), WOOD, [s * 0.11, 0.955, -0.005], [0, 0, -s * 14]);
    vest.add(can(0.012, 0.08, 0.003, 8), STEEL, [0, 1.02, -0.005]).add(ring(0.05, 0.032, 0.022, 0, 16, 0.72, -0.25), STEEL, [0, 1.1, -0.01], [90, 0, 0]);
    return { stand: new Part().join(stand, [0, 0, F]), vest: new Part().join(vest, [0, 0, F]), button: new Part().join(button, [0, 0, F]) };
  },
  from: { vest: HOOK, button: [0.065, 0.39, 0.07 + F] },
  act(p, t) {
    const all = Math.sin(Math.PI * t), a = 0.2 * Math.sin(t * Math.PI * 4) * (1 - t * 0.4) * Math.min(1, 6 * all);
    p.vest.rotation.z = a;
    // The button goes where the vest goes, and flips over twice.
    const dx = 0.065 - HOOK[0], dy = 0.39 - HOOK[1], pop = Math.sin(Math.PI * ramp(t, 0.28, 0.72));
    p.button.position.set(HOOK[0] + dx * Math.cos(a) - dy * Math.sin(a), HOOK[1] + dx * Math.sin(a) + dy * Math.cos(a), 0.07 + F + 0.08 * pop);
    p.button.rotation.set(Math.PI * 4 * ease.inOut(ramp(t, 0.28, 0.72)), 0, a);
  },
  long: 2.2, sound: "pop", view: [10, 12],
};
