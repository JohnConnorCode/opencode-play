/* A hand with its thumb up: it wiggles the thumb and gives a little jump. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, plate, star } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const SKIN = C.skin, CREASE = like(C.skin, "#d98f63"), NAIL = like(C.cream, "#ffd9cc"), SLEEVE = like(C.teal, { r: 0.6 }), CUFF = like(C.cream, { r: 0.55 }), GOLD = like(C.yellow, { g: 0.12 });
const ROOT = [-0.13, 0.62, 0.02];
export default {
  parts() {
    const hand = new Part(), thumb = new Part(), shine = new Part();
    hand.add(can(0.25, 0.18, 0.04, 22), SLEEVE, [0.02, 0.09, 0]).add(can(0.265, 0.07, 0.025, 22), CUFF, [0.02, 0.2, 0]);
    hand.add(can(0.16, 0.14, 0.02, 14), SKIN, [0.02, 0.28, 0]);
    // The palm, and four fingers curled in over it, one above the other.
    hand.add(box(0.36, 0.42, 0.3, 0.13, 2), SKIN, [-0.03, 0.48, -0.03]);
    for (let i = 0; i < 4; i++) {
      const y = 0.645 - i * 0.106;
      hand.add(box(0.36, 0.11, 0.2, 0.054, 2), SKIN, [0.1 - (i === 3 ? 0.02 : 0), y, 0.11]);
    }
    // The thumb stands straight up, with its nail.
    thumb.add(lathe([[0, -0.08], [0.11, 0, 0.08], [0.092, 0.17, 0.08], [0.1, 0.3, 0.08], [0.06, 0.42, 0.06], [0, 0.43]], 18, 1, 3), SKIN, ROOT, [0, 0, 6]);
    thumb.add(ball(1, 12), NAIL, [ROOT[0] - 0.033, ROOT[1] + 0.32, ROOT[2] + 0.084], [0, 0, 6], [0.052, 0.075, 0.025], true);
    for (const dy of [0.17, 0.195]) thumb.add(box(0.1, 0.008, 0.01, 0, 0), CREASE, [ROOT[0] - 0.02, ROOT[1] + dy, ROOT[2] + 0.092], [0, 0, 6], 1, true);
    for (const [x, y] of [[-0.14, 0.02], [0.14, 0.04], [0, 0.17]]) shine.add(plate(star(0.07, 0.03, 0.006, 4), 0.025, 0.006, { rim: 1, steps: 1 }), GOLD, [x * 0.1, y * 0.1, 0], [0, 0, 0], 0.1, true);
    return { hand, thumb, shine: new Part().join(shine, ROOT) };
  },
  from: { thumb: ROOT, shine: ROOT },
  act(p, t) {
    const all = Math.sin(Math.PI * t), jump = 0.1 * Math.sin(Math.PI * ramp(t, 0.56, 0.82)), wig = Math.sin(t * Math.PI * 9) * Math.sin(Math.PI * ramp(t, 0.04, 0.56));
    const pop = Math.sin(Math.PI * ramp(t, 0.6, 0.96));
    p.hand.position.y = jump;
    p.thumb.position.y = ROOT[1] + jump;
    p.thumb.rotation.z = 0.42 * wig;
    // The stars wait inside the thumb and fly out above it.
    p.shine.position.set(ROOT[0] - 0.04 * pop, ROOT[1] + 0.42 * pop + jump, ROOT[2] + 0.02 * all * pop);
    p.shine.scale.setScalar(1 + 9 * pop);
  },
  long: 2.0, sound: "ting", view: [0, 14],
};
