/* A tipper truck: it lifts its bed and the stones tumble out. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, ring } from "../engine/shape.js";
import { Vector3 } from "../engine/three.js";
import { ease, ramp } from "../engine/move.js";
const CAB = C.orange, BED = C.yellow, DARK = C.navy, TYRE = C.ink, HUB = like(C.steel, "#e8edf4"), GLASS = like(like(C.sky, "#9fe0ff"), { r: 0.05, g: 0.12 }), LAMP = like(C.warm, "#fff2a0"), ROCK = C.brown, SAND = like(C.skin, "#c98f4a");
// The truck drives to the left; its bed tips about the back end.
const PIVOT = [0.46, 0.33, 0], TURN = 16, AXIS = new Vector3(), K = 0.91; // K: all of it, drawn a little smaller.
function build() {
  const truck = new Part(), bed = new Part(), load = new Part();
  truck.add(box(1.06, 0.09, 0.34, 0.025, 1), DARK, [0, 0.245, 0]);
  truck.add(box(0.34, 0.4, 0.46, 0.07, 2), CAB, [-0.36, 0.49, 0]).add(box(0.12, 0.17, 0.44, 0.04, 1), CAB, [-0.54, 0.34, 0]);
  truck.add(box(0.22, 0.17, 0.03, 0, 0), GLASS, [-0.36, 0.57, 0.232], [0, 0, 0], 1, true).add(box(0.03, 0.17, 0.36, 0, 0), GLASS, [-0.532, 0.57, 0], [0, 0, 0], 1, true);
  for (const z of [-0.15, 0.15]) truck.add(ball(0.045, 6), LAMP, [-0.6, 0.35, z]);
  truck.add(box(0.06, 0.06, 0.47, 0.015, 1), DARK, [-0.6, 0.25, 0]);
  for (const x of [-0.38, 0.14, 0.42]) for (const z of [-0.24, 0.24]) truck.add(can(0.155, 0.12, 0.035, 12), TYRE, [x, 0.155, z], [90, 0, 0]).add(can(0.07, 0.13, 0.008, 8), HUB, [x, 0.155, z], [90, 0, 0]);
  // The bed: floor, two sides and the high front.
  bed.add(box(0.7, 0.06, 0.52, 0.015, 1), BED, [0.17, 0.36, 0]);
  for (const z of [-0.25, 0.25]) bed.add(box(0.7, 0.23, 0.045, 0.016, 1), BED, [0.17, 0.48, z]).add(box(0.72, 0.045, 0.065, 0.015, 1), CAB, [0.17, 0.605, z]);
  bed.add(box(0.05, 0.34, 0.52, 0.016, 1), BED, [-0.17, 0.53, 0]).add(box(0.04, 0.15, 0.5, 0.012, 1), BED, [0.51, 0.445, 0]);
  load.add(ball(1, 10), SAND, [0.15, 0.55, 0], [0, 0, 0], [0.3, 0.14, 0.22]);
  for (const [x, y, z, r] of [[0.0, 0.66, 0.08, 0.1], [0.19, 0.69, -0.05, 0.11], [0.33, 0.63, 0.1, 0.09], [0.08, 0.66, -0.12, 0.08], [0.36, 0.6, -0.1, 0.08]]) load.add(ball(r, 6), ROCK, [x, y, z], [x * 200, y * 300, 20], 1, true);
  return { truck, bed, load };
}
const turned = (v) => { const a = (TURN * Math.PI) / 180; return [(v[0] * Math.cos(a) + v[2] * Math.sin(a)) * K, v[1] * K, (-v[0] * Math.sin(a) + v[2] * Math.cos(a)) * K]; };
const tilt = (t) => ease.inOut(ramp(t, 0.1, 0.46)) - ease.inOut(ramp(t, 0.68, 0.96));
export default {
  parts() {
    const made = build();
    // Seen a little from the front, so that it is a truck and not a flat side.
    return Object.fromEntries(Object.entries(made).map(([name, part]) => [name, new Part().join(part, [0, 0, 0], [0, TURN, 0], K)]));
  },
  from: { bed: turned(PIVOT), load: turned(PIVOT) },
  act(p, t) {
    const up = tilt(t), shake = Math.sin(t * Math.PI * 30) * Math.sin(Math.PI * ramp(t, 0.36, 0.66)), a = -0.75 * up + 0.02 * shake, k = (TURN * Math.PI) / 180;
    // Both turn about the truck's own cross line at the back.
    p.bed.quaternion.setFromAxisAngle(AXIS.set(Math.sin(k), 0, Math.cos(k)), a);
    p.load.quaternion.copy(p.bed.quaternion);
    // The load slides off the back, and hops in again from above.
    const slide = ease.in(ramp(t, 0.34, 0.6)), home = ease.out(ramp(t, 0.72, 0.92)), away = slide * (1 - home);
    const at = turned([PIVOT[0] + 0.4 * away, PIVOT[1] - 0.14 * away + 0.45 * Math.sin(Math.PI * home) * slide, 0]);
    p.load.position.fromArray(at);
  },
  long: 2.2, sound: "truck", view: [0, 18],
};
