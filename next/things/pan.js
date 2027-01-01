/* A frying pan with an egg: it tosses the egg over and catches it. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, plate, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const IRON = like(C.iron, "#2c3a5c"), INSIDE = C.ink, ORANGE = C.orange, STEEL = C.steel, WHITE = C.white, YOLK = like(C.yellow, { r: 0.1 }), GLINT = like(like(C.white, "#ffffff"), { g: 0.12 });
const X = -0.2, EGG = [X, 0.075, 0];
export default {
  parts() {
    const pan = new Part(), egg = new Part();
    pan.add(lathe([[0, 0], [0.3, 0, 0.04], [0.38, 0.14, 0.012], [0.35, 0.155, 0.012], [0.3, 0.05, 0.02], [0, 0.05]], 30), IRON, [X, 0, 0]);
    pan.add(can(0.29, 0.008, 0, 26), INSIDE, [X, 0.055, 0]);
    pan.add(ring(0.39, 0.345, 0.028, 0, 30), STEEL, [X, 0.15, 0]);
    pan.add(box(0.14, 0.05, 0.085, 0.018, 1), STEEL, [X + 0.42, 0.13, 0], [0, 0, 8]);
    pan.add(box(0.3, 0.075, 0.12, 0.035, 2), ORANGE, [X + 0.6, 0.17, 0], [0, 0, 9]);
    pan.add(ring(0.05, 0.022, 0.03, 0, 12), STEEL, [X + 0.755, 0.2, 0], [0, 0, 9]);
    // The egg: a wobbly white and a high yellow yolk.
    const white = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2, r = 0.215 + 0.035 * Math.sin(a * 3 + 1); return [Math.cos(a) * r, Math.sin(a) * r, 0.1]; });
    egg.add(plate(white, 0.04, 0.018, { steps: 2 }), WHITE, EGG, [-90, 0, 0]);
    egg.add(ball(1, 18), YOLK, [X + 0.02, 0.1, 0.01], [0, 0, 0], [0.11, 0.075, 0.11]).add(ball(0.018, 8), GLINT, [X - 0.02, 0.16, 0.06], [0, 0, 0], 1, true);
    return { pan, egg };
  },
  from: { pan: [X + 0.6, 0.17, 0], egg: EGG },
  act(p, t) {
    // Down a little, then a flick: the handle is what turns it.
    const dip = Math.sin(Math.PI * ramp(t, 0, 0.2)), flick = Math.sin(Math.PI * ramp(t, 0.16, 0.42)), take = Math.sin(Math.PI * ramp(t, 0.72, 0.92));
    p.pan.rotation.z = 0.09 * dip - 0.34 * flick + 0.05 * take;
    p.pan.position.y = 0.17 + 0.12 * flick - 0.02 * take;
    const air = ramp(t, 0.22, 0.76), up = 4 * air * (1 - air), lift = 0.6 * 0.34 * flick + 0.12 * flick;
    p.egg.position.y = EGG[1] + Math.max(0.85 * up, lift * (1 - up));
    p.egg.rotation.x = -Math.PI * 2 * ease.inOut(air);
    p.egg.scale.y = 1 - 0.35 * Math.sin(Math.PI * ramp(t, 0.76, 0.9));
  },
  long: 2, sound: "sizzle", view: [14, 34],
};
