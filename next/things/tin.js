/* An open biscuit tin with its lid leaning beside it: a biscuit leaps out and spins. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, plate, ring, star } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const BLUE = like(C.brass, "#2456a8"), SILVER = like(C.steel, "#d8dee8"), GOLD = like(C.brass, "#ffc02a"), RED = C.red, CREAM = C.cream, BISCUIT = like(like(C.yellow, "#e8a848"), { r: 0.7 }), CHOC = like(C.brown, "#5a2c12");
const R = 0.35, H = 0.36, AT = [-0.17, 0, 0];
// A round biscuit with chocolate chips, lying flat.
function biscuit(part, at, turn) {
  const b = new Part();
  b.add(lathe([[0, -0.028], [0.125, -0.028], [0.13, 0.028], [0, 0.04]], 9), BISCUIT);
  for (const [x, z] of [[-0.05, -0.04], [0.055, -0.01], [-0.01, 0.065]]) b.add(ball(1, 5), CHOC, [x, 0.035, z], [0, 0, 0], [0.022, 0.014, 0.022], true);
  part.join(b, at, turn);
}
export default {
  parts() {
    const tin = new Part(), lid = new Part(), flying = new Part();
    const [x, , z] = AT;
    tin.add(lathe([[0, 0], [R, 0, 0.02], [R, H, 0.015], [R - 0.03, H], [R - 0.035, 0.08], [0, 0.08]], 21), BLUE, AT);
    for (const y of [0.04, H - 0.012]) tin.add(ring(R + 0.012, R - 0.02, 0.03, 0, 20), SILVER, [x, y, z]);
    tin.add(ring(R + 0.003, R - 0.02, 0.07, 0, 18), GOLD, [x, 0.19, z]);
    biscuit(tin, [x - 0.1, H - 0.02, z + 0.07], [22, 10, 14]);
    biscuit(tin, [x + 0.14, H - 0.05, z - 0.02], [18, 70, -18]);
    // The lid stands against the tin, with a red star on a cream middle.
    const l = new Part();
    l.add(can(R + 0.02, 0.07, 0.022, 22), BLUE).add(ring(R + 0.032, R - 0.04, 0.03, 0, 20), SILVER, [0, -0.03, 0]).add(can(R - 0.09, 0.012, 0, 16), CREAM, [0, 0.038, 0]).add(plate(star(0.17, 0.08, 0.02), 0.02, 0.006, { rim: 1 }), RED, [0, 0.052, 0], [-90, 0, 0]);
    lid.join(l, [0.29, 0.34, 0.07], [66, -34, 0], 0.86);
    biscuit(flying, [x + 0.01, H - 0.03, z + 0.06], [30, 0, 0]);
    return { tin, lid, flying };
  },
  from: { lid: [0.29, 0.06, 0.2], flying: [-0.16, H - 0.03, 0.06] },
  act(p, t) {
    const up = Math.sin(Math.PI * ramp(t, 0.14, 0.8)), thud = Math.sin(Math.PI * ramp(t, 0.8, 0.94)), shake = Math.sin(t * Math.PI * 24) * Math.sin(Math.PI * ramp(t, 0, 0.16));
    p.tin.position.x = 0.012 * shake; p.tin.scale.set(1 + 0.02 * thud, 1 - 0.04 * thud, 1 + 0.02 * thud);
    p.flying.position.set(-0.16 + 0.06 * up, H - 0.03 + 0.62 * up, 0.06 + 0.16 * up);
    p.flying.rotation.x = Math.PI * 4 * ease.inOut(ramp(t, 0.14, 0.8));
    const rock = Math.sin(ramp(t, 0.3, 0.75) * Math.PI * 5) * (1 - ramp(t, 0.3, 0.75));
    p.lid.rotation.z = 0.12 * rock;
  },
  long: 2.2, sound: "clank", view: [0, 26],
};
