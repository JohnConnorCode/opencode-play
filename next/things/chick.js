/* A yellow chick just out of its egg: the cap flies off, it hops up and flaps. */
import { C, like } from "../engine/colors.js";
import { Part, ball, lathe, plate } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const DOWN = like(like(C.yellow, "#ffd92e"), { r: 0.7 }), WING = like(C.yellow, { r: 0.7 }), SHELL = C.white, BILL = like(C.orange, "#ff7a14"), EYE = like(C.glass, "#10131f"), GLINT = like(like(C.white, "#ffffff"), { g: 0.12 });
const RIM = 0.33, R = 0.37, CAP = [0, 0.99, -0.02];
// The broken edge: a tooth of shell, pointing up (1) or down (-1), all round at height y.
const teeth = (p, y, r, way, n) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, w = (Math.PI * r) / n + 0.008; p.add(plate([[-w, -0.02 * way, 0.008], [w, -0.02 * way, 0.008], [0, 0.11 * way, 0.012]][way > 0 ? "slice" : "reverse"](), 0.022, 0.008, { rim: 1, steps: 1 }), SHELL, [Math.sin(a) * (r - 0.012), y, Math.cos(a) * (r - 0.012)], [0, (a * 180) / Math.PI, 0], 1, true); } };
export default {
  parts() {
    const shell = new Part(), chick = new Part(), cap = new Part();
    shell.add(lathe([[0, 0], [0.17, 0, 0.1], [0.34, 0.14, 0.14], [R, RIM], [R - 0.025, RIM], [0.3, 0.2], [0, 0.1]], 22), SHELL);
    teeth(shell, RIM, R, 1, 13);
    chick.add(ball(1, 18), DOWN, [0, 0.39, 0], [0, 0, 0], [0.29, 0.25, 0.27]);
    chick.add(ball(0.245, 18), DOWN, [0, 0.69, 0.03]);
    for (const s of [-1, 1]) {
      chick.add(ball(1, 12), WING, [s * 0.31, 0.48, 0.03], [0, 0, s * 38], [0.065, 0.16, 0.12]);
      chick.add(ball(1, 12), EYE, [s * 0.095, 0.74, 0.25], [0, s * 20, 0], [0.042, 0.055, 0.03], true).add(ball(0.015, 6), GLINT, [s * 0.095 + 0.014, 0.765, 0.284], [0, 0, 0], 1, true);
    }
    chick.add(lathe([[0, 0], [0.072, 0, 0.012], [0, 0.11]], 4), BILL, [0, 0.665, 0.25], [96, 0, 0], [1.1, 1, 0.8]);
    for (const [x, a] of [[-0.04, 30], [0, 0], [0.04, -30]]) chick.add(ball(1, 8), DOWN, [x, 0.95, 0.02], [0, 0, a], [0.018, 0.065, 0.018], true);
    // The top of the egg, still on its head.
    cap.add(lathe([[0.215, 0.89], [0.17, 0.99, 0.08], [0, 1.045]], 22), SHELL);
    teeth(cap, 0.89, 0.215, -1, 9);
    return { shell, chick, cap };
  },
  from: { chick: [0, 0.14, 0], cap: CAP },
  act(p, t) {
    const duck = Math.sin(Math.PI * ramp(t, 0, 0.16)), up = ease.back(ramp(t, 0.16, 0.38)) - ease.in(ramp(t, 0.68, 0.84)), thud = Math.sin(Math.PI * ramp(t, 0.84, 0.96));
    const flap = Math.sin(t * Math.PI * 22) * Math.sin(Math.PI * ramp(t, 0.3, 0.72));
    p.chick.position.y = 0.14 + 0.24 * up - 0.03 * duck;
    p.chick.rotation.set(0, 0, 0.17 * flap);
    p.chick.scale.set(1 + 0.09 * Math.abs(flap), 1 - 0.08 * duck, 1);
    const fly = ease.out(ramp(t, 0.12, 0.34)) - ease.inOut(ramp(t, 0.74, 0.92));
    p.cap.position.set(0.4 * fly, CAP[1] + 0.14 * fly - 0.07 * duck, CAP[2]);
    p.cap.rotation.z = -1.5 * fly;
    p.shell.rotation.z = 0.06 * Math.sin(t * Math.PI * 14) * duck + 0.05 * thud * Math.sin(t * 90);
  },
  long: 2.4, sound: "peep", view: [16, 14],
};
