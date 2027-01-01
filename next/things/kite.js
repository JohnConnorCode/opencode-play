/* A kite in four colours with a tail of bows: it swoops up into the wind. */
import { C as PAINT, like } from "../engine/colors.js";
import { Part, ball, bend, box, can, lathe, plate, ring } from "../engine/shape.js";
import { Vector3 } from "../engine/three.js";
import { ease, ramp } from "../engine/move.js";
const RED = PAINT.red, YELLOW = PAINT.yellow, TEAL = PAINT.teal, ORANGE = PAINT.orange, WOOD = PAINT.brown, STRING = like(like(PAINT.navy, "#31405f"), { r: 0.6 }), EYE = like(PAINT.glass, "#10131f");
const C = [0, 0.72, 0], LOW = [0.03, 0.4, 0];
// A string through points, as a thin soft tube.
const string = (points, r) => bend(lathe([[0, 0], ...Array.from({ length: 13 }, (_, i) => [1, i / 12]), [0, 1]], 5), ([x, y, z]) => {
  const k = Math.max(0, Math.min(points.length - 2, Math.floor(y * (points.length - 1)))), u = y * (points.length - 1) - k, a = new Vector3(...points[k]), b = new Vector3(...points[k + 1]);
  return a.lerp(b, u).add(new Vector3(x * r, 0, z * r)).toArray();
});
export default {
  parts() {
    const kite = new Part(), tail = new Part(), reel = new Part();
    const [x, y] = C, TOP = [x, y + 0.46], L = [x - 0.34, y + 0.1], R = [x + 0.34, y + 0.1], B = [x, y - 0.34], M = [x, y + 0.1];
    const quarter = (pts, paint) => kite.add(plate(pts, 0.04, 0.008, { rim: 1, steps: 1 }), paint, [0, 0, 0], [0, 0, 0], 1, true);
    quarter([M, TOP, L], RED); quarter([M, R, TOP], YELLOW); quarter([M, L, B], TEAL); quarter([M, B, R], ORANGE);
    kite.add(box(0.022, 0.8, 0.022, 0, 0), WOOD, [x, y + 0.06, 0.028], [0, 0, 0], 1, true).add(box(0.68, 0.022, 0.022, 0, 0), WOOD, [x, y + 0.1, 0.028], [0, 0, 0], 1, true);
    for (const s of [-1, 1]) kite.add(ball(0.035, 8), EYE, [x + s * 0.09, y + 0.2, 0.04], [0, 0, 0], [1, 1.2, 0.6], true);
    kite.add(ring(0.08, 0.058, 0.014, 0, 12, 0.4, -0.2), EYE, [x, y + 0.08, 0.035], [90, 0, 0], 1, true);
    // The tail: a wavy string with three bows.
    const way = [B, [x + 0.14, 0.3], [x - 0.02, 0.22], [x - 0.22, 0.18], [x - 0.3, 0.09], [x - 0.44, 0.07]].map(([a, b]) => [a, b, 0]);
    tail.add(string(way, 0.009), STRING, [0, 0, 0], [0, 0, 0], 1, true);
    [[way[1], YELLOW, 40], [way[3], RED, -15], [[x - 0.43, 0.075, 0], TEAL, 10]].forEach(([[a, b], paint, turn]) => {
      for (const s of [-1, 1]) tail.add(plate([[0, 0, 0.008], [s * 0.1, -0.055, 0.012], [s * 0.1, 0.055, 0.012]].sort(() => s), 0.03, 0.008, { rim: 1 }), paint, [a, b, 0.012], [0, 0, turn], 1, true);
      tail.add(ball(0.022, 8), paint, [a, b, 0.025], [0, 0, 0], 1, true);
    });
    // The string down to a reel on the ground.
    reel.add(string([[x, y + 0.1, -0.04], [x + 0.28, 0.36, -0.06], [x + 0.38, 0.09, 0.02]], 0.006), STRING, [0, 0, 0], [0, 0, 0], 1, true);
    reel.add(can(0.085, 0.03, 0.008, 14), RED, [x + 0.33, 0.085, 0.02], [0, 0, 90]).add(can(0.085, 0.03, 0.008, 14), RED, [x + 0.47, 0.085, 0.02], [0, 0, 90]).add(can(0.05, 0.14, 0.008, 12), WOOD, [x + 0.4, 0.085, 0.02], [0, 0, 90]);
    return { kite, tail, reel };
  },
  act(p, t) {
    const up = ease.inOut(ramp(t, 0, 0.35)) - ease.inOut(ramp(t, 0.68, 1)), all = Math.sin(Math.PI * t), swing = Math.sin(t * Math.PI * 5) * all;
    const x = 0.14 * swing, y = 0.24 * up, a = -0.22 * swing;
    // Turn about the middle of the sail, for the kite and the tail that hangs from it.
    for (const m of [p.kite, p.tail]) {
      m.rotation.z = a;
      m.position.set(x + C[0] - (C[0] * Math.cos(a) - C[1] * Math.sin(a)), y + C[1] - (C[0] * Math.sin(a) + C[1] * Math.cos(a)), 0);
    }
    p.tail.rotation.y = 0.5 * Math.sin(t * Math.PI * 9) * all;
    p.reel.scale.set(1, 1 + y / 0.84, 1);
  },
  long: 2.2, sound: "whoosh", view: [0, 10],
};
