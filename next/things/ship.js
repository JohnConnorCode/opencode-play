/* A ship on the sea: it rocks on the waves and its funnels puff. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, box, can, lathe, plate } from "../engine/shape.js";
import { ramp } from "../engine/move.js";
const NAVY = like(C.navy, "#27406e"), RED = C.red, CREAM = C.cream, SEA = like(C.sky, "#1a9fc4"), FOAM = like(C.white, { r: 0.6 }), GLASS = like(like(C.navy, "#2c6486"), { r: 0.05 }), WOOD = like(C.skin, "#e0a054"), SMOKE = like(like(C.white, "#f4f6fa"), { r: 0.8, g: 0.12 });
const FUNNELS = [0.12, -0.17];
// A low round cap, its face up: a porthole or a fleck of foam.
const dome = lathe([[0, 0], [1, 0], [0, 1]], 8);
// A piece of hull seen from the side, narrowed to a point toward the front (+z).
const hull = (line, wide) => bend(plate(line, wide, 0.045, { steps: 3 }), ([x, y, z]) => { const narrow = 1 - 0.85 * Math.max(0, (-x - 0.12) / 0.46) ** 1.5; return [z * narrow, y, -x]; });
export default {
  parts() {
    const sea = new Part(), ship = new Part(), smoke = new Part();
    sea.add(lathe([[0, 0], [0.5, 0, 0.03], [0.5, 0.07, 0.05], [0, 0.08]], 24), SEA, [0, 0, 0], [0, 0, 0], [0.75, 1, 1.15]);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; sea.add(dome, FOAM, [Math.sin(a) * 0.3, 0.075, Math.cos(a) * 0.48], [0, (a * 180) / Math.PI, 0], [0.085, 0.024, 0.03], true); }
    // Red below, navy above, pointed at the front. In these outlines the front is to the left.
    ship.add(hull([[-0.46, 0.08, 0.05], [-0.3, 0.08, 0], [-0.1, 0.08, 0], [0.48, 0.08, 0.08], [0.52, 0.22, 0.01], [0.3, 0.22, 0], [-0.1, 0.22, 0], [-0.3, 0.22, 0], [-0.52, 0.22, 0.01]], 0.4), RED);
    ship.add(hull([[-0.51, 0.21, 0.01], [-0.3, 0.21, 0], [-0.1, 0.21, 0], [0.52, 0.21, 0.01], [0.56, 0.42, 0.04], [0.3, 0.4, 0.03], [-0.1, 0.4, 0], [-0.3, 0.41, 0], [-0.58, 0.45, 0.02]], 0.44), NAVY);
    ship.add(box(0.33, 0.21, 0.56, 0.05, 1), CREAM, [0, 0.49, -0.05]);
    ship.add(box(0.27, 0.13, 0.2, 0.045, 1), CREAM, [0, 0.645, 0.08]);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) ship.add(dome, GLASS, [s * 0.16, 0.5, 0.15 - i * 0.135], [0, 0, -s * 90], [0.042, 0.016, 0.042], true);
      for (let i = 0; i < 3; i++) ship.add(dome, CREAM, [s * 0.208, 0.32, 0.13 - i * 0.19], [0, 0, -s * 90], [0.038, 0.018, 0.038], true);
      ship.add(box(0.012, 0.055, 0.09, 0, 0), GLASS, [s * 0.137, 0.655, 0.09]);
    }
    for (const z of FUNNELS) {
      const y = z > 0 ? 0.71 : 0.59;
      ship.add(can(0.072, 0.24, 0.012, 12), RED, [0, y + 0.1, z - 0.06]).add(can(0.078, 0.06, 0.012, 12), NAVY, [0, y + 0.235, z - 0.06]);
    }
    ship.add(can(0.012, 0.24, 0, 6), WOOD, [0, 0.55, 0.37]).add(plate([[0, 0, 0.005], [0.12, 0.04, 0.01], [0, 0.085, 0.005]], 0.014, 0.004, { rim: 1 }), RED, [0, 0.59, 0.37], [0, 90, 0]);
    // The puffs wait inside the funnels.
    for (const z of FUNNELS) smoke.add(ball(0.052, 10), SMOKE, [0, z > 0 ? 0.87 : 0.75, z - 0.06], [0, 0, 0], 1, true);
    return { sea, ship, smoke };
  },
  from: { ship: [0, 0.14, 0], smoke: [0, 0.81, -0.085] },
  act(p, t) {
    const all = Math.sin(Math.PI * t), rock = Math.sin(t * Math.PI * 6) * all, heave = Math.sin(t * Math.PI * 4 - 1) * all;
    p.ship.rotation.set(0.14 * rock, 0, 0.09 * heave);
    p.ship.position.y = 0.14 + 0.045 * Math.abs(heave);
    // The puffs thin away up there, and new ones wait inside the funnels again.
    const rise = ramp(t, 0.18, 0.86), gone = t > 0.86, away = gone ? 0 : Math.sin((Math.PI / 2) * rise);
    p.smoke.position.set(0, 0.81 + 0.34 * away, -0.085 - 0.22 * away);
    p.smoke.scale.setScalar(gone ? Math.max(0.001, ramp(t, 0.9, 1)) : (1 + 1.1 * Math.sin((Math.PI / 2) * rise)) * Math.max(0.001, 1 - ramp(t, 0.68, 0.86)));
    p.sea.scale.set(1 + 0.025 * rock, 1, 1 - 0.015 * rock);
  },
  long: 2.8, sound: "horn", view: [70, 12],
};
