/* A golden hand bell with a wooden handle: it swings and rings. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const GOLD = like(C.brass, "#ffc11e"), DEEP = like(C.brass, "#d98d0c"), WOOD = like(C.dark, "#c4362a"), IRON = C.navy, WAVE = C.amber;
const TOP = [0, 0.78, 0];
export default {
  parts() {
    const bell = new Part(), clapper = new Part(), waves = new Part();
    // The mouth flares wide; inside is darker.
    bell.add(lathe([[0.36, 0.1], [0.42, 0.13, 0.03], [0.34, 0.2, 0.08], [0.25, 0.42, 0.14], [0.22, 0.62, 0.12], [0.1, 0.72, 0.06], [0, 0.73]], 28), GOLD);
    bell.add(lathe([[0, 0.66], [0.19, 0.55], [0.23, 0.35], [0.36, 0.1]], 20), DEEP);
    bell.add(ring(0.262, 0.23, 0.03, 0.008, 28), DEEP, [0, 0.42, 0]).add(ring(0.345, 0.31, 0.028, 0.008, 28), DEEP, [0, 0.21, 0]);
    bell.add(can(0.075, 0.07, 0.018, 16), GOLD, [0, 0.76, 0]);
    bell.add(lathe([[0, 0.78], [0.055, 0.79, 0.02], [0.085, 0.92, 0.08], [0.06, 1.03, 0.04], [0.08, 1.08, 0.03], [0, 1.12]], 16), WOOD);
    clapper.add(can(0.02, 0.4, 0, 8), IRON, [0, 0.3, 0]).add(ball(0.09, 14), IRON, [0, 0.09, 0]);
    // Ringing marks, waiting inside the bell.
    for (const s of [-1, 1]) for (const [r, y] of [[0.09, 0.36], [0.14, 0.34]]) waves.add(ring(r, r - 0.022, 0.014, 0, 10, 0.24, s > 0 ? 0.13 : 0.63), WAVE, [0, y, 0], [90, 0, 0], 1, true);
    return { bell, clapper, waves };
  },
  from: { bell: TOP, clapper: [0, 0.5, 0], waves: [0, 0.36, 0] },
  act(p, t) {
    const all = Math.sin(Math.PI * t), lift = 0.14 * (ease.inOut(ramp(t, 0, 0.16)) - ease.inOut(ramp(t, 0.84, 1)));
    const a = 0.42 * Math.sin(t * Math.PI * 9) * Math.min(1, all * 2.2), c = 0.75 * Math.sin(t * Math.PI * 9 - 1.1) * Math.min(1, all * 2.2);
    p.bell.rotation.z = a;
    p.bell.position.y = TOP[1] + lift;
    // The clapper hangs from a place inside the bell, which swings with it.
    const d = TOP[1] - 0.5;
    p.clapper.position.set(d * Math.sin(a), TOP[1] + lift - d * Math.cos(a), 0);
    p.clapper.rotation.z = c;
    const ringing = Math.abs(Math.sin(t * Math.PI * 9)) * Math.min(1, all * 2.2);
    p.waves.position.set(0, 0.36 + lift + 0.02 * ringing, 0);
    p.waves.scale.setScalar(1 + 3.4 * ringing);
  },
  long: 2.2, sound: "bell", view: [0, 14],
};
