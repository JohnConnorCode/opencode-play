/* A shaggy brown yak with great curved horns: it tosses its head and grunts. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, can, lathe } from "../engine/shape.js";
import { Vector3 } from "../engine/three.js";
import { ease, ramp } from "../engine/move.js";
const COAT = like(C.brown, "#6b3f24"), SHAG = C.brown, MUZZLE = like(C.skin, "#e9c9a0"), HORN = C.cream, HOOF = like(C.hole, "#2c1c12"), EYE = like(C.glass, "#10131f"), WHITE = like(like(C.white, "#ffffff"), { g: 0.12 });
const curve = (a, b, c, r, end) => bend(lathe([[0, 0], ...Array.from({ length: 7 }, (_, i) => [1, i / 6]), [0, 1]], 7), ([x, y, z]) => {
  const at = new Vector3(...a.map((v, i) => (1 - y) ** 2 * v + 2 * y * (1 - y) * b[i] + y * y * c[i])), way = new Vector3(...a.map((v, i) => (1 - y) * (b[i] - v) + y * (c[i] - b[i]))).normalize();
  const n = new Vector3(0, 0, 1).addScaledVector(way, -way.z).normalize(), m = n.clone().cross(way), thick = r + (end - r) * y;
  return at.addScaledVector(n, x * thick).addScaledVector(m, z * thick).toArray();
});
// A lock of long hair: a soft point that hangs.
const LOCK = [[0, 0], [0.55, 0.3, 0.2], [1, 0.8, 0.3], [0, 1]];
const NECK = [-0.14, 0.55, 0.15], TAIL = [0.45, 0.65, -0.05];
export default {
  parts() {
    const body = new Part(), head = new Part(), tail = new Part();
    const hair = lathe(LOCK, 5, 1, 1);
    body.add(ball(1, 14), COAT, [0.14, 0.52, -0.07], [0, 0, 0], [0.37, 0.26, 0.25]);
    body.add(ball(1, 12), COAT, [-0.02, 0.69, -0.06], [0, 0, 0], [0.22, 0.2, 0.2], true);
    for (const [x, z] of [[-0.09, 0.08], [0.33, 0.08], [-0.02, -0.21], [0.42, -0.21]]) body.add(can(0.065, 0.24, 0, 8), COAT, [x, 0.17, z]).add(can(0.075, 0.08, 0.02, 8), HOOF, [x, 0.04, z]);
    // The skirt of long hair all round.
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2, x = 0.14 + Math.sin(a) * 0.33, z = -0.07 + Math.cos(a) * 0.22;
      body.add(hair, i % 2 ? SHAG : COAT, [x, 0.2 + (i % 3) * 0.03, z], [0, 0, 0], [0.078, 0.3, 0.078], true);
    }
    const [x, y, z] = [-0.22, 0.6, 0.23];
    head.add(ball(1, 14), COAT, [x, y, z], [0, 0, 0], [0.2, 0.21, 0.17]);
    head.add(ball(1, 12), MUZZLE, [x, y - 0.12, z + 0.12], [0, 0, 0], [0.14, 0.095, 0.095]);
    for (const s of [-1, 1]) {
      head.add(ball(1, 6), HOOF, [x + s * 0.055, y - 0.11, z + 0.21], [0, 0, 0], [0.022, 0.028, 0.012], true);
      head.add(ball(1, 8), EYE, [x + s * 0.085, y + 0.015, z + 0.158], [0, s * 25, 0], [0.032, 0.038, 0.022], true).add(ball(0.01, 5), WHITE, [x + s * 0.085 + 0.011, y + 0.032, z + 0.185], [0, 0, 0], 1, true);
      head.add(ball(1, 8), SHAG, [x + s * 0.21, y + 0.02, z - 0.04], [0, 0, -s * 24], [0.085, 0.045, 0.035], true);
      head.add(curve([x + s * 0.12, y + 0.14, z], [x + s * 0.4, y + 0.14, z + 0.02], [x + s * 0.31, y + 0.45, z - 0.02], 0.058, 0.012), HORN, [0, 0, 0], [0, 0, 0], 1, true);
    }
    // A shaggy fringe over the eyes and a beard.
    for (let i = -2; i <= 2; i++) head.add(hair, i % 2 ? COAT : SHAG, [x + i * 0.055, y + 0.2 - Math.abs(i) * 0.012, z + 0.13 - Math.abs(i) * 0.015], [180 + 14, 0, i * 12], [0.052, 0.14, 0.04], true);
    for (let i = -1; i <= 1; i++) head.add(hair, SHAG, [x + i * 0.065, y - 0.34 + Math.abs(i) * 0.03, z + 0.07], [0, 0, 0], [0.05, 0.17, 0.045], true);
    tail.add(curve(TAIL, [0.58, 0.72, -0.07], [0.55, 0.5, -0.07], 0.04, 0.03), COAT, [0, 0, 0], [0, 0, 0], 1, true);
    tail.add(hair, SHAG, [0.55, 0.26, -0.07], [0, 0, 0], [0.09, 0.3, 0.09], true);
    return { body, head, tail };
  },
  from: { head: NECK, tail: TAIL },
  act(p, t) {
    const all = Math.sin(Math.PI * t), dip = Math.sin(Math.PI * ramp(t, 0.04, 0.34)), toss = Math.sin(Math.PI * ramp(t, 0.34, 0.66)), shake = Math.sin(t * Math.PI * 14) * Math.sin(Math.PI * ramp(t, 0.66, 0.98));
    p.head.rotation.set(0.35 * dip - 0.4 * toss, 0.24 * shake, 0.1 * shake);
    p.head.position.y = NECK[1] - 0.04 * dip + 0.04 * toss;
    p.body.scale.set(1, 1 - 0.035 * dip, 1);
    p.tail.rotation.z = 0.55 * Math.sin(t * Math.PI * 8) * all;
  },
  long: 2.2, sound: "cow", view: [10, 14],
};
