/* A delivery van: it hops, slides its side door back to show the parcels, and shuts it. */
import { C, like } from "../engine/colors.js";
import { Part, box, can, plate, rect } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const TEAL = C.teal, DEEP = C.teal, CREAM = C.cream, YELLOW = like(C.yellow, { g: 0.12 }), RUBBER = like(C.ink, "#1c1f27"), HOLE = C.ink, GLASS = like(like(C.navy, "#2c6486"), { r: 0.08 }), CARD = like(C.skin, "#d99a55");
export default {
  parts() {
    const body = new Part(), door = new Part();
    // The side of the van, drawn from the side: a tall back, a sloped windscreen, a short nose.
    body.add(plate([[-0.58, 0.16, 0.05], [0.58, 0.16, 0.05], [0.58, 0.86, 0.1], [-0.16, 0.86, 0.14], [-0.38, 0.54, 0.05], [-0.58, 0.48, 0.1]], 0.58, 0.07), TEAL, [0, 0, 0], [0, 90, 0]);
    body.add(plate(rect(0.44, 0.27, 0.05), 0.03, 0.01, { back: false }), GLASS, [0, 0.695, 0.268], [-34.5, 0, 0]);
    for (const s of [-1, 1]) {
      body.add(plate([[-0.14, 0.57, 0.03], [0.11, 0.57, 0.04], [0.11, 0.77, 0.06], [0, 0.77, 0.04]], 0.02, 0.008, { rim: 1, back: false }), GLASS, [s * 0.29, 0, 0.21], [0, s * 90, 0], s > 0 ? 1 : [-1, 1, 1]);
      body.add(can(0.065, 0.05, 0.02, 14), YELLOW, [s * 0.18, 0.37, 0.57], [90, 0, 0]);
      for (const z of [0.34, -0.34]) {
        body.add(can(0.16, 0.13, 0.05, 20), RUBBER, [s * 0.29, 0.16, z], [0, 0, 90]);
        body.add(can(0.07, 0.05, 0.02, 14), CREAM, [s * 0.36, 0.16, z], [0, 0, 90]);
      }
    }
    body.add(box(0.62, 0.09, 0.08, 0.035, 1), CREAM, [0, 0.24, 0.55]).add(box(0.62, 0.09, 0.08, 0.035, 1), CREAM, [0, 0.24, -0.55]);
    body.add(box(0.012, 0.58, 0.012, 0, 0), DEEP, [0, 0.55, -0.58]);
    // Behind the sliding door: dark, with parcels.
    body.add(box(0.012, 0.44, 0.38, 0, 0), HOLE, [0.29, 0.55, -0.15]);
    body.add(box(0.03, 0.2, 0.18, 0.012, 1), CARD, [0.295, 0.43, -0.08]).add(box(0.03, 0.14, 0.14, 0.012, 1), CARD, [0.295, 0.4, -0.25]).add(box(0.032, 0.14, 0.03, 0, 0), CREAM, [0.297, 0.4, -0.25]);
    door.add(box(0.045, 0.5, 0.43, 0.02, 1), DEEP, [0.32, 0.55, -0.15]);
    door.add(box(0.03, 0.035, 0.11, 0.012, 1), CREAM, [0.352, 0.55, -0.0]);
    door.add(plate(rect(0.34, 0.09, 0.04), 0.012, 0.004, { rim: 1, back: false }), CREAM, [0.345, 0.7, -0.15], [0, 90, 0]);
    return { body, door };
  },
  from: { door: [0.32, 0.55, -0.15] },
  act(p, t) {
    const hop = Math.sin(Math.PI * ramp(t, 0, 0.22)) * 0.08 + Math.sin(Math.PI * ramp(t, 0.84, 1)) * 0.035;
    const open = ease.back(ramp(t, 0.22, 0.45)) - ease.inOut(ramp(t, 0.68, 0.86));
    p.body.position.y = hop;
    p.door.position.set(0.32 + 0.03 * Math.min(1, open * 4), 0.55 + hop, -0.15 - 0.37 * open);
  },
  long: 2.2, sound: "beep", view: [62, 14],
};
