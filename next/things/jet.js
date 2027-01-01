/* A little jet plane: its engines roar, it takes off, rolls right over and lands. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, plate, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const CREAM = C.cream, ORANGE = C.orange, TEAL = C.teal, NAVY = C.navy, GLASS = like(like(C.navy, "#2c6486"), { r: 0.05 }), RUBBER = like(C.ink, "#1c1f27"), STEEL = C.steel, FIRE = C.amber;
const Y = 0.4;
export default {
  parts() {
    const plane = new Part(), flame = new Part();
    plane.add(lathe([[0, -0.56], [0.05, -0.55, 0.03], [0.15, -0.22, 0.2], [0.165, 0.3, 0.3], [0.1, 0.52, 0.12], [0, 0.57]], 22), CREAM, [0, Y, 0], [90, 0, 0]);
    plane.add(ball(1, 14), GLASS, [0, Y + 0.1, 0.33], [18, 0, 0], [0.1, 0.085, 0.14]);
    plane.add(ball(0.052, 10), ORANGE, [0, Y - 0.008, 0.535]);
    const wing = [[0.08, -0.2, 0.02], [0.57, 0.15, 0.05], [0.57, 0.29, 0.05], [0.08, 0.19, 0.02]];
    plane.pair(plate(wing, 0.055, 0.022, { rim: 1 }), ORANGE, [0, Y - 0.05, 0], [-90, 0, 0]);
    plane.pair(plate([[0.04, -0.07], [0.26, 0.07, 0.04], [0.26, 0.15, 0.04], [0.04, 0.12]], 0.04, 0.016, { rim: 1 }), ORANGE, [0, Y + 0.02, -0.41], [-90, 0, 0]);
    plane.add(plate([[0.24, 0, 0.02], [0.52, 0, 0.02], [0.6, 0.45, 0.05], [0.44, 0.45, 0.05]], 0.055, 0.022, { rim: 1 }), TEAL, [0, Y + 0.08, 0], [0, 90, 0]);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) plane.add(ball(1, 8), NAVY, [s * 0.158, Y + 0.035, 0.18 - i * 0.11], [0, 0, 0], [0.016, 0.035, 0.03], true);
      plane.add(ring(0.1, 0.07, 0.26, 0.025, 14), TEAL, [s * 0.3, Y - 0.13, -0.03], [90, 0, 0]);
      plane.add(can(0.07, 0.02, 0, 14), NAVY, [s * 0.3, Y - 0.13, 0.06], [90, 0, 0]);
      plane.add(box(0.03, 0.24, 0.05, 0, 0), STEEL, [s * 0.14, 0.18, -0.14]);
      plane.add(can(0.08, 0.06, 0.025, 14), RUBBER, [s * 0.16, 0.08, -0.14], [0, 0, 90]);
      flame.add(lathe([[0, 0], [0.028, 0.03, 0.02], [0.05, 0.11, 0.04], [0, 0.17]], 10), FIRE, [s * 0.3, Y - 0.13, 0.08], [-90, 0, 0], 1, true);
    }
    plane.add(box(0.03, 0.2, 0.05, 0, 0), STEEL, [0, 0.17, 0.34]).add(can(0.075, 0.055, 0.025, 14), RUBBER, [0, 0.075, 0.34], [0, 0, 90]);
    return { plane, flame };
  },
  from: { plane: [0, Y, 0], flame: [0, Y - 0.13, -0.09] },
  act(p, t) {
    const fire = ease.out(ramp(t, 0.02, 0.16)) - ease.inOut(ramp(t, 0.82, 0.96)), fly = ease.inOut(ramp(t, 0.16, 0.48)) - ease.inOut(ramp(t, 0.6, 0.92));
    const roll = Math.PI * 2 * ease.inOut(ramp(t, 0.36, 0.74)), tip = -0.45 * Math.sin(Math.PI * ramp(t, 0.14, 0.44)) + 0.18 * Math.sin(Math.PI * ramp(t, 0.62, 0.92));
    p.plane.position.set(0, Y + 0.55 * fly + 0.01 * fire * Math.sin(t * 160), 0);
    p.plane.rotation.set(tip, 0, roll);
    // The flames are hidden in the engines and shoot out behind; they ride with the plane.
    const back = 0.27 * fire * (0.85 + 0.15 * Math.sin(t * 120));
    p.flame.rotation.copy(p.plane.rotation);
    p.flame.position.set(0, -0.13, -0.09 - back).applyEuler(p.plane.rotation).add(p.plane.position);
    p.flame.scale.set(1, 1, 1 + 0.35 * fire);
  },
  long: 2.8, sound: "plane", view: [48, 24],
};
