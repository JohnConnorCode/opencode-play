/* A big push pin holding a note: it pulls out, twirls and sticks back in. */
import { C, like } from "../engine/colors.js";
import { Part, box, lathe, plate, rect, star } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const RED = like(C.red, { r: 0.12 }), STEEL = C.steel, CORK = like(C.skin, "#c98d52"), FRAME = C.teal, PAPER = like(C.white, { r: 0.7 }), GOLD = C.yellow;
const TIP = [0, 0.11, 0];
export default {
  parts() {
    const board = new Part(), note = new Part(), pin = new Part();
    board.add(box(0.92, 0.09, 0.74, 0.04, 2), FRAME, [0, 0.045, 0]);
    board.add(box(0.8, 0.03, 0.62, 0.012, 1), CORK, [0, 0.095, 0]);
    note.add(plate(rect(0.46, 0.4, 0.03), 0.012, 0.004, { rim: 1 }), PAPER, [0, 0.118, 0.04], [-90, 0, 10]);
    note.add(plate(star(0.075, 0.038, 0.01), 0.008, 0.003, { rim: 1, back: false }), GOLD, [0.1, 0.128, 0.14], [-90, 0, 10]);
    const up = new Part();
    up.add(lathe([[0, 0], [0.026, 0.09], [0.026, 0.36], [0, 0.36]], 10), STEEL);
    up.add(lathe([[0, 0.34], [0.24, 0.35, 0.03], [0.245, 0.43, 0.035], [0.11, 0.5, 0.05], [0.11, 0.7, 0.06], [0.2, 0.79, 0.04], [0.2, 0.88, 0.05], [0, 0.9]], 26), RED);
    pin.join(up, TIP, [0, 0, -17]);
    return { board, note, pin };
  },
  from: { pin: TIP, note: [0, 0.118, 0.04] },
  act(p, t) {
    const tug = Math.sin(ramp(t, 0, 0.18) * Math.PI * 4) * Math.sin(Math.PI * ramp(t, 0, 0.18));
    const up = ease.out(ramp(t, 0.18, 0.46)) - ease.in(ramp(t, 0.6, 0.8));
    const thud = Math.sin(ramp(t, 0.8, 1) * Math.PI * 5) * (1 - ramp(t, 0.8, 1));
    p.pin.position.y = TIP[1] + 0.27 * up;
    p.pin.rotation.set(0, Math.PI * 2 * ease.inOut(ramp(t, 0.26, 0.7)), 0.12 * tug + 0.17 * up + 0.14 * thud);
    p.note.position.y = 0.118 + 0.07 * Math.sin(Math.PI * ramp(t, 0.24, 0.76));
    p.note.rotation.y = 0.5 * Math.sin(Math.PI * 2 * ramp(t, 0.24, 0.76));
  },
  long: 2.2, sound: "tack", view: [10, 18],
};
