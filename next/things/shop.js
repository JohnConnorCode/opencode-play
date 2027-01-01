/* A little shop with a striped awning, fruit in the window and a door that swings. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, plate } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const WALL = C.teal, TRIM = C.cream, RED = C.red, DOOR = C.orange, GLASS = like(like(C.sky, "#bfe8ff"), { r: 0.08, g: 0.12 }), DARK = like(C.navy, { r: 0.7 }), GOLD = C.yellow, GREEN = like(C.green, "#47b033"), WOOD = like(C.brown, "#a8682f");
const HINGE = [0.09, 0.07, 0.275];
export default {
  parts() {
    const shop = new Part(), door = new Part(), bell = new Part();
    shop.add(box(1.1, 0.07, 0.66, 0.02, 1), DARK, [0, 0.035, 0.02]);
    shop.add(box(1.0, 0.78, 0.5, 0.025, 1), WALL, [0, 0.45, 0]);
    shop.add(box(1.08, 0.09, 0.58, 0.025, 1), TRIM, [0, 0.87, 0]);
    // The sign over the roof, with a basket's worth of fruit on it.
    shop.add(box(0.56, 0.19, 0.08, 0.03, 2), GOLD, [0, 1.0, 0.16]);
    shop.add(ball(0.06, 10), RED, [-0.14, 1.0, 0.21]).add(ball(0.06, 10), GREEN, [0, 1.0, 0.21]).add(ball(0.06, 10), DOOR, [0.14, 1.0, 0.21]);
    // The awning: stripes that slope forward, each with its round end.
    for (let i = 0; i < 8; i++) {
      const x = -0.4725 + i * 0.135, paint = i % 2 ? TRIM : RED;
      shop.add(box(0.135, 0.03, 0.27, 0, 0), paint, [x, 0.72, 0.36], [24, 0, 0], 1, true);
      shop.add(can(0.0675, 0.028, 0, 10), paint, [x, 0.66, 0.485], [90, 0, 0], 1, true);
    }
    // The window with fruit in it.
    shop.add(box(0.46, 0.36, 0.04, 0.015, 1), TRIM, [-0.23, 0.38, 0.255]).add(box(0.39, 0.29, 0.02, 0, 0), GLASS, [-0.23, 0.38, 0.272], [0, 0, 0], 1, true);
    shop.add(box(0.5, 0.045, 0.11, 0.012, 1), WOOD, [-0.23, 0.19, 0.29]);
    for (const [x, y, paint] of [[-0.36, 0.265, RED], [-0.26, 0.265, DOOR], [-0.16, 0.265, GREEN], [-0.31, 0.34, GOLD], [-0.21, 0.34, RED]]) shop.add(ball(0.052, 8), paint, [x, y, 0.305], [0, 0, 0], 1, true);
    // The doorway: a frame, and the dark shop behind the door.
    shop.add(box(0.33, 0.55, 0.02, 0, 0), TRIM, [0.25, 0.345, 0.252], [0, 0, 0], 1, true).add(box(0.27, 0.51, 0.02, 0, 0), DARK, [0.25, 0.325, 0.26], [0, 0, 0], 1, true);
    for (const [y, paint] of [[0.2, RED], [0.34, GOLD]]) shop.add(ball(0.04, 8), paint, [0.25, y, 0.27], [0, 0, 0], [1, 1, 0.3], true);
    // The door itself, hung at its left side.
    door.add(box(0.27, 0.5, 0.035, 0.012, 1), DOOR, [HINGE[0] + 0.025 + 0.135, HINGE[1] + 0.255, HINGE[2] + 0.015]);
    door.add(box(0.18, 0.2, 0.012, 0, 0), GLASS, [HINGE[0] + 0.16, HINGE[1] + 0.36, HINGE[2] + 0.036], [0, 0, 0], 1, true);
    door.add(ball(0.026, 8), GOLD, [HINGE[0] + 0.25, HINGE[1] + 0.2, HINGE[2] + 0.05]);
    // The bell that rings over the door.
    bell.add(lathe([[0, -0.085], [0.055, -0.085, 0.01], [0.042, -0.05, 0.02], [0.028, -0.01, 0.02], [0, 0]], 12), GOLD, [0.47, 0.6, 0.31]).add(ball(0.016, 6), DARK, [0.47, 0.51, 0.31]);
    shop.add(box(0.03, 0.03, 0.09, 0, 0), DARK, [0.47, 0.6, 0.27], [0, 0, 0], 1, true);
    // A little back, so that the awning stands over the middle.
    const back = (part) => new Part().join(part, [0, 0, -0.03]);
    return { shop: back(shop), door: back(door), bell: back(bell) };
  },
  from: { door: [HINGE[0], HINGE[1], HINGE[2] - 0.03], bell: [0.47, 0.6, 0.28] },
  act(p, t) {
    const open = ease.back(ramp(t, 0.04, 0.32)) - ease.inOut(ramp(t, 0.62, 0.9)), shut = Math.sin(Math.PI * ramp(t, 0.88, 1));
    p.door.rotation.y = -1.7 * open;
    p.bell.rotation.z = 0.6 * Math.sin(t * Math.PI * 14) * Math.sin(Math.PI * ramp(t, 0.08, 0.8));
    p.shop.scale.set(1 + 0.012 * shut, 1 - 0.02 * shut, 1 + 0.012 * shut);
  },
  long: 2.2, sound: "bell", view: [14, 14],
};
