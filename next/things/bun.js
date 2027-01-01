/* A sticky bun: a swirl of dough with a spiral of white icing and a cherry on top. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, can, lathe } from "../engine/shape.js";
import { Vector3 } from "../engine/three.js";
import { ease, ramp } from "../engine/move.js";
const DOUGH = like(C.yellow, "#e59a3f"), CRUST = like(C.brown, "#b86a22"), ICING = C.white, CHERRY = like(like(C.red, "#e3182c"), { r: 0.08 }), STALK = like(like(C.green, "#4f8a2a"), { r: 0.6 }), WHITE = like(C.white, { r: 0.1, g: 0.12 });
const TOP = 0.57;
// A thick rope of dough wound into a coil that rises to the middle.
const coil = bend(lathe([[0, 0], ...Array.from({ length: 49 }, (_, i) => [1, i / 48]), [0, 1]], 9), ([px, py, pz]) => {
  const at = (u) => { const a = u * Math.PI * 4.6, r = 0.4 * (1 - 0.8 * u); return new Vector3(Math.sin(a) * r, 0.14 + 0.25 * u, Math.cos(a) * r); };
  const u = Math.min(1, Math.max(0, py)), way = at(Math.min(1, u + 0.01)).sub(at(Math.max(0, u - 0.01))).normalize(), up = new Vector3(0, 1, 0), n = up.addScaledVector(way, -way.y).normalize(), m = way.clone().cross(n), thick = 0.14 - 0.035 * u;
  return at(u).addScaledVector(n, pz * thick).addScaledVector(m, px * thick).toArray();
});
export default {
  parts() {
    const bun = new Part(), icing = new Part(), cherry = new Part();
    bun.add(lathe([[0, 0], [0.42, 0, 0.05], [0.47, 0.12, 0.08], [0.36, 0.2, 0.05], [0, 0.22]], 22), CRUST);
    bun.add(coil, DOUGH, [0, 0, 0], [0, 0, 0], 1, true).add(ball(0.139), DOUGH, [0, 0.14, 0.4], [0, 0, 0], 1, true);
    // Icing: a line squeezed along the top of the swirl, and a dab under the cherry.
    const spot = (u) => { const a = u * Math.PI * 4.6, r = 0.4 * (1 - 0.8 * u); return new Vector3(Math.sin(a) * r, 0.268 + 0.215 * u, Math.cos(a) * r); };
    icing.add(bend(lathe([[0, 0], ...Array.from({ length: 97 }, (_, i) => [1, i / 96]), [0, 1]], 5), ([px, py, pz]) => {
      const u = Math.min(1, Math.max(0, py)), along = spot(Math.min(1, u + 0.003)).sub(spot(Math.max(0, u - 0.003))).normalize(), up = new Vector3(0, 1, 0), n = up.addScaledVector(along, -along.y).normalize(), m = along.clone().cross(n);
      return spot(u).addScaledVector(n, pz * 0.03).addScaledVector(m, px * 0.042).toArray();
    }), ICING, [0, 0, 0], [0, 0, 0], 1, true);
    icing.add(ball(0.04), ICING, [0, 0.27, 0.4], [0, 0, 0], 1, true);
    icing.add(ball(1, 14), ICING, [0, TOP - 0.035, 0], [0, 0, 0], [0.16, 0.055, 0.16], true);
    cherry.add(ball(0.13, 16), CHERRY, [0, TOP + 0.1, 0]).add(ball(1, 6), WHITE, [-0.05, TOP + 0.15, 0.11], [0, 0, 40], [0.038, 0.022, 0.012], true);
    cherry.add(can(0.012, 0.17, 0, 6), STALK, [0.04, TOP + 0.28, 0], [0, 0, -28], 1, true).add(ball(1, 6), STALK, [0.11, TOP + 0.35, 0], [0, 0, 20], [0.07, 0.018, 0.035], true);
    return { bun, icing, cherry };
  },
  from: { cherry: [0, TOP + 0.1, 0] },
  act(p, t) {
    const up = Math.sin(Math.PI * ramp(t, 0.12, 0.56)), land = Math.sin(Math.PI * ramp(t, 0.56, 0.72)), squat = Math.sin(Math.PI * ramp(t, 0, 0.14)) + land, wobble = Math.sin(t * Math.PI * 14) * Math.sin(Math.PI * ramp(t, 0.6, 0.98));
    for (const m of [p.bun, p.icing]) m.scale.set(1 + 0.08 * squat, 1 - 0.14 * squat, 1 + 0.08 * squat);
    p.cherry.position.set(0, (TOP + 0.1) * (1 - 0.14 * squat) + 0.42 * up, 0);
    p.cherry.rotation.z = -Math.PI * 2 * ease.inOut(ramp(t, 0.14, 0.54)) + 0.2 * wobble;
    p.icing.rotation.y = 0.14 * wobble;
  },
  long: 2.2, sound: "boing", view: [0, 22],
};
