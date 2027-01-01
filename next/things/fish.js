/* A big orange fish: its tail swishes and it blows bubbles. */
import { C, like } from "../engine/colors.js";
import { Part, ball, plate, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const FISH = like(C.orange, "#ff7d1a"), FIN = like(C.yellow, "#ffb21a"), CREAM = C.cream, WHITE = like(C.white, { r: 0.12 }), EYE = like(C.glass, "#10131f"), LIP = C.red, BUBBLE = like(like(C.sky, "#aee6fb"), { r: 0.03, g: 0.12 });
const Y = 0.5, TAIL = [0, Y, -0.29];
export default {
  parts() {
    const fish = new Part(), tail = new Part(), bubbles = new Part();
    fish.add(ball(1, 20), FISH, [0, Y, 0.08], [0, 0, 0], [0.19, 0.34, 0.42]);
    // In these flat outlines the front is to the left; turned, they run along the fish.
    const flat = (p, line, paint, at = [0, 0, 0], thick = 0.06) => p.add(plate(line, thick, 0.022, { rim: 1, steps: 2 }), paint, at, [0, 90, 0]);
    flat(fish, [[-0.24, 0.79, 0.03], [0.22, 0.74, 0.03], [0.3, 1.04, 0.05], [0.0, 0.98, 0.15]], FIN);
    flat(fish, [[0.1, 0.0, 0.045], [0.25, 0.01, 0.035], [0.14, 0.23, 0.03], [-0.1, 0.21, 0.04]], FIN, [0, 0, 0], 0.09);
    for (const s of [-1, 1]) {
      fish.add(plate([[-0.08, 0.05, 0.05], [0.16, 0.09, 0.05], [0.17, -0.09, 0.06]], 0.035, 0.014, { rim: 1, steps: 2 }), FIN, [s * 0.2, 0.42, 0.02], [0, 90 - s * 22, 0]);
      fish.add(ball(0.098, 14), WHITE, [s * 0.11, 0.6, 0.34]).add(ball(0.058, 10), EYE, [s * 0.165, 0.6, 0.38]).add(ball(0.018, 6), WHITE, [s * 0.215, 0.628, 0.4]);
    }
    // Two cream stripes go right round it.
    for (const z of [0.07, -0.11]) {
      const k = Math.sqrt(1 - ((z - 0.08) / 0.42) ** 2);
      fish.add(ring(1.025, 0.95, 1, 0, 22), CREAM, [0, Y, z], [90, 0, 0], [0.19 * k, 0.065, 0.34 * k], true);
    }
    fish.add(ring(0.062, 0.028, 0.05, 0.016, 10), LIP, [0, 0.45, 0.49], [90, 0, 0]);
    flat(tail, [[-0.04, 0.07, 0.04], [0.29, 0.29, 0.07], [0.2, 0.0, 0.05], [0.29, -0.29, 0.07], [-0.04, -0.07, 0.04]], FIN, [0, Y, -0.29], 0.07);
    for (const [x, y, r] of [[-0.03, 0.45, 0.044], [0.05, 0.53, 0.032], [-0.05, 0.57, 0.022]]) bubbles.add(ball(r, 12), BUBBLE, [x, y, 0.38], [0, 0, 0], 1, true);
    return { fish, tail, bubbles };
  },
  from: { fish: [0, Y, 0], tail: TAIL, bubbles: [0, 0.46, 0.38] },
  act(p, t) {
    const all = Math.sin(Math.PI * t), swish = Math.sin(t * Math.PI * 8) * all, up = 0.14 * Math.sin(Math.PI * ramp(t, 0.05, 0.95));
    p.fish.position.y = Y + up; p.fish.rotation.set(-0.12 * Math.sin(Math.PI * 2 * t) * all, -0.16 * swish, 0);
    p.tail.position.set(0.05 * swish, Y + up, TAIL[2]);
    p.tail.rotation.y = 0.62 * swish;
    const rise = ramp(t, 0.24, 0.9);
    // They pop up there, and new ones wait inside its mouth again.
    const gone = t > 0.9, ahead = gone ? 0 : 0.26 * Math.sin((Math.PI / 2) * Math.min(1, rise * 2.5));
    p.bubbles.position.set(0, 0.46 + up + (gone ? 0 : 0.55 * ease.inOut(rise)), 0.38 + ahead);
    p.bubbles.scale.setScalar(gone ? Math.max(0.001, ramp(t, 0.93, 1)) : (1 + 1.2 * Math.sin(Math.PI * rise)) * Math.max(0.001, 1 - ramp(t, 0.82, 0.9)));
  },
  long: 2.6, sound: "bloop", view: [66, 8],
};
