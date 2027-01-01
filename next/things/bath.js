/* A white bath with golden feet, a shower curtain and a big yellow duck: the foam swells up and spills over. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, can, lathe, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const TUB = like(C.white, { r: 0.12 }), GOLD = like(C.brass, "#ffc22a"), WATER = like(like(C.sky, "#62d0ee"), { r: 0.06 }), FOAM = like(C.white, { r: 0.55, g: 0.12 }), DUCK = like(C.yellow, "#ffd015"), BEAK = C.orange, EYE = like(C.glass, "#10131f"), CURTAIN = like(C.red, { r: 0.6 }), STRIPE = like(C.cream, { r: 0.6 }), ROD = like(C.steel, "#d8dee8");
const LONG = 0.5, DEEP = 0.29, RIM = 0.5, DUCKY = [0.13, 0.5, 0.06];
export default {
  parts() {
    const bath = new Part(), foam = new Part(), duck = new Part();
    const oval = [1, 1, DEEP / LONG];
    bath.add(lathe([[0, 0.14], [0.34, 0.15, 0.08], [0.46, 0.3, 0.16], [LONG, RIM, 0.01], [LONG - 0.04, RIM], [0.42, 0.32], [0, 0.28]], 24), TUB, [0, 0, 0], [0, 0, 0], oval, true);
    bath.add(ring(LONG + 0.035, LONG - 0.045, 0.055, 0, 24), TUB, [0, RIM, 0], [0, 0, 0], oval, true);
    bath.add(lathe([[0, RIM - 0.085], [0.455, RIM - 0.085], [0, RIM - 0.07]], 18), WATER, [0, 0, 0], [0, 0, 0], oval, true);
    for (const x of [-0.31, 0.31]) for (const z of [-0.13, 0.13]) bath.add(lathe([[0, 0], [0.055, 0, 0.02], [0.03, 0.07, 0.03], [0.065, 0.17, 0.02], [0, 0.2]], 7), GOLD, [x, 0, z]);
    // The shower: a tall pipe at the left end, and a striped curtain drawn to the right.
    bath.add(can(0.02, 0.72, 0, 8), ROD, [-0.46, 0.83, -0.12]).add(can(0.018, 0.93, 0, 8), ROD, [0.01, 1.18, -0.12], [0, 0, 90]).add(lathe([[0, 0], [0.075, 0.005, 0.01], [0.02, 0.06], [0, 0.07]], 12), GOLD, [-0.33, 1.08, -0.12]);
    for (let i = 0; i < 5; i++) bath.add(can(0.036, 0.66, 0, 6), i % 2 ? STRIPE : CURTAIN, [0.24 + i * 0.058, 0.82, -0.12 - (i % 2) * 0.02]);
    for (const [x, y, z, r] of [[-0.33, 0, 0.05, 0.075], [-0.23, 0.03, -0.07, 0.085], [-0.2, 0, 0.1, 0.07], [-0.11, 0.01, 0.02, 0.08], [-0.05, -0.02, 0.12, 0.055], [-0.06, 0, -0.1, 0.07], [0.33, -0.01, -0.07, 0.07], [0.28, -0.03, 0.09, 0.05], [-0.39, -0.01, -0.05, 0.06], [-0.24, 0.09, 0.0, 0.055], [-0.13, 0.08, -0.03, 0.045]]) foam.add(ball(r, 6), FOAM, [x, RIM + y, z], [0, 0, 0], 1, true);
    const [x, y, z] = DUCKY;
    duck.add(ball(1, 12), DUCK, [x, y + 0.045, z], [0, 0, 0], [0.16, 0.11, 0.11]);
    duck.add(ball(0.09, 10), DUCK, [x - 0.07, y + 0.2, z + 0.03]);
    duck.add(lathe([[0, 0], [0.042, 0.006], [0, 0.08]], 8), BEAK, [x - 0.14, y + 0.18, z + 0.06], [0, -16, 90], [0.6, 1, 1.2], true);
    for (const s of [-1, 1]) duck.add(ball(0.016, 6), EYE, [x - 0.1 + (s > 0 ? 0 : 0.01), y + 0.23, z + 0.03 + s * 0.072], [0, 0, 0], 1, true);
    duck.add(lathe([[0, 0], [0.06, 0.01, 0.02], [0, 0.11]], 8), DUCK, [x + 0.12, y + 0.07, z], [0, 0, -52]);
    return { bath, foam, duck };
  },
  from: { foam: [0, RIM - 0.08, 0], duck: DUCKY },
  act(p, t) {
    const swell = ease.out(ramp(t, 0.06, 0.52)) - ease.inOut(ramp(t, 0.72, 0.96)), all = Math.sin(Math.PI * t), bob = Math.sin(t * Math.PI * 8) * all;
    p.foam.scale.set(1 + 0.34 * swell, 1 + 0.55 * swell, 1 + 0.6 * swell);
    p.foam.position.y = RIM - 0.08 + 0.06 * swell;
    p.duck.position.set(DUCKY[0] + 0.05 * swell, DUCKY[1] + 0.2 * swell + 0.025 * bob, DUCKY[2] + 0.03 * swell);
    p.duck.rotation.set(0, 0.5 * Math.sin(ramp(t, 0.3, 0.9) * Math.PI * 2), 0.16 * bob);
  },
  long: 2.4, sound: "splash", view: [0, 18],
};
