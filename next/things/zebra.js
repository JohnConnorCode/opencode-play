/* A zebra with bold black and white stripes: it shakes its mane and hops.
   New sound "bray": a short, happy zebra call, two high notes. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, box, can, lathe } from "../engine/shape.js";
import { Vector3 } from "../engine/three.js";
import { ease, ramp } from "../engine/move.js";
const WHITE = C.white, BLACK = C.hole, NOSE = like(like(C.navy, "#3c3a46"), { r: 0.55 }), PINK = like(like(C.pink, "#f4a3a0"), { r: 0.55 }), EYE = like(C.glass, "#10131f"), GLINT = like(like(C.white, "#ffffff"), { g: 0.12 });
const NECK = [-0.2, 0.55, 0.04], TAIL = [0.45, 0.62, -0.05], OVER = -0.02; // OVER: so that it stands over the middle.
// An egg-shaped body cut into bands of white and black along one of its ways.
function striped(part, rx, ry, rz, at, turn, bands, seg) {
  const to = (u) => -Math.PI / 2 + u * Math.PI;
  for (let i = 0; i < bands.length - 1; i++) {
    const line = [bands[i], bands[i + 1]].map((u) => [Math.max(0, Math.cos(to(u))), Math.sin(to(u))]);
    part.add(lathe(line, seg), i % 2 ? BLACK : WHITE, at, turn, [rx, ry, rz], true);
  }
}
export default {
  parts() {
    const body = new Part(), head = new Part(), tail = new Part();
    // The body lies along x: turned so that the lathe's up is x.
    striped(body, 0.23, 0.36, 0.22, [0.13, 0.54, -0.05], [0, 0, -90], [0, 0.18, 0.29, 0.4, 0.51, 0.62, 0.73, 0.84, 1], 14);
    for (const [x, z] of [[-0.1, 0.08], [0.34, 0.08], [-0.03, -0.18], [0.41, -0.18]]) {
      for (let i = 0; i < 4; i++) body.add(can(0.052, 0.085, 0, 7), i % 2 ? BLACK : WHITE, [x, 0.14 + i * 0.085, z]);
      body.add(can(0.063, 0.1, 0, 7), BLACK, [x, 0.05, z]);
    }
    // Neck in bands, then the long head turned a little to the side.
    for (let i = 0; i < 5; i++) head.add(can(0.12 - i * 0.008, 0.062, 0, 10), i % 2 ? BLACK : WHITE, [-0.19 - i * 0.022, 0.6 + i * 0.058, 0.05 + i * 0.02], [14, 0, 20]);
    const h = new Part();
    striped(h, 0.145, 0.19, 0.145, [0, 0, 0], [28, 0, 0], [0, 0.45, 0.58, 0.68, 0.78, 0.88, 1], 12);
    h.add(ball(1, 10), NOSE, [0, -0.15, 0.09], [28, 0, 0], [0.125, 0.11, 0.115]);
    for (const s of [-1, 1]) {
      h.add(ball(1, 6), BLACK, [s * 0.05, -0.14, 0.2], [0, 0, 0], [0.02, 0.028, 0.012], true);
      h.add(ball(1, 7), WHITE, [s * 0.103, 0.035, 0.11], [0, s * 36, 0], [0.044, 0.052, 0.022], true).add(ball(1, 7), EYE, [s * 0.112, 0.032, 0.128], [0, s * 36, 0], [0.032, 0.04, 0.018], true).add(ball(0.009, 5), GLINT, [s * 0.112 + 0.012, 0.05, 0.149], [0, 0, 0], 1, true);
      h.add(lathe([[0, 0], [0.052, 0.04, 0.03], [0.04, 0.13, 0.03], [0, 0.18]], 7), WHITE, [s * 0.1, 0.11, -0.03], [0, 0, -s * 26]);
      h.add(ball(1, 8), PINK, [s * 0.14, 0.2, -0.0], [0, 0, -s * 26], [0.024, 0.055, 0.02], true);
    }
    head.join(h, [-0.33, 0.9, 0.17], [0, -18, 0]);
    // The mane: a stiff brush from between the ears down the neck.
    for (let i = 0; i < 8; i++) { const u = i / 7; head.add(box(0.05, 0.13, 0.07, 0, 0), i % 2 ? WHITE : BLACK, [-0.3 + u * 0.18, 1.08 - u * 0.36, 0.11 - u * 0.11], [-20, -18, 24 - 60 * u * u], 1, true); }
    tail.add(can(0.022, 0.24, 0.006, 8), WHITE, [TAIL[0] + 0.06, TAIL[1] - 0.1, TAIL[2]], [0, 0, 30]);
    tail.add(ball(1, 10), BLACK, [TAIL[0] + 0.14, TAIL[1] - 0.25, TAIL[2]], [0, 0, 30], [0.06, 0.12, 0.06]);
    const over = (part) => new Part().join(part, [OVER, 0, 0]);
    return { body: over(body), head: over(head), tail: over(tail) };
  },
  from: { head: [NECK[0] + OVER, NECK[1], NECK[2]], tail: [TAIL[0] + OVER, TAIL[1], TAIL[2]] },
  act(p, t) {
    const all = Math.sin(Math.PI * t), hop = 0.14 * (Math.sin(Math.PI * ramp(t, 0.36, 0.58)) + 0.7 * Math.sin(Math.PI * ramp(t, 0.6, 0.8)));
    const up = Math.sin(Math.PI * ramp(t, 0.04, 0.38)), shake = Math.sin(t * Math.PI * 18) * Math.sin(Math.PI * ramp(t, 0.06, 0.36));
    p.body.position.y = hop;
    p.head.position.y = NECK[1] + hop;
    p.head.rotation.set(-0.12 * up, 0.14 * shake, -0.12 * up + 0.05 * shake);
    p.tail.position.y = TAIL[1] + hop;
    p.tail.rotation.z = 0.7 * Math.sin(t * Math.PI * 8) * all;
  },
  long: 2.2, sound: "bray", view: [8, 14],
};
