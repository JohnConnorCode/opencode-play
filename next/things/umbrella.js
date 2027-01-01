/* A striped umbrella standing open: it spins round, shuts a little and springs open. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, can, lathe, ring } from "../engine/shape.js";
import { Vector3 } from "../engine/three.js";
import { ease, ramp } from "../engine/move.js";
const RED = C.red, CREAM = C.cream, YELLOW = C.yellow, WOOD = like(C.brown, "#9a6030"), NAVY = C.navy, TEAL = C.teal;
const TOP = 0.98, R = 0.55, DEEP = 0.34, N = 8;
// One eighth of the canopy: from the tip down to a scalloped edge.
const gore = (i) => bend(lathe([[1, 0], [1, 0.25], [1, 0.5], [1, 0.75], [1, 1]], 4, 1 / N), ([x, y, z]) => {
  const a = Math.atan2(x, z) + (i / N) * Math.PI * 2, f = (Math.atan2(x, z) * N) / (Math.PI * 2), u = 1 - y;
  const r = R * Math.sin(u * Math.PI * 0.5) * (1 - 0.05 * u * Math.sin(Math.PI * f));
  return [Math.sin(a) * r, TOP - DEEP * (1 - Math.cos(u * Math.PI * 0.5)) + 0.07 * u ** 4 * Math.sin(Math.PI * f), Math.cos(a) * r];
});
export default {
  parts() {
    const stick = new Part(), canopy = new Part();
    // A crook handle that stands in a little round stand.
    stick.add(can(0.022, 0.84, 0.006, 10), NAVY, [0, 0.62, 0]);
    stick.add(ring(0.13, 0.04, 0.07, 0.02, 20), TEAL, [0, 0.035, 0]);
    stick.add(bend(lathe([[0, 0], ...Array.from({ length: 11 }, (_, i) => [1, i / 10]), [0, 1]], 9), ([x, y, z]) => {
      const a = y * Math.PI * 1.15, c = new Vector3(0.11 - Math.cos(a) * 0.11, 0.2 - Math.sin(a) * 0.11, 0), n = new Vector3(-Math.cos(a), -Math.sin(a), 0);
      return c.addScaledVector(n, x * 0.042).add(new Vector3(0, 0, z * 0.042)).toArray();
    }), WOOD, [0, 0, 0], [0, 0, 0], 1, true);
    stick.add(can(0.042, 0.12, 0.012, 12), WOOD, [0, 0.25, 0]);
    for (let i = 0; i < N; i++) {
      const paint = i % 2 ? CREAM : RED, g = gore(i);
      canopy.add(g, paint, [0, 0, 0], [0, 0, 0], 1, true);
      // The same piece a little inside, seen from below.
      canopy.add(bend(lathe([[1, 1], [1, 0.5], [1, 0]], 3, 1 / N), ([x, y, z]) => { const a = Math.atan2(x, z) + (i / N) * Math.PI * 2, u = 1 - y; return [Math.sin(a) * R * 0.97 * Math.sin(u * 1.5708), TOP - 0.02 - DEEP * (1 - Math.cos(u * 1.5708)), Math.cos(a) * R * 0.97 * Math.sin(u * 1.5708)]; }), i % 2 ? CREAM : RED, [0, 0, 0], [0, 0, 0], 1, true);
      const b = (i / N) * Math.PI * 2;
      canopy.add(ball(0.028, 6), YELLOW, [Math.sin(b) * R, TOP - DEEP, Math.cos(b) * R], [0, 0, 0], 1, true);
    }
    canopy.add(lathe([[0, 0], [0.04, 0.01], [0.022, 0.05], [0, 0.11]], 10), YELLOW, [0, TOP - 0.01, 0]);
    return { stick, canopy };
  },
  from: { canopy: [0, TOP, 0] },
  act(p, t) {
    const shut = Math.sin(Math.PI * ramp(t, 0.6, 0.82)), pop = Math.sin(Math.PI * ramp(t, 0.82, 1));
    p.canopy.rotation.y = Math.PI * 2 * ease.inOut(ramp(t, 0.02, 0.6));
    p.canopy.scale.set(1 - 0.45 * shut + 0.07 * pop, 1 + 0.55 * shut - 0.06 * pop, 1 - 0.45 * shut + 0.07 * pop);
    p.stick.rotation.z = 0.06 * Math.sin(t * Math.PI * 4) * Math.sin(Math.PI * t);
  },
  long: 2.2, sound: "flap", view: [0, 16],
};
