/* A red-and-cream rocket on its fins: it lifts a little on its fire and lands. */
import { C, like } from "../engine/colors.js";
import { Part, ball, can, lathe, plate, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const CREAM = C.cream, RED = C.red, NAVY = C.navy, STEEL = C.steel, GLASS = like(like(C.sky, "#35b8e0"), { r: 0.06 }), WHITE = like(C.white, { r: 0.1, g: 0.12 });
const FIRE = like(C.amber, "#ff8a14"), HOT = like(C.warm, "#ffe04a"), SMOKE = like(C.white, { r: 0.8 });
const TAIL = [0, 0.2, 0.04];
export default {
  parts() {
    const ship = new Part(), fire = new Part(), smoke = new Part();
    ship.add(lathe([[0, 0.19], [0.17, 0.2, 0.03], [0.24, 0.45, 0.2], [0.22, 0.76, 0.2], [0.17, 0.9]], 20, 1, 3), CREAM);
    ship.add(lathe([[0.172, 0.89], [0.11, 1.03, 0.1], [0, 1.14]], 20, 1, 3), RED);
    ship.add(ring(0.183, 0.14, 0.05, 0.012, 20), NAVY, [0, 0.89, 0]);
    ship.add(ring(0.215, 0.15, 0.06, 0.014, 20), NAVY, [0, 0.25, 0]);
    ship.add(can(0.11, 0.08, 0.015, 16, 0.085), STEEL, [0, 0.17, 0]);
    // The round window with its bolts.
    ship.add(ball(1, 16), GLASS, [0, 0.63, 0.215], [0, 0, 0], [0.1, 0.1, 0.035], true);
    ship.add(ring(0.135, 0.095, 0.05, 0.014, 18), STEEL, [0, 0.63, 0.232], [90, 0, 0]);
    ship.add(ball(1, 7), WHITE, [-0.035, 0.665, 0.25], [0, 0, 40], [0.038, 0.018, 0.008], true);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; ship.add(ball(0.013, 5), NAVY, [Math.sin(a) * 0.116, 0.63 + Math.cos(a) * 0.116, 0.26], [0, 0, 0], 1, true); }
    // Three fins it stands on: left, right and behind.
    const fin = plate([[0.15, 0.48, 0.05], [0.16, 0.14, 0.02], [0.33, 0, 0.015], [0.43, 0, 0.02], [0.41, 0.24, 0.1]], 0.075, 0.025, { rim: 1, steps: 3 });
    for (const turn of [0, 180, 90]) ship.add(fin, RED, [0, 0, 0], [0, turn, 0]);
    // The fire waits inside the rocket's foot.
    for (const [r, h, paint] of [[0.085, 0.14, FIRE], [0.05, 0.1, HOT]]) fire.add(lathe([[0, -h], [r * 0.8, -h * 0.45, 0.03], [r, -h * 0.15, 0.03], [0, 0]], 10), paint, [0, 0.2, paint === HOT ? 0.045 : 0]);
    for (const [x, z, r] of [[-0.11, 0.02, 0.07], [0.11, 0.02, 0.07], [0, 0.1, 0.06], [0, -0.1, 0.07]]) smoke.add(ball(r, 9), SMOKE, [x * 0.4, 0.1, z * 0.4], [0, 0, 0], 0.4, true);
    // A little forward, so that fins and window stand over the middle.
    const on = (part) => new Part().join(part, [0, 0, 0.04]);
    return { ship: on(ship), fire: on(fire), smoke: on(smoke) };
  },
  from: { ship: TAIL, fire: TAIL, smoke: [0, 0.1, 0.04] },
  act(p, t) {
    const shake = Math.sin(t * Math.PI * 40) * (Math.sin(Math.PI * ramp(t, 0, 0.2)) + 0.3 * Math.sin(Math.PI * ramp(t, 0.2, 0.7)));
    const up = 0.34 * (ease.inOut(ramp(t, 0.16, 0.5)) - ease.inOut(ramp(t, 0.6, 0.9))), burn = ease.out(ramp(t, 0.04, 0.2)) - ease.inOut(ramp(t, 0.8, 0.94));
    p.ship.position.set(0.012 * shake, TAIL[1] + up, TAIL[2]);
    p.fire.position.set(0.012 * shake, TAIL[1] + up, TAIL[2]);
    p.fire.scale.set(1 + 0.3 * burn, 1 + burn * (0.6 + up * 1.6 + 0.18 * Math.sin(t * Math.PI * 30)), 1 + 0.3 * burn);
    // Puffs roll out along the floor while the fire burns low, and pull back under the rocket.
    const puff = Math.sin(Math.PI * ramp(t, 0.1, 0.5)) + Math.sin(Math.PI * ramp(t, 0.66, 0.98));
    p.smoke.scale.set(1 + 4.5 * puff, 1 + 2 * puff, 1 + 3.5 * puff);
  },
  long: 2.2, sound: "jet", view: [0, 14],
};
