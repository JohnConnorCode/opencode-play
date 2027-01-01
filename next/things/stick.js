/* A crooked brown stick with a fork and one green leaf, stuck in a heap of sand: it wiggles and does a flip. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, can, lathe, plate, ring } from "../engine/shape.js";
import { Vector3 } from "../engine/three.js";
import { ease, ramp } from "../engine/move.js";
const BARK = like(C.brown, "#8a5424"), CUT = like(C.skin, "#f0c88a"), LEAF = like(C.green, "#47b033"), VEIN = like(C.green, "#2a7a1c"), SAND = like(C.skin, "#f0c46a");
const MID = [0, 0.55, 0];
// A crooked branch through its points, thinner toward the end.
const branch = (points, r0, r1) => bend(lathe([[0, 0], ...Array.from({ length: 13 }, (_, i) => [1, i / 12]), [0, 1]], 9), ([px, py, pz]) => {
  const n = points.length - 1, u = Math.min(1, Math.max(0, py)), k = Math.min(n - 1, Math.floor(u * n)), v = u * n - k;
  const a = new Vector3(...points[k]), b = new Vector3(...points[k + 1]), way = b.clone().sub(a).normalize(), z = new Vector3(0, 0, 1), nn = z.addScaledVector(way, -way.z).normalize(), m = way.clone().cross(nn), r = r0 + (r1 - r0) * u;
  return a.lerp(b, v).addScaledVector(nn, pz * r).addScaledVector(m, px * r).toArray();
});
const MAIN = [[-0.36, 0.08, 0], [-0.2, 0.33, 0], [-0.06, 0.47, 0.02], [0.08, 0.74, 0], [0.27, 0.93, 0]];
const FORK = [[-0.06, 0.47, 0.02], [-0.13, 0.68, 0], [-0.14, 0.82, 0], [-0.24, 0.96, 0]];
export default {
  parts() {
    const heap = new Part(), stick = new Part(), leaf = new Part();
    heap.add(lathe([[0, 0], [0.34, 0, 0.02], [0.2, 0.1, 0.1], [0, 0.14]], 22), SAND, [-0.33, 0, 0]);
    stick.add(branch(MAIN, 0.075, 0.048), BARK, [0, 0, 0], [0, 0, 0], 1, true);
    stick.add(branch(FORK, 0.056, 0.038), BARK, [0, 0, 0], [0, 0, 0], 1, true);
    // The broken ends are pale inside; two knots.
    for (const [x, y, a, r] of [[0.278, 0.938, -52, 0.05], [-0.249, 0.971, 36, 0.04], [-0.366, 0.074, 140, 0.077]]) {
      const n = [-Math.sin((a * Math.PI) / 180), Math.cos((a * Math.PI) / 180)];
      stick.add(can(r, 0.022, 0.006), CUT, [x, y, 0], [0, 0, a], 1, true).add(ring(r * 0.55, r * 0.4, 0.006, 0.002), BARK, [x + n[0] * 0.012, y + n[1] * 0.012, 0], [0, 0, a], 1, true);
    }
    stick.add(ball(1, 8), CUT, [-0.19, 0.34, 0.066], [0, 0, 40], [0.026, 0.04, 0.014], true).add(ball(0.035, 8), BARK, [0.1, 0.7, 0.04], [0, 0, 0], 1, true);
    stick.add(branch([[0.08, 0.74, 0], [0.18, 0.72, 0.01], [0.27, 0.68, 0.02]], 0.024, 0.015), BARK, [0, 0, 0], [0, 0, 0], 1, true);
    leaf.add(plate([[0, 0, 0.008], [0.11, -0.11, 0.11], [0.3, 0, 0.008], [0.11, 0.11, 0.11]], 0.026, 0.008, { rim: 1, steps: 4 }), LEAF, [0.26, 0.68, 0.03], [0, 0, -28]);
    leaf.add(can(0.006, 0.22, 0, 5), VEIN, [0.355, 0.63, 0.052], [0, 0, 62], 1, true);
    return { heap, stick, leaf };
  },
  from: { stick: MID, leaf: [0.26, 0.68, 0.03] },
  act(p, t) {
    const all = Math.sin(Math.PI * t), jump = Math.sin(Math.PI * ramp(t, 0.3, 0.78)), a = -Math.PI * 2 * ease.inOut(ramp(t, 0.32, 0.76)) + 0.16 * Math.sin(t * Math.PI * 14) * all * (1 - jump);
    p.stick.position.set(MID[0] + 0.06 * jump, MID[1] + 0.34 * jump, 0);
    p.stick.rotation.z = a;
    // The leaf rides on its twig and flutters.
    const dx = 0.26 - MID[0], dy = 0.68 - MID[1];
    p.leaf.position.set(p.stick.position.x + dx * Math.cos(a) - dy * Math.sin(a), p.stick.position.y + dx * Math.sin(a) + dy * Math.cos(a), 0.03);
    p.leaf.rotation.z = a + 0.4 * Math.sin(t * Math.PI * 18) * all;
  },
  long: 2.2, sound: "snap", view: [0, 14],
};
