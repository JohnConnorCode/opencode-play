/* A wooden shed with a slanted roof and garden tools by it: the door swings and the rake takes a bow. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, plate, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const PLANK = like(C.brown, "#c4813a"), LIT = like(C.skin, "#d9984c"), GAP = like(C.brown, "#6d3f16"), ROOF = like(C.green, "#2e8a4a"), TRIM = C.cream, DARK = like(C.ink, "#2a1608"), IRON = C.steel, HAND = C.red, GLASS = like(like(C.sky, "#9fe0ff"), { r: 0.06, g: 0.12 });
const W = 0.74, D = 0.5, LOW = 0.66, HIGH = 0.92, HINGE = [-0.24, 0.02, 0.26], RAKE = [0.49, 0, 0.2];
export default {
  parts() {
    const shed = new Part(), door = new Part(), rake = new Part();
    // Upright boards, each a little taller than the one before, so the roof slants.
    for (let i = 0; i < 7; i++) {
      const x = -W / 2 + (i + 0.5) * (W / 7), h = LOW + ((i + 0.5) / 7) * (HIGH - LOW);
      shed.add(box(W / 7 - 0.008, h, D, 0.012, 1), i % 2 ? LIT : PLANK, [x, h / 2, 0]);
    }
    const slope = Math.atan2(HIGH - LOW, W), deg = (slope * 180) / Math.PI;
    shed.add(box(W / Math.cos(slope) + 0.2, 0.07, D + 0.16, 0.022, 1), ROOF, [0, (LOW + HIGH) / 2 + 0.035, 0.01], [0, 0, deg]);
    shed.add(box(0.31, 0.5, 0.012, 0, 0), DARK, [-0.09, 0.27, D / 2 + 0.002], [0, 0, 0], 1, true);
    for (const x of [-0.255, 0.075]) shed.add(box(0.04, 0.54, 0.035, 0.01, 1), TRIM, [x, 0.27, D / 2 + 0.008]);
    shed.add(box(0.37, 0.04, 0.035, 0.01, 1), TRIM, [-0.09, 0.545, D / 2 + 0.008]);
    shed.add(box(0.17, 0.17, 0.03, 0.012, 1), TRIM, [0.23, 0.48, D / 2]).add(box(0.12, 0.12, 0.02, 0, 0), GLASS, [0.23, 0.48, D / 2 + 0.014], [0, 0, 0], 1, true);
    shed.add(box(0.12, 0.016, 0.012, 0, 0), TRIM, [0.23, 0.48, D / 2 + 0.027], [0, 0, 0], 1, true).add(box(0.016, 0.12, 0.012, 0, 0), TRIM, [0.23, 0.48, D / 2 + 0.027], [0, 0, 0], 1, true);
    // A spade leans on the left.
    shed.add(can(0.02, 0.56, 0, 8), GAP, [-0.45, 0.45, 0.17], [0, 0, -10]).add(box(0.13, 0.17, 0.028, 0.012, 1), IRON, [-0.51, 0.1, 0.17], [0, 0, -10]).add(box(0.1, 0.035, 0.035, 0.012, 1), HAND, [-0.403, 0.73, 0.17], [0, 0, -10]);
    door.add(box(0.29, 0.49, 0.035, 0.012, 1), PLANK, [HINGE[0] + 0.15, HINGE[1] + 0.245, HINGE[2] + 0.02]);
    for (const [y, turn] of [[0.09, 0], [0.4, 0], [0.245, 45]]) door.add(box(turn ? 0.36 : 0.25, 0.04, 0.016, 0, 0), GAP, [HINGE[0] + 0.15, HINGE[1] + y, HINGE[2] + 0.044], [0, 0, turn], 1, true);
    door.add(ball(0.025, 8), IRON, [HINGE[0] + 0.25, HINGE[1] + 0.29, HINGE[2] + 0.06]);
    // The rake stands head up by the right wall.
    const [x, , z] = RAKE;
    rake.add(can(0.02, 0.76, 0, 8), GAP, [x, 0.4, z]).add(box(0.24, 0.045, 0.045, 0.012, 1), HAND, [x, 0.79, z]);
    for (let i = 0; i < 5; i++) rake.add(box(0.022, 0.09, 0.022, 0, 0), IRON, [x - 0.095 + i * 0.047, 0.85, z], [0, 0, 0], 1, true);
    return { shed, door, rake };
  },
  from: { door: HINGE, rake: RAKE },
  act(p, t) {
    const open = ease.back(ramp(t, 0.06, 0.34)) - ease.inOut(ramp(t, 0.64, 0.9)), shut = Math.sin(Math.PI * ramp(t, 0.88, 1));
    p.door.rotation.y = -1.6 * open;
    const bow = Math.sin(Math.PI * ramp(t, 0.24, 0.7)), hop = Math.sin(Math.PI * ramp(t, 0.7, 0.86));
    p.rake.position.set(RAKE[0], 0.12 * hop, RAKE[2]);
    p.rake.rotation.set(0.85 * bow, 0, 0);
    p.shed.scale.set(1 + 0.012 * shut, 1 - 0.025 * shut, 1 + 0.012 * shut);
  },
  long: 2.2, sound: "creak", view: [14, 16],
};
