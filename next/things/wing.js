/* One great wing of a bird on a low round stand: long blue flight feathers, a row of sky-blue ones over them, small white ones on the arm. It beats, and a feather floats down. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, plate, ring, tube } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const WHITE = C.white, BLUE = C.blue, SKY = like(C.sky, "#6cc8e6"), QUILL = like(C.yellow, "#d9a441"), BASE = like(C.dark, "#c4362a"), GOLD = like(C.brass, "#ffc22a"), ARM = C.cream;
const ROOT = [-0.29, 0.32, 0.02];
// The arm of the wing, from the shoulder up to the wrist and out to the tip.
const BONE = [[0, 0], [0.1, 0.27], [0.3, 0.46], [0.56, 0.53], [0.76, 0.5]];
const bone = (u) => { const k = Math.min(BONE.length - 1.001, u * (BONE.length - 1)), i = Math.floor(k), f = k - i; return [0, 1].map((j) => BONE[i][j] * (1 - f) + BONE[i + 1][j] * f); };
/** One feather from [x, y] pointing at `turn` degrees: narrow at the quill, round at its end. */
const feather = (long, wide, thick = 0.028) => plate([[0, -wide * 0.35, 0.01], [long * 0.6, -wide, long * 0.3], [long, -wide * 0.25, wide], [long * 0.94, wide * 0.7, wide], [long * 0.55, wide, long * 0.3], [0, wide * 0.35, 0.01]], thick, 0.011, { rim: 1, steps: 3 });
export default {
  parts() {
    const stand = new Part(), wing = new Part(), loose = new Part();
    stand.add(can(0.25, 0.12, 0.04), BASE, [ROOT[0] + 0.04, 0.06, -0.02]).add(ring(0.262, 0.23, 0.03, 0.012), GOLD, [ROOT[0] + 0.04, 0.07, -0.02], [0, 0, 0], 1, true).add(ball(0.1), GOLD, [ROOT[0], 0.19, ROOT[2]]);
    const flat = new Part(), at = (u, z) => { const [x, y] = bone(u); return [x, y, z]; };
    // The long feathers: they hang from the arm and fan out toward the tip.
    for (let i = 0; i < 8; i++) { const u = 0.12 + (i / 7) * 0.88; flat.add(feather(0.34 + 0.2 * (i / 7), 0.062), BLUE, at(u, -0.03 + i * 0.001), [0, 0, -86 + 78 * (i / 7) ** 1.3], 1, true); }
    for (let i = 0; i < 7; i++) { const u = 0.1 + (i / 6) * 0.82; flat.add(feather(0.23 + 0.09 * (i / 6), 0.058), SKY, at(u, 0.008 + i * 0.001), [0, 0, -84 + 66 * (i / 6) ** 1.3], 1, true); }
    for (let i = 0; i < 6; i++) { const u = 0.08 + (i / 5) * 0.7; flat.add(feather(0.13 + 0.03 * (i / 5), 0.05), WHITE, at(u, 0.043 + i * 0.001), [0, 0, -80 + 56 * (i / 5) ** 1.3], 1, true); }
    // The arm itself, thin, under a last row of short soft feathers that hides it.
    flat.add(tube([0, 0.25, 0.5, 0.75, 1].map((u) => at(u, 0.04)), 0.045, 0.026, { sides: 8 }), ARM, [0, 0, 0], [0, 0, 0], 1, true);
    for (let i = 0; i < 10; i++) { const u = (i / 9) * 0.88; flat.add(feather(0.11, 0.042, 0.022), WHITE, at(u, 0.066 + i * 0.0012), [0, 0, -74 + 52 * (i / 9) ** 1.3], 1, true); }
    wing.join(flat, ROOT, [0, 0, 20], 0.76);
    const [x, y] = ROOT;
    loose.add(feather(0.2, 0.048), SKY, [x + 0.6, y + 0.12, -0.06], [0, 0, -76], 1, true);
    loose.add(box(0.008, 0.2, 0.008, 0, 0), QUILL, [x + 0.625, y + 0.025, -0.042], [0, 0, 14], 1, true);
    return { stand, wing, loose };
  },
  from: { wing: ROOT, loose: [ROOT[0] + 0.62, ROOT[1] + 0.03, -0.06] },
  act(p, t) {
    const all = Math.sin(Math.PI * t), beat = Math.sin(ramp(t, 0.04, 0.72) * Math.PI * 6) * Math.min(1, all * 2);
    p.wing.rotation.set(0, -0.6 * Math.abs(beat), 0.34 * beat);
    // One feather comes loose, rocks its way down to the floor and flies back.
    const fall = ease.inOut(ramp(t, 0.3, 0.72)) - ease.inOut(ramp(t, 0.8, 1)), rock = Math.sin(t * Math.PI * 7) * fall;
    p.loose.position.set(ROOT[0] + 0.62 + 0.1 * rock, ROOT[1] + 0.03 - 0.22 * fall, -0.06 + 0.3 * fall);
    p.loose.rotation.z = 0.9 * rock + 0.9 * fall;
  },
  long: 2.4, sound: "flap", view: [0, 12],
};
