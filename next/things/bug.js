/* A ladybird: it lifts its spotted wing covers, buzzes its wings and hops. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, lathe, plate } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const RED = C.red, INK = C.ink, WHITE = C.white, EYE = like(C.glass, "#10131f"), WING = C.cream;
const RX = 0.43, RY = 0.37, RZ = 0.47, Y = 0.19, Z = -0.1, HINGE = [0, Y + 0.3, 0.14];
export default {
  parts() {
    const body = new Part(), right = new Part(), left = new Part();
    body.add(ball(1, 18), INK, [0, Y, Z], [0, 0, 0], [0.37, 0.11, 0.44]);
    body.add(ball(1, 16), INK, [0, 0.29, 0.39], [0, 0, 0], [0.2, 0.18, 0.16]);
    body.pair(ball(0.07, 10), WHITE, [0.09, 0.35, 0.52]);
    for (const s of [-1, 1]) {
      body.add(ball(0.036, 8), EYE, [s * 0.09, 0.35, 0.584]).add(ball(0.011, 6), WHITE, [s * 0.09 + 0.014, 0.37, 0.616]);
      body.add(box(0.022, 0.24, 0.022, 0.01, 1), INK, [s * 0.1, 0.52, 0.45], [12, 0, -s * 28], 1, true).add(ball(0.043, 8), INK, [s * 0.157, 0.63, 0.475]);
      for (const [z, turn] of [[0.2, -30], [-0.08, 0], [-0.34, 30]]) {
        body.add(box(0.25, 0.05, 0.055, 0, 0), INK, [s * 0.36, 0.14, z - turn * 0.002], [0, s * turn, -s * 26]);
        body.add(box(0.05, 0.11, 0.055, 0, 0), INK, [s * 0.47, 0.052, z - turn * 0.004], [0, s * turn, s * 8]);
      }
      body.add(ball(1, 10), WING, [s * 0.1, 0.305, -0.17], [0, s * 16, 0], [0.11, 0.02, 0.3], true);
    }
    // Two red half domes that meet down the middle.
    const dome = [[1, 0], ...[1, 2, 3, 4, 5].map((i) => [Math.cos((i * Math.PI) / 12), Math.sin((i * Math.PI) / 12)]), [0, 1]];
    for (const [part, s] of [[right, 1], [left, -1]]) {
      part.add(lathe(dome, 12, 0.5), RED, [s * 0.008, Y, Z], [0, s > 0 ? 0 : 180, 0], [RX, RY, RZ], true);
      part.add(plate([...Array(9)].map((_, i) => { const a = -Math.PI / 2 + (i / 8) * Math.PI; return [Math.cos(a) * RX * 0.99, Math.sin(a) * RZ * 0.99]; }), 0.012, 0, { rim: 1, steps: 1 }), INK, [s * 0.008, Y + 0.004, Z], [-90, 0, 0], [s, 1, 1], true);
      for (const [x, y, z, r] of [[0.55, 0.72, 0.42, 0.085], [0.82, 0.5, -0.2, 0.09], [0.42, 0.66, -0.62, 0.08]]) {
        const l = Math.hypot(x, y, z), n = [(s * x) / l / RX, y / l / RY, z / l / RZ], m = Math.hypot(...n);
        part.add(ball(1, 12), INK, [s * 0.008 + (s * x * RX) / l, Y + (y * RY) / l, Z + (z * RZ) / l], [(Math.atan2(n[2], n[1]) * 180) / Math.PI, 0, (-Math.asin(n[0] / m) * 180) / Math.PI], [r, 0.022, r], true);
      }
    }
    return { body, right, left };
  },
  from: { right: HINGE, left: HINGE },
  act(p, t) {
    const open = ease.back(ramp(t, 0.08, 0.3)) - ease.inOut(ramp(t, 0.72, 0.9)), hop = Math.sin(Math.PI * ramp(t, 0.3, 0.72)) * 0.3 - Math.sin(Math.PI * ramp(t, 0, 0.1)) * 0.03;
    const buzz = open * 0.1 * Math.sin(t * 150);
    p.body.position.y = hop; p.body.rotation.z = 0.12 * Math.sin(t * Math.PI * 8) * Math.sin(Math.PI * t);
    for (const [m, s] of [[p.right, 1], [p.left, -1]]) {
      m.position.y = HINGE[1] + hop;
      m.rotation.set(0, -s * 0.55 * open, s * (0.75 * open + buzz) + p.body.rotation.z);
    }
  },
  long: 2.2, sound: "buzz", view: [22, 36],
};
