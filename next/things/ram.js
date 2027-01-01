/* A ram: thick wool and great curled horns. It puts its head down and butts, and stars fly. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, box, can, lathe, ring } from "../engine/shape.js";
import { Vector3 } from "../engine/three.js";
import { ease, ramp } from "../engine/move.js";
const WOOL = like(C.white, { r: 0.8 }), FACE = like(C.brown, "#5a3d30"), HORN = like(C.yellow, "#e2a44a"), RIDGE = like(C.brown, "#b97a2a"), HOOF = like(C.hole, "#24170f"), EYE = like(C.glass, "#10131f"), WHITE = like(C.white, { g: 0.12 }), GOLD = like(C.yellow, { g: 0.12 });
const NECK = [0, 0.56, 0.18];
// A horn: from the top of the head out, down, round and forward again, thinner all the way.
const curl = (s) => bend(lathe([[0, 0], ...Array.from({ length: 15 }, (_, i) => [1, i / 14]), [0, 1]], 7), ([px, py, pz]) => {
  const at = (u) => { const a = u * Math.PI * 2.5, r = 0.165 * (1 - 0.55 * u); return new Vector3(s * (0.22 + Math.sin(a) * r), 0.71 + Math.cos(a) * r, 0.25 + 0.16 * u); };
  const u = Math.min(1, Math.max(0, py)), way = at(Math.min(1, u + 0.015)).sub(at(Math.max(0, u - 0.015))).normalize(), z = new Vector3(0, 0, 1), n = z.addScaledVector(way, -way.z).normalize(), m = way.clone().cross(n), thick = 0.072 - 0.052 * u + 0.006 * Math.sin(u * 46) * (1 - u);
  return at(u).addScaledVector(n, pz * thick).addScaledVector(m, px * thick).toArray();
});
export default {
  parts() {
    const body = new Part(), head = new Part(), stars = new Part();
    body.add(ball(1, 12), WOOL, [0, 0.47, -0.12], [0, 0, 0], [0.31, 0.27, 0.34]);
    for (const [x, y, z, r] of [[-0.24, 0.55, 0.04, 0.14], [0.24, 0.55, 0.04, 0.14], [-0.27, 0.45, -0.2, 0.14], [0.27, 0.45, -0.2, 0.14], [-0.14, 0.68, -0.14, 0.14], [0.14, 0.68, -0.14, 0.14], [-0.19, 0.36, 0.06, 0.12], [0.19, 0.36, 0.06, 0.12], [0, 0.66, -0.35, 0.15], [0, 0.42, -0.44, 0.13], [0, 0.34, 0.13, 0.12]]) body.add(ball(r, 6), WOOL, [x, y, z], [y * 90, x * 120, 0], 1, true);
    for (const x of [-0.17, 0.17]) for (const z of [0.07, -0.3]) body.add(can(0.062, 0.26, 0, 8), FACE, [x, 0.17, z]).add(can(0.072, 0.09, 0.015, 8), HOOF, [x, 0.045, z]);
    head.add(ball(1, 12), FACE, [0, 0.62, 0.3], [0, 0, 0], [0.16, 0.18, 0.15]);
    head.add(ball(1, 10), FACE, [0, 0.52, 0.39], [18, 0, 0], [0.115, 0.12, 0.11]);
    for (const [x, y, z, r] of [[0, 0.8, 0.31, 0.085], [-0.08, 0.77, 0.32, 0.065], [0.08, 0.77, 0.32, 0.065]]) head.add(ball(r, 6), WOOL, [x, y, z], [0, 0, 0], 1, true);
    for (const s of [-1, 1]) {
      head.add(ball(1, 7), WHITE, [s * 0.075, 0.655, 0.43], [0, s * 24, 0], [0.042, 0.046, 0.022], true).add(ball(1, 7), EYE, [s * 0.072, 0.65, 0.45], [0, s * 22, 0], [0.026, 0.032, 0.014], true);
      head.add(box(0.085, 0.022, 0.02, 0, 0), HOOF, [s * 0.078, 0.713, 0.436], [0, s * 22, s * 13], 1, true);
      head.add(ball(1, 6), HOOF, [s * 0.042, 0.535, 0.495], [0, 0, s * 30], [0.02, 0.028, 0.012], true);
      head.add(curl(s), HORN, [0, 0, 0], [0, 0, 0], 1, true);
    }
    head.add(ring(0.05, 0.036, 0.012, 0, 10, 0.4, -0.2), WHITE, [0, 0.475, 0.485], [90, 0, 0], 1, true);
    for (const [x, y] of [[-0.3, 0.05], [0.3, 0.02], [0, 0.22]]) for (const [w, h] of [[0.15, 0.036], [0.036, 0.15]]) stars.add(box(w * 0.1, h * 0.1, 0.002, 0, 0), GOLD, [x * 0.1, y * 0.1, 0], [0, 0, 0], 1, true);
    return { body, head, stars: new Part().join(stars, [0, 0.55, 0.3]) };
  },
  from: { head: NECK, stars: [0, 0.55, 0.3] },
  act(p, t) {
    const back = Math.sin(Math.PI * ramp(t, 0, 0.3)), hit = Math.sin(Math.PI * ramp(t, 0.3, 0.6)), pop = Math.sin(Math.PI * ramp(t, 0.42, 0.86)), shake = Math.sin(t * Math.PI * 16) * Math.sin(Math.PI * ramp(t, 0.6, 0.98));
    const z = -0.09 * back + 0.14 * hit;
    p.body.position.z = z;
    p.head.position.set(0, NECK[1] - 0.04 * hit, NECK[2] + z);
    p.head.rotation.set(0.45 * back + 0.5 * hit, 0.18 * shake, 0);
    p.stars.position.set(0, 0.55 + 0.45 * pop, 0.3 + 0.1 * pop);
    p.stars.scale.setScalar(1 + 9 * pop);
    p.stars.rotation.z = 1.2 * pop;
  },
  long: 2.2, sound: "sheep", view: [8, 14],
};
