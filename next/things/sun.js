/* A smiling sun: its rays turn and it swells with light. */
import { C, like } from "../engine/colors.js";
import { Part, ball, can, plate, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const SUN = like(C.yellow, { g: 0.12 }), RAY = like(like(C.yellow, "#ff9a14"), { g: 0.12 }), CHEEK = like(C.orange, "#ff7a4a"), EYE = like(C.glass, "#10131f"), GLINT = like(like(C.white, "#ffffff"), { g: 0.12 }), INK = like(C.brown, "#8a3a0c");
const Y = 0.526;
export default {
  parts() {
    const face = new Part(), rays = new Part();
    face.add(can(0.33, 0.17, 0.075, 30), SUN, [0, Y, 0.02], [90, 0, 0]);
    for (const s of [-1, 1]) {
      face.add(ball(1, 12), EYE, [s * 0.11, Y + 0.07, 0.11], [0, 0, 0], [0.045, 0.062, 0.028], true).add(ball(0.015, 6), GLINT, [s * 0.11 + 0.015, Y + 0.098, 0.138], [0, 0, 0], 1, true);
      face.add(ball(1, 10), CHEEK, [s * 0.2, Y - 0.04, 0.1], [0, 0, 0], [0.055, 0.04, 0.015], true);
    }
    face.add(ring(0.14, 0.11, 0.025, 0.008, 14, 0.32, -0.16), INK, [0, Y + 0.05, 0.115], [90, 0, 0], 1, true);
    const long = plate([[-0.085, 0.38, 0.03], [0.085, 0.38, 0.03], [0, 0.58, 0.035]], 0.09, 0.03, { rim: 1 }), short = plate([[-0.065, 0.38, 0.025], [0.065, 0.38, 0.025], [0, 0.49, 0.03]], 0.08, 0.027, { rim: 1 });
    for (let i = 0; i < 12; i++) rays.add(i % 2 ? short : long, i % 2 ? SUN : RAY, [0, Y, 0], [0, 0, i * 30], 1, true);
    return { face, rays };
  },
  from: { face: [0, Y, 0], rays: [0, Y, 0] },
  act(p, t) {
    const swell = Math.sin(Math.PI * ramp(t, 0.1, 0.9)), beat = Math.sin(t * Math.PI * 8) * swell;
    p.rays.rotation.z = -Math.PI * 2 * ease.inOut(t);
    p.rays.scale.setScalar(1 + 0.14 * swell + 0.05 * beat);
    p.face.scale.setScalar(1 + 0.12 * swell);
    p.face.rotation.z = 0.2 * Math.sin(t * Math.PI * 4) * swell;
    p.face.position.y = p.rays.position.y = Y + 0.16 * swell;
  },
  long: 2.4, sound: "shine", view: [12, 8],
};
