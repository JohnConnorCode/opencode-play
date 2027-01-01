/* An ant with a crumb: she lifts it high over her head and marches. */
import { C, like } from "../engine/colors.js";
import { Part, ball, lump, tube } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const SHELL = C.dark, LEG = like(C.brown, "#4c1a14"), WHITE = C.white, EYE = like(C.glass, "#10131f"), CRUMB = like(like(C.yellow, "#f5b648"), { r: 0.8 }), CHIP = like(C.brown, "#6e3a1c");
const CRUMB_AT = [0, 0.13, 0.465];
export default {
  parts() {
    const body = new Part(), crumb = new Part();
    // A round bar from one joint to the next.
    const limb = (a, b, thick) => body.add(tube([a, b], thick * 0.56, thick * 0.5, { sides: 6, smooth: 0 }), LEG, [0, 0, 0], [0, 0, 0], 1, true);
    body.add(ball(1, 18), SHELL, [0, 0.45, -0.31], [22, 0, 0], [0.22, 0.2, 0.28]);
    body.add(ball(0.055, 8), LEG, [0, 0.39, -0.08]);
    body.add(ball(1, 14), SHELL, [0, 0.39, 0.06], [0, 0, 0], [0.12, 0.12, 0.17]);
    body.add(ball(1, 18), SHELL, [0, 0.55, 0.3], [0, 0, 0], [0.21, 0.19, 0.19]);
    for (const s of [-1, 1]) {
      body.add(ball(0.072, 10), WHITE, [s * 0.11, 0.6, 0.45]).add(ball(0.04, 8), EYE, [s * 0.125, 0.6, 0.51]).add(ball(0.012, 6), WHITE, [s * 0.14, 0.62, 0.548]);
      limb([s * 0.08, 0.7, 0.35], [s * 0.24, 0.87, 0.36], 0.03);
      limb([s * 0.24, 0.87, 0.36], [s * 0.34, 0.86, 0.5], 0.03);
      body.add(ball(0.035, 8), LEG, [s * 0.34, 0.86, 0.51]);
      for (const [z, reach] of [[0.13, 0.26], [0.04, 0.02], [-0.05, -0.27]]) {
        const hip = [s * 0.07, 0.37, z], knee = [s * 0.29, 0.45, z + reach * 0.55], foot = [s * 0.37, 0.035, z + reach];
        limb(hip, knee, 0.05); limb(knee, foot, 0.04);
        body.add(ball(0.035, 6), LEG, foot);
      }
    }
    // A round crumb of cookie with chocolate drops.
    crumb.add(lump(0.135, { seg: 20, swell: 0.16, lumps: 11, seed: 4, flat: 0.86 }), CRUMB, CRUMB_AT, [0, 20, 8]);
    for (const [x, y, z] of [[-0.07, 0.04, 0.12], [0.06, -0.02, 0.11], [0.02, 0.11, 0], [0.13, 0.02, -0.02]]) crumb.add(ball(0.028, 8), CHIP, [x, CRUMB_AT[1] + y, CRUMB_AT[2] + z], [0, 0, 0], 1, true);
    return { body, crumb };
  },
  from: { crumb: CRUMB_AT },
  act(p, t) {
    const up = ease.back(ramp(t, 0.1, 0.34)) - ease.inOut(ramp(t, 0.78, 0.96)), march = Math.sin(Math.PI * ramp(t, 0.3, 0.8)), step = Math.sin(t * Math.PI * 16);
    p.body.position.set(0, 0.06 * march * Math.abs(step), 0);
    p.body.rotation.set(-0.12 * Math.sin(Math.PI * ramp(t, 0, 0.14)) * -1, 0.14 * march * step, 0.05 * march * step);
    p.crumb.position.set(0, CRUMB_AT[1] + 0.74 * Math.max(0, up) + p.body.position.y, CRUMB_AT[2] - 0.18 * up);
    p.crumb.rotation.z = 0.2 * march * step;
  },
  long: 2.4, sound: "tiptap", view: [58, 16],
};
