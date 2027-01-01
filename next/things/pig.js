/* A round pink pig with a curly tail: it jumps and shakes all over. */
import { C, like } from "../engine/colors.js";
import { Part, ball, can, plate, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const PINK = like(C.pink, "#ffaaae"), DEEP = like(C.pink, "#f37c86"), HOOF = like(C.brown, "#8a4a3c"), EYE = like(C.glass, "#10131f"), GLINT = like(like(C.white, "#ffffff"), { g: 0.12 }), MUD = like(C.brown, "#a5683a");
const ROOT = [0, 0.53, -0.42];
export default {
  parts() {
    const body = new Part(), tail = new Part();
    body.add(ball(1, 20), PINK, [0, 0.48, -0.08], [0, 0, 0], [0.34, 0.31, 0.42]);
    body.add(ball(1, 18), PINK, [0, 0.62, 0.27], [0, 0, 0], [0.29, 0.27, 0.24]);
    body.add(can(0.14, 0.13, 0.045, 18), DEEP, [0, 0.57, 0.49], [90, 0, 0], [1.1, 1, 0.9]);
    for (const s of [-1, 1]) {
      body.add(ball(1, 8), HOOF, [s * 0.052, 0.57, 0.556], [0, 0, 0], [0.028, 0.045, 0.012], true);
      body.add(ball(1, 10), EYE, [s * 0.13, 0.72, 0.473], [0, 0, 0], [0.04, 0.048, 0.028], true).add(ball(0.013, 6), GLINT, [s * 0.13 + 0.013, 0.742, 0.5], [0, 0, 0], 1, true);
      body.add(plate([[-0.11, 0, 0.04], [0.11, 0, 0.04], [s * 0.07, 0.24, 0.05]], 0.06, 0.025, { rim: 1 }), DEEP, [s * 0.18, 0.82, 0.27], [32, 0, -s * 30]);
      for (const z of [0.2, -0.3]) body.add(can(0.085, 0.28, 0.04, 10), PINK, [s * 0.19, 0.2, z]).add(can(0.084, 0.07, 0.02, 10), HOOF, [s * 0.19, 0.035, z]);
    }
    body.add(ball(1, 10), MUD, [0.29, 0.52, -0.12], [0, 0, -18], [0.06, 0.1, 0.13], true);
    // The curl of its tail.
    tail.add(ring(0.13, 0.072, 0.055, 0.022, 14, 0.86, 0.2), DEEP, [0, 0.59, -0.485], [0, 0, 90], 1, true);
    tail.add(ball(0.03, 8), DEEP, [0, 0.53, -0.44]);
    return { body, tail };
  },
  from: { tail: ROOT },
  act(p, t) {
    const squat = Math.sin(Math.PI * ramp(t, 0, 0.16)) + Math.sin(Math.PI * ramp(t, 0.52, 0.68)), jump = Math.sin(Math.PI * ramp(t, 0.14, 0.54)) * 0.34;
    const shake = Math.sin(ramp(t, 0.62, 1) * Math.PI * 10) * Math.sin(Math.PI * ease.out(ramp(t, 0.62, 1)));
    p.body.position.y = jump;
    p.body.scale.set(1 + 0.08 * squat, 1 - 0.14 * squat, 1 + 0.08 * squat);
    p.body.rotation.set(-0.2 * Math.sin(Math.PI * 2 * ramp(t, 0.14, 0.54)), 0.16 * shake, 0.12 * shake);
    p.tail.position.y = ROOT[1] * (1 - 0.14 * squat) + jump;
    p.tail.rotation.set(0, 0.16 * shake, Math.sin(t * Math.PI * 10) * 0.5 * Math.sin(Math.PI * t));
  },
  long: 2, sound: "pig", view: [60, 14],
};
