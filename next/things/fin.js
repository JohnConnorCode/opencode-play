/* A shark's fin in the sea: it swims off, dives and comes up again. */
import { C, like } from "../engine/colors.js";
import { Part, ball, lathe, plate, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const SEA = like(C.sky, "#1a9fc4"), FOAM = like(C.white, { r: 0.6 }), SKIN = like(C.navy, "#54708f"), PALE = like(C.sky, "#8ba6bf");
export default {
  parts() {
    const sea = new Part(), fin = new Part();
    sea.add(lathe([[0, 0], [0.55, 0, 0.04], [0.55, 0.1, 0.07], [0, 0.11]], 36), SEA);
    for (const [r, from, arc] of [[0.46, 0.04, 0.24], [0.47, 0.42, 0.2], [0.45, 0.72, 0.22]]) sea.add(ring(r, r - 0.045, 0.03, 0.014, 14, arc, from), FOAM, [0, 0.11, 0], [0, 0, 0], 1, true);
    // The nose of the fin is to the left: a bold front edge, a hollow back edge.
    const shape = [[-0.42, 0.06], [0.36, 0.06], [0.22, 0.16], [0.15, 0.3], [0.16, 0.46], [0.23, 0.62], [0.32, 0.76], [0.44, 0.9, 0.05], [0.34, 0.93, 0.05], [0.2, 0.9], [0.03, 0.81], [-0.14, 0.68], [-0.27, 0.5], [-0.36, 0.3]];
    fin.add(plate(shape, 0.12, 0.035, { steps: 4 }), SKIN);
    for (const s of [-1, 1]) fin.add(ball(1, 14), PALE, [-0.08, 0.3, s * 0.06], [0, 0, -38], [0.045, 0.2, 0.015]);
    for (const [x, r] of [[-0.4, 0.075], [-0.27, 0.055], [0.3, 0.07], [0.4, 0.045]]) fin.add(ball(r, 10), FOAM, [x, 0.11, 0.03]);
    return { sea, fin };
  },
  from: { fin: [0, 0.1, 0] },
  act(p, t) {
    // It swims off to the left, dives under, comes up on the right and swims home.
    const go = ease.in(ramp(t, 0.06, 0.34)), back = 1 - ease.out(ramp(t, 0.44, 0.9)), under = ease.in(ramp(t, 0.26, 0.38)) - ease.out(ramp(t, 0.44, 0.62));
    p.fin.position.set(t < 0.4 ? -0.2 * go : 0.2 * back, 0.1 - 0.95 * under, 0);
    p.fin.rotation.z = 0.2 * Math.sin(Math.PI * ramp(t, 0, 0.12)) - 0.35 * under * (t < 0.4 ? -1 : 1) + 0.1 * Math.sin(t * Math.PI * 10) * Math.sin(Math.PI * t);
    p.sea.scale.set(1 + 0.02 * Math.sin(t * Math.PI * 8), 1, 1 + 0.02 * Math.sin(t * Math.PI * 8));
  },
  long: 2.4, sound: "splash", view: [12, 20],
};
