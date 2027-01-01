/* A shopping bag: it squashes, and the good things in it hop out and drop back. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, plate, ring, star } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const ORANGE = C.orange, DEEP = C.deep, CREAM = C.cream, NAVY = C.navy, RED = C.red, GREEN = C.green, BREAD = like(C.skin, "#e5a654"), YELLOW = C.yellow;
export default {
  parts() {
    const body = new Part(), goods = new Part();
    body.add(plate([[-0.42, 0, 0.1], [0.42, 0, 0.1], [0.34, 0.66, 0.05], [-0.34, 0.66, 0.05]], 0.38, 0.09), ORANGE);
    body.add(box(0.72, 0.075, 0.41, 0.035, 2), DEEP, [0, 0.635, 0]);
    body.add(plate(star(0.17, 0.085, 0.025), 0.03, 0.012, { back: false }), CREAM, [0, 0.31, 0.2]);
    // Two handles that arch over the top.
    for (const z of [0.15, -0.15]) body.add(ring(0.22, 0.165, 0.055, 0.02, 20, 0.5, -0.25), NAVY, [0, 0.65, z], [-90, 0, 0], [1, 1, 1.12], true);
    goods.add(ball(0.13, 16), RED, [-0.17, 0.68, 0]).add(box(0.03, 0.09, 0.03, 0.012, 1), NAVY, [-0.17, 0.83, 0], [0, 0, 15]);
    goods.add(ball(1, 14), GREEN, [-0.12, 0.83, 0], [0, 0, -35], [0.07, 0.022, 0.04]);
    goods.add(ball(1, 16), BREAD, [0.17, 0.72, -0.02], [0, 0, -22], [0.09, 0.3, 0.09]);
    for (let i = 0; i < 3; i++) goods.add(box(0.09, 0.022, 0.03, 0.01, 1), CREAM, [0.14 + i * 0.033, 0.78 + i * 0.08, 0.065], [0, 0, 15], 1, true);
    goods.add(ball(0.1, 14), YELLOW, [0.03, 0.66, 0.02]);
    return { body, goods };
  },
  from: { goods: [0, 0.68, 0] },
  act(p, t) {
    const squash = Math.sin(Math.PI * ramp(t, 0, 0.2)), out = Math.sin(Math.PI * ramp(t, 0.16, 0.76)), land = Math.sin(Math.PI * ramp(t, 0.74, 0.92));
    const k = squash * 0.14 + land * 0.09;
    p.body.scale.set(1 + k * 0.6, 1 - k, 1 + k * 0.6);
    p.goods.position.y = 0.68 * (1 - k) + 0.46 * out;
    p.goods.rotation.z = 0.5 * Math.sin(Math.PI * 2 * ease.inOut(ramp(t, 0.16, 0.76)));
  },
  long: 1.8, sound: "rustle", view: [24, 12],
};
