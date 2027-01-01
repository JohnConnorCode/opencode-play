/* A little writing desk with drawers, paper and crayons: the drawer flies open and a ball hops out. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, plate, star } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const WOOD = like(C.orange, "#d98a35"), DEEP = like(C.brown, "#a8611f"), DARK = like(C.brown, "#5a3010"), KNOB = C.navy, PAPER = like(C.white, { r: 0.6 }), RED = C.red, BLUE = C.blue, GREEN = like(C.green, "#47b033"), GOLD = C.yellow, TEAL = C.teal;
const TOP = 0.64, IN = [0.3, 0.5, 0];
export default {
  parts() {
    const desk = new Part(), drawer = new Part(), prize = new Part();
    desk.add(box(1.1, 0.07, 0.6, 0.022, 1), WOOD, [0, TOP, 0]);
    desk.add(box(1.02, 0.2, 0.035, 0.012, 1), DEEP, [0, TOP + 0.12, -0.27]);
    for (const x of [-0.49, -0.02]) for (const z of [-0.23, 0.23]) desk.add(box(0.07, TOP, 0.07, 0.018, 1), WOOD, [x, TOP / 2, z]);
    // A stack of drawers on the right, down to the floor.
    desk.add(box(0.46, TOP - 0.06, 0.5, 0.025, 1), WOOD, [0.3, (TOP - 0.06) / 2 + 0.02, -0.01]);
    desk.add(box(0.38, 0.15, 0.012, 0, 0), DARK, [0.3, IN[1], 0.246], [0, 0, 0], 1, true);
    for (const y of [0.31, 0.13]) desk.add(box(0.39, 0.15, 0.03, 0.01, 1), DEEP, [0.3, y, 0.25]).add(ball(0.032, 8), KNOB, [0.3, y, 0.28]);
    // Paper with a drawing on it, and a pot of crayons.
    desk.add(box(0.34, 0.012, 0.26, 0, 0), PAPER, [-0.14, TOP + 0.04, 0.07], [0, 10, 0], 1, true);
    desk.add(plate(star(0.075, 0.033, 0.006), 0.008, 0.002, { rim: 1, steps: 1 }), RED, [-0.14, TOP + 0.05, 0.07], [-90, 0, 0], 1, true);
    desk.add(can(0.075, 0.14, 0.014, 14), TEAL, [-0.41, TOP + 0.105, -0.11]);
    [[RED, -16, -0.445], [BLUE, 0, -0.41], [GREEN, 17, -0.375]].forEach(([paint, turn, x]) => desk.add(can(0.024, 0.2, 0, 8), paint, [x, TOP + 0.24, -0.11], [0, 0, -turn], 1, true).add(lathe([[0.024, 0], [0, 0.05]], 8), paint, [x + Math.sin((turn * Math.PI) / 180) * 0.1, TOP + 0.34, -0.11], [0, 0, -turn], 1, true));
    drawer.add(box(0.39, 0.15, 0.03, 0.01, 1), WOOD, [0.3, IN[1], 0.262]).add(ball(0.036, 8), KNOB, [0.3, IN[1], 0.295]);
    drawer.add(box(0.34, 0.02, 0.4, 0, 0), DEEP, [0.3, IN[1] - 0.06, 0.05], [0, 0, 0], 1, true);
    for (const x of [-0.165, 0.165]) drawer.add(box(0.015, 0.1, 0.4, 0, 0), DEEP, [0.3 + x, IN[1] - 0.02, 0.05], [0, 0, 0], 1, true);
    // The ball waits in the drawer, out of sight inside the desk.
    prize.add(ball(0.06, 10), GOLD, [IN[0], IN[1] - 0.01, 0.08]);
    return { desk, drawer, prize };
  },
  from: { prize: [IN[0], IN[1] - 0.01, 0.08] },
  act(p, t) {
    const out = ease.back(ramp(t, 0.08, 0.3)) - ease.in(ramp(t, 0.76, 0.92)), hop = Math.sin(Math.PI * ramp(t, 0.3, 0.72)), shake = Math.sin(t * Math.PI * 30) * Math.sin(Math.PI * ramp(t, 0, 0.12)), thud = Math.sin(Math.PI * ramp(t, 0.9, 1));
    p.drawer.position.z = 0.26 * out;
    p.desk.position.x = 0.012 * shake;
    p.desk.scale.set(1 + 0.015 * thud, 1 - 0.03 * thud, 1 + 0.015 * thud);
    p.prize.position.set(IN[0] - 0.2 * hop, IN[1] - 0.01 + 0.62 * hop, 0.08 + 0.24 * out);
    p.prize.scale.setScalar(1 + 0.7 * hop);
  },
  long: 2.2, sound: "open", view: [14, 24],
};
