/* The walk: yellow boots go up seven lettered stones to a gate on a green hill, and slide down again. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, box, can, lathe, lump, plate, ring, star, tube } from "../engine/shape.js";
import { word } from "../engine/print.js";
import { Spring, clamp, mix, ease } from "../engine/move.js";
import { Quaternion, Vector3 } from "../engine/three.js";

const { sin, cos, hypot, atan2, max, min, abs, PI } = Math, TAU = PI * 2, deg = (a) => (a * 180) / PI;
// The hill; its front stones tip up.
const H = (x, z) => { const d = hypot(x - 0.1, z + 0.85) / 2.3; return 0.1 + 0.86 * (d < 1 ? (1 - d * d) ** 2 : 0) * ease.inOut(clamp((2.1 - hypot(x, z)) / 0.55)); };
const lean = (x, z) => new Vector3(H(x - 0.02, z) - H(x + 0.02, z), 0.04, H(x, z - 0.02) - H(x, z + 0.02) + 0.012 * clamp((z - 1) * 8)).normalize();
const STONES = [[-1, 1.22], [-0.3, 1.3], [0.43, 1.14], [0.97, 0.68], [1.06, -0.03], [0.73, -0.6], [0.08, -0.84]];
const STARTS = [[-1.6, 0.98], [-1.35, 0.45]], ON = 0.11; // Where the boots wait; how high a stone lifts them.
const TURN = 18, TC = cos((TURN * PI) / 180), TS = sin((TURN * PI) / 180), GATE = [0.02, H(0.02, -1.38) - 0.05, -1.38];
const gx = (x, y, z = 0) => [GATE[0] + x * TC + z * TS, GATE[1] + y, GATE[2] - x * TS + z * TC];
const TREE = [-1.25, H(-1.25, -0.75), -0.75], APPLES = [[-1.5, 2.45, -0.03], [-0.76, 2.22, -0.31], [-1.12, 3.12, -0.27]], FALL = [[-1.75, 0.12], [-0.6, 0.3], [-1.16, 0.45]];
const O = [0, 0, 0], pipe = (at, a, b, sides, smooth) => tube(at, a, b, { sides, smooth });
let spans = []; // Points of the path's mesh, stone by stone.

const wavy = (g, n, k, seed = 0) => bend(g, ([x, y, z]) => { const r = 1 + k * sin(atan2(x, z) * n + seed); return [x * r, y, z * r]; });
const HEAD = wavy(lathe([[0, -0.014], [0.092, 0, 0.012], [0.05, 0.022, 0.02], [0, 0.024]], 15, 1, 1), 5, 0.3);
const DOT = lathe([[0.042, 0], [0.028, 0.03], [0, 0.034]], 7), LEAF = bend(ball(0.062, 6), ([x, y, z]) => [x, y * 0.3, z * 0.55]);
const BLADE = lathe([[0.04, 0], [0.022, 0.08], [0.004, 0.16]], 6), PEBBLE = lathe([[0.1, -0.03], [0.085, 0.04, 0.03], [0, 0.062]], 9, 1, 1);
const peg = lathe([[0.045, -0.03], [0.045, 0.37, 0.025], [0, 0.4]], 7, 1, 1);

function flower(p, [x, z, color, h]) {
  const y = H(x, z), sway = (a, b) => clamp((b - y) / h) * 0.6;
  p.add(pipe([[x, y - 0.03, z], [x + 0.03, y + h * 0.6, z], [x, y + h, z]], 0.02, 0.018, 5, 1), like(C.leaf3, { sway }));
  p.add(HEAD, like(C.leaf, { c: color.c, sway }), [x, y + h, z], [12, x * 90, 0]).add(DOT, C.yellow, [x, y + h, z + 0.004], [12, 0, 0]);
  p.add(LEAF, like(C.leaf2, { sway }), [x + 0.055, y + h * 0.3, z], [0, 90, 30], 1.2);
}
function mushroom(p, x, z, s) {
  const at = [x, H(x, z) - 0.02, z], y = at[1];
  p.add(lathe([[0.09, 0], [0.065, 0.16, 0.05], [0.055, 0.26], [0, 0.26]], 12, 1, 1), C.cream, at, O, s);
  p.add(lathe([[0, 0.23], [0.2, 0.22, 0.03], [0.17, 0.33, 0.08], [0.08, 0.4, 0.06], [0, 0.41]], 14, 1, 1), C.red, at, O, s);
  for (const [a, b, c] of [[0.01, 0.405, 0.02], [0.11, 0.352, 0.08], [-0.12, 0.345, 0.07]]) p.add(ball(0.032, 6), C.white, [x + a * s, y + b * s, z + c * s], O, [s, s * 0.6, s]);
}
function ground() {
  const p = new Part(), top = [...Array(12)].map((_, i) => [1.95 - i * 0.17, 0.1]);
  p.add(lathe([[0, -0.4], [2.06, -0.4], [2.15, -0.12, 0.09], [2.15, 0.02, 0.03]], 36, 1, 1), C.earth);
  p.add(bend(lathe([[2.15, 0], [2.14, 0.07, 0.04], [2.08, 0.1], ...top, [0, 0.1]], 34, 1, 1), ([x, y, z]) => [x, y > 0.09 ? y + H(x, z) - 0.1 : y, z]), C.grass);
  [[-0.2, 0.2, 0.42], [0.5, -0.15, 0.3], [-1.3, 0.25, 0.3], [1.5, -0.75, 0.33], [-0.55, 1.72, 0.22], [0.75, 1.65, 0.2], [-0.75, -1.15, 0.3]].forEach(([x, z, r], i) => {
    const patch = wavy(lathe([[r, -0.03], [r * 0.7, 0.018], [0, 0.024]], 11), 3, 0.22, i * 2);
    p.add(bend(patch, ([a, b, c]) => [a + x, b + H(a + x, c + z), c + z]), i % 2 ? C.moss : C.grass2, O, O, 1, true);
  });
  for (const [x, z, s] of [[-2.02, 0.2, 1], [-1.4, -1.5, 1.2], [1.9, -0.2, 0.9], [1.2, 1.68, 0.8], [-1.12, 1.66, 0.7], [1.5, -1.3, 1.1]]) p.add(PEBBLE, C.stone, [x, H(x, z) + 0.01, z], [0, x * 90, 0], s);
  for (const [x, z] of [[-0.05, 0.62], [0.35, -0.3], [-0.95, 0.55], [1.55, 0.05], [0.1, 1.72], [0.55, 0.3]]) for (const [a, t] of [[-0.05, 20], [0, -4], [0.05, -22]]) p.add(BLADE, like(C.grass2, { sway: (u, v) => clamp((v - H(x, z)) / 0.16) * 0.5 }), [x + a, H(x, z) - 0.01, z], [0, 0, t], 1, true);
  for (const f of [[-0.2, 0.22, C.pink, 0.3], [0.2, 0.06, C.white, 0.22], [-0.45, -0.4, C.violet, 0.26], [1.55, -0.68, C.pink, 0.24], [-0.68, 1.72, C.white, 0.12], [1.5, 1.22, C.yellow, 0.18], [0.5, 1.7, C.pink, 0.11]]) flower(p, f);
  mushroom(p, -0.66, -0.12, 1); mushroom(p, -0.36, 0, 0.66);
  const sx = 0.28, sz = 0.52, sy = H(sx, sz), S = (x, y, z = 0) => [sx + x, sy + y, sz + z];
  p.add(pipe([S(-0.17, 0.035), S(0, 0.05), S(0.12, 0.07), S(0.16, 0.16)], 0.035, 0.05, 7, 3), C.skin);
  for (const s of [-1, 1]) {
    p.add(pipe([S(0.16, 0.18, s * 0.02), S(0.19, 0.27, s * 0.05)], 0.012, 0.012, 5, 0), C.skin).add(ball(0.022, 6), C.ink, S(0.19, 0.275, s * 0.05));
    p.add(pipe([...Array(17)].map((_, i) => { const a = i * 0.62, r = 0.09 - i * 0.0048; return S(-0.03 + r * sin(a), 0.15 + r * cos(a), s * 0.068); }), 0.012, 0.008, 4, 1), C.cream);
  }
  p.add(ball(0.11, 12), C.orange, S(-0.03, 0.15), O, [1, 1, 0.62]);
  // A pond and a toy duck.
  const px = 1.62, pz = 0.55, py = H(px, pz), D = (x, y, z = 0) => [px + x, py + y, pz + z];
  p.add(can(0.33, 0.04, 0.012, 20), like(C.water, { g: 0.45 }), D(0, 0.012));
  for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; p.add(PEBBLE, i % 3 ? C.stone : C.slate, D(0.35 * sin(a), 0.01, 0.35 * cos(a)), [0, i * 50, 0], 0.9 + (i % 2) * 0.3); }
  p.add(can(0.1, 0.014, 0.005, 12), C.leaf3, D(-0.12, 0.038, 0.12)).add(HEAD, C.pink, D(-0.14, 0.06, 0.12), O, 0.6);
  p.add(ball(0.1, 12), C.yellow, D(0.04, 0.09, -0.02), O, [1.25, 0.75, 0.9]).add(ball(0.065, 10), C.yellow, D(-0.05, 0.2, -0.02)).add(box(0.07, 0.025, 0.05, 0.012), C.orange, D(-0.12, 0.19, -0.02));
  for (const s of [-1, 1]) p.add(ball(0.012, 5), C.ink, D(-0.085, 0.22, -0.02 + s * 0.05));
  // The gate's posts, arch and fences.
  for (const s of [-1, 1]) p.add(box(0.13, 1, 0.13, 0.035), C.post, gx(s * 0.43, 0.44), [0, TURN, 0]).add(box(0.18, 0.06, 0.18, 0.02), C.darkwood, gx(s * 0.43, 0.92), [0, TURN, 0]).add(ball(0.075, 10), C.brass, gx(s * 0.43, 1));
  for (const z of [-0.035, 0.035]) p.add(pipe([...Array(11)].map((_, i) => gx(-0.43 * cos((i / 10) * PI), 0.92 + 0.43 * sin((i / 10) * PI), z)), 0.035, 0.035, 6, 1), C.post);
  for (let i = 1; i < 6; i++) { const a = (i / 6) * PI; p.add(box(0.06, 0.05, 0.1, 0, 0), C.brass, gx(-0.43 * cos(a), 0.92 + 0.43 * sin(a)), [0, TURN, 90 - deg(a)]); }
  p.add(ball(0.06, 8), C.red, gx(0, 1.43));
  for (const [a, b, n] of [[[0.48, -1.53], [1.42, -1.32], 6], [[-0.45, -1.27], [-0.95, -1.5], 3]]) {
    const on = (t, up = 0, back = 0) => { const x = mix(a[0], b[0], t), z = mix(a[1], b[1], t); return [x, H(x, z) + up, z - back]; };
    for (let i = 1; i <= n; i++) p.add(peg, C.paleposts, on(i / n));
    for (const h of [0.13, 0.27]) p.add(pipe([0, 0.34, 0.67, 1].map((t) => on(t, h, 0.035)), 0.022, 0.022, 5, 1), C.wood);
  }
  return p;
}
function path() {
  const p = new Part(), stone = like(C.stone, "#e6ddca");
  spans = [];
  STONES.forEach(([x, z], i) => {
    const s = new Part(), ch = "satpinm"[i], n = lean(x, z), off = { t: 0.045, p: -0.075, i: 0.09 }[ch] || 0;
    s.add(wavy(lathe([[0, -0.09], [0.3, -0.09], [0.325, 0.07, 0.035], [0, 0.07]], 18), 3, 0.04, i * 2), stone);
    s.join(word(ch, { high: 0.68, thick: 0.05, round: 0.001, paint: i % 2 ? C.deep : C.navy }), [0, 0.065, off], [-90, 0, 0]);
    spans.push(s.pieces.reduce((t, q) => t + q.shape.attributes.position.count, 0));
    p.join(s, [x, H(x, z), z], [deg(atan2(n.z, n.y)), 0, -deg(Math.asin(n.x))]);
  });
  return p;
}
function tree() {
  const p = new Part(), [x, y, z] = TREE, T = (a, b, c = 0) => [x + a, b, z + c];
  p.add(pipe([T(0.02, y - 0.06), T(-0.1, y + 0.55, -0.02), T(0.06, y + 1.15), T(0, y + 1.7, 0.02)], 0.24, 0.13, 12, 3), C.bark);
  for (const [a, b] of [[0.34, 0.12], [-0.3, 0.2], [0.02, -0.33], [-0.14, 0.3]]) p.add(pipe([T(0, y + 0.24), T(a * 0.6, y + 0.07, b * 0.6), T(a, H(x + a, z + b) - 0.01, b)], 0.11, 0.035, 6, 3), C.bark);
  for (const [a, b, c] of [[-0.36, 2.25, 0.18], [0.45, 2.3, -0.08], [0.04, 2.9, -0.04]]) p.add(pipe([T(0, y + 1.1), T(a * 0.45, y + 1.55, c * 0.5), T(a, b, c)], 0.11, 0.055, 8, 3), C.bark);
  p.add(ring(0.085, 0.04, 0.05, 0.02, 10), C.darkwood, T(-0.03, y + 0.75, 0.19), [90, 0, 0]).add(ball(0.05, 8), C.hole, T(-0.03, y + 0.75, 0.175));
  const sway = (a, b) => clamp((b - 1.9) / 1.7) * 0.4, green = [C.leaf, C.leaf2].map((c) => like(c, { sway })), tip = [C.leaf2, C.leaf3].map((c) => like(c, { sway: (a, b) => clamp((b - 1.6) / 1.6) * 0.75 }));
  const leaf = bend(ball(0.125, 6), ([a, b, c]) => [a * 0.8, b * 0.28 + a * a, c * 1.25]);
  [[0, 2.65, 0, 0.62, 0], [-0.28, 2.28, 0.18, 0.4, 1], [0.48, 2.32, -0.1, 0.45, 1], [0.04, 3.2, -0.05, 0.43, 0]].forEach(([a, b, c, r, g], j) => {
    p.add(lump(r, { seg: 18, swell: 0.22, lumps: 13, seed: j + 2 }), green[g], T(a, b, c));
    for (let i = 0; i < 7; i++) { const u = 0.85 - (1.5 * i) / 6, q = Math.sqrt(1 - u * u), t = i * 2.4 + j; p.add(leaf, tip[(g + i) % 2], T(a + q * sin(t) * r * 1.02, b + u * r * 1.02, c + q * cos(t) * r * 1.02), [25 - deg(Math.asin(u)) * 0.6, deg(t), 0], 1, true); }
  });
  return p;
}
function door() { // Pickets on two rails.
  const d = new Part();
  for (let i = 0; i < 5; i++) { const h = 0.52 + 0.14 * sin(((i + 0.5) / 5) * PI); d.add(box(0.115, h, 0.055, 0.03), i % 2 ? C.cream : C.teal, [-0.27 + i * 0.135, 0.08 + h / 2, 0]); }
  for (const y of [0.2, 0.48]) { d.add(box(0.68, 0.075, 0.035, 0.015), C.teal, [0, y, 0.04]).add(can(0.028, 0.1, 0.008, 8), C.iron, [-0.35, y, 0]); for (const x of [-0.27, 0.27]) d.add(ball(0.022, 6), C.brass, [x, y, 0.062]); }
  d.add(ring(0.05, 0.028, 0.025, 0.01, 12), C.brass, [0.2, 0.36, 0.07], [90, 0, 0]);
  return new Part().join(d, GATE, [0, TURN, 0]);
}
function lantern() {
  const l = new Part();
  l.add(ring(0.045, 0.022, 0.028, 0.01, 10), C.iron, [0, -0.04, 0], [90, 0, 0]).add(can(0.016, 0.09, 0, 6), C.iron, [0, -0.1, 0]);
  l.add(lathe([[0, -0.19], [0.12, -0.215, 0.008], [0.15, -0.21, 0.015], [0, -0.13]], 16, 1, 1), C.navy).add(ball(0.03, 6), C.brass, [0, -0.13, 0]);
  l.add(can(0.085, 0.19, 0.03, 14), C.warm, [0, -0.31, 0]).add(can(0.12, 0.045, 0.012, 16), C.navy, [0, -0.425, 0]).add(ball(0.032, 6), C.brass, [0, -0.46, 0]);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.6; l.add(can(0.014, 0.22, 0, 5), C.brass, [0.096 * sin(a), -0.31, 0.096 * cos(a)]); }
  return new Part().join(l, gx(0, 1.35), [0, TURN, 0]);
}
// A rubber boot about its own sole, toe toward +z.
function boot() {
  const p = new Part(), sole = [[-0.18, -0.33, 0.17], [0.18, -0.33, 0.17], [0.165, 0.28, 0.14], [-0.165, 0.28, 0.14]];
  p.add(plate(sole, 0.09, 0.028, { steps: 2 }), C.orange, [0, 0.065, 0], [-90, 0, 0]);
  for (const [z, w] of [[-0.19, 0.24], [-0.1, 0.27], [0.1, 0.29], [0.19, 0.29], [0.27, 0.22]]) p.add(box(w, 0.035, 0.05, 0, 0), C.deep, [0, 0.017, z]);
  p.add(box(0.32, 0.23, 0.54, 0.11, 2), C.yellow, [0, 0.2, 0.035]);
  p.add(lathe([[0.15, 0.2], [0.157, 0.42, 0.1], [0.188, 0.72], [0.192, 0.755, 0.02], [0.158, 0.76, 0.02], [0.14, 0.52], [0, 0.52]], 16, 1, 1), C.yellow, [0, 0, -0.07]).add(can(0.142, 0.02, 0, 14), C.hole, [0, 0.54, -0.07]);
  p.add(ring(0.205, 0.155, 0.07, 0.03, 16), C.red, [0, 0.745, -0.07]).add(ring(0.183, 0.15, 0.05, 0.016, 16), C.red, [0, 0.55, -0.07]);
  p.add(box(0.045, 0.1, 0.1, 0.02), C.brass, [0.18, 0.55, -0.05]).add(box(0.02, 0.045, 0.045, 0, 0), C.red, [0.205, 0.55, -0.05]);
  p.add(pipe([[-0.17, 0.125, 0.08], [-0.145, 0.125, 0.25], [0, 0.125, 0.318], [0.145, 0.125, 0.25], [0.17, 0.125, 0.08]], 0.034, 0.034, 6, 3), C.orange);
  p.add(pipe([[-0.065, 0.73, -0.255], [-0.045, 0.84, -0.285], [0.045, 0.84, -0.285], [0.065, 0.73, -0.255]], 0.022, 0.022, 5, 3), C.red);
  p.add(plate(star(0.075, 0.042, 0.012), 0.025, 0.008, { steps: 1, back: false }), C.cream, [0.166, 0.38, -0.07], [0, 90, 0]);
  return p;
}
const apple = () => new Part().add(lathe([[0, -0.11], [0.07, -0.13, 0.04], [0.14, -0.02, 0.09], [0.115, 0.1, 0.07], [0.035, 0.115, 0.03], [0, 0.085]], 12, 1, 1), like(C.red, { r: 0.18 }))
  .add(pipe([[0, 0.08, 0], [0.012, 0.17, 0]], 0.016, 0.016, 6, 0), C.bark).add(LEAF, C.leaf2, [0.06, 0.14, 0], [0, 90, 25], 1.1);

// Each step: which boot, from which place to which.
const STEPS = [[1, 0, 1], [0, 0, 2], [1, 1, 3], [0, 2, 4], [1, 3, 5], [0, 4, 6], [1, 5, 7]], TOP = [6, 7], WHEN = (n) => 0.32 + n * 0.2;

export default {
  id: "way", name: "Walk",
  spec() {
    const one = apple();
    return {
      nodes: {
        ground: { part: ground() }, stones: { part: path() }, tree: { from: TREE, part: tree() },
        gate: { from: gx(-0.35, 0), part: door() }, lamp: { from: gx(0, 1.35), part: lantern() },
        bootL: { part: boot() }, bootR: { like: "bootL" },
        ...Object.fromEntries(APPLES.map((a, i) => ["apple" + i, { own: one }])),
      },
    };
  },
  live(rig, k) {
    const { nodes } = rig, UP = new Vector3(0, 1, 0), X = new Vector3(1, 0, 0), Z = new Vector3(0, 0, 1), GZ = new Vector3(TS, 0, TC);
    const V = new Vector3(), W = new Vector3(), Qy = new Quaternion(), Qp = new Quaternion(), Qr = new Quaternion();
    // Each boot's way: its waiting place, then the stones.
    const ways = STARTS.map((s) => [s, ...STONES]), hs = ways.map((w) => w.map(([x, z], i) => H(x, z) + (i ? ON : 0)));
    const ys = ways.map((w) => { let was; return w.map((p, i) => { const a = w[max(0, i - 1)], b = w[i + 1] || [GATE[0], GATE[2]]; let y = atan2(b[0] - a[0], b[1] - a[1]); if (i) y -= TAU * Math.round((y - was) / TAU); return (was = y); }); });
    const boots = [0, 1].map((i) => ({ o: nodes[i ? "bootR" : "bootL"], i, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, sq: new Spring(0, 3.2, 0.22), hop: new Spring(0, 2.2, 0.3) }));
    const geo = nodes.stones.body.geometry, pos = geo.attributes.position, flat = pos.array.slice(), dips = STONES.map(() => new Spring(0, 3, 0.25));
    const shake = new Spring(0, 1.7, 0.16), open = new Spring(0, 1.3, 0.45), swing = new Spring(0, 1.1, 0.11), glow = new Spring(0, 2, 0.2);
    const crop = APPLES.map((a, i) => ({ o: nodes["apple" + i], rest: new Vector3(...a), to: new Vector3(FALL[i][0], H(...FALL[i]) + 0.12, FALL[i][1]), t: 0, on: false, spin: 0 }));
    const say = (name, gain, rate) => k.play(name, { gain, rate });
    let time = 0, go = -1, act = -1, what = 3, wait = 0.6, low = false;
    const tread = (i, v) => { dips[i].kick(v); low = true; }, spark = (n) => k.spark(gx(0, 1.05, 0.15), n, { color: "#ffd25a", fast: 1.6 });
    const drop = () => { let n = 0; for (const a of crop) if (!a.on) { a.on = true; a.t = -0.12 * n++; } shake.kick(0.6); say("rustle", 0.45); for (let i = 0; i < 3; i++) k.puff([TREE[0] - 0.5 + i * 0.5, 2.3 + (i % 2) * 0.4, -0.2], 2, { color: i % 2 ? "#69b83a" : "#3f9d3a", size: 0.1, wide: 0.6, up: 0.1 }); };
    // Standing on place i; a stone takes it down too.
    const sit = (b, i) => { [b.x, b.z] = ways[b.i][i]; b.y = hs[b.i][i] - (i ? dips[i - 1].x * 0.07 : 0); b.yaw = ys[b.i][i]; };
    function walk(b, t) {
      let at = 0;
      for (let n = 0; n < STEPS.length; n++) {
        const [who, i, j] = STEPS[n], u = (t - WHEN(n)) / 0.24;
        if (who !== b.i || u <= 0) continue;
        if (u >= 1) { at = j; continue; }
        const p = ways[b.i][i], q = ways[b.i][j], e = ease.inOut(u), up = sin(PI * u), dx = q[0] - p[0], dz = q[1] - p[1], l = hypot(dx, dz);
        const other = ways[1 - b.i][n ? STEPS[n - 1][2] : 0], off = ((other[0] - p[0]) * dz - (other[1] - p[1]) * dx) / l;
        const side = ((off > 0 ? -1 : 1) * max(0, 0.54 - abs(off)) * Math.sqrt(up)) / l;
        b.x = mix(p[0], q[0], e) + dz * side; b.z = mix(p[1], q[1], e) - dx * side; b.y = mix(hs[b.i][i], hs[b.i][j], e) + 0.44 * up;
        b.yaw = mix(ys[b.i][i], ys[b.i][j], e); b.pitch = sin(TAU * u) * 0.45;
        return;
      }
      sit(b, at);
    }
    function slide(b, u) {
      const end = TOP[b.i], p = end * (1 - ease.inOut(u)), i = min(end - 1, Math.floor(p)), f = p - i, w = ways[b.i], h = hs[b.i];
      b.x = mix(w[i][0], w[i + 1][0], f); b.z = mix(w[i][1], w[i + 1][1], f); b.y = mix(h[i], h[i + 1], f) + 0.08 * abs(sin(PI * p));
      b.yaw = mix(ys[b.i][i], ys[b.i][i + 1], f) + PI; b.pitch = -0.2 * sin(PI * u); b.roll = 0.09 * sin(p * 4 + b.i * 2) * sin(PI * u);
    }
    function move(b) {
      b.pitch = b.roll = 0;
      if (go >= 0 && go < 1.82) {
        if (go >= 0.32) return walk(b, go);
        sit(b, 0); const u = clamp(go / 0.3); b.y += 0.36 * max(0, sin(PI * clamp((u - 0.2) / 0.8))); b.pitch = 0.25 * sin(TAU * u); return;
      }
      if (go >= 1.82 && go < 2.18) { const u = (go - 1.82) / 0.36; sit(b, TOP[b.i]); b.yaw += PI * ease.inOut(u); b.y += 0.3 * sin(PI * u); return; }
      if (go >= 2.18 && go < 2.9) return slide(b, clamp((go - 2.18 - b.i * 0.13) / 0.58));
      sit(b, 0);
      if (go >= 2.9) { const u = clamp((go - 2.9) / 0.26); b.yaw += PI + PI * ease.inOut(u); b.y += 0.18 * sin(PI * u); return; }
      if (act < 0) return;
      const bump = sin(PI * act);
      if (what === b.i) b.pitch = -0.34 * abs(sin(act * TAU));
      else if (what === 2) { b.roll = 0.11 * bump * sin(act * TAU); b.y += b.i ? 0 : 0.02 * bump; }
      else if (what === 3) { b.pitch = -0.2 * ease.inOut(clamp(bump * 1.6)); b.yaw += (b.i ? 0.14 : -0.14) * bump; }
    }
    function put(b, dt) {
      move(b);
      const q = b.sq.step(dt), y = b.y + abs(b.hop.step(dt)) * 0.9;
      Qy.setFromUnitVectors(UP, lean(b.x, b.z)).multiply(Qr.setFromAxisAngle(UP, b.yaw)).multiply(Qr.setFromAxisAngle(Z, b.roll));
      Qp.setFromAxisAngle(X, b.pitch);
      V.set(0, 0, b.pitch > 0 ? 0.3 : -0.27); W.copy(V).applyQuaternion(Qp); V.sub(W).applyQuaternion(Qy);
      b.o.position.set(b.x + V.x, y + V.y, b.z + V.z); b.o.quaternion.copy(Qy).multiply(Qp); b.o.scale.set(1 + q * 0.5, 1 - q, 1 + q * 0.5);
    }
    // Shaken off, apples drop, bounce, fly back.
    function hang(dt) {
      for (const a of crop) {
        V.copy(a.rest).sub(W.set(...TREE)).applyQuaternion(nodes.tree.quaternion).add(W);
        if (a.on) a.t += dt;
        if (a.on && a.t > 0) {
          const h = V.y - a.to.y, T = Math.sqrt((2 * h) / 9), t = a.t;
          if (t < T) { const u = t / T; V.x = mix(V.x, a.to.x, u); V.z = mix(V.z, a.to.z, u); V.y -= h * u * u; a.spin = u * 3; }
          else if (t < 1.75) { const u = clamp((t - T) / 0.34); V.copy(a.to); V.y += 0.28 * sin(PI * u) + 0.07 * sin(PI * clamp((t - T - 0.34) / 0.18)); a.spin = 3 + u * 1.5; if (t - dt < T) { say("thump", 0.2, 1.6); k.puff([a.to.x, a.to.y - 0.05, a.to.z], 2, { size: 0.08, wide: 0.6, up: 0.2 }); } }
          else { const u = clamp((t - 1.75) / 0.9), e = ease.inOut(u); W.copy(V); V.lerpVectors(a.to, W, e); V.y += 0.45 * sin(PI * u); a.spin = mix(4.5, TAU, e); if (u >= 1) { a.on = false; a.spin = 0; } }
        }
        a.o.position.copy(V); a.o.quaternion.setFromAxisAngle(X, a.spin);
      }
    }
    function sink(dt) { // Only the trodden stone dips.
      let from = 0; low = false;
      spans.forEach((n, i) => {
        const s = dips[i], y = s.step(dt) * 0.07; if (!s.still) low = true;
        for (let j = from, end = from + n; j < end; j++) pos.array[j * 3 + 1] = flat[j * 3 + 1] - y;
        from += n;
      });
      pos.needsUpdate = true;
    }
    for (const b of boots) put(b, 0); hang(0);
    return {
      touch(node) {
        say("boing", 0.4, 1.25);
        if (node === "tree" || node?.startsWith("apple")) drop();
        else { shake.kick(0.14); swing.kick(0.9); }
        if (node === "gate") { open.kick(3); say("gate", 0.4); }
        if (node === "lamp") { swing.kick(3.5); glow.kick(2.5); say("lamp", 0.4); spark(8); }
        if (node === "stones") for (let i = 0; i < 7; i++) tread(i, 3 + i * 0.5);
        if (node?.startsWith("boot")) boots[node === "bootR" ? 1 : 0].hop.kick(3.5);
        for (const b of boots) { b.hop.kick(1.8); b.sq.kick(2.4); }
        if (go < 0) { go = 0; act = -1; }
      },
      step(dt, near) {
        time += dt;
        const was = go, at = (s) => was < s && go >= s;
        if (go >= 0) {
          go += dt;
          STEPS.forEach(([who, , j], n) => {
            if (!at(WHEN(n) + 0.23)) return;
            boots[who].sq.kick(2.6); tread(j - 1, 7); say(who ? "step" : "tap", 0.4); say("ting", 0.3, 1 + n * 0.08);
            k.puff([STONES[j - 1][0], hs[0][j] - 0.02, STONES[j - 1][1]], 3, { size: 0.07, wide: 0.9, up: 0.15 });
          });
          if (at(1.8)) { open.to = 1; swing.kick(3); glow.kick(3); say("gate", 0.45); say("lamp", 0.4); spark(14); }
          if (at(2.2)) say("wheee", 0.35);
          if (at(2.45)) open.to = 0;
          if (at(2.88)) { for (const b of boots) b.sq.kick(2); say("thump", 0.35); for (const [x, z] of STARTS) k.puff([x, 0.12, z], 4, { size: 0.1, wide: 1, up: 0.2 }); }
          if (go > 3.16) go = -1;
        } else if (act >= 0) {
          act += dt / (what === 3 ? 1.6 : 0.9); if (act >= 1) { act = -1; wait = 0.3 + Math.random() * 1.1; }
        } else if (near > 0.3 && !k.calm && (wait -= dt) < 0) { act = 0; what = (what + 1) % 4; }
        if (low) sink(dt);
        nodes.tree.pose.setFromAxisAngle(Z, shake.step(dt) * 0.09 + (k.calm ? 0 : 0.006 * near * sin(time * 0.9)));
        nodes.gate.pose.setFromAxisAngle(UP, open.step(dt) * 1.75);
        nodes.lamp.pose.setFromAxisAngle(GZ, swing.step(dt) * 0.28 + (k.calm ? 0 : 0.07 * near * sin(time * 1.7) * sin(time * 0.53)));
        rig.awake = true; rig.step(dt);
        for (const b of boots) put(b, dt); // The rig set them back.
        nodes.lamp.scale.setScalar(1 + max(-0.1, glow.step(dt)) * 0.22);
        hang(dt);
      },
    };
  },
};
