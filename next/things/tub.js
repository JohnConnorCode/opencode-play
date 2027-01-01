/* A round wooden wash tub with iron bands, two handles and a washboard: the board scrubs and bubbles rise. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const OAK = like(C.brown, "#c8843a"), DEEP = like(C.brown, "#a8662a"), IRON = like(C.iron, "#3c4658"), WATER = like(like(C.sky, "#45c2ee"), { r: 0.06 }), FOAM = like(C.white, { g: 0.12 }), BUBBLE = like(like(C.white, "#c4efff"), { r: 0.03, g: 0.12 }), TIN = like(C.steel, "#e4eaf2"), FRAME = like(C.skin, "#f2c46a");
const H = 0.5, R0 = 0.46, R1 = 0.54, N = 14, BOARD = [-0.05, 0.62, -0.08];
export default {
  parts() {
    const tub = new Part(), board = new Part(), bubbles = new Part(), b = new Part();
    // Staves of two woods, wider at the top; two of them stand up as handles with a hole.
    for (let i = 0; i < N; i++) tub.add(lathe([[R0, 0], [R1, H], [R1 - 0.06, H], [R0 - 0.06, 0.08]], 2, 0.97 / N), i % 2 ? DEEP : OAK, [0, 0, 0], [0, (i * 360) / N, 0], 1, true);
    for (const s of [-1, 1]) tub.add(ring(0.12, 0.052, 0.065, 0, 14), OAK, [s * (R1 - 0.025), H + 0.08, 0], [0, 0, 90]).add(box(0.066, 0.1, 0.22, 0, 0), OAK, [s * (R1 - 0.028), H - 0.01, 0]);
    for (const y of [0.11, 0.39]) { const r = R0 + ((R1 - R0) * y) / H; tub.add(ring(r + 0.016, r - 0.02, 0.055, 0, 24), IRON, [0, y, 0]); }
    tub.add(can(R1 - 0.075, 0.014, 0, 24), WATER, [0, H - 0.08, 0]);
    for (const [x, z, r] of [[-0.33, 0.14, 0.085], [-0.24, 0.27, 0.065], [0.31, 0.2, 0.095], [0.17, 0.3, 0.06], [0.38, 0.02, 0.06]]) tub.add(ball(r, 6), FOAM, [x, H - 0.06, z], [0, 0, 0], 1, true);
    // The washboard leans back in the water: a frame and round ridges of tin.
    for (const s of [-1, 1]) b.add(box(0.075, 0.72, 0.07, 0.022, 1), FRAME, [s * 0.21, 0, 0]);
    b.add(box(0.5, 0.11, 0.08, 0.028, 1), FRAME, [0, 0.33, 0]).add(box(0.36, 0.56, 0.025, 0, 0), IRON, [0, -0.02, -0.012], [0, 0, 0], 1, true);
    for (let i = 0; i < 7; i++) b.add(box(0.35, 0.038, 0.038, 0, 0), TIN, [0, -0.22 + i * 0.07, 0.006], [45, 0, 0], 1, true);
    board.join(b, BOARD, [-14, 0, 0]);
    for (const [x, y, z, r] of [[-0.3, 0.64, 0.12, 0.05], [0.33, 0.74, 0.08, 0.065], [0.26, 0.6, 0.24, 0.038], [-0.36, 0.86, -0.02, 0.036]]) bubbles.add(ball(r, 10), BUBBLE, [x, y, z], [0, 0, 0], 1, true);
    return { tub, board, bubbles };
  },
  from: { board: BOARD, bubbles: [0, H, 0] },
  act(p, t) {
    const all = Math.sin(Math.PI * t), scrub = Math.sin(ramp(t, 0.06, 0.8) * Math.PI * 6) * Math.min(1, all * 2.5), rise = Math.sin(Math.PI * ramp(t, 0.12, 0.96));
    p.board.position.set(BOARD[0] + 0.03 * scrub, BOARD[1] + 0.13 * Math.abs(scrub), BOARD[2]);
    p.board.rotation.z = 0.09 * scrub;
    p.tub.rotation.z = 0.035 * scrub;
    p.tub.position.y = R1 * Math.abs(Math.sin(0.035 * scrub));
    p.bubbles.position.set(0.04 * Math.sin(t * 14) * all, H + 0.3 * rise, 0);
    p.bubbles.scale.setScalar(1 + 0.5 * rise);
  },
  long: 2.4, sound: "bubbles", view: [0, 24],
};
