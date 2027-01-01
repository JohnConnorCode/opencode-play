/* A green frog on a lily leaf: it crouches, leaps high with its legs out, and lands. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, plate, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const GREEN = like(C.green, "#5cc22e"), DEEP = like(C.green, "#3c9a22"), BELLY = like(C.cream, "#f4f0a0"), PAD = C.teal, VEIN = like(C.teal, "#2fb59c"), WHITE = C.white, EYE = like(C.glass, "#10131f"), INK = like(C.deepteal, "#1d4a14"), PINK = like(C.pink, "#f98a8a");
export default {
  parts() {
    const pad = new Part(), frog = new Part(), legs = new Part();
    pad.add(plate(Array.from({ length: 17 }, (_, i) => { const a = 0.25 + (i / 16) * (Math.PI * 2 - 0.5); return [Math.cos(a) * 0.56, Math.sin(a) * 0.5, 0.05]; }).concat([[0.08, 0, 0.02]]), 0.055, 0.022, { rim: 1, steps: 1 }), PAD, [0, 0.028, 0], [-90, 0, -60]);
    for (let i = 0; i < 6; i++) pad.add(box(0.36, 0.006, 0.02, 0, 0), VEIN, [Math.cos(i * 1.05) * 0.25, 0.058, Math.sin(i * 1.05) * 0.25], [0, -i * 60, 0], 1, true);
    frog.add(ball(1, 14), GREEN, [0, 0.33, -0.02], [-22, 0, 0], [0.28, 0.24, 0.3]);
    frog.add(ball(1, 10), BELLY, [0, 0.27, 0.11], [-22, 0, 0], [0.2, 0.18, 0.18]);
    frog.add(ball(1, 16), GREEN, [0, 0.52, 0.12], [0, 0, 0], [0.31, 0.17, 0.23]);
    for (const s of [-1, 1]) {
      frog.add(ball(0.125, 10), GREEN, [s * 0.17, 0.68, 0.11]);
      frog.add(ball(0.088, 10), WHITE, [s * 0.17, 0.7, 0.185]).add(ball(0.05, 8), EYE, [s * 0.165, 0.7, 0.26]).add(ball(0.015, 6), WHITE, [s * 0.165 + 0.02, 0.725, 0.305]);
      frog.add(ball(1, 6), PINK, [s * 0.22, 0.51, 0.3], [0, s * 35, 0], [0.045, 0.028, 0.012], true);
      frog.add(can(0.05, 0.24, 0.02, 8), GREEN, [s * 0.15, 0.17, 0.22], [0, 0, s * 16]);
      for (const a of [-28, 0, 28]) frog.add(ball(1, 6), DEEP, [s * 0.19 + Math.sin((a * Math.PI) / 180) * 0.07, 0.072, 0.29 + Math.cos((a * Math.PI) / 180) * 0.045], [0, a, 0], [0.028, 0.022, 0.07]);
      // Folded hind legs: a big thigh and a long flat foot.
      legs.add(ball(1, 10), DEEP, [s * 0.3, 0.27, -0.09], [34, 0, s * 12], [0.11, 0.12, 0.23]);
      legs.add(ball(1, 8), GREEN, [s * 0.38, 0.1, 0.02], [0, s * 30, 0], [0.065, 0.05, 0.18]);
      for (const a of [-1, 0, 1]) legs.add(ball(1, 6), DEEP, [s * (0.46 + a * 0.05), 0.08, 0.16 - Math.abs(a) * 0.03], [0, s * (25 + a * 30), 0], [0.026, 0.022, 0.08]);
    }
    frog.add(ring(0.24, 0.212, 0.022, 0, 6, 0.3, -0.15), INK, [0, 0.53, 0.125], [0, 0, 0], [1, 1, 1], true);
    return { pad, frog, legs };
  },
  from: { legs: [0, 0.3, -0.16] },
  act(p, t) {
    const squat = Math.sin(Math.PI * ramp(t, 0, 0.24)) + 0.7 * Math.sin(Math.PI * ramp(t, 0.72, 0.9)), air = ramp(t, 0.22, 0.74), high = 4 * air * (1 - air);
    const out = ease.out(ramp(t, 0.22, 0.38)) - ease.inOut(ramp(t, 0.56, 0.74));
    p.frog.position.y = 0.55 * high - 0.05 * squat;
    p.frog.scale.set(1 + 0.08 * squat, 1 - 0.1 * squat, 1);
    p.frog.rotation.x = -0.28 * Math.sin(Math.PI * 2 * air);
    p.legs.position.set(0, 0.3 + 0.55 * high - 0.02 * squat, -0.16 - 0.1 * out);
    p.legs.rotation.x = 1.1 * out + p.frog.rotation.x;
    p.pad.rotation.z = 0.05 * Math.sin(ramp(t, 0.7, 1) * Math.PI * 4) * (1 - ramp(t, 0.7, 1));
  },
  long: 2, sound: "frog", view: [18, 22],
};
