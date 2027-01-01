/* A rat: long and low, a pointed nose and a very long bare tail. It sniffs and whips the tail. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, box, can, lathe } from "../engine/shape.js";
import { Vector3 } from "../engine/three.js";
import { ease, ramp } from "../engine/move.js";
// Dusky brown, so that the pink of ears, nose, paws and tail shows.
const FUR = like(C.brown, "#7a6a68"), LIGHT = like(like(C.cream, "#d9c3ae"), { r: 0.7 }), PINK = like(C.pink, "#f59aa0"), EYE = like(C.glass, "#10131f"), WHITE = like(C.white, { g: 0.12 });
const K = 0.91; // All of it, drawn a little smaller.
const NECK = [-0.24, 0.36, 0.03], ROOT = [0.37, 0.18, -0.05];
const TAIL = [ROOT, [0.57, 0.04, 0.04], [0.38, 0.03, 0.33], [0.02, 0.03, 0.36], [-0.14, 0.14, 0.34]];
const along = (y) => { const k = Math.min(3, Math.max(0, Math.floor(y * 4))), u = y * 4 - k, p = (i) => new Vector3(...TAIL[Math.min(4, Math.max(0, i))]);
  const [a, b, c, d] = [p(k - 1), p(k), p(k + 1), p(k + 2)];
  return new Vector3(...["x", "y", "z"].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * u + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * u * u + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * u * u * u))); };
export default {
  parts() {
    const body = new Part(), head = new Part(), tail = new Part(), h = new Part();
    // Long and low, seen from the side: that, the pointed nose and the tail say rat and not mouse.
    body.add(ball(1, 18), FUR, [0.04, 0.29, -0.04], [0, 0, -8], [0.36, 0.23, 0.22]);
    body.add(ball(1, 14), FUR, [0.2, 0.28, -0.04], [0, 0, 0], [0.23, 0.25, 0.23], true);
    body.add(ball(1, 12), LIGHT, [-0.04, 0.2, 0.09], [0, 0, 0], [0.24, 0.11, 0.12], true);
    for (const [x, z] of [[-0.2, 0.13], [0.25, 0.17], [-0.14, -0.17], [0.3, -0.19]]) body.add(can(0.045, 0.11, 0.012, 8), FUR, [x, 0.09, z]).add(ball(1, 8), PINK, [x - 0.035, 0.03, z + 0.015], [0, 0, 0], [0.085, 0.03, 0.055], true);
    // The head is made looking ahead and then turned half to the side, so the long nose shows.
    h.add(ball(1, 16), FUR, [0, 0, 0], [0, 0, 0], [0.17, 0.165, 0.17]);
    h.add(lathe([[0, 0], [0.135, 0.01, 0.03], [0.03, 0.29, 0.02], [0, 0.3]], 14), FUR, [0, -0.035, 0.07], [98, 0, 0]);
    h.add(ball(1, 10), PINK, [0, -0.078, 0.37], [0, 0, 0], [0.042, 0.038, 0.034], true);
    for (const s of [-1, 1]) {
      h.add(ball(1, 14), FUR, [s * 0.13, 0.15, -0.05], [0, s * 20, -s * 20], [0.08, 0.095, 0.032]).add(ball(1, 10), PINK, [s * 0.127, 0.148, -0.022], [0, s * 20, -s * 20], [0.052, 0.065, 0.014], true);
      h.add(ball(1, 8), EYE, [s * 0.088, 0.04, 0.14], [0, s * 32, 0], [0.032, 0.038, 0.022], true).add(ball(0.01, 5), WHITE, [s * 0.088 + 0.012, 0.056, 0.168], [0, 0, 0], 1, true);
      for (const [dy, turn] of [[-0.04, 6], [-0.08, -12]]) h.add(can(0.0045, 0.19, 0, 5), WHITE, [s * 0.13, dy, 0.24], [0, 0, 90 + s * turn], 1, true);
    }
    h.add(box(0.045, 0.045, 0.012, 0.004, 1), WHITE, [0, -0.12, 0.27], [0, 0, 0], 1, true);
    head.join(h, [-0.35, 0.43, 0.08], [0, -52, 0]);
    tail.add(bend(lathe([[0, 0], ...Array.from({ length: 17 }, (_, i) => [1, i / 16]), [0, 1]], 8), ([px, py, pz]) => {
      const u = Math.min(1, Math.max(0, py)), way = along(Math.min(1, u + 0.02)).sub(along(Math.max(0, u - 0.02))).normalize(), ref = new Vector3(0, 0, 1), n = ref.addScaledVector(way, -way.z).normalize(), m = n.clone().cross(way), r = 0.046 - 0.028 * u;
      return along(u).addScaledVector(n, px * r).addScaledVector(m, pz * r).toArray();
    }), PINK, [0, 0, 0], [0, 0, 0], 1, true);
    const small = (part) => new Part().join(part, [0, 0, 0], [0, 0, 0], K);
    return { body: small(body), head: small(head), tail: small(tail) };
  },
  from: { head: NECK.map((v) => v * K), tail: ROOT.map((v) => v * K) },
  act(p, t) {
    const all = Math.sin(Math.PI * t), nib = Math.abs(Math.sin(t * Math.PI * 9)) * Math.sin(Math.PI * ramp(t, 0.05, 0.62)), up = Math.sin(Math.PI * ramp(t, 0.64, 0.96));
    // It sniffs, then lifts its nose.
    p.head.rotation.set(0, 0.3 * Math.sin(ramp(t, 0.64, 0.96) * Math.PI * 2), 0.1 * nib - 0.3 * up);
    p.head.position.y = K * NECK[1] + 0.025 * nib;
    p.tail.rotation.y = 0.3 * Math.sin(t * Math.PI * 6) * all;
    p.tail.rotation.z = 0.25 * ease.inOut(ramp(t, 0.64, 0.8)) - 0.25 * ease.inOut(ramp(t, 0.82, 1));
  },
  long: 2.2, sound: "squeak", view: [8, 16],
};
