/* A yellow submarine: its screw spins and the periscope goes up to look round. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, plate, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const YELLOW = C.yellow, ORANGE = C.orange, TEAL = C.teal, GLASS = like(like(C.sky, "#2c7fa6"), { r: 0.05 }), STEEL = C.steel, LAMP = like(C.lamp, { g: 0.6 });
const Y = 0.39, SCOPE = [0, 0.66, 0.08], PROP = [0, Y, -0.56];
export default {
  parts() {
    const body = new Part(), scope = new Part(), prop = new Part();
    body.add(lathe([[0, -0.53], [0.09, -0.52, 0.04], [0.27, -0.2, 0.3], [0.28, 0.2, 0.3], [0.19, 0.44, 0.2], [0, 0.5]], 16, 1, 1), YELLOW, [0, Y, 0], [90, 0, 0]);
    body.add(box(0.26, 0.24, 0.36, 0.1, 1), YELLOW, [0, 0.71, 0.05]);
    body.add(box(0.29, 0.05, 0.39, 0.022, 1), ORANGE, [0, 0.83, 0.05]);
    for (const s of [-1, 1]) {
      for (const z of [-0.15, 0.2]) {
        body.add(ring(0.11, 0.072, 0.05, 0, 12), ORANGE, [s * 0.27, Y + 0.02, z], [0, 0, 90]);
        body.add(ball(1, 8), GLASS, [s * 0.27, Y + 0.02, z], [0, 0, 0], [0.022, 0.08, 0.08]);
      }
      body.add(box(0.2, 0.035, 0.14, 0.015, 1), ORANGE, [s * 0.14, Y, -0.43]);
      body.add(box(0.07, 0.1, 0.62, 0.03, 1), TEAL, [s * 0.11, 0.05, 0]);
      body.add(box(0.05, 0.1, 0.1, 0, 0), TEAL, [s * 0.11, 0.12, 0.14]).add(box(0.05, 0.1, 0.1, 0, 0), TEAL, [s * 0.11, 0.12, -0.18]);
    }
    body.add(box(0.035, 0.18, 0.14, 0, 0), ORANGE, [0, Y + 0.2, -0.39]);
    body.add(ball(0.07, 8), LAMP, [0, Y, 0.5]).add(ring(0.085, 0.06, 0.05, 0, 10), STEEL, [0, Y, 0.49], [90, 0, 0]);
    scope.add(can(0.038, 0.4, 0, 8), STEEL, [0, 0.77, 0.08]);
    scope.add(box(0.11, 0.1, 0.17, 0.045, 1), TEAL, [0, 0.99, 0.11]).add(can(0.04, 0.025, 0.008, 12), GLASS, [0, 0.99, 0.2], [90, 0, 0]);
    prop.add(can(0.05, 0.1, 0, 10), STEEL, PROP, [90, 0, 0]);
    for (let i = 0; i < 3; i++) prop.add(plate([[-0.035, 0.03], [0.035, 0.03, 0.02], [0.085, 0.17, 0.06], [-0.07, 0.18, 0.06]], 0.028, 0.011, { rim: 1 }), ORANGE, [0, Y, -0.58], [0, 0, i * 120]);
    return { body, scope, prop };
  },
  from: { scope: SCOPE, prop: PROP },
  act(p, t) {
    const bob = Math.sin(Math.PI * ramp(t, 0.1, 0.9)), rock = 0.07 * Math.sin(t * Math.PI * 4) * Math.sin(Math.PI * t);
    const up = ease.back(ramp(t, 0.16, 0.36)) - ease.inOut(ramp(t, 0.78, 0.96));
    const look = ease.inOut(ramp(t, 0.36, 0.5)) - 2 * ease.inOut(ramp(t, 0.54, 0.68)) + ease.inOut(ramp(t, 0.72, 0.82));
    const y = 0.14 * bob;
    p.body.position.y = y; p.body.rotation.x = rock;
    p.scope.position.set(0, SCOPE[1] * Math.cos(rock) - SCOPE[2] * Math.sin(rock) + y + 0.13 * up, SCOPE[1] * Math.sin(rock) + SCOPE[2] * Math.cos(rock));
    p.scope.rotation.set(rock, 1.3 * look, 0);
    p.prop.position.set(0, PROP[1] * Math.cos(rock) - PROP[2] * Math.sin(rock) + y, PROP[1] * Math.sin(rock) + PROP[2] * Math.cos(rock));
    p.prop.rotation.set(rock, 0, Math.PI * 2 * 9 * ease.inOut(t));
  },
  long: 2.8, sound: "bubbles", view: [68, 10],
};
