/* A goat with horns and a beard: it hops and says maa.
   New sound "maa": a goat's short, shaky maa. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, box, can, lathe, plate } from "../engine/shape.js";
import { Vector3 } from "../engine/three.js";
import { ease, ramp } from "../engine/move.js";
const COAT = like(C.cream, { r: 0.7 }), PATCH = like(C.brown, "#b9763c"), HORN = like(C.brown, "#8b6a48"), PINK = like(C.pink, "#f09a92"), HOOF = like(C.brown, "#4a3428"), EYE = like(C.glass, "#10131f"), WHITE = like(like(C.white, "#ffffff"), { g: 0.12 });
// A horn or a tail: a soft cone along a curve from a through b to c.
const curve = (a, b, c, r, end) => bend(lathe([[0, 0], ...Array.from({ length: 8 }, (_, i) => [1, i / 7]), [0, 1]], 8), ([x, y, z]) => {
  const at = new Vector3(...a.map((v, i) => (1 - y) ** 2 * v + 2 * y * (1 - y) * b[i] + y * y * c[i])), way = new Vector3(...a.map((v, i) => (1 - y) * (b[i] - v) + y * (c[i] - b[i]))).normalize();
  const n = new Vector3(0, 0, 1).addScaledVector(way, -way.z).normalize(), m = n.clone().cross(way), thick = r + (end - r) * y;
  return at.addScaledVector(n, x * thick).addScaledVector(m, z * thick).toArray();
});
const NECK = [-0.13, 0.56, 0.12], TAIL = [0.47, 0.6, -0.07];
export default {
  parts() {
    const body = new Part(), head = new Part(), tail = new Part();
    body.add(ball(1, 18), COAT, [0.13, 0.47, -0.07], [0, 0, 0], [0.38, 0.22, 0.22]);
    body.add(ball(1, 12), PATCH, [0.23, 0.57, 0.01], [0, 0, -12], [0.17, 0.11, 0.16], true);
    for (const [x, z] of [[-0.1, 0.07], [0.33, 0.07], [-0.03, -0.18], [0.42, -0.18]]) {
      body.add(can(0.05, 0.34, 0.015, 10), COAT, [x, 0.23, z]).add(can(0.058, 0.09, 0.02, 10), HOOF, [x, 0.045, z]);
    }
    const [x, y, z] = [-0.2, 0.74, 0.2];
    head.add(ball(1, 14), COAT, [x + 0.05, y - 0.14, z - 0.08], [0, 0, -24], [0.11, 0.2, 0.11]);
    head.add(ball(1, 16), COAT, [x, y, z], [0, 0, 0], [0.16, 0.18, 0.14]);
    head.add(ball(1, 14), COAT, [x, y - 0.12, z + 0.08], [20, 0, 0], [0.11, 0.11, 0.11]);
    head.add(ball(1, 10), PINK, [x, y - 0.135, z + 0.17], [0, 0, 0], [0.07, 0.05, 0.035], true);
    for (const s of [-1, 1]) {
      head.add(ball(1, 6), HOOF, [x + s * 0.028, y - 0.125, z + 0.202], [0, 0, 0], [0.013, 0.018, 0.008], true);
      head.add(ball(1, 10), EYE, [x + s * 0.082, y + 0.025, z + 0.125], [0, s * 25, 0], [0.034, 0.042, 0.024], true).add(ball(0.011, 6), WHITE, [x + s * 0.082 + 0.01, y + 0.043, z + 0.152], [0, 0, 0], 1, true);
      // Ears out sideways, horns up and back.
      head.add(ball(1, 12), PATCH, [x + s * 0.23, y + 0.01, z - 0.02], [0, 0, -s * 16], [0.13, 0.055, 0.04]);
      head.add(curve([x + s * 0.07, y + 0.13, z - 0.02], [x + s * 0.1, y + 0.4, z - 0.08], [x + s * 0.27, y + 0.36, z - 0.18], 0.048, 0.012), HORN, [0, 0, 0], [0, 0, 0], 1, true);
    }
    head.add(lathe([[0, 0], [0.018, 0.02], [0.06, 0.16, 0.03], [0, 0.18]], 10), PATCH, [x, y - 0.38, z + 0.11]);
    tail.add(curve(TAIL, [0.56, 0.66, -0.07], [0.56, 0.78, -0.07], 0.05, 0.02), COAT, [0, 0, 0], [0, 0, 0], 1, true);
    return { body, head, tail };
  },
  from: { head: NECK, tail: TAIL },
  act(p, t) {
    const hop = 0.13 * Math.sin(Math.PI * ramp(t, 0.06, 0.34)), dip = Math.sin(Math.PI * ramp(t, 0.3, 0.46)), maa = Math.sin(Math.PI * ramp(t, 0.44, 0.9));
    p.body.position.y = hop;
    p.head.position.y = NECK[1] + hop - 0.03 * dip;
    p.head.rotation.set(0.3 * dip - 0.3 * maa, 0, 0.09 * Math.sin(t * 46) * maa);
    p.tail.position.y = TAIL[1] + hop;
    p.tail.rotation.z = 0.5 * Math.sin(t * Math.PI * 12) * Math.sin(Math.PI * t);
  },
  long: 2.2, sound: "maa", view: [8, 14],
};
