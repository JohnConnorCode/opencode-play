/* A cooking pot with two ears and a lid: it boils, the lid rattles up and steam comes out. */
import { C, like } from "../engine/colors.js";
import { Part, ball, can, lathe, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const RED = C.orange, CREAM = C.cream, NAVY = C.navy, STEEL = C.steel, STEAM = like(C.white, { r: 0.8, g: 0.12 });
const LID = [0, 0.6, 0];
export default {
  parts() {
    const pot = new Part(), lid = new Part(), steam = new Part();
    pot.add(lathe([[0, 0], [0.38, 0, 0.12], [0.43, 0.3], [0.43, 0.56, 0.02], [0.39, 0.585], [0, 0.585]], 30), RED);
    pot.add(ring(0.46, 0.4, 0.06, 0.025, 28), STEEL, [0, 0.565, 0]);
    pot.add(ring(0.437, 0.4, 0.07, 0, 28), CREAM, [0, 0.28, 0], [0, 0, 0], 1, true);
    for (const s of [-1, 1]) pot.add(ring(0.14, 0.075, 0.075, 0.03, 18, 0.5, s > 0 ? 0 : 0.5), NAVY, [s * 0.43, 0.43, 0]);
    lid.add(lathe([[0, 0.6], [0.45, 0.6, 0.025], [0.43, 0.65, 0.02], [0.22, 0.74, 0.2], [0, 0.755]], 30), RED);
    lid.add(can(0.05, 0.1, 0.01, 12), STEEL, [0, 0.79, 0]).add(ball(1, 16), NAVY, [0, 0.855, 0], [0, 0, 0], [0.11, 0.07, 0.11]);
    // The steam waits inside the pot.
    for (const [x, y, r] of [[-0.14, 0.36, 0.08], [0.15, 0.4, 0.07], [0, 0.47, 0.06]]) steam.add(ball(r, 10), STEAM, [x, y, 0.05], [0, 0, 0], 1, true);
    return { pot, lid, steam };
  },
  from: { lid: LID, steam: [0, 0.4, 0] },
  act(p, t) {
    const boil = ease.inOut(ramp(t, 0.04, 0.3)) - ease.inOut(ramp(t, 0.72, 0.94)), rise = ramp(t, 0.2, 0.86);
    p.lid.position.y = LID[1] + 0.2 * boil + 0.05 * boil * Math.abs(Math.sin(t * 46));
    p.lid.rotation.z = 0.16 * boil * Math.sin(t * 38);
    // The steam thins away up there, and fresh steam waits in the pot again.
    const gone = t > 0.86;
    p.steam.position.y = 0.4 + (gone ? 0 : 0.75 * Math.sin((Math.PI / 2) * rise));
    p.steam.scale.setScalar(gone ? Math.max(0.001, ramp(t, 0.9, 1)) : (1 + 0.6 * Math.sin((Math.PI / 2) * rise)) * Math.max(0.001, 1 - ramp(t, 0.66, 0.86)));
    p.steam.rotation.y = gone ? 0 : 1.4 * rise;
    p.pot.rotation.z = 0.025 * boil * Math.sin(t * 60);
  },
  long: 2.4, sound: "bubble", view: [10, 20],
};
