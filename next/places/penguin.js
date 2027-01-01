/* A penguin, its foot at 0, front to +z. Five of them stand on the ice, and one jumps out of the box in the workshop. Flippers hang from (±0.4, 0.82, 0). */
import { Part, ball, box, lathe, ring } from "../engine/shape.js";
import { C, like } from "../engine/colors.js";
const P = { black: like(C.navy, "#1b2233"), white: like(C.white, "#f7f9ff"), shine: like(C.lamp, "#ffffff"), orange: like(C.orange, "#ff8c1f"), red: like(C.red, "#e8412f"), yellow: like(C.yellow, "#ffd21f"), pink: like(C.pink, "#ff8f8a") };
export function penguin() {
  const body = new Part();
  body.add(lathe([[0, 0.08], [0.34, 0.14, 0.2], [0.46, 0.48, 0.3], [0.36, 0.9, 0.3], [0.24, 1.1, 0.1], [0, 1.16]], 13), P.black);
  body.add(ball(0.33, 12), P.white, [0, 0.55, 0.2], [0, 0, 0], [1, 1.35, 0.84]);
  body.add(ball(0.3, 12), P.black, [0, 1.16, 0.02]);
  for (const s of [-1, 1]) {
    body.add(ball(0.13, 8), P.white, [s * 0.11, 1.19, 0.21], [0, 0, 0], [1, 1.1, 0.75]).add(ball(0.06, 6), P.black, [s * 0.105, 1.2, 0.3]).add(ball(0.02, 5), P.shine, [s * 0.085, 1.23, 0.355]);
    body.add(ball(0.19, 8), P.orange, [s * 0.18, 0.07, 0.16], [0, s * 22, 0], [0.85, 0.38, 1.35]);
  }
  // Yellow tufts over the eyes, and rosy cheeks.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) body.add(lathe([[0, 0], [0.035, 0], [0, 0.2 - i * 0.03]], 6), P.yellow, [s * (0.15 + i * 0.035), 1.31 - i * 0.03, 0.17 - i * 0.05], [-20, 0, -s * (42 + i * 24)]);
    body.add(ball(0.055, 6), P.pink, [s * 0.22, 1.09, 0.22], [0, s * 40, 0], [1, 0.7, 0.35]);
  }
  body.add(lathe([[0.1, 0], [0.06, 0.1, 0.05], [0, 0.21]], 10), P.orange, [0, 1.08, 0.27], [96, 0, 0], [1.25, 1, 0.75]);
  body.add(ring(0.31, 0.2, 0.11, 0.05, 12), P.red, [0, 0.95, 0.03], [8, 0, 0]).add(box(0.14, 0.36, 0.07, 0.03, 1), P.red, [0.17, 0.78, 0.36], [-16, 0, 14]);
  return { body: body.build([0, 0, 0], 0.55), flipper: new Part().add(ball(0.3, 9), P.black, [0, -0.24, 0], [0, 0, 0], [0.24, 1.05, 0.52]).build([0, 0, 0], 0) };
}
