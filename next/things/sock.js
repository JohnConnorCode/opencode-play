/* A striped sock: it stands up and dances, tapping its toe. */
import { C, like } from "../engine/colors.js";
import { Part, box, can, plate } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const TEAL = like(C.teal, { r: 0.75 }), CREAM = like(C.cream, { r: 0.75 }), ORANGE = like(C.orange, { r: 0.7 });
const ANKLE = [0.13, 0.34, 0];
export default {
  parts() {
    const leg = new Part(), foot = new Part();
    // The leg is an oval tube, so that the stripes go cleanly round it.
    const oval = (p, y, high, wide, deep, paint) => p.add(can(1, high, 0, 22), paint, [0.15, y, 0], [0, 0, 0], [wide, 1, deep]);
    oval(leg, 0.62, 0.74, 0.205, 0.118, TEAL);
    oval(leg, 1.01, 0.13, 0.235, 0.145, CREAM);
    for (let i = -2; i <= 2; i++) leg.add(box(0.018, 0.1, 0.02, 0, 0), TEAL, [0.15 + i * 0.075, 1.01, 0.145 * Math.sqrt(1 - ((i * 0.075) / 0.235) ** 2)], [0, 0, 0], 1, true);
    for (const y of [0.57, 0.79]) oval(leg, y, 0.095, 0.211, 0.124, CREAM);
    // The foot points to the left, with an orange toe and heel.
    foot.add(plate([[-0.42, 0.0, 0.17], [0.33, 0.0, 0.16], [0.37, 0.4, 0.16], [-0.04, 0.42, 0.12], [-0.14, 0.32, 0.1], [-0.42, 0.31, 0.16]], 0.24, 0.1, { steps: 4 }), TEAL);
    foot.add(plate([[-0.45, -0.001, 0.16], [-0.23, -0.001, 0.05], [-0.2, 0.32, 0.05], [-0.45, 0.315, 0.16]], 0.258, 0.1, { steps: 4 }), ORANGE);
    foot.add(plate([[0.18, -0.001, 0.02], [0.34, -0.001, 0.15], [0.385, 0.29, 0.1], [0.27, 0.27, 0.06]], 0.266, 0.055, { steps: 4 }), ORANGE);
    return { leg, foot };
  },
  from: { leg: ANKLE, foot: ANKLE },
  act(p, t) {
    const all = Math.sin(Math.PI * t), sway = Math.sin(t * Math.PI * 6) * all;
    const squat = Math.sin(Math.PI * ramp(t, 0, 0.16)), jump = Math.sin(Math.PI * ramp(t, 0.14, 0.42)) * 0.24, tap = Math.abs(Math.sin(ramp(t, 0.46, 0.94) * Math.PI * 3));
    const y = ANKLE[1] + jump;
    p.leg.position.y = y - 0.04 * squat; p.foot.position.y = y;
    p.leg.scale.set(1 + 0.05 * squat, 1 - 0.09 * squat, 1);
    p.leg.rotation.z = 0.26 * sway;
    // Toe up, pivoting on the heel.
    const lift = 0.34 * tap * ease.inOut(ramp(t, 0.44, 0.52));
    p.foot.rotation.z = -lift + 0.3 * jump;
    p.foot.position.y += 0.19 * Math.sin(lift);
    p.leg.position.y += 0.19 * Math.sin(lift);
  },
  long: 2.4, sound: "squeak", view: [12, 10],
};
