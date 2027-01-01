/* A cardboard box: its flaps clap shut, it wiggles, and they spring open again. */
import { C, like } from "../engine/colors.js";
import { Part, box, plate, star } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const CARD = like(C.skin, "#d4924a"), IN = C.brown, PALE = like(C.skin, "#e8ae68"), TAPE = C.teal, CREAM = C.cream;
const W = 0.36, H = 0.56, OPEN = (52 * Math.PI) / 180;
export default {
  parts() {
    const body = new Part(), right = new Part(), left = new Part();
    body.add(box(W * 2, 0.06, 0.6, 0.02, 1), IN, [0, 0.03, 0]);
    for (const s of [-1, 1]) {
      body.add(box(0.045, H, 0.6, 0.018, 1), CARD, [s * (W - 0.022), H / 2, 0]);
      body.add(box(W * 2, H, 0.045, 0.018, 1), CARD, [0, H / 2, s * 0.28]);
    }
    // The flaps in front and behind lean out and stay.
    body.add(box(0.68, 0.03, 0.24, 0.014, 1), PALE, [0, H - 0.025, 0.39], [22, 0, 0]);
    body.add(box(0.68, 0.24, 0.03, 0.014, 1), PALE, [0, H + 0.11, -0.33], [-24, 0, 0]);
    body.add(box(0.13, H - 0.04, 0.012, 0, 0), TAPE, [0, H / 2, 0.306]);
    body.add(plate(star(0.11, 0.055, 0.015), 0.02, 0.007, { rim: 1, back: false }), CREAM, [0.2, 0.2, 0.312]);
    for (const [part, s] of [[right, 1], [left, -1]]) {
      const a = s > 0 ? OPEN : Math.PI - OPEN;
      part.add(box(0.36, 0.035, 0.58, 0.015, 1), PALE, [s * W + Math.cos(a) * 0.18, H + Math.sin(a) * 0.18, 0], [0, 0, (a * 180) / Math.PI]);
    }
    return { body, right, left };
  },
  from: { right: [W, H, 0], left: [-W, H, 0] },
  act(p, t) {
    const shut = ease.in(ramp(t, 0.04, 0.24)) - ease.back(ramp(t, 0.66, 0.92));
    const shake = Math.sin(ramp(t, 0.26, 0.62) * Math.PI * 6) * Math.sin(Math.PI * ramp(t, 0.26, 0.62));
    const hop = Math.abs(shake) * 0.06 + Math.sin(Math.PI * ramp(t, 0.64, 0.84)) * 0.09;
    p.body.position.set(0, hop, 0); p.body.rotation.z = shake * 0.07;
    for (const [m, s] of [[p.right, 1], [p.left, -1]]) {
      const c = Math.cos(shake * 0.07), n = Math.sin(shake * 0.07);
      m.position.set(s * W * c - H * n, s * W * n + H * c + hop, 0);
      m.rotation.z = s * shut * (Math.PI - OPEN) + shake * 0.07;
    }
  },
  long: 2, sound: "thump", view: [26, 24],
};
