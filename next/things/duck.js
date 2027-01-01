/* A yellow bath duck: it opens its bill to quack, and waddles. */
import { C, like } from "../engine/colors.js";
import { Part, ball, lathe, plate } from "../engine/shape.js";
import { ramp } from "../engine/move.js";
const YELLOW = like(C.yellow, "#ffd019"), DEEP = C.yellow, BILL = like(C.orange, "#ff7a14"), EYE = like(C.glass, "#10131f"), GLINT = like(like(C.white, "#ffffff"), { g: 0.12 });
const NECK = [0, 0.48, 0.14], JAW = [0, 0.7, 0.36];
export default {
  parts() {
    const body = new Part(), head = new Part(), bill = new Part();
    body.add(ball(1, 24), YELLOW, [0, 0.29, -0.04], [0, 0, 0], [0.34, 0.29, 0.44]);
    body.add(lathe([[0, 0], [0.19, 0, 0.08], [0.02, 0.29, 0.02], [0, 0.295]], 16), YELLOW, [0, 0.32, -0.32], [-52, 0, 0], [1, 1, 0.8]);
    for (const s of [-1, 1]) body.add(plate([[-0.22, 0.02, 0.12], [0.04, -0.13, 0.12], [0.27, 0.07, 0.02], [0.02, 0.11, 0.1]], 0.07, 0.03, { rim: 1, steps: 2 }), DEEP, [s * 0.32, 0.33, -0.03], [0, 90, 0]);
    head.add(ball(0.25, 24), YELLOW, [0, 0.75, 0.15]);
    for (const s of [-1, 1]) head.add(ball(1, 10), EYE, [s * 0.13, 0.81, 0.355], [0, s * 30, 0], [0.042, 0.055, 0.03], true).add(ball(0.015, 6), GLINT, [s * 0.135 + 0.012, 0.833, 0.39], [0, 0, 0], 1, true);
    head.add(ball(1, 16), BILL, [0, 0.725, 0.42], [-6, 0, 0], [0.135, 0.045, 0.15]);
    for (const [x, a] of [[-0.03, 22], [0.03, -22]]) head.add(ball(1, 8), YELLOW, [x, 1.02, 0.15], [0, 0, a], [0.022, 0.07, 0.022], true);
    bill.add(ball(1, 14), BILL, [0, 0.68, 0.41], [6, 0, 0], [0.105, 0.033, 0.12]);
    return { body, head, bill };
  },
  from: { head: NECK, bill: JAW },
  act(p, t) {
    const quack = Math.sin(Math.PI * ramp(t, 0.1, 0.32)) + Math.sin(Math.PI * ramp(t, 0.4, 0.62)), all = Math.sin(Math.PI * t);
    const waddle = Math.sin(ramp(t, 0.55, 1) * Math.PI * 4) * Math.sin(Math.PI * ramp(t, 0.55, 1)), lean = 0.17 * waddle;
    const hop = 0.08 * Math.abs(waddle) + 0.025 * quack, turn = 0.45 * Math.sin(Math.PI * 2 * ramp(t, 0.55, 1)) * all;
    p.body.position.y = hop; p.body.rotation.set(0, turn, lean);
    p.head.position.set(NECK[0], NECK[1], NECK[2]).applyEuler(p.body.rotation);
    p.head.position.y += hop;
    p.head.rotation.set(-0.2 * quack, turn, lean);
    // The lower bill hangs on the head and drops open.
    p.bill.position.set(JAW[0] - NECK[0], JAW[1] - NECK[1], JAW[2] - NECK[2]).applyEuler(p.head.rotation).add(p.head.position);
    p.bill.rotation.set(-0.2 * quack + 0.65 * quack, turn, lean);
  },
  long: 2.2, sound: "quack", view: [56, 12],
};
