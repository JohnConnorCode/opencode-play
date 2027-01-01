/* A puppy standing, long ears and tongue out: it barks up twice and wags. */
import { C, like } from "../engine/colors.js";
import { Part, ball, can, plate, ring, taper } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const FUR = like(like(C.yellow, "#eaa64c"), { r: 0.6 }), BROWN = like(C.brown, "#7c4620"), CREAM = like(C.cream, { r: 0.6 }), PINK = like(C.pink, "#f26d72"), EYE = like(C.glass, "#10131f"), GLINT = like(like(C.white, "#ffffff"), { g: 0.12 }), RED = C.red, GOLD = like(C.brass, "#ffc02a");
const NECK = [0, 0.54, 0.16], ROOT = [0, 0.45, -0.38];
export default {
  parts() {
    const body = new Part(), head = new Part(), tail = new Part();
    body.add(ball(1, 16), FUR, [0, 0.39, -0.12], [0, 0, 0], [0.22, 0.2, 0.33]);
    body.add(ball(1, 12), CREAM, [0, 0.38, 0.09], [0, 0, 0], [0.155, 0.17, 0.13]);
    body.add(ball(1, 10), BROWN, [0.07, 0.52, -0.2], [0, 0, -20], [0.13, 0.08, 0.16], true);
    for (const x of [-0.135, 0.135]) for (const z of [0.09, -0.3]) {
      body.add(can(0.072, 0.3, 0.035, 10), FUR, [x, 0.19, z]);
      body.add(ball(1, 10), CREAM, [x, 0.052, z + 0.035], [0, 0, 0], [0.09, 0.055, 0.11]);
    }
    body.add(ring(0.16, 0.11, 0.07, 0.025, 12), RED, [0, 0.55, 0.16], [30, 0, 0]);
    body.add(can(0.05, 0.025, 0.008, 10), GOLD, [0, 0.47, 0.29], [75, 0, 0]);
    head.add(ball(1, 18), FUR, [0, 0.74, 0.2], [0, 0, 0], [0.24, 0.225, 0.22]);
    head.add(ball(1, 12), CREAM, [0, 0.67, 0.39], [0, 0, 0], [0.135, 0.105, 0.17]);
    head.add(ball(1, 10), EYE, [0, 0.725, 0.555], [0, 0, 0], [0.068, 0.05, 0.045]).add(ball(0.014, 6), GLINT, [0.024, 0.75, 0.593], [0, 0, 0], 1, true);
    head.add(plate([[-0.055, -0.15, 0.055], [0.055, -0.15, 0.055], [0.055, 0, 0.01], [-0.055, 0, 0.01]], 0.028, 0.012, { rim: 1 }), PINK, [0, 0.6, 0.49], [-28, 0, 0]);
    head.add(ball(1, 10), BROWN, [0.095, 0.8, 0.37], [0, 20, 0], [0.085, 0.095, 0.04], true);
    for (const s of [-1, 1]) {
      head.add(ball(1, 12), BROWN, [s * 0.255, 0.68, 0.19], [0, 0, s * 20], [0.075, 0.215, 0.12]);
      head.add(ball(1, 10), EYE, [s * 0.095, 0.8, 0.405], [0, 0, 0], [0.042, 0.052, 0.03], true);
      head.add(ball(0.014, 6), GLINT, [s * 0.095 + 0.015, 0.822, 0.433], [0, 0, 0], 1, true);
    }
    tail.add(taper(can(0.065, 0.36, 0.03, 10), 0.36, 0.55), FUR, [0, 0.6, -0.45], [-28, 0, 0]).add(ball(0.042, 10), CREAM, [0, 0.76, -0.535]);
    return { body, head, tail };
  },
  from: { head: NECK, tail: ROOT },
  act(p, t) {
    const bark = Math.sin(Math.PI * ramp(t, 0.12, 0.36)) + Math.sin(Math.PI * ramp(t, 0.48, 0.72)), crouch = Math.sin(Math.PI * ramp(t, 0, 0.14)) * 0.05;
    const hop = bark * 0.07 - crouch;
    p.body.position.y = hop; p.head.position.y = NECK[1] + hop + bark * 0.03; p.tail.position.y = ROOT[1] + hop;
    p.head.rotation.x = -0.34 * bark + crouch * 2;
    p.tail.rotation.z = 0.75 * Math.sin(t * Math.PI * 12) * (ease.out(ramp(t, 0, 0.15)) - ease.inOut(ramp(t, 0.82, 1)));
  },
  long: 1.8, sound: "dog", view: [38, 14],
};
