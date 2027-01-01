/* A ribbed sea shell standing in the sand: it opens, a pearl shines, and it shuts. */
import { C, like } from "../engine/colors.js";
import { Part, ball, lathe, plate } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const PINK = like(C.deep, "#ff7f66"), PALE = like(C.cream, "#ffd6bd"), INNER = C.white, PEARL = like(like(C.steel, "#eef4ff"), { r: 0.04, g: 0.12 }), SAND = like(C.skin, "#f0c46a"), STAR = C.red;
const HINGE = [0, 0.14, 0], RIBS = 7, STEP = 0.36, L = 0.72;
// The scalloped fan, from the hinge: one round bulge of the edge for each rib.
const at = (a, d) => [Math.sin(a) * d, Math.cos(a) * d];
const edge = [];
for (let i = 0; i < RIBS; i++) {
  const a = (i - (RIBS - 1) / 2) * STEP, side = 1 - 0.16 * ((i - 3) / 3) ** 2;
  edge.push([...at(a - STEP / 2, L * side * 0.9), 0.012], [...at(a, L * side * 1.04), 0.09]);
}
edge.push([...at(3.5 * STEP, L * 0.76), 0.02]);
const OUTLINE = [[0.2, -0.04, 0.02], [0.2, 0.08, 0.02], ...edge.reverse(), [-0.2, 0.08, 0.02], [-0.2, -0.04, 0.02]];
// Which way round: a plate's outline goes against the clock.
const area = OUTLINE.reduce((s, [x, y], i) => { const [u, v] = OUTLINE[(i + 1) % OUTLINE.length]; return s + x * v - u * y; }, 0);
if (area < 0) OUTLINE.reverse();
function ribs(part, z, side) {
  for (let i = 0; i < RIBS; i++) {
    const a = (i - (RIBS - 1) / 2) * STEP, long = L * (1 - 0.16 * ((i - 3) / 3) ** 2) * 0.93;
    part.add(lathe([[0, 0], [0.018, 0.02], [0.062, long * 0.86, 0.05], [0.04, long * 0.95, 0.03], [0, long * 0.96]], 8), side, [0, HINGE[1], z], [0, 0, (-a * 180) / Math.PI], [1, 1, 0.55], true);
  }
}
export default {
  parts() {
    const back = new Part(), front = new Part(), pearl = new Part();
    back.add(lathe([[0, 0], [0.5, 0, 0.02], [0.4, 0.09, 0.08], [0, 0.11]], 22), SAND);
    back.add(plate(OUTLINE, 0.06, 0.022, { rim: 1, steps: 3 }), PINK, [0, HINGE[1], -0.11]);
    back.add(plate(OUTLINE, 0.012, 0.003, { rim: 1, steps: 2 }), INNER, [0, HINGE[1] + 0.03, -0.074], [0, 0, 0], 0.88, true);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; back.add(ball(1, 6), STAR, [0.36 + Math.sin(a) * 0.05, 0.085, 0.27 + Math.cos(a) * 0.05], [0, (a * 180) / Math.PI, 0], [0.024, 0.02, 0.065], true); }
    front.add(plate(OUTLINE, 0.06, 0.022, { rim: 1, steps: 3 }), PINK, [0, HINGE[1], 0.07]);
    ribs(front, 0.1, PALE);
    front.add(ball(1, 10), PINK, [0, HINGE[1] + 0.02, 0.1], [0, 0, 0], [0.17, 0.09, 0.075], true);
    pearl.add(ball(0.11, 15), PEARL, [0, 0.33, -0.02]);
    return { back, front, pearl };
  },
  from: { front: [0, HINGE[1], 0.07], pearl: [0, 0.33, -0.02] },
  act(p, t) {
    const open = ease.back(ramp(t, 0.06, 0.34)) - ease.in(ramp(t, 0.72, 0.92)), snap = Math.sin(Math.PI * ramp(t, 0.92, 1)), shine = Math.sin(Math.PI * ramp(t, 0.3, 0.76));
    // The front half tips toward him, like the lid of a little box.
    p.front.rotation.x = 1.35 * open;
    p.pearl.position.set(0, 0.33 + 0.1 * shine, -0.02 + 0.06 * shine);
    p.pearl.scale.setScalar(1 + 0.3 * shine);
    p.back.scale.set(1 + 0.015 * snap, 1 - 0.03 * snap, 1);
  },
  long: 2.2, sound: "shell", view: [0, 18],
};
