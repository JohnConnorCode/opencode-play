/* A tin can with a label: the lid flips up by its ring and the peas hop out. */
import { C, like } from "../engine/colors.js";
import { Part, ball, can, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const TIN = C.steel, RIM = like(C.steel, "#e4eaf2"), LABEL = C.red, CREAM = C.cream, YELLOW = C.yellow, PEA = like(C.green, "#57b82f"), DARK = like(like(C.navy, "#2c3446"), { r: 0.6 });
const H = 0.82, HINGE = [0, H + 0.01, -0.3];
export default {
  parts() {
    const tin = new Part(), lid = new Part(), peas = new Part();
    tin.add(can(0.33, H, 0.03, 26), TIN, [0, H / 2, 0]);
    // The rolled seams top and bottom, and the ridges that stiffen a tin.
    for (const y of [0.03, H - 0.02]) tin.add(ring(0.362, 0.3, 0.05, 0.022), RIM, [0, y, 0]);
    for (const y of [0.11, H - 0.1]) tin.add(ring(0.341, 0.3, 0.024, 0.011), RIM, [0, y, 0], [0, 0, 0], 1, true);
    tin.add(ring(0.342, 0.3, 0.5, 0, 24), LABEL, [0, H / 2, 0], [0, 0, 0], 1, true);
    // A label of stripes and dots: nothing on it that he could name instead.
    for (const y of [-0.21, 0.21]) tin.add(ring(0.346, 0.3, 0.038, 0.01), YELLOW, [0, H / 2 + y, 0], [0, 0, 0], 1, true);
    tin.add(ring(0.345, 0.3, 0.19, 0.006), CREAM, [0, H / 2, 0], [0, 0, 0], 1, true);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; tin.add(ball(1, 8), LABEL, [Math.sin(a) * 0.344, H / 2, Math.cos(a) * 0.344], [0, i * 45, 0], [0.052, 0.052, 0.01], true); }
    tin.add(can(0.29, 0.012, 0, 16), DARK, [0, H + 0.002, 0]); // Open, under the lid.
    lid.add(can(0.3, 0.035, 0.012, 26), RIM, [0, H + 0.02, 0]);
    lid.add(ring(0.11, 0.055, 0.034, 0.015), TIN, [0, H + 0.052, 0.15]).add(can(0.03, 0.03, 0.008, 10), TIN, [0, H + 0.05, 0.04]);
    for (const [x, y, z] of [[-0.11, 0, 0.04], [0.11, 0.02, 0.02], [0, 0.04, -0.08], [0.01, 0.1, 0.06]]) peas.add(ball(0.09, 10), PEA, [x, H - 0.16 + y, z], [0, 0, 0], 1, true);
    return { tin, lid, peas };
  },
  from: { lid: HINGE, peas: [0, H - 0.16, 0] },
  act(p, t) {
    const open = ease.back(ramp(t, 0.1, 0.3)) - ease.in(ramp(t, 0.78, 0.9)), out = Math.sin(Math.PI * ramp(t, 0.22, 0.76));
    const jolt = Math.sin(Math.PI * ramp(t, 0, 0.12)) + Math.sin(Math.PI * ramp(t, 0.89, 1));
    p.lid.rotation.x = -1.9 * open;
    p.peas.position.y = H - 0.16 + 0.55 * out;
    p.peas.rotation.y = Math.PI * 2 * ease.inOut(ramp(t, 0.22, 0.76));
    p.peas.scale.setScalar(1 + 0.25 * out);
    p.tin.scale.set(1 + 0.05 * jolt, 1 - 0.07 * jolt, 1 + 0.05 * jolt);
    p.lid.position.y = HINGE[1] * (1 - 0.07 * jolt);
  },
  long: 2.2, sound: "clink", view: [14, 20],
};
