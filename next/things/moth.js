/* A fat furry night moth with its four brown wings spread, an eye on each hind wing, and feathery feelers, on a stump by the moon: it flutters up to the moon and back. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, plate, ring, tube } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const FUR = like(C.brown, "#b98a5c"), RUFF = like(like(C.cream, "#f1ddb8"), { r: 0.8 }), WING = like(C.brown, "#9a6136"), HIND = like(C.skin, "#cfa674"), BAND = C.cream, SPOT = C.yellow, FEEL = like(C.brown, "#5a3418"), EYE = like(C.glass, "#10131f"), GLINT = like(like(C.white, "#ffffff"), { g: 0.12 }), BARK = like(C.brown, "#6b4220"), CUT = like(C.skin, "#e2b878"), MOON = like(like(C.warm, "#ffd95a"), { g: 0.12 }), POST = like(C.navy, "#31405f");
const AT = [-0.06, 0.5, 0.02], UP = 0.07, TOP = [AT[0], AT[1] + UP, AT[2] + 0.02], SKY = [0.45, 0.9, -0.14];
// The two right wings from the shoulder; the left ones are their mirror picture.
const FORE = [[0, -0.03, 0.02], [0.2, -0.03, 0.08], [0.44, 0.08, 0.07], [0.47, 0.27, 0.08], [0.34, 0.33, 0.1], [0.12, 0.2, 0.1], [0, 0.07, 0.03]];
const BACK = [[0.02, -0.18, 0.08], [0.13, -0.35, 0.09], [0.28, -0.32, 0.1], [0.31, -0.14, 0.09], [0.14, -0.04, 0.05], [0, -0.02, 0.02]];
const inner = (o, k) => { const [x, y] = o.reduce((s, p) => [s[0] + p[0] / o.length, s[1] + p[1] / o.length], [0, 0]); return o.map(([a, b, r]) => [x + (a - x) * k, y + (b - y) * k, r * k]); };
const side = (o, s) => (s > 0 ? o : o.map(([x, y, r]) => [-x, y, r]).reverse());
export default {
  parts() {
    const perch = new Part(), moth = new Part(), wings = new Part();
    const [x, y, z] = AT;
    perch.add(lathe([[0, 0], [0.23, 0, 0.04], [0.19, 0.05], [0.18, 0.11, 0.02], [0, 0.11]]), BARK, [x, 0, z]).add(can(0.155, 0.014, 0.005), CUT, [x, 0.112, z], [0, 0, 0], 1, true).add(ring(0.095, 0.08, 0.008, 0.003), BARK, [x, 0.12, z], [0, 0, 0], 1, true);
    // The moon on its thin post.
    perch.add(can(0.013, SKY[1] - 0.12, 0), POST, [SKY[0], (SKY[1] - 0.12) / 2, SKY[2]]).add(can(0.08, 0.04, 0.012), POST, [SKY[0], 0.02, SKY[2]]);
    perch.add(plate([[0.04, 0.15, 0.008], [-0.08, 0.11, 0.07], [-0.125, -0.01, 0.09], [-0.06, -0.115, 0.07], [0.08, -0.125, 0.008], [0.01, -0.062, 0.05], [-0.018, 0.018, 0.07], [0.0, 0.09, 0.05]], 0.06, 0.02, { rim: 1, steps: 3 }), MOON, SKY, [0, 0, -14]);
    // A fat striped tail, a fluffy collar, a round head and little legs.
    moth.add(ball(1, 12), FUR, [x, y - 0.17, z + 0.02], [0, 0, 0], [0.1, 0.23, 0.1]);
    for (const [dy, r] of [[-0.19, 0.099], [-0.27, 0.086]]) moth.add(ring(r + 0.004, r - 0.024, 0.03, 0.012), RUFF, [x, y + dy, z + 0.02], [0, 0, 0], 1, true);
    for (const [dx, dy, r] of [[-0.1, 0.085, 0.07], [-0.035, 0.065, 0.085], [0.045, 0.065, 0.085], [0.105, 0.085, 0.07]]) moth.add(ball(r), RUFF, [x + dx, y + dy, z + 0.08], [0, 0, 0], 1, true);
    moth.add(ball(0.125), FUR, [x, y + 0.2, z + 0.07]);
    for (const s of [-1, 1]) {
      moth.add(ball(1, 10), EYE, [x + s * 0.064, y + 0.205, z + 0.175], [0, s * 30, 0], [0.05, 0.058, 0.03], true).add(ball(0.016), GLINT, [x + s * 0.06 + 0.017, y + 0.232, z + 0.208], [0, 0, 0], 1, true);
      for (const dy of [-0.05, -0.16]) moth.add(tube([[x + s * 0.07, y + dy, z + 0.08], [x + s * 0.17, y + dy - 0.03, z + 0.11], [x + s * 0.19, y + dy - 0.12, z + 0.1]], 0.016, 0.013, { sides: 6, smooth: 2 }), FEEL, [0, 0, 0], [0, 0, 0], 1, true);
      // Feelers like two feathers: a stem with a comb of soft barbs on both sides.
      const foot = [x + s * 0.05, y + 0.3, z + 0.09], a = (s * 42 * Math.PI) / 180, along = (d) => [foot[0] + Math.sin(a) * d, foot[1] + Math.cos(a) * d, foot[2]];
      moth.add(tube([foot, along(0.27)], 0.012, 0.01, { sides: 6, smooth: 0 }), FEEL, [0, 0, 0], [0, 0, 0], 1, true);
      for (let i = 0; i < 4; i++) for (const k of [-1, 1]) {
        const len = 0.08 - Math.abs(i - 1.4) * 0.012, p = along(0.09 + i * 0.05), b = a + k * 1.1;
        moth.add(box(0.02, len, 0.014, 0, 0), FEEL, [p[0] + (Math.sin(b) * len) / 2, p[1] + (Math.cos(b) * len) / 2, p[2]], [0, 0, (-b * 180) / Math.PI], 1, true);
      }
      const wing = new Part(), big = 1.02;
      wing.add(plate(side(FORE, s), 0.032, 0.012, { rim: 1, steps: 3 }), WING, [0, 0.02, 0.005], [0, 0, 0], big, true);
      wing.add(plate(side(inner(FORE, 0.62), s), 0.012, 0.004, { rim: 1, steps: 2 }), BAND, [0, 0.02, 0.021], [0, 0, 0], big, true);
      wing.add(plate(side(inner(FORE, 0.4), s), 0.012, 0.004, { rim: 1, steps: 2 }), WING, [0, 0.02, 0.029], [0, 0, 0], big, true);
      wing.add(plate(side(BACK, s), 0.03, 0.012, { rim: 1, steps: 3 }), HIND, [0, -0.02, -0.022], [0, 0, 0], big, true);
      // An eye on each hind wing, as many moths wear.
      wing.add(ball(1, 10), BAND, [s * 0.18, -0.23, -0.005], [0, 0, 0], [0.072, 0.072, 0.012], true).add(ball(1, 10), EYE, [s * 0.18, -0.23, 0.005], [0, 0, 0], [0.047, 0.047, 0.01], true).add(ball(1, 8), SPOT, [s * 0.165, -0.215, 0.015], [0, 0, 0], [0.017, 0.017, 0.006], true);
      wings.join(wing, TOP, [0, s * 8, 0]);
    }
    return { perch, moth, wings };
  },
  from: { moth: AT, wings: TOP },
  act(p, t) {
    const all = Math.sin(Math.PI * t), fly = ease.inOut(ramp(t, 0.1, 0.48)) - ease.inOut(ramp(t, 0.6, 0.92)), flap = Math.abs(Math.sin(t * Math.PI * 13)) * Math.min(1, all * 2.5), bump = Math.sin(Math.PI * ramp(t, 0.46, 0.64));
    const x = AT[0] + 0.18 * fly - 0.04 * bump, y = AT[1] + 0.24 * fly + 0.04 * Math.sin(t * Math.PI * 9) * fly, z = AT[2] + 0.05 * fly, lean = -0.2 * fly + 0.1 * Math.sin(t * Math.PI * 7) * fly;
    p.moth.position.set(x, y, z); p.moth.rotation.z = lean;
    p.wings.position.set(x - UP * Math.sin(lean), y + UP * Math.cos(lean), z + TOP[2] - AT[2]); p.wings.rotation.z = lean;
    p.wings.scale.set(1 - 0.55 * flap, 1 - 0.05 * flap, 1);
    p.perch.rotation.z = 0.02 * bump;
  },
  long: 2.4, sound: "flutter", view: [0, 14],
};
