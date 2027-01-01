/* A butterfly net: it swoops, catches the butterfly, and lets it go again. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, ring } from "../engine/shape.js";
import { ease, ramp, mix } from "../engine/move.js";
const WOOD = like(C.skin, "#d98a3a"), TEAL = C.teal, MESH = like(like(C.sky, "#4f7fa8"), { r: 0.6 }), ORANGE = C.orange, YELLOW = C.yellow, INK = C.ink;
const FOOT = [-0.47, 0.02, 0], HOOP = [0.2, 0.8, 0], R = 0.27, TILT = 0.45, PERCH = [0.45, 0.82, 0.02];
// A point on the net bag: around it (a) and down it (d from 0 at the hoop to 1 at the tip). The bag sags to the right.
const bag = (a, d) => { const r = R * 0.96 * Math.cos((d * Math.PI) / 2.15), y = -0.6 * d; return [HOOP[0] + Math.sin(a) * r + 0.09 * d * d, HOOP[1] + y - Math.cos(a) * r * Math.sin(TILT) * (1 - d), HOOP[2] + Math.cos(a) * r * Math.cos(TILT * (1 - d))]; };
export default {
  parts() {
    const net = new Part(), fly = new Part();
    const strand = (a, b, thick = 0.014) => {
      const d = b.map((v, i) => v - a[i]), long = Math.hypot(...d);
      net.add(box(long + thick / 2, thick, thick, 0, 0), MESH, a.map((v, i) => v + d[i] / 2), [0, (-Math.atan2(d[2], d[0]) * 180) / Math.PI, (Math.asin(d[1] / long) * 180) / Math.PI], 1, true);
    };
    for (let i = 0; i < 13; i++) for (let k = 0; k < 5; k++) {
      const a = (i / 13) * Math.PI * 2, b = ((i + 1) / 13) * Math.PI * 2;
      strand(bag(a + k * 0.22, k / 5), bag(a + (k + 1) * 0.22, (k + 1) / 5));
      strand(bag(a - k * 0.22, k / 5), bag(a - (k + 1) * 0.22, (k + 1) / 5));
    }
    net.add(ball(0.045, 10), MESH, bag(0, 1));
    net.add(ring(R + 0.025, R - 0.02, 0.05, 0.018, 28), TEAL, HOOP, [(TILT * 180) / Math.PI, 0, 0]);
    const d = [HOOP[0] - R - FOOT[0], HOOP[1] - FOOT[1]], long = Math.hypot(...d), turn = (-Math.atan2(d[0], d[1]) * 180) / Math.PI;
    net.add(can(0.035, long, 0.015, 12), WOOD, [FOOT[0] + d[0] / 2, FOOT[1] + d[1] / 2, 0], [0, 0, turn]);
    net.add(can(0.048, 0.2, 0.02, 12), ORANGE, [FOOT[0] + d[0] * 0.13, FOOT[1] + d[1] * 0.13, 0], [0, 0, turn]);
    // The butterfly: a little body and two pairs of wings, open toward him.
    const [x, y, z] = PERCH;
    fly.add(ball(1, 8), INK, [x, y + 0.07, z], [0, 0, 0], [0.022, 0.085, 0.022]);
    for (const s of [-1, 1]) {
      fly.add(ball(1, 10), ORANGE, [x + s * 0.075, y + 0.12, z], [0, 0, -s * 35], [0.085, 0.06, 0.012]);
      fly.add(ball(1, 8), YELLOW, [x + s * 0.06, y + 0.04, z], [0, 0, s * 30], [0.06, 0.042, 0.012]);
      fly.add(ball(0.018, 6), YELLOW, [x + s * 0.082, y + 0.125, z + 0.012], [0, 0, 0], 1, true);
      fly.add(box(0.008, 0.08, 0.008, 0, 0), INK, [x + s * 0.025, y + 0.18, z], [0, 0, -s * 30], 1, true);
    }
    return { net, fly };
  },
  from: { net: FOOT, fly: PERCH },
  act(p, t) {
    const lift = ease.inOut(ramp(t, 0.06, 0.3)), swoop = ease.inOut(ramp(t, 0.32, 0.48)), home = ease.inOut(ramp(t, 0.72, 0.94));
    const turn = 0.55 * lift - 0.95 * swoop + 0.4 * home;
    p.net.rotation.z = turn;
    // Where the middle of the bag is now.
    const x = HOOP[0] - FOOT[0] + 0.02, y = HOOP[1] - 0.14 - FOOT[1], c = Math.cos(turn), s = Math.sin(turn), inside = [FOOT[0] + x * c - y * s, FOOT[1] + x * s + y * c, 0.02];
    const off = ease.inOut(ramp(t, 0.05, 0.34)), caught = ease.out(ramp(t, 0.36, 0.46)), out = ease.inOut(ramp(t, 0.66, 0.96));
    const air = [0.42, 0.95, 0.04], at = [0, 1, 2].map((i) => mix(mix(mix(PERCH[i], air[i], off), inside[i], caught), PERCH[i], out));
    p.fly.position.set(at[0], at[1] + 0.3 * Math.sin(Math.PI * out), at[2]);
    const flap = Math.sin(Math.PI * t);
    p.fly.rotation.set(0, 1.1 * Math.abs(Math.sin(t * Math.PI * 14)) * flap, 0.3 * Math.sin(t * Math.PI * 6) * flap);
  },
  long: 2.6, sound: "swish", view: [10, 16],
};
