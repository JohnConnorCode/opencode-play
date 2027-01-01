/* A king: a great white beard, a red cloak trimmed in white fur, and a crown on his head. He waves his staff and nods. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, plate, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const RED = like(C.red, "#d8272a"), BLUE = like(C.blue, "#2b4a9a"), FUR = like(C.white, { r: 0.8 }), SKIN = C.skin, HAIR = like(C.white, { r: 0.8 }), GOLD = like(C.brass, "#ffc22a"), GEM = like(like(C.teal, "#1ac4b8"), { r: 0.1, g: 0.12 }), RUBY = like(C.red, { r: 0.1, g: 0.12 }), EYE = like(C.glass, "#10131f"), SPOT = like(C.ink, "#1c1c24"), PINK = like(C.pink, "#f08a7e");
const NECK = [0, 0.6, 0], HAND = [0.3, 0.42, 0.18];
export default {
  parts() {
    const body = new Part(), head = new Part(), staff = new Part();
    // The wide cloak to the floor, a blue front, and white fur round the hem and the shoulders.
    body.add(lathe([[0, 0], [0.34, 0, 0.03], [0.3, 0.2, 0.1], [0.18, 0.6, 0.12], [0, 0.64]], 16, 1, 1), RED);
    body.add(ring(0.355, 0.3, 0.075, 0.025, 16), FUR, [0, 0.042, 0]);
    body.add(plate([[-0.11, 0.08, 0.02], [0.11, 0.08, 0.02], [0.06, 0.5, 0.03], [-0.06, 0.5, 0.03]], 0.06, 0.015, { rim: 1, steps: 1 }), BLUE, [0, 0, 0.27], [-17, 0, 0]);
    body.add(ring(0.24, 0.12, 0.08, 0.03, 14), FUR, [0, 0.54, 0]);
    for (const a of [-1.3, -0.75, 0.75, 1.3]) body.add(ball(0.018, 5), SPOT, [Math.sin(a) * 0.232, 0.565, Math.cos(a) * 0.232], [0, 0, 0], 1, true);
    for (const s of [-1, 1]) body.add(ball(1, 8), RED, [s * 0.23, 0.45, 0.07], [0, 0, s * 30], [0.075, 0.13, 0.08], true);
    body.add(ball(0.055, 8), SKIN, [-0.27, 0.35, 0.15]);
    // The head, the beard and the crown.
    const y = 0.74;
    head.add(ball(0.165, 14), SKIN, [0, y, 0]);
    for (const s of [-1, 1]) {
      head.add(ball(1, 7), EYE, [s * 0.058, y + 0.025, 0.153], [0, s * 18, 0], [0.022, 0.028, 0.016], true).add(box(0.075, 0.022, 0.02, 0, 0), HAIR, [s * 0.062, y + 0.078, 0.152], [0, s * 18, s * 6], 1, true);
      head.add(ball(1, 6), HAIR, [s * 0.062, y - 0.048, 0.182], [0, 0, -s * 24], [0.072, 0.032, 0.03], true);
      head.add(ball(1, 6), HAIR, [s * 0.155, y - 0.02, -0.02], [0, 0, 0], [0.05, 0.1, 0.08], true);
    }
    head.add(ball(1, 6), PINK, [0, y - 0.012, 0.178], [0, 0, 0], [0.033, 0.038, 0.032], true);
    head.add(plate([[-0.15, 0.02, 0.04], [-0.08, -0.04, 0.03], [0, -0.02, 0.02], [0.08, -0.04, 0.03], [0.15, 0.02, 0.04], [0.08, -0.2, 0.08], [0, -0.26, 0.05], [-0.08, -0.2, 0.08]], 0.07, 0.03, { rim: 1, steps: 1 }), HAIR, [0, y - 0.045, 0.185], [-22, 0, 0]);
    // The crown: a band with five points, a ball on each, jewels in front.
    head.add(ring(0.158, 0.128, 0.075, 0, 16), GOLD, [0, y + 0.162, 0]);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      head.add(lathe([[0.05, 0], [0, 0.11]], 6), GOLD, [Math.sin(a) * 0.14, y + 0.195, Math.cos(a) * 0.14]).add(ball(0.026, 5), GOLD, [Math.sin(a) * 0.14, y + 0.31, Math.cos(a) * 0.14], [0, 0, 0], 1, true);
    }
    head.add(ball(1, 6), RUBY, [0, y + 0.162, 0.157], [0, 0, 0], [0.028, 0.03, 0.014], true);
    for (const s of [-1, 1]) head.add(box(0.032, 0.032, 0.014, 0, 0), GEM, [s * 0.095, y + 0.162, 0.127], [0, s * 37, 45], 1, true);
    // The staff in his hand.
    const [hx, hy, hz] = HAND;
    staff.add(can(0.022, 0.72, 0.006, 8), GOLD, [hx, hy + 0.04, hz]).add(ball(0.065, 10), RUBY, [hx, hy + 0.45, hz]).add(ring(0.045, 0.02, 0.035, 0.008, 12), GOLD, [hx, hy + 0.39, hz]);
    staff.add(ball(0.06, 8), SKIN, [hx, hy, hz]);
    return { body, head, staff };
  },
  from: { head: NECK, staff: HAND },
  act(p, t) {
    const up = ease.inOut(ramp(t, 0.04, 0.28)) - ease.inOut(ramp(t, 0.74, 0.96)), wave = Math.sin(ramp(t, 0.24, 0.76) * Math.PI * 4);
    p.staff.position.set(HAND[0] + 0.04 * up, HAND[1] + 0.16 * up, HAND[2]);
    p.staff.rotation.z = -0.3 * up + 0.3 * wave * up;
    const nod = Math.sin(Math.PI * ramp(t, 0.3, 0.52)) + Math.sin(Math.PI * ramp(t, 0.52, 0.74));
    p.head.rotation.set(0.2 * nod, 0, 0.08 * wave * up);
  },
  long: 2.2, sound: "tada", view: [10, 12],
};
