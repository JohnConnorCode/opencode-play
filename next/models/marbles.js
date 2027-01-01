/* The marble run: a screw lifts the marbles, they circle in the funnel, roll down the open spiral past three bells,
   tip the see-saw, bounce off the drum into the bowl and roll back along two rails to the screw. One closed way. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, cog, lathe, plate, ring, tube } from "../engine/shape.js";
import { Spring, clamp, mix } from "../engine/move.js";
import { Quaternion, Vector3 } from "../engine/three.js";

const { sin, cos, hypot, min, max, PI } = Math, TAU = PI * 2, CX = 0.2, CZ = -0.15, W = 2.5 * TAU;
const TH = (s) => 3.84 + s * W, RAD = (s) => 0.72 + 0.54 * s, HIGH = (s) => 2.95 - 2 * s; // The middle of the channel: angle, width, height.
const at = (a, r, y) => [CX + r * sin(a), y, CZ + r * cos(a)], on = (s, out = 0, up = 0, turn = 0) => at(TH(s) + turn, RAD(s) + out, HIGH(s) + up), deg = (a) => (a * 180) / PI;
const LX = -1.72, LZ = -0.5, FACE = 0.7, PITCH = 0.42; // The screw, and the side its marbles ride on.
const beside = (d) => [LX + d * sin(FACE), LZ + d * cos(FACE)], MOUTH = beside(0.2), WAIT = beside(0.36), END = on(1), DX = cos(TH(1)), DZ = -sin(TH(1)), YAW = deg(Math.atan2(-DZ, DX));
const along = (d, side = 0) => [END[0] + DX * (d + 0.44) - side * DZ, END[2] + DZ * (d + 0.44) + side * DX]; // Along the see-saw, from its axle.
const PIVOT = along(0), HINGE = 0.78, DRUM = [1.72, -0.17], BOWL = [1.38, -1.02], TILT = 0.24;
const WAY = [BOWL, [1.1, -1.32], [0.55, -1.66], [-0.35, -1.72], [-0.95, -1.3], [-1.2, -0.68], WAIT], RAILS = WAY.slice(1, 6);
const FAR = WAY.map((p, i) => (i ? hypot(p[0] - WAY[i - 1][0], p[1] - WAY[i - 1][1]) : 0)).map(((sum) => (d) => (sum += d))(0)), LONG = FAR.at(-1);
const BELLS = [[0.2, 0.2, 0.3, 1], [0.52, 0.17, 0.26, 1.12], [0.66, 0.145, 0.23, 1.26]]; // Where on the way, how wide, how high, its note.
const way = (i) => Math.atan2(WAY[i + 2][1] - WAY[i][1], WAY[i + 2][0] - WAY[i][0]);

/* A shape across the channel, drawn out along a screw line. line: [out, up, round?]. */
function sweep(line, seg, turns, th, R, Y, cx, cz) {
  const g = lathe(line.map(([o, h, r]) => [2 + o, h, r]), seg, turns, 1), p = g.attributes.position, q = g.attributes.normal, m = p.count / (seg + 1), w = turns * TAU;
  for (let i = 0; i < p.count; i++) {
    const s = ((i / m) | 0) / seg, was = s * w, a = th + was, r = R(s) + hypot(p.getX(i), p.getZ(i)) - 2, S = sin(a), K = cos(a), dr = (R(s + 0.01) - R(s)) * 100;
    const out = q.getX(i) * sin(was) + q.getZ(i) * cos(was), n = [out * S, q.getY(i), out * K], t = [dr * S + r * w * K, (Y(s + 0.01) - Y(s)) * 100, dr * K - r * w * S];
    const k = (n[0] * t[0] + n[1] * t[1] + n[2] * t[2]) / (t[0] ** 2 + t[1] ** 2 + t[2] ** 2), v = n.map((x, j) => x - k * t[j]), l = hypot(...v) || 1;
    p.setXYZ(i, cx + r * S, Y(s) + p.getY(i), cz + r * K); q.setXYZ(i, v[0] / l, v[1] / l, v[2] / l);
  }
  g.solid = null; return g;
}
const curve = (r, from, to, n, x = 0, y = 0) => [...Array(n + 1)].map((_, i) => { const a = from + ((to - from) * i) / n; return [x + cos(a) * r, y + sin(a) * r]; });
const GUTTER = [...curve(0.235, PI, TAU, 6), [0.235, 0.07, 0.012], [0.19, 0.07, 0.012], ...curve(0.19, 0, -PI, 6), [-0.235, 0, 0.012], [-0.235, -0.001]];
const stick = (a, b, r, sides = 7) => tube([a, b], r, r, { sides, smooth: 0 });

function base() {
  const p = new Part();
  p.add(lathe([[0, -0.4], [2.08, -0.4], [2.15, -0.29, 0.05], [2.15, -0.25], [2.08, -0.22], [2.15, -0.19], [2.15, 0, 0.07], [2.08, 0.1, 0.05], [0, 0.1]], 40, 1, 1), C.plank);
  for (let z = -1.5; z <= 1.6; z += 0.5) { const half = Math.sqrt(4.2 - z * z); p.add(box(half * 2, 0.012, 0.04, 0, 0), C.darkwood, [0, 0.101, z], [0, 0, 0], 1, true); for (const s of [-1, 1]) p.add(box(0.06, 0.02, 0.06, 0, 0), C.brass, [s * (half - 0.12), 0.105, z + 0.16], [0, 45, 0], 1, true); }
  // The middle post, turned, and its pegs.
  p.add(lathe([[0, 0.1], [0.4, 0.1, 0.03], [0.37, 0.24, 0.04], [0.21, 0.34, 0.08], [0.18, 0.9], [0.23, 1, 0.04], [0.17, 1.1], [0.17, 1.95], [0.22, 2.05, 0.04], [0.16, 2.15], [0.15, 3.02], [0.21, 3.14, 0.03], [0, 3.22]], 20, 1, 1), C.post, [CX, 0, CZ]);
  [0.05, 0.22, 0.39, 0.56, 0.73, 0.89, 0.985].forEach((s, i) => {
    p.add(stick(at(TH(s), 0.12, HIGH(s) - 0.52), on(s, -0.05, -0.24), 0.048), C.paleposts);
    if (i % 3 === 0) p.add(ring(0.22, 0.15, 0.06, 0.015, 16), C.brass, [CX, HIGH(s) - 0.5, CZ]);
  });
  // The open channel with its cream edges and two closed ends.
  p.add(sweep(GUTTER, 70, 2.5, TH(0), RAD, HIGH, CX, CZ), C.orange);
  for (const [x, y] of [[-0.212, 0.002], [0.212, 0.072]]) p.add(tube([...Array(85)].map((_, i) => on(i / 84, x, y)), 0.032, 0.032, { sides: 6, smooth: 0 }), C.cream);
  for (const s of [0, 1]) p.add(plate(GUTTER.slice(0, -1), 0.03, 0.005, { steps: 1 }), C.cream, on(s), [0, deg(TH(s)) - 90, 0]);
  // The funnel on top and its bent pipe to the start.
  p.add(lathe([[0, 3.18], [0.19, 3.2, 0.03], [0.67, 3.76, 0.03], [0.69, 3.83, 0.02], [0.62, 3.83, 0.02], [0.14, 3.28, 0.04], [0, 3.27]], 36, 1, 1), C.teal, [CX, 0, CZ]).add(ring(0.73, 0.62, 0.08, 0.035, 36), C.red, [CX, 3.82, CZ]).add(ring(0.45, 0.37, 0.05, 0.015, 22), C.brass, [CX, 3.47, CZ]);
  p.add(tube([[CX, 3.24, CZ], [-0.04, 3.11, -0.44], on(0, 0, 0.05)], 0.17, 0.18, { sides: 14 }), C.teal).add(ring(0.2, 0.14, 0.07, 0.02, 18), C.brass, on(0, 0, 0.05), [90, 40, 0]);
  // A little arch for each bell.
  for (const [s, r] of BELLS) {
    const d = (r + 0.07) / (RAD(s) + 0.42);
    p.add(tube([[-d, 0.19, -0.1], [-d, 0.42, 0.14], [-d * 0.9, 0.42, 0.56], [0, 0.42, 0.68], [d * 0.9, 0.42, 0.56], [d, 0.42, 0.14], [d, 0.19, -0.1]].map(([a, o, y]) => on(s, o, y, a)), 0.03, 0.03, { sides: 6, smooth: 3 }), C.brass).add(ball(0.06, 8), C.red, on(s, 0.42, 0.73));
  }
  // The screw's cage: one rod at the back from the ground up, two beside the marbles, brass hoops.
  for (const [a, y0, y1] of [[FACE + PI, 0.1, 4.28], [FACE - 0.61, 0.62, 3.74], [FACE + 0.61, 0.62, 3.74]]) p.add(can(0.03, y1 - y0, 0.01, 8), C.brass, [LX + 0.325 * sin(a), (y0 + y1) / 2, LZ + 0.325 * cos(a)]);
  for (const y of [0.64, 1.67, 2.7, 3.72]) p.add(ring(0.4, 0.35, 0.055, 0.015, 16), C.brass, [LX, y, LZ]);
  p.add(can(0.39, 0.07, 0.02, 24), C.darkwood, [LX, 0.1, LZ]).add(ring(0.11, 0.07, 0.07, 0.015, 12), C.iron, [LX, 4.26, LZ]).add(stick([LX - 0.325 * sin(FACE), 4.26, LZ - 0.325 * cos(FACE)], [LX, 4.26, LZ], 0.035), C.iron);
  // From the screw over to the funnel, and from the bowl back to the screw: two rails each.
  for (const s of [-1, 1]) {
    p.add(stick([MOUTH[0] + 0.1, 3.85, MOUTH[1] + s * 0.1], [CX - 0.64, 3.83, CZ - 0.12 + s * 0.1], 0.028), C.brass);
    p.add(tube(RAILS.map(([x, z], i) => [x - s * 0.1 * sin(way(i)), 0.15, z + s * 0.1 * cos(way(i))]), 0.03, 0.03, { sides: 6 }), C.brass);
  }
  RAILS.forEach(([x, z], i) => p.add(box(0.36, 0.055, 0.09, 0.02), C.darkwood, [x, 0.12, z], [0, 90 - deg(way(i)), 0]));
  p.add(box(0.06, 0.06, 0.28, 0.02), C.iron, [-0.75, 3.81, -0.28]).add(stick([-0.75, 3.81, -0.28], [CX - 0.5, 3.55, CZ - 0.08], 0.03), C.iron);
  // The see-saw's foot, its axle, and the spring its far end lands on.
  const [fx, fz] = along(0.3);
  p.add(plate([[-0.3, 0, 0.05], [0.3, 0, 0.05], [0.09, 0.66, 0.05], [-0.09, 0.66, 0.05]], 0.2, 0.025), C.red, [PIVOT[0], 0.09, PIVOT[1]], [0, YAW, 0]).add(can(0.045, 0.48, 0.02, 12), C.steel, [PIVOT[0], HINGE - 0.04, PIVOT[1]], [90, YAW, 0]);
  p.add(can(0.14, 0.06, 0.02, 14), C.iron, [fx, 0.12, fz]).add(tube([...Array(25)].map((_, i) => [fx + 0.09 * sin((i / 6) * TAU), 0.16 + i * 0.0165, fz + 0.09 * cos((i / 6) * TAU)]), 0.024, 0.024, { sides: 6, smooth: 1 }), C.brass).add(can(0.12, 0.045, 0.015, 14), C.red, [fx, 0.585, fz]);
  // The drum, laced, and the bowl.
  const [x, z] = DRUM;
  p.add(can(0.26, 0.42, 0.03, 24), C.blue, [x, 0.32, z]).add(can(0.25, 0.04, 0.012, 24), C.cream, [x, 0.535, z]);
  for (const y of [0.14, 0.51]) p.add(ring(0.29, 0.235, 0.07, 0.025, 20), C.red, [x, y, z]);
  p.add(tube([...Array(17)].map((_, i) => [x + 0.27 * sin((i / 16) * TAU), i % 2 ? 0.49 : 0.16, z + 0.27 * cos((i / 16) * TAU)]), 0.018, 0.018, { sides: 5, smooth: 0 }), C.cream);
  p.add(lathe([[0, 0.09], [0.22, 0.1, 0.02], [0.34, 0.2, 0.08], [0.35, 0.34, 0.025], [0.29, 0.35, 0.025], [0.2, 0.2, 0.08], [0, 0.18]], 26, 1, 1), C.darkwood, [BOWL[0], 0, BOWL[1]]).add(ring(0.355, 0.3, 0.04, 0.018, 24), C.brass, [BOWL[0], 0.35, BOWL[1]]);
  return p;
}
const screw = () => new Part().add(sweep([[0.05, -0.022], [0.19, -0.022, 0.018], [0.19, 0.022, 0.018], [0.05, 0.022]], 108, 9.25, 0, () => 0, (s) => 0.14 + s * 9.25 * PITCH, LX, LZ), C.yellow)
  .add(can(0.065, 4.3, 0.02, 12), C.steel, [LX, 2.25, LZ]).add(cog(0.27, 8, 0.09, 0.05, 0.004), C.red, [LX, 4.36, LZ], [-90, 0, 0]).add(can(0.08, 0.1, 0.03, 14), C.brass, [LX, 4.43, LZ]).add(ball(0.065, 10), C.cream, [LX + 0.16, 4.45, LZ]);
function beam() {
  const p = new Part(), [x, z] = along(0.01);
  p.add(box(0.76, 0.07, 0.34, 0.03), C.yellow, [x, HINGE, z], [0, YAW, 0]);
  for (const s of [-1, 1]) { const a = along(-0.33, s * 0.155), b = along(0.38, s * 0.155); p.add(stick([a[0], HINGE + 0.06, a[1]], [b[0], HINGE + 0.06, b[1]], 0.028), C.red); }
  for (const d of [-0.28, 0.3]) { const [u, v] = along(d); p.add(can(0.035, 0.03, 0.01, 8), C.iron, [u, HINGE + 0.04, v]); }
  return p;
}
function bell([s, r, h]) {
  const [x, y, z] = on(s, 0.42, 0.66), low = y - 0.07 - h;
  return new Part().add(ring(0.05, 0.025, 0.035, 0.012, 12), C.iron, [x, y - 0.03, z], [90, 0, 0])
    .add(lathe([[r * 0.86, low], [r, low + 0.015, 0.012], [r * 0.74, low + h * 0.3, 0.06], [r * 0.6, low + h * 0.82, 0.08], [0.03, low + h, 0.02], [0, low + h]], 22, 1, 1), C.brass, [x, 0, z])
    .add(lathe([[0, low + h * 0.6], [r * 0.45, low + h * 0.55], [r * 0.86, low]], 18), C.copper, [x, 0, z])
    .add(can(0.015, h * 0.7, 0, 6), C.iron, [x, low + h * 0.25, z]).add(ball(r * 0.24, 8), C.iron, [x, low - 0.03, z]);
}
const GLOBE = ball(0.15, 18), BAND = ring(0.154, 0.12, 0.045, 0.018, 14), DOT = ball(0.055, 8);
const marble = (paint) => new Part().add(GLOBE, like(paint, { r: 0.06 })).add(BAND, C.white, [0, 0, 0], [0, 0, 0], 1, true).add(DOT, C.yellow, [0, 0.11, 0], [0, 0, 0], 1, true);

export default {
  id: "marbles", name: "Marbles",
  spec: () => ({
    nodes: {
      base: { part: base() },
      lift: { from: [LX, 0, LZ], part: screw(), axis: "y" },
      saw: { from: [PIVOT[0], HINGE, PIVOT[1]], part: beam() },
      ...Object.fromEntries(BELLS.map((b, i) => ["bell" + i, { from: on(b[0], 0.42, 0.66), part: bell(b) }])),
      ...Object.fromEntries([C.blue, C.green, C.red, C.violet].map((c, i) => ["m" + i, { part: marble(c) }])),
    },
  }),
  live(rig, k) {
    const { nodes } = rig, V = new Vector3(), A = new Vector3(), Q = new Quaternion(), UP = new Vector3(0, 1, 0), TIP = new Vector3(-DZ, 0, DX);
    const swing = BELLS.map(([s]) => ({ spring: new Spring(0, 1.7, 0.07), axis: new Vector3(cos(TH(s)), 0, -sin(TH(s))) }));
    const saw = new Spring(TILT, 3, 0.3), L = W * (RAD(0) + RAD(1)) * 0.5, IN = Math.atan2(-0.64, -0.12);
    const all = [0, 1, 2, 3].map((i) => ({ o: nodes["m" + i], i, st: "top", t: 0, rate: 1, s: 0, d: 0, y: 0, a: 0, loud: 0, was: 0, q: new Quaternion().setFromAxisAngle(UP, i * 2), p: new Vector3(), hop: new Spring(0, 2.4, 0.16) }));
    let time = 0, go = -1, due = [], sent = 0, whirl = 0, turn = 0, rest = 0, held = 0, wait = 0;
    const set = (m, st) => { m.st = st; m.t = 0; }, up = () => all.filter((m) => m.st === "top");
    const say = (name, gain, rate) => { if (gain) k.play(name, { gain, rate }); }; // The lone marble rolls without a sound.
    const chime = (i, gain) => { swing[i].spring.kick(max(0.3, gain) * 9); say("ting", gain, BELLS[i][3]); };
    const drop = (m, rate, loud) => { m.a = whirl + (m.i * TAU) / 4; m.rate = rate; m.loud = loud; set(m, "drop"); };
    const funnel = (a, r, y) => V.set(CX + r * sin(a), y, CZ + r * cos(a));
    const hop = (a, ay, b, by, u, high) => V.set(mix(a[0], b[0], u), mix(ay, by, u) + high * 4 * u * (1 - u), mix(a[1], b[1], u));
    // Where one marble is now; V gets it.
    function move(m, dt, climb) {
      m.t += dt * m.rate;
      if (m.st === "top") return funnel(whirl + (m.i * TAU) / 4, 0.48, 3.76);
      if (m.st === "drop") { const u = clamp(m.t / 0.24); if (u >= 1) set(m, "pipe"); return funnel(m.a + u * 1.2, 0.48 * (1 - u * u), 3.76 - 0.405 * u * u); }
      if (m.st === "pipe") { const u = clamp(m.t / 0.1), b = on(0, 0, -0.04); if (u >= 1) { m.s = 0; set(m, "run"); } return V.set(mix(CX, b[0], u), mix(3.355, b[1], u), mix(CZ, b[2], u)); }
      if (m.st === "run") { // By the length of the way, faster as it gets lower, a little up the outer wall.
        const u = clamp(m.t / 1.55), far = L * (0.55 * u + 0.45 * u * u), a = RAD(0), b = RAD(1) - a, s = min(1, (Math.sqrt(a * a + (2 * b * far) / W) - a) / b), bank = clamp((0.55 + 0.9 * u) * m.rate);
        BELLS.forEach(([pos], i) => { if (m.s < pos && s >= pos) chime(i, m.loud); });
        m.s = s; if (u >= 1) { m.d = -1; set(m, "saw"); }
        return V.fromArray(on(s, 0.04 * sin(bank), -0.04 * cos(bank)));
      }
      if (m.st === "saw") {
        const u = clamp(m.t / 0.22), d = -0.44 + 0.8 * u, [x, z] = along(d), y = mix(HIGH(1) - 0.04, HINGE + 0.185 + d * sin(saw.x), clamp((d + 0.44) / 0.1));
        if (m.d < 0.02 && d >= 0.02) { saw.to = -TILT; held = 0.35; say("ting", m.loud * 0.7, 1.5); }
        m.d = d; if (u >= 1) { m.y = y; set(m, "fly"); saw.kick(2); say("boing", m.loud * 0.8, 1.15); }
        return V.set(x, y, z);
      }
      if (m.st === "fly") { const u = clamp(m.t / 0.27); if (u >= 1) { set(m, "skip"); say("thump", m.loud * 0.8, 1.3); k.puff([DRUM[0], 0.6, DRUM[1]], 4, { size: 0.09, wide: 0.9, up: 0.2 }); k.spark([DRUM[0], 0.62, DRUM[1]], 6, { color: "#fff0d4", fast: 1.6 }); } return hop(along(0.36), m.y, DRUM, 0.705, u, 0.4); }
      if (m.st === "skip") { const u = clamp(m.t / 0.28); if (u >= 1) { set(m, "home"); m.d = 0; say("wood-tap", m.loud * 0.6); } return hop(DRUM, 0.705, BOWL, 0.33, u, 0.42); }
      if (m.st === "home") { // Along the rails, never into the one ahead.
        let stop = LONG; for (const o of all) if (o !== m && o.st === "home" && (o.d > m.d || (o.d === m.d && o.i < m.i))) stop = min(stop, o.d - 0.32);
        m.d = max(m.d, min(stop, m.d + dt * (go >= 0 ? 1.8 : 1.1)));
        let i = 1; while (i < WAY.length - 1 && FAR[i] < m.d) i++;
        const u = clamp((m.d - FAR[i - 1]) / (FAR[i] - FAR[i - 1])), blade = ((((FACE - turn) / TAU) % 1) + 1) % 1;
        hop(WAY[i - 1], 0.31, WAY[i], 0.31, u, i === 1 ? 0.23 : 0); // Out of the bowl over its rim.
        if (m.d >= LONG - 0.001 && blade * PITCH < 0.09 && !all.some((o) => o.st === "lift" && o.y < 0.7)) { set(m, "lift"); m.y = 0.31 + blade * PITCH; } // It waits for the blade to come round.
        return V;
      }
      if (m.st === "lift") { m.y += climb; if (m.y >= 4) set(m, "over"); const [x, z] = beside(mix(0.36, 0.2, clamp((m.y - 0.31) / 0.13))); return V.set(x, min(4, m.y), z); }
      if (m.st === "over") { const u = clamp(m.t / 0.65); if (u >= 1) { set(m, "in"); say("click", m.loud * 0.6); } return hop(MOUTH, 4, [CX - 0.66, CZ - 0.12], 3.98, u * u * (3 - 2 * u), 0); }
      const u = clamp(m.t / 0.8), e = 1 - (1 - u) ** 2, gap = (((whirl + (m.i * TAU) / 4 - IN) % TAU) + TAU) % TAU;
      if (u >= 1) set(m, "top");
      return funnel(IN + gap * e, mix(0.665, 0.48, e), mix(3.98, 3.76, e));
    }
    function place(dt) {
      for (const m of all) {
        const climb = (PITCH * (m.was - turn)) / TAU; m.was = turn;
        move(m, dt, climb);
        const far = A.subVectors(V, m.p).length();
        if (dt && far > 1e-4 && far < 0.8) { A.crossVectors(UP, A); if (A.lengthSq() < 1e-7) A.set(1, 0, 0); m.q.premultiply(Q.setFromAxisAngle(A.normalize(), far / 0.15)); } // It turns as far as it rolls.
        m.p.copy(V); m.o.position.copy(V); m.o.position.y += Math.abs(m.hop.step(dt)); m.o.quaternion.copy(m.q);
      }
    }
    place(0);
    return {
      touch(node) {
        const b = node?.startsWith("bell") ? +node[4] : -1;
        k.play("ding", { gain: 0.45 });
        swing.forEach((s, i) => s.spring.kick(i % 2 ? -1.6 : 1.6));
        rest = min(14, rest + 4); saw.kick(-1.2);
        if (b >= 0) chime(b, 0.7);
        if (node === "lift") { rest = 14; k.play("ratchet", { gain: 0.4 }); }
        if (node === "saw") { saw.kick(-5); k.play("boing", { gain: 0.35 }); }
        if (node?.[0] === "m") all[+node[1]].hop.kick(5);
        for (const m of all) if (m.st !== "top") { m.rate = 1; m.loud ||= 0.25; }
        if (go < 0) { go = sent = 0; due = up().slice(0, 3); for (const m of due) m.hop.kick(1.8); k.play("roll", { gain: 0.35 }); }
      },
      step(dt, near) {
        time += dt;
        if (go >= 0) {
          go += dt;
          while (sent < due.length && go >= 0.04 + sent * 0.24) { drop(due[sent], 1, sent ? 0.25 : 0.55); sent++; }
          if (go > 3.2) go = -1;
        }
        // Left alone, all four meet in the funnel, then one sets off again.
        wait = go < 0 && near > 0.4 && up().length === 4 ? wait + dt : 0;
        if (wait > 1.02) { drop(all[(time | 0) % 4], 0.75, 0); wait = 0; }
        rest *= Math.exp(-dt * 1.6);
        const by = (0.5 + near * 5.5 + (go < 0 && up().length < 3 ? 7 : 0) + rest) * dt * (k.calm ? 0.6 : 1);
        rig.spin("lift", -by); turn -= by;
        whirl += dt * (0.5 + near * 1.1 + rest * 0.3);
        if (held > 0 && (held -= dt) <= 0) saw.to = TILT;
        nodes.saw.pose.setFromAxisAngle(TIP, saw.step(dt) + (k.calm ? 0 : 0.035 * near * sin(time * 1.3) * sin(time * 0.47))); // It never quite rests.
        swing.forEach((s, i) => nodes["bell" + i].pose.setFromAxisAngle(s.axis, s.spring.step(dt) * 0.55 + (k.calm ? 0 : 0.05 * near * sin(time * (1.9 + i * 0.37) + i * 2))));
        rig.awake = true; rig.step(dt);
        place(dt);
      },
    };
  },
};
