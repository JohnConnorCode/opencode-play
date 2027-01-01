/* A pink spotted dress with a yellow sash on its stand: it twirls and the skirt flies wide. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, box, can, lathe, plate, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const CLOTH = like(like(C.pink, "#ff5fa2"), { r: 0.55 }), SASH = C.yellow, DOT = C.cream, TRIM = like(C.white, { r: 0.55 }), STAND = C.navy, GOLD = like(C.brass, "#ffc22a");
const WAIST = 0.66;
export default {
  parts() {
    const stand = new Part(), top = new Part(), skirt = new Part();
    stand.add(can(0.2, 0.05, 0.018, 20), STAND, [0, 0.025, 0]).add(can(0.022, 0.6, 0, 8), STAND, [0, 0.34, 0]).add(ball(0.04, 8), GOLD, [0, 1.15, 0]).add(can(0.014, 0.1, 0, 8), GOLD, [0, 1.12, 0]);
    // Bodice with a round neck, puffed sleeves and a sash with a bow.
    top.add(lathe([[0, WAIST], [0.13, WAIST], [0.2, 0.9, 0.08], [0.21, 1.0, 0.06], [0.08, 1.07, 0.03], [0, 1.06]], 16, 1, 1), CLOTH, [0, 0, 0], [0, 0, 0], [1, 1, 0.68]);
    top.add(ring(0.095, 0.065, 0.035, 0, 16), TRIM, [0, 1.065, 0], [0, 0, 0], [1, 1, 0.7], true);
    for (const s of [-1, 1]) {
      top.add(ball(1, 9), CLOTH, [s * 0.24, 0.96, 0], [0, 0, s * 28], [0.12, 0.095, 0.1]).add(ring(0.066, 0.046, 0.03, 0, 10), TRIM, [s * 0.31, 0.915, 0], [0, 0, s * 62], 1, true);
      top.add(ring(0.085, 0.04, 0.05, 0, 10), SASH, [s * 0.085, WAIST + 0.02, 0.12], [90, 0, s * 16], [1, 1, 0.62], true);
    }
    top.add(ring(0.145, 0.11, 0.065, 0, 16), SASH, [0, WAIST + 0.015, 0], [0, 0, 0], [1, 1, 0.72], true).add(ball(0.04, 8), SASH, [0, WAIST + 0.02, 0.125], [0, 0, 0], 1, true);
    // A wide skirt in folds, with a white hem and dots.
    const folds = (line, grow) => bend(lathe(line, 36, 1, 1), ([px, py, pz]) => {
      const a = Math.atan2(px, pz), wave = 1 + grow * Math.sin(a * 10) * Math.min(1, Math.max(0, (WAIST - py) / 0.4));
      return [px * wave, py, pz * wave * 0.78];
    });
    skirt.add(folds([[0.45, 0.22], [0.33, 0.36], [0.22, 0.52], [0.13, WAIST]], 0.08), CLOTH, [0, 0, 0], [0, 0, 0], 1, true);
    skirt.add(folds([[0.465, 0.19], [0.45, 0.235]], 0.08), TRIM, [0, 0, 0], [0, 0, 0], 1, true);
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4, y = 0.29 + (i % 3) * 0.1, r = [0.4, 0.3, 0.22][i % 3] * (1 + 0.08 * Math.sin(a * 10)) + 0.008;
      skirt.add(ball(1, 6), DOT, [Math.sin(a) * r, y, Math.cos(a) * r * 0.78], [0, (a * 180) / Math.PI, 0], [0.034, 0.036, 0.012], true);
    }
    return { stand, top, skirt };
  },
  from: { skirt: [0, WAIST, 0] },
  act(p, t) {
    const spin = ease.inOut(ramp(t, 0.08, 0.84)), flare = Math.sin(Math.PI * ramp(t, 0.08, 0.92)), hop = 0.1 * Math.sin(Math.PI * ramp(t, 0.12, 0.6));
    for (const m of [p.top, p.skirt]) { m.rotation.y = Math.PI * 4 * spin; }
    p.top.position.y = hop;
    p.skirt.position.y = WAIST + hop;
    p.skirt.scale.set(1 + 0.28 * flare, 1 - 0.16 * flare, 1 + 0.28 * flare);
  },
  long: 2.2, sound: "swish", view: [0, 14],
};
