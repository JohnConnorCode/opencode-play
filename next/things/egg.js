/* A spotted egg in a nest: it cracks, a beak looks out, and it closes again. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, lathe, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const SHELL = C.cream, SPOT = like(C.sky, "#4aa8c8"), STRAW = like(like(C.yellow, "#d99a3a"), { r: 0.8 }), DRY = like(C.brown, "#b06f24"), DOWN = like(like(C.yellow, "#ffd21f"), { r: 0.6 }), BEAK = C.orange, EYE = like(C.glass, "#10131f"), INSIDE = like(C.skin, "#e9b96a");
const N = 14, CUT = 0.56, R = 0.33, Y = 0.1, H = 0.86;
// The shell's line from the bottom to the top: [r, y].
const at = (u) => [R * Math.sin(Math.PI * u) * (1 - 0.16 * -Math.cos(Math.PI * u)), Y + (H * (1 - Math.cos(Math.PI * u))) / 2];
// Half the shell, its edge in points.
function half(part, low) {
  const us = low ? [0, 0.12, 0.25, 0.4, CUT] : [CUT, 0.68, 0.8, 0.9, 1];
  const line = us.map((u) => (u === 0 || u === 1 ? [0, at(u)[1]] : at(u)));
  part.add(lathe(line, N * 2, 1, 1), SHELL, [0, 0, 0], [0, 0, 0], 1, true);
  const [r, y] = at(CUT), s = low ? 1 : -1;
  for (let i = 0; i < N; i++) if (i % 2 === 0) {
    const a = ((i + 0.5) / N) * Math.PI * 2;
    part.add(lathe([[1, 0], [0, 1]], 3), SHELL, [Math.sin(a) * (r - 0.02), y - 0.004 * s, Math.cos(a) * (r - 0.02)], [low ? 0 : 180, (a * 180) / Math.PI, 0], [0.08, 0.085, 0.03], true);
  }
}
const spot = (part, u, b, s) => { const [r, y] = at(u); part.add(ball(1, 8), SPOT, [Math.sin(b) * (r - 0.004), y, Math.cos(b) * (r - 0.004)], [0, (b * 180) / Math.PI, 0], [0.05 * s, 0.062 * s, 0.014], true); };
export default {
  parts() {
    const nest = new Part(), top = new Part(), chick = new Part();
    nest.add(ring(0.47, 0.2, 0.14, 0.06, 20), STRAW, [0, 0.08, 0]);
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; nest.add(box(0.19, 0.024, 0.024, 0, 0), i % 2 ? DRY : STRAW, [Math.sin(a) * 0.4, 0.14 + (i % 3) * 0.018, Math.cos(a) * 0.4], [0, (a * 180) / Math.PI + (i % 2 ? 24 : -20), (i % 4) * 4 - 6], 1, true); }
    half(nest, true);
    for (const [u, b, s] of [[0.32, -0.5, 1], [0.44, 0.45, 0.7], [0.27, 0.9, 0.8], [0.4, 2.6, 1], [0.35, -2.2, 0.8]]) spot(nest, u, b, s);
    half(top, false);
    for (const [u, b, s] of [[0.72, 0.35, 0.9], [0.82, -0.7, 0.7], [0.68, -1.4, 0.8], [0.74, 2.4, 1], [0.65, 1.3, 0.6]]) spot(top, u, b, s);
    const y = at(CUT)[1];
    chick.add(ball(0.19, 16), DOWN, [0, y - 0.13, 0]);
    for (const s of [-1, 1]) chick.add(ball(0.033, 8), EYE, [s * 0.075, y - 0.06, 0.175], [0, 0, 0], 1, true);
    chick.add(lathe([[0, 0], [0.065, 0.012], [0, 0.14]], 10), BEAK, [0, y - 0.11, 0.165], [78, 0, 0]);
    return { nest, top, chick };
  },
  from: { top: [0, at(CUT)[1], 0] },
  act(p, t) {
    const y = at(CUT)[1], shake = Math.sin(t * Math.PI * 28) * Math.sin(Math.PI * ramp(t, 0, 0.22));
    const open = ease.back(ramp(t, 0.22, 0.42)) - ease.inOut(ramp(t, 0.76, 0.94)), peep = Math.sin(Math.PI * ramp(t, 0.44, 0.6)) + Math.sin(Math.PI * ramp(t, 0.6, 0.76));
    p.nest.rotation.z = 0.025 * shake;
    // The lid is drawn where it sits; while it is open it tips back about its own rim.
    p.top.rotation.set(-0.3 * open, 0, 0.3 * open + 0.06 * shake);
    p.top.position.set(-0.1 * open, y + 0.28 * open, -0.04 * open);
    p.chick.position.set(0, 0.16 * open + 0.025 * peep, 0.02 * peep);
  },
  long: 2.2, sound: "crack", view: [0, 18],
};
