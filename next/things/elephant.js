/* An elephant with great ears and a long trunk: it lifts the trunk and sprays.
   New sound "trumpet": a short, cheerful elephant trumpet. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, lathe, tube } from "../engine/shape.js";
import { Vector3 } from "../engine/three.js";
import { ease, ramp } from "../engine/move.js";
// Blue, as a toy elephant is: the grey of a real one is a grey box here.
const SKIN = like(C.sky, "#6fa8d8"), PINK = like(like(C.pink, "#f4a3a0"), { r: 0.55 }), NAIL = C.cream, EYE = like(C.glass, "#10131f"), WHITE = like(like(C.white, "#ffffff"), { g: 0.12 }), WATER = like(like(C.sky, "#8fdcff"), { r: 0.1, g: 0.12 });
const BLANKET = C.red, GOLD = C.yellow;
const FACE = [0, 0.72, 0.09], ROOT = [0, 0.66, 0.25];
const at = (u) => [0, 0, 0].map((_, i) => { const p = [ROOT, [0, 0.44, 0.48], [0, 0.04, 0.36], [0.05, 0.22, 0.54]]; return (1 - u) ** 3 * p[0][i] + 3 * u * (1 - u) ** 2 * p[1][i] + 3 * u * u * (1 - u) * p[2][i] + u ** 3 * p[3][i]; });
export default {
  parts() {
    const body = new Part(), trunk = new Part(), water = new Part();
    body.add(ball(1, 14), SKIN, [0, 0.5, -0.21], [0, 0, 0], [0.31, 0.29, 0.32]);
    for (const x of [-0.2, 0.2]) for (const z of [-0.05, -0.39]) {
      body.add(lathe([[0, 0], [0.125, 0, 0.035], [0.1, 0.1], [0.108, 0.42], [0, 0.42]]), SKIN, [x * 0.92, 0, z]);
      if (z > -0.2) for (const dx of [-0.045, 0.045]) body.add(ball(1, 6), NAIL, [x * 0.92 + dx, 0.048, z + 0.108], [0, 0, 0], [0.03, 0.036, 0.018], true);
    }
    // A red blanket with gold drops over the back, and a little tail with its tuft.
    body.add(ball(1, 12), BLANKET, [0, 0.535, -0.23], [0, 0, 0], [0.328, 0.268, 0.215]);
    for (const s of [-1, 1]) { for (const dz of [-0.085, 0.085]) body.add(ball(1, 7), GOLD, [s * 0.316, 0.45, -0.23 + dz], [0, 0, 0], [0.022, 0.034, 0.034], true); }
    body.add(tube([[0, 0.56, -0.5], [0, 0.46, -0.555], [0, 0.34, -0.54]], 0.028, 0.018, { sides: 8, smooth: 3 }), SKIN).add(ball(1, 8), PINK, [0, 0.31, -0.537], [0, 0, 0], [0.038, 0.055, 0.038], true);
    const [x, y, z] = FACE;
    body.add(ball(1, 16), SKIN, [x, y + 0.02, z], [0, 0, 0], [0.27, 0.26, 0.22]);
    for (const s of [-1, 1]) {
      body.add(ball(1, 12), SKIN, [s * 0.383, y + 0.02, z - 0.07], [0, s * 14, -s * 8], [0.22, 0.28, 0.05]);
      body.add(ball(1, 9), PINK, [s * 0.393, y + 0.01, z - 0.02], [0, s * 14, -s * 8], [0.15, 0.2, 0.022], true);
      body.add(ball(1, 8), EYE, [s * 0.12, y + 0.07, z + 0.2], [0, 0, 0], [0.038, 0.048, 0.026], true).add(ball(0.012, 5), WHITE, [s * 0.12 + 0.012, y + 0.09, z + 0.228], [0, 0, 0], 1, true);
      body.add(tube([[s * 0.11, y - 0.12, z + 0.16], [s * 0.15, y - 0.24, z + 0.24], [s * 0.17, y - 0.24, z + 0.34]], 0.038, 0.014, { sides: 8, smooth: 3 }), NAIL, [0, 0, 0], [0, 0, 0], 1, true);
    }
    // The trunk: thick at the face, thin at its curled end, with folds.
    trunk.add(bend(lathe([[0, 0], ...Array.from({ length: 11 }, (_, i) => [1, i / 10]), [0, 1]], 10), ([px, py, pz]) => {
      const way = new Vector3(...at(Math.min(1, py + 0.02))).sub(new Vector3(...at(Math.max(0, py - 0.02)))).normalize(), side = new Vector3(1, 0, 0), up = side.clone().cross(way), r = 0.11 - 0.055 * py;
      return new Vector3(...at(py)).addScaledVector(side, px * r).addScaledVector(up, pz * r).toArray();
    }), SKIN, [0, 0, 0], [0, 0, 0], 1, true);
    trunk.add(ball(0.058, 10), SKIN, at(1), [0, 0, 0], 1, true);
    // The water waits inside the end of the trunk.
    const tip = at(0.97);
    for (const [dx, dy, r] of [[0, 0, 0.026], [0.035, 0.01, 0.018], [-0.035, -0.005, 0.02], [0.008, 0.035, 0.016], [-0.016, 0.022, 0.015]]) water.add(ball(r, 6), WATER, [tip[0] + dx, tip[1] + dy, tip[2] - 0.01], [0, 0, 0], 1, true);
    return { body, trunk, water };
  },
  from: { trunk: ROOT, water: at(0.97) },
  act(p, t) {
    const up = ease.inOut(ramp(t, 0.04, 0.34)) - ease.inOut(ramp(t, 0.74, 0.98)), spray = Math.sin(Math.PI * ramp(t, 0.32, 0.76));
    p.trunk.rotation.x = -1.9 * up;
    // Where the end of the trunk is now, and the drops that fly from there.
    const tip = at(0.97), dy = tip[1] - ROOT[1], dz = tip[2] - ROOT[2], a = -1.9 * up;
    p.water.position.set(tip[0], ROOT[1] + dy * Math.cos(a) - dz * Math.sin(a) + 0.2 * spray, ROOT[2] + dy * Math.sin(a) + dz * Math.cos(a));
    p.water.scale.setScalar(1 + 2.4 * spray);
    p.water.rotation.y = 4 * spray;
    p.body.scale.set(1, 1 + 0.025 * Math.sin(t * Math.PI * 4) * Math.sin(Math.PI * t), 1);
  },
  long: 2.2, sound: "trumpet", view: [18, 14],
};
