/* A nut in its cup: it cracks in two to show the kernel, and shuts again. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, lathe, plate } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const SHELL = like(C.orange, "#c9741f"), CAP = like(C.brown, "#8a4c1e"), BUMP = like(C.brown, "#a5642a"), IN = like(like(C.cream, "#ffe2ae"), { r: 0.6 }), KERNEL = like(C.yellow, "#f2b357"), GREEN = C.green, EYE = like(C.glass, "#10131f");
const nut = [[0, 0], [0.11, 0.015, 0.05], [0.31, 0.2, 0.2], [0.36, 0.44, 0.2], [0.3, 0.68, 0.06], [0, 0.68]];
const cup = [[0, 0.64], [0.38, 0.63, 0.04], [0.4, 0.73, 0.06], [0.29, 0.86, 0.12], [0.08, 0.92, 0.04], [0, 0.92]];
export default {
  parts() {
    const heart = new Part(), right = new Part(), left = new Part();
    heart.add(ball(1, 16), KERNEL, [0, 0.36, 0], [0, 0, 0], [0.22, 0.26, 0.2]);
    for (const s of [-1, 1]) heart.add(ball(1, 8), EYE, [s * 0.07, 0.42, 0.19], [0, 0, 0], [0.028, 0.036, 0.018], true);
    const leaf = plate([[0, -0.02], [0.18, -0.13, 0.12], [0.4, 0, 0.02], [0.18, 0.13, 0.12]], 0.025, 0.01, { rim: 1 });
    heart.add(leaf, GREEN, [0.04, 0.013, 0.1], [-90, 0, 18]);
    for (const [part, s] of [[right, 1], [left, -1]]) {
      const turn = [0, s > 0 ? 0 : 180, 0];
      part.add(lathe(nut, 14, 0.5), SHELL, [0, 0, 0], turn).add(lathe(cup, 14, 0.5), CAP, [0, 0, 0], turn);
      // The cut faces, pale inside.
      const face = [...nut.slice(1, -1), ...cup.slice(1, -1)].map(([x, y]) => [x * 0.93, y]);
      part.add(plate([[0, 0.02], ...face, [0, 0.9]], 0.012, 0, { rim: 1, steps: 1 }), IN, [s * 0.006, 0, 0], [0, -90, 0], 1, true);
      for (let row = 0; row < 3; row++) for (let i = 0; i < 6 - row; i++) {
        const a = ((i + 0.5) / (6 - row)) * Math.PI, r = [0.39, 0.345, 0.25][row], y = [0.69, 0.79, 0.865][row];
        part.add(box(0.06, 0.06, 0.06, 0, 0), BUMP, [s * Math.sin(a) * r, y, Math.cos(a) * r], [45, s * ((a * 180) / Math.PI), 45], 1, true);
      }
    }
    right.add(lathe([[0, 0], [0.045, 0, 0.02], [0.035, 0.16, 0.02], [0, 0.165]], 10), CAP, [0.03, 0.9, 0], [0, 0, -22]);
    return { heart, right, left };
  },
  from: { heart: [0, 0.36, 0] },
  act(p, t) {
    const shake = Math.sin(ramp(t, 0.02, 0.24) * Math.PI * 6) * Math.sin(Math.PI * ramp(t, 0.02, 0.24));
    const open = ease.back(ramp(t, 0.24, 0.42)) - ease.inOut(ramp(t, 0.72, 0.9));
    p.right.rotation.z = -0.68 * open + 0.09 * shake; p.left.rotation.z = 0.68 * open + 0.09 * shake;
    p.heart.position.y = 0.36 + 0.22 * Math.sin(Math.PI * ramp(t, 0.36, 0.74));
    p.heart.rotation.y = 0.5 * Math.sin(Math.PI * 4 * ramp(t, 0.36, 0.74));
  },
  long: 2.2, sound: "crack", view: [12, 12],
};
