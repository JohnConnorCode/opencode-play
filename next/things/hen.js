/* A hen with a tall red comb and a high tail: she pecks, hops up and there is an egg. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const WHITE = like(C.cream, { r: 0.55 }), TAIL = like(C.orange, "#d9702a"), RED = C.red, BEAK = like(C.yellow, "#ffb012"), EYE = like(C.glass, "#10131f"), GLINT = like(like(C.white, "#ffffff"), { g: 0.12 }), EGG = like(C.skin, "#ffd9a0");
const NECK = [0, 0.56, 0.2], EGG_AT = [0, 0.36, -0.08];
export default {
  parts() {
    const body = new Part(), head = new Part(), egg = new Part();
    body.add(ball(1, 18), WHITE, [0, 0.47, -0.04], [-12, 0, 0], [0.27, 0.25, 0.36]);
    for (const [y, a, long] of [[0.72, -24, 0.24], [0.66, -48, 0.23], [0.56, -70, 0.2]]) body.add(ball(1, 12), TAIL, [0, y, -0.38 - (a < -30 ? 0.04 : 0)], [a, 0, 0], [0.075, long, 0.075]);
    for (const s of [-1, 1]) {
      body.add(ball(1, 12), WHITE, [s * 0.25, 0.49, -0.07], [-18, 0, 0], [0.07, 0.15, 0.22]);
      body.add(can(0.03, 0.24, 0.008, 8), BEAK, [s * 0.11, 0.13, 0.0]);
      for (const a of [-35, 0, 35]) body.add(box(0.04, 0.035, 0.14, 0, 0), BEAK, [s * 0.11 + Math.sin((a * Math.PI) / 180) * 0.06, 0.018, Math.cos((a * Math.PI) / 180) * 0.06], [0, a, 0]);
    }
    head.add(ball(1, 12), WHITE, [0, 0.66, 0.24], [30, 0, 0], [0.15, 0.2, 0.14]);
    head.add(ball(0.165, 16), WHITE, [0, 0.82, 0.3]);
    for (const [y, z, r] of [[0.975, 0.38, 0.062], [1.01, 0.29, 0.075], [0.975, 0.2, 0.06]]) head.add(ball(1, 10), RED, [0, y, z], [0, 0, 0], [r * 0.55, r, r]);
    head.add(lathe([[0, 0], [0.07, 0, 0.015], [0, 0.15]], 12), BEAK, [0, 0.81, 0.44], [96, 0, 0]);
    head.add(ball(1, 10), RED, [0, 0.71, 0.44], [0, 0, 0], [0.038, 0.075, 0.038]);
    for (const s of [-1, 1]) head.add(ball(1, 10), EYE, [s * 0.14, 0.855, 0.37], [0, s * 40, 0], [0.038, 0.048, 0.025], true).add(ball(0.012, 6), GLINT, [s * 0.155 + 0.008, 0.875, 0.39], [0, 0, 0], 1, true);
    egg.add(ball(1, 14), EGG, EGG_AT, [0, 0, 0], [0.11, 0.14, 0.11]);
    return { body, head, egg };
  },
  from: { head: NECK, egg: EGG_AT },
  act(p, t) {
    const peck = Math.sin(Math.PI * ramp(t, 0.04, 0.2)) + Math.sin(Math.PI * ramp(t, 0.22, 0.38)), up = ease.out(ramp(t, 0.42, 0.56)) - ease.in(ramp(t, 0.84, 0.98));
    p.body.position.y = 0.26 * up; p.body.rotation.z = 0.08 * Math.sin(t * Math.PI * 12) * up;
    p.head.position.y = NECK[1] + 0.26 * up;
    p.head.rotation.x = 0.85 * peck - 0.3 * up;
    // The egg lies under her and slides to the front where he sees it.
    const out = ease.back(ramp(t, 0.5, 0.66)) - ease.inOut(ramp(t, 0.84, 0.96));
    p.egg.position.set(0, EGG_AT[1] - 0.22 * Math.min(1, out * 1.5), EGG_AT[2] + 0.42 * out);
    p.egg.rotation.z = 0.3 * Math.sin(t * Math.PI * 14) * out;
  },
  long: 2.4, sound: "hen", view: [62, 12],
};
