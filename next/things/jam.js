/* A jar of jam with a strawberry on it, beside a slice of toast: the lid pops off with a plop and a great blob lands on the toast. */
import { C, like } from "../engine/colors.js";
import { Part, ball, can, lathe, plate, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const GLASS = like(like(C.dark, "#c4122f"), { r: 0.06 }), JAM = like(like(C.red, "#e0182f"), { r: 0.12 }), LABEL = C.cream, BERRY = C.red, LEAF = like(C.green, "#47b033"), SEED = like(C.yellow, "#ffe27a"), METAL = like(C.brass, "#ffc22a"), CRUST = like(C.brown, "#b56a24"), CRUMB = like(C.skin, "#ffdf9e"), PLATE = C.teal;
const JAR = [-0.2, 0, -0.12], TOAST = [0.27, 0, 0.14], R = 0.3, H = 0.6, TOP = 0.68;
const slice = (k) => [[-0.22, -0.26, 0.04], [0.22, -0.26, 0.04], [0.21, 0.1, 0.02], [0.27, 0.18, 0.08], [0.14, 0.29, 0.09], [0, 0.24, 0.05], [-0.14, 0.29, 0.09], [-0.27, 0.18, 0.08], [-0.21, 0.1, 0.02]].map(([x, y, r]) => [x * k, y * k, r * k]);
export default {
  parts() {
    const jar = new Part(), lid = new Part(), blob = new Part();
    const [x, , z] = JAR;
    jar.add(lathe([[0, 0], [R - 0.02, 0, 0.05], [R, 0.1, 0.08], [R, H - 0.14, 0.08], [R - 0.08, H, 0.05], [R - 0.08, TOP - 0.02], [R - 0.11, TOP - 0.02]], 20), GLASS, JAR);
    jar.add(ring(R - 0.065, R - 0.11, 0.03, 0, 18), GLASS, [x, TOP - 0.035, z]);
    jar.add(lathe([[0, TOP - 0.07], [R - 0.1, TOP - 0.07], [0, TOP - 0.01]], 14), JAM, [x, 0, z]);
    // The label, round the front of the jar, with a strawberry.
    jar.add(lathe([[R + 0.008, 0.14], [R + 0.008, 0.44]], 12, 0.34), LABEL, [x, 0, z], [0, -61, 0], 1, true);
    jar.add(lathe([[0, -0.1], [0.075, -0.02, 0.05], [0.07, 0.06, 0.04], [0, 0.075]], 12), BERRY, [x, 0.285, z + R + 0.012], [0, 0, 0], [1, 1, 0.4], true);
    for (const [dx, dy] of [[-0.028, 0.01], [0.028, 0.012], [0, -0.035], [0, 0.035]]) jar.add(ball(0.009, 5), SEED, [x + dx, 0.285 + dy, z + R + 0.044], [0, 0, 0], 1, true);
    for (const s of [-1, 0, 1]) jar.add(ball(1, 6), LEAF, [x + s * 0.035, 0.37, z + R + 0.02], [0, 0, -s * 40], [0.022, 0.045, 0.012], true);
    // The toast leans on a small plate, spread with jam.
    const [tx, , tz] = TOAST;
    jar.add(lathe([[0, 0], [0.26, 0, 0.01], [0.3, 0.035, 0.01], [0, 0.035]], 18), PLATE, TOAST);
    jar.add(plate(slice(1), 0.075, 0.022, { rim: 1, steps: 2 }), CRUST, [tx, 0.27, tz - 0.02], [-22, 0, 0]);
    jar.add(plate(slice(0.82), 0.02, 0.006, { rim: 1, steps: 2 }), CRUMB, [tx, 0.27, tz + 0.02], [-22, 0, 0]);
    jar.add(ball(1, 12), JAM, [tx - 0.02, 0.28, tz + 0.035], [-22, 0, 24], [0.14, 0.11, 0.022], true);
    lid.add(can(R - 0.05, 0.09, 0.022, 20), METAL, [x, TOP + 0.015, z]).add(ring(R - 0.04, R - 0.09, 0.02, 0, 18), METAL, [x, TOP - 0.02, z]).add(can(0.14, 0.02, 0.006, 16), METAL, [x, TOP + 0.065, z]);
    // The blob waits down in the jar.
    blob.add(ball(0.09, 12), JAM, [x, TOP - 0.14, z]).add(ball(0.045, 6), JAM, [x + 0.07, TOP - 0.13, z + 0.03]).add(ball(0.035, 6), JAM, [x - 0.06, TOP - 0.15, z + 0.05]);
    return { jar, lid, blob };
  },
  from: { lid: [-0.2, TOP, -0.12], blob: [-0.2, TOP - 0.14, -0.12] },
  act(p, t) {
    const off = ease.out(ramp(t, 0.14, 0.34)) - ease.in(ramp(t, 0.72, 0.9)), shake = Math.sin(t * Math.PI * 30) * Math.sin(Math.PI * ramp(t, 0, 0.16));
    p.lid.position.set(-0.2 - 0.12 * off, TOP + 0.42 * off, -0.12);
    p.lid.rotation.z = 0.02 * shake + 0.7 * off;
    // The blob jumps in a high arc onto the toast, sits, and hops home.
    const go = ease.inOut(ramp(t, 0.26, 0.5)) - ease.inOut(ramp(t, 0.56, 0.74)), arc = Math.sin(Math.PI * go), splat = Math.sin(Math.PI * ramp(t, 0.48, 0.6));
    p.blob.position.set(-0.2 + 0.45 * go, TOP - 0.14 + (0.3 - TOP + 0.14) * go + 0.6 * arc, -0.12 + 0.3 * go);
    p.blob.scale.set(1 + 0.6 * splat, 1 - 0.5 * splat, 1 + 0.2 * splat);
  },
  long: 2.2, sound: "plop", view: [0, 18],
};
