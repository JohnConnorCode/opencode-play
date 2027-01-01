/* An octopus: eight curling arms that wave. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, lathe, ring } from "../engine/shape.js";
import { Vector3 } from "../engine/three.js";
import { ease, ramp } from "../engine/move.js";
const SKIN = like(C.deep, "#f4603c"), CUP = like(C.skin, "#ffd2b0"), EYE = like(C.glass, "#10131f"), WHITE = C.white, INK = like(C.dark, "#7a1e12");
// An arm: out from under the head, along the floor, its tip curled up.
const at = (p, u) => p[0].map((_, i) => (1 - u) ** 3 * p[0][i] + 3 * u * (1 - u) ** 2 * p[1][i] + 3 * u * u * (1 - u) * p[2][i] + u ** 3 * p[3][i]);
const arm = (p) => bend(lathe([[0, 0], ...Array.from({ length: 9 }, (_, i) => [1, i / 8]), [0, 1]], 6), ([x, y, z]) => {
  const way = new Vector3(...at(p, Math.min(1, y + 0.02))).sub(new Vector3(...at(p, Math.max(0, y - 0.02)))).normalize();
  const ref = Math.abs(way.z) > 0.8 ? new Vector3(1, 0, 0) : new Vector3(0, 0, 1), n = ref.addScaledVector(way, -ref.dot(way)).normalize(), m = n.clone().cross(way), r = 0.085 - 0.06 * y;
  return new Vector3(...at(p, y)).addScaledVector(n, x * r).addScaledVector(m, z * r).toArray();
});
const SLIM = 0.94;
const ARMS = [
  [[0.1, 0.3, 0.14], [0.12, -0.02, 0.3], [0.16, 0.06, 0.46], [0.24, 0.17, 0.4]],
  [[0.17, 0.32, 0.08], [0.33, -0.04, 0.2], [0.55, 0.0, 0.28], [0.46, 0.22, 0.28]],
  [[0.19, 0.34, -0.03], [0.38, 0.1, -0.02], [0.66, -0.02, 0.0], [0.56, 0.3, 0.02]],
  [[0.13, 0.33, -0.12], [0.27, 0.0, -0.3], [0.45, 0.04, -0.34], [0.38, 0.2, -0.28]],
];
export default {
  parts() {
    const head = new Part(), right = new Part(), left = new Part();
    head.add(lathe([[0, 0.2], [0.2, 0.24, 0.1], [0.24, 0.38, 0.1], [0.34, 0.6, 0.2], [0.28, 0.9, 0.2], [0, 0.98]], 22, 1, 2), SKIN);
    for (const s of [-1, 1]) {
      head.add(ball(0.1, 12), WHITE, [s * 0.12, 0.53, 0.25]).add(ball(0.058, 10), EYE, [s * 0.115, 0.53, 0.33]).add(ball(0.018, 6), WHITE, [s * 0.115 + 0.022, 0.558, 0.38]);
    }
    head.add(ring(0.07, 0.048, 0.02, 0, 10, 0.4, -0.2), INK, [0, 0.44, 0.318], [90, 0, 0], 1, true);
    for (const [part, s] of [[right, 1], [left, -1]]) for (const p of ARMS) {
      const line = p.map(([x, y, z]) => [s * x * SLIM, y, z]);
      part.add(arm(line), SKIN, [0, 0, 0], [0, 0, 0], 1, true).add(ball(0.028, 6), SKIN, line[3]);
    }
    for (const [part, s] of [[right, 1], [left, -1]]) for (const u of [0.45, 0.62, 0.8]) { const [x, y, z] = at(ARMS[0], u); part.add(ball(0.022, 5), CUP, [s * x * SLIM, y + 0.06, z + 0.025], [0, 0, 0], 1, true); }
    return { head, right, left };
  },
  from: { right: [0.12, 0.3, 0], left: [-0.12, 0.3, 0] },
  act(p, t) {
    const all = Math.sin(Math.PI * t), swim = 0.22 * Math.sin(Math.PI * ramp(t, 0.12, 0.88)), pump = Math.sin(t * Math.PI * 6) * all;
    p.head.position.y = swim; p.head.scale.set(1 - 0.07 * pump, 1 + 0.08 * pump, 1 - 0.07 * pump);
    p.head.rotation.z = 0.1 * Math.sin(t * Math.PI * 4) * all;
    for (const [m, s] of [[p.right, 1], [p.left, -1]]) {
      m.position.set(s * 0.12, 0.3 + swim, 0);
      m.rotation.z = s * (0.45 * Math.sin(t * Math.PI * 6 - (s > 0 ? 0 : 1.6)) * all);
    }
  },
  long: 2.2, sound: "bloop", view: [0, 18],
};
