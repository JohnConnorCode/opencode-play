/* The bridge over the gorge: nine planks that jump like keys, and a little truck that drives across. The form is rocket.js.
   The nine planks are three meshes (every third one together), so a wave runs along all nine. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, bolt, box, brick, can, lathe, lump, plate, rect, ring, star, tube } from "../engine/shape.js";
import { Spring, clamp, ease } from "../engine/move.js";
import { Vector3 } from "../engine/three.js";

const TAU = Math.PI * 2, X = new Vector3(1, 0, 0), Z = new Vector3(0, 0, 1), P = () => new Part(), both = [-1, 1];
const flat = [-90, 0, 0], rod = (a, b, r = 0.02, sides = 8) => tube([a, b], r, r, { sides, smooth: 0, caps: false });
const DECK = 1.17, END = 1.65, PITCH = 0.285; // Middle of the planks; where the truck waits; from plank to plank.
const STONES = [[-0.55, 0.85, 0.2], [0.5, 1.35, 0.15], [0.56, -0.45, 0.22], [-0.4, -1.25, 0.17], [-0.72, 0.1, 0.13]];

/* ---------- the gorge ---------- */
const foam = (x, y, z) => { let f = Math.max(clamp((Math.abs(x) - 0.64) / 0.32) * 0.88, clamp((Math.hypot(x, z) - 1.8) / 0.3) * 0.8); for (const [sx, sz, r] of STONES) f = Math.max(f, clamp(1 - (Math.hypot(x - sx, (z - sz - 0.06) * 0.75) - r * 0.8) / 0.2) * 0.82); return f; };
// One layer of a bank in plan: its edge to the river at xi (a little uneven), its front at zf, the round of the plate at r.
function layer(s, xi, zf, r, y0, y1, seed) {
  const front = Math.min(zf, Math.sqrt(r * r - xi * xi) - 0.02), a0 = Math.asin(front / r), a1 = -Math.acos(xi / r), back = Math.sin(a1) * r;
  const pts = [[s * xi, front, 0.11], ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const a = a0 + ((a1 - a0) * i) / 8; return [s * Math.cos(a) * r, Math.sin(a) * r, i % 8 ? 0.09 : 0.14]; })];
  for (let i = 1; i < 6; i++) pts.push([s * (xi + 0.055 * Math.sin(i * 2.3 + seed)), back + ((front - back) * i) / 6, 0.14]);
  const flip = pts.map(([x, z, k]) => [x, -z, k]);
  let area = 0; flip.forEach(([x, y], i) => { const n = flip[(i + 1) % flip.length]; area += x * n[1] - n[0] * y; });
  return [plate(area < 0 ? flip.reverse() : flip, y1 - y0, Math.min(0.035, (y1 - y0) / 2.4), { steps: 1, back: false }), [0, (y0 + y1) / 2, 0]];
}
function flower(p, x, y, z, paint) {
  p.add(rod([x, y - 0.02, z], [x, y + 0.11, z], 0.019, 6), C.leaf2).add(plate(star(0.085, 0.052, 0.012), 0.035, 0, { rim: 0, steps: 1, back: false }), paint, [x, y + 0.125, z], [-72, 0, x * 40]).add(brick(0.042, 0.036, 0.042), C.yellow, [x, y + 0.145, z + 0.01], [0, 45, 0]);
}
function gorge() {
  const p = P();
  p.add(lathe([[0, -0.4], [2.1, -0.4], [2.15, -0.34, 0.04], [2.14, -0.215, 0.02], [0, -0.215]], 36), C.earth);
  p.add(lathe([2.12, 1.93, 1.68, 1.38, 1.05, 0.72, 0.38, 0].map((r) => [r, -0.2]), 48), like(C.water, { sway: foam }), [0, 0, 0], [0, 0, 0], 1, true);
  for (const [i, [x, z, r]] of STONES.entries()) p.add(lump(r, { seg: 14, swell: 0.22, lumps: 9, seed: i, flat: 0.62 }), i % 2 ? C.slate : C.stone, [x, -0.17, z], [0, i * 70, 0]);
  const warm = [like(C.rock, "#954a2c"), C.rock, C.earth, C.rock];
  for (const s of both) {
    // Four layers of rock, each stepped back from the one below; grass where one shows.
    [[0.95, 2.2, 2.15, -0.3, -0.02], [1.01, 1.72, 2.12, -0.02, 0.3], [1.1, 1.18, 2.08, 0.3, 0.7], [1.18, 0.74, 2.05, 0.7, 1.08]].forEach(([xi, zf, r, y0, y1], i) => {
      p.add(...((a) => [a[0], warm[i], a[1], flat])(layer(s, xi, zf, r, y0, y1, i * 1.7 + s)));
      if (i) p.add(...((a) => [a[0], i === 2 ? C.grass2 : C.grass, a[1], flat])(layer(s, xi + 0.07, zf - 0.06, r - 0.06, y1 - 0.02, y1 + (i === 3 ? 0.06 : 0.035), i * 1.7 + s)));
    });
    // Knobs of rock that stand out of the wall.
    for (const [x, y, z, r] of [[1.08, 0.13, 0.55, 0.13], [1.17, 0.48, -0.75, 0.15], [1.23, 0.86, 0.3, 0.11], [1.1, 0.12, -1.25, 0.14], [1.2, 0.52, 0.95, 0.1]]) p.add(lump(r, { seg: 10, swell: 0.3, lumps: 7, seed: x * 9 + z + s, flat: 0.7 }), warm[y > 0.3 && y < 0.7 ? 2 : 1], [s * x, y, z]);
    flower(p, s * 1.3, 0.33, 1.38, s < 0 ? C.pink : C.white); flower(p, s * 1.52, 0.33, 1.3, C.white); flower(p, s * 1.45, 0.73, 0.96, s < 0 ? C.white : C.pink);
    // The road's end, with its yellow line and its edge stones.
    p.add(box(0.8, 0.1, 0.92, 0.025), C.road, [s * 1.7, 1.16, 0]).add(box(0.12, 0.09, 1.0, 0.03), C.stone, [s * 1.34, 1.13, 0]);
    for (const x of [1.52, 1.88]) p.add(box(0.17, 0.02, 0.05, 0.008), C.yellow, [s * x, 1.212, 0]);
    // The barrier at the far end: red and cream.
    for (const z of [-0.36, 0.36]) p.add(can(0.038, 0.32, 0.012, 10), C.iron, [s * 2.1, 1.27, z]);
    p.add(box(0.07, 0.1, 0.82, 0.028), C.red, [s * 2.1, 1.39, 0]);
    for (const z of [-0.18, 0.18]) p.add(box(0.082, 0.112, 0.15, 0.02), C.cream, [s * 2.1, 1.39, z]);
    // A lamp.
    p.add(lathe([[0.075, 1.12], [0.06, 1.18, 0.02], [0.028, 1.22], [0.025, 1.76], [0, 1.78]], 10), C.navy, [s * 1.66, 0, -0.62]).add(tube([[s * 1.66, 1.74, -0.62], [s * 1.66, 1.86, -0.6], [s * 1.66, 1.86, -0.5]], 0.022, 0.022, { sides: 8 }), C.navy).add(can(0.07, 0.11, 0.025, 14), C.lamp, [s * 1.66, 1.78, -0.48]).add(lathe([[0.11, 1.83], [0.1, 1.86, 0.01], [0.025, 1.91, 0.015], [0, 1.915]], 12), C.navy, [s * 1.66, 0, -0.48]);
    // The tower: two red posts on stone feet, a beam between, round caps, and the stays down to the bank.
    for (const z of [-0.555, 0.555]) {
      p.add(box(0.29, 0.22, 0.2, 0.05), C.stone, [s * 1.42, 1.21, z]).add(box(0.23, 0.07, 0.17, 0.025), C.slate, [s * 1.42, 1.34, z]);
      p.add(box(0.15, 1.16, 0.15, 0.045), C.red, [s * 1.42, 1.9, z]).add(box(0.2, 0.06, 0.2, 0.02), C.cream, [s * 1.42, 2.47, z]).add(lathe([[0.1, 2.49], [0.095, 2.54, 0.02], [0.06, 2.6, 0.05], [0, 2.615]], 14), C.red, [s * 1.42, 0, z]);
      for (const y of [1.55]) p.add(box(0.17, 0.055, 0.17, 0.016), C.cream, [s * 1.42, y, z]);
      const zz = z * 0.94;
      p.add(tube([[s * 1.44, 2.5, zz], [s * 1.72, 1.82, zz], [s * 1.98, 1.19, zz]], 0.03, 0.03, { sides: 6, smooth: 3 }), C.paleposts).add(box(0.15, 0.12, 0.14, 0.035), C.slate, [s * 1.96, 1.16, zz]).add(brick(0.05, 0.05, 0.05), C.iron, [s * 1.97, 1.22, zz], [0, 0, 45]);
    }
    p.add(box(0.11, 0.14, 1.04, 0.035), C.red, [s * 1.42, 2.31, 0]).add(box(0.13, 0.04, 0.98, 0.014), C.cream, [s * 1.42, 2.4, 0]);
    for (const z of [-0.4, 0.4]) { p.add(rod([s * 1.42, 2.05, z * 1.24], [s * 1.42, 2.27, z * 0.72], 0.03), C.red); for (const x of [-1, 1]) p.add(bolt(0.03, 0.025), C.brass, [s * 1.42 + x * 0.06, 2.31, z], [0, x * 90, 0]); }
  }
  // A fir behind the right road, a bush and a boulder behind the left one.
  const sway = like(C.fir, { sway: (x, y, z) => clamp((y - 1.3) / 1) * 0.55 });
  p.add(can(0.075, 0.3, 0.02, 10), C.bark, [1.36, 1.27, -1.11]);
  for (const [y, r, h] of [[1.34, 0.42, 0.5], [1.66, 0.33, 0.45], [1.96, 0.23, 0.44]]) p.add(lathe([[0, y + 0.05], [r, y, 0.05], [r * 0.55, y + h * 0.45, 0.2], [0, y + h]], 14), sway, [1.36, 0, -1.11]);
  for (const [x, y, z, r] of [[-1.58, 1.32, -1.05, 0.25], [-1.36, 1.24, -1.2, 0.17], [-1.76, 1.23, -0.92, 0.15]]) p.add(lump(r, { seg: 12, swell: 0.3, lumps: 12, seed: r * 20 }), C.leaf2, [x, y, z]);
  p.add(lump(0.19, { seg: 14, swell: 0.25, lumps: 8, seed: 4, flat: 0.75 }), C.stone, [-1.28, 1.2, -0.88]);
  return p;
}
// The ropes: two that hang from tower to tower, their hangers, a hand rope, and two that carry the planks.
function ropes() {
  const p = P(), hang = (x) => 1.66 + 0.86 * (x / 1.42) ** 2, rope = C.paleposts;
  for (const s of both) {
    p.add(tube([-1.42, -1.07, -0.71, -0.36, 0, 0.36, 0.71, 1.07, 1.42].map((x) => [x, hang(x), s * 0.52]), 0.035, 0.035, { sides: 8, smooth: 3 }), rope);
    p.add(tube([[-1.42, 1.55, s * 0.49], [-0.7, 1.47, s * 0.49], [0, 1.44, s * 0.49], [0.7, 1.47, s * 0.49], [1.42, 1.55, s * 0.49]], 0.024, 0.024, { sides: 5 }), rope);
    p.add(tube([[-1.42, 1.11, s * 0.37], [0, 1.085, s * 0.37], [1.42, 1.11, s * 0.37]], 0.03, 0.03, { sides: 7 }), C.iron);
    for (const x of [-1.05, -0.75, -0.45, -0.15, 0.15, 0.45, 0.75, 1.05]) {
      p.add(rod([x, hang(x), s * 0.5], [x, 1.08, s * 0.485], 0.019, 5), rope).add(brick(0.055, 0.045, 0.045), C.brass, [x, 1.1, s * 0.485]).add(brick(0.06, 0.055, 0.075), C.brass, [x, hang(x), s * 0.515]);
    }
  }
  return p;
}
// Every third plank, from number i: warm browns, two iron bolts at each end.
const BROWNS = ((a, b) => [a, C.beam, b, a, b, C.beam, a, C.beam, b])(like(C.beam, "#dfa25c"), like(C.beam, "#cd8c48"));
function planks(i) {
  const p = P();
  for (let n = i; n < 9; n += 3) {
    const x = (n - 4) * PITCH;
    p.add(box(0.26, 0.1, 0.92, 0.028), BROWNS[n], [x, DECK, 0]);
    for (const z of [-0.39, 0.39]) { p.add(brick(0.262, 0.018, 0.06), C.iron, [x, DECK + 0.046, z]); for (const d of [-0.07, 0.07]) p.add(brick(0.042, 0.03, 0.042), C.steel, [x + d, DECK + 0.056, z], [0, 45, 0]); }
  }
  return p;
}

/* ---------- the truck, its nose toward +x, its wheels on y = 0 ---------- */
function truck() {
  const p = P();
  p.add(box(0.74, 0.07, 0.3, 0.025), C.navy, [0, 0.17, 0]);
  // The cab, orange, with its windows, lamps and bumper.
  p.add(box(0.3, 0.3, 0.44, 0.075), C.orange, [0.2, 0.365, 0]).add(box(0.32, 0.055, 0.46, 0.025), C.cream, [0.19, 0.53, 0]).add(ball(0.04, 10), C.amber, [0.19, 0.572, 0]);
  p.add(plate(rect(0.33, 0.13, 0.035), 0.02, 0.006, { back: false }), C.glass, [0.348, 0.42, 0], [0, 90, 0]);
  p.add(box(0.02, 0.015, 0.3, 0.006), C.ink, [0.362, 0.37, 0], [6, 0, 0]);
  for (const s of both) {
    p.add(plate(rect(0.15, 0.12, 0.035), 0.018, 0.006, { back: false }), C.glass, [0.21, 0.42, s * 0.222], [0, s > 0 ? 0 : 180, 0]).add(box(0.055, 0.018, 0.02, 0.006), C.steel, [0.13, 0.32, s * 0.225]);
    p.add(can(0.04, 0.035, 0.012, 12), C.lamp, [0.355, 0.27, s * 0.14], [0, 0, 90]).add(box(0.03, 0.035, 0.04, 0.008), C.stop, [-0.39, 0.23, s * 0.18]);
    for (const x of [-0.23, 0.23]) p.add(ring(0.172, 0.146, 0.11, 0.012, 8, 0.4, 0.3), C.navy, [x, 0.14, s * 0.22], [90, 0, 0]);
    // The bed's sides, teal.
    p.add(box(0.43, 0.11, 0.035, 0.014), C.teal, [-0.18, 0.31, s * 0.215]).add(box(0.45, 0.025, 0.05, 0.01), C.cream, [-0.18, 0.37, s * 0.215]);
  }
  p.add(box(0.05, 0.075, 0.46, 0.022), C.steel, [0.375, 0.19, 0]).add(box(0.02, 0.08, 0.22, 0.008), C.ink, [0.352, 0.285, 0]);
  p.add(box(0.44, 0.045, 0.43, 0.016), C.teal, [-0.18, 0.24, 0]).add(box(0.035, 0.11, 0.43, 0.014), C.teal, [-0.385, 0.31, 0]).add(box(0.035, 0.17, 0.43, 0.014), C.teal, [0.035, 0.34, 0]);
  // Its load: one beam, strapped down.
  p.add(box(0.4, 0.13, 0.17, 0.025), C.plank, [-0.18, 0.327, 0]).add(box(0.38, 0.05, 0.11, 0.018), C.wood, [-0.19, 0.41, 0]);
  for (const x of [-0.31, -0.07]) p.add(box(0.04, 0.02, 0.2, 0.006), C.red, [x, 0.437, 0]).add(box(0.04, 0.17, 0.02, 0.006), C.red, [x, 0.35, 0.092]).add(box(0.04, 0.17, 0.02, 0.006), C.red, [x, 0.35, -0.092]);
  // The pipe up behind the cab.
  p.add(can(0.028, 0.34, 0.008, 10), C.steel, [0.03, 0.43, -0.19]).add(can(0.038, 0.05, 0.012, 10), C.iron, [0.03, 0.61, -0.19]);
  return p;
}
function axle() {
  const p = P().add(can(0.028, 0.46, 0.008, 10), C.iron, [0, 0, 0], [90, 0, 0]);
  for (const s of both) {
    p.add(lathe([[0.07, -0.05], [0.12, -0.055, 0.015], [0.142, -0.035, 0.025], [0.142, 0.035, 0.025], [0.12, 0.055, 0.015], [0.07, 0.05]], 18), C.rubber, [0, 0, s * 0.23], [90, 0, 0]);
    p.add(can(0.078, 0.09, 0.015, 12), C.cream, [0, 0, s * 0.24], [90, 0, 0]).add(can(0.03, 0.03, 0.01, 10), C.orange, [0, 0, s * 0.29], [90, 0, 0]);
    for (let i = 0; i < 5; i++) p.add(brick(0.018, 0.018, 0.014), C.iron, [Math.cos((i / 5) * TAU) * 0.052, Math.sin((i / 5) * TAU) * 0.052, s * 0.288], [0, 0, i * 72], 1, true);
  }
  return p;
}
// Foam that rides down the river.
function flecks(seed) {
  const p = P();
  for (const [x, z, long] of seed) p.add(bend(ball(1, 10), ([a, b, c]) => [a * 0.028 + Math.sin(c * 2.5) * 0.02, b * 0.014, c * long]), C.foam, [x, -0.198, z], [0, 0, 0], 1, true);
  return p;
}
const wheelAt = (x) => [-END + x, 1.355, 0];

export default {
  id: "bridge", name: "Bridge",
  spec: () => ({
    nodes: {
      gorge: { part: gorge() },
      ropes: { from: [0, 2.52, 0], part: ropes() },
      plank0: { from: [0, DECK, 0], part: planks(0) },
      plank1: { from: [0, DECK, 0], part: planks(1) },
      plank2: { from: [0, DECK, 0], part: planks(2) },
      truck: { from: [-END, 1.215, 0], part: P().join(truck(), [-END, 1.215, 0]) },
      front: { up: "truck", from: wheelAt(0.23), part: P().join(axle(), wheelAt(0.23)), axis: "z" },
      rear: { up: "truck", from: wheelAt(-0.23), part: P().join(axle(), wheelAt(-0.23)), axis: "z" },
      water1: { from: [0, -0.2, 0], part: flecks([[-0.42, -0.25, 0.17], [0.22, 0.12, 0.12], [-0.12, 0.34, 0.09]]) },
      water2: { from: [0, -0.2, 0], part: flecks([[0.4, -0.2, 0.15], [-0.25, 0.05, 0.1], [0.05, 0.36, 0.13]]) },
    },
  }),
  live(rig, k) {
    const { nodes: n } = rig, car = n.truck, deck = [n.plank0, n.plank1, n.plank2], water = [n.water1, n.water2];
    const keys = deck.map((o) => ((o.shift = new Vector3()), { o, y: 0, v: 0, turn: 1, give: new Spring(0, 3, 0.3) }));
    const swing = new Spring(0, 0.7, 0.08), pitch = new Spring(0, 2.2, 0.25), hop = new Spring(0, 2.6, 0.22);
    car.shift = new Vector3();
    let time = 0, go = -1, from = -END, to = END, x = -END, plank = -1, splash = 1, smoke = 2, horned = -9, shake = 0;
    const play = (name, gain, rate) => k.play(name, { gain, rate });
    const jump = (i, v) => { const key = keys[i]; if (key.y <= 0.02) { key.v = v; key.turn = -key.turn; } else key.v += v * 0.25; };
    const spray = (i, count, size) => { const [sx, sz] = STONES[i]; k.puff([sx, -0.1, sz + 0.12], count, { size, color: "#ffffff", wide: 0.5, up: 0.25 }); };
    const pipe = () => [x + 0.03, 1.88 + car.shift.y, -0.19];
    return {
      touch(node) {
        swing.kick(0.11); hop.kick(0.7);
        if (/truck|front|rear/.test(node) && time - horned > 0.4) { horned = time; play("toot", 0.5, 1.1); k.puff(pipe(), 4, { size: 0.12, wide: 0.3, up: 0.8 }); }
        else if (node === "ropes") { swing.kick(0.35); play("guitar", 0.4, 1.2); }
        else if (node?.startsWith("water")) { play("splash", 0.4, 1.2); spray(0, 5, 0.12); spray(2, 5, 0.12); }
        else if (node?.startsWith("plank")) { jump(+node.at(-1), 2); play("wood", 0.5, 1 + 0.2 * node.at(-1)); }
        if (go < 0) { go = 0; jump(0, 2.3); play("wood", 0.55, 1); spray(1, 3, 0.09); }
      },
      step(dt, near) {
        time += dt;
        const soft = (k.calm ? 0.25 : 1) * (0.35 + 0.65 * near), was = x;
        if (go >= 0) {
          const before = go; go += dt;
          const at = (s) => go >= s && before < s;
          if (at(0.13)) { jump(1, 2.3); play("wood-tap", 0.55, 1.22); }
          if (at(0.26)) { jump(2, 2.3); play("clack", 0.45, 1.45); }
          if (at(0.55)) { pitch.kick(to > 0 ? -0.5 : 0.5); hop.kick(-0.3); } // It gathers itself.
          if (at(0.85)) { play("truck", 0.55, 1); pitch.kick(to > 0 ? 1.5 : -1.5); k.puff(pipe(), 3, { size: 0.13, wide: 0.3, up: 0.7 }); }
          x = from + (to - from) * ease.inOut(clamp((go - 0.85) / 1.6));
          if (at(2.3)) { pitch.kick(to > 0 ? -1.6 : 1.6); play("thump", 0.3, 1.2); }
          if (go > 2.6) { go = -1; x = to; to = from; from = x; }
        }
        // The planks: thrown up, they fall back, bounce once and lie still.
        const nose = x + (to > from ? 0.23 : -0.23), on = go >= 0.85 ? Math.floor(nose / PITCH + 4.5) : -1;
        if (on !== plank && on >= 0 && on < 9) keys[on % 3].give.kick(-0.75);
        plank = on;
        const sag = -0.06 * clamp(1 - (x / 1.4) ** 2);
        swing.step(dt); pitch.step(dt); hop.step(dt);
        const side = swing.x * 0.12 + 0.006 * Math.sin(time * 0.9) * soft;
        keys.forEach((key, i) => {
          if (key.v || key.y > 0) { key.v -= 11 * dt; key.y += key.v * dt; if (key.y <= 0) { key.y = 0; key.v = key.v < -0.8 ? -key.v * 0.3 : 0; } }
          key.give.step(dt);
          const wave = 0.016 * Math.sin(time * 1.7 - i * (TAU / 3)) * soft;
          key.o.shift.set(0, key.y + key.give.x + wave + sag, -1.33 * side);
          key.o.pose.setFromAxisAngle(X, key.y * 1.5 * key.turn + side + wave * 1.2);
        });
        n.ropes.pose.setFromAxisAngle(X, side + 0.004 * Math.sin(time * 1.3 + 1) * soft);
        // The truck: it idles with a small shiver, and its wheels turn as far as it goes.
        shake = (go < 0 ? 0.0035 : 0.006) * Math.sin(time * 31) * soft;
        const onDeck = Math.abs(x) < 1.35;
        car.shift.set(x + END, (onDeck ? sag + 0.008 * Math.sin((x * TAU) / PITCH) : 0) + shake + Math.max(-0.02, hop.x * 0.6), 0);
        car.pose.setFromAxisAngle(Z, pitch.x + (onDeck ? -x * 0.02 * clamp(1.35 - Math.abs(x)) : 0));
        rig.awake = true; rig.step(dt);
        rig.spin("front", -(x - was) / 0.142); rig.spin("rear", -(x - was) / 0.142);
        // The river runs toward him: foam grows, rides down and is gone.
        water.forEach((o, i) => { const f = (time * 0.22 * (0.4 + 0.6 * near) + i * 0.5) % 1, s = Math.sqrt(Math.sin(f * Math.PI)); o.position.z = -1.8 + 3.5 * f; o.scale.set(s, s, s); });
        if (near > 0.4 && !k.calm && (splash -= dt) < 0) { splash = 0.5 + Math.random() * 1.2; spray(Math.floor(Math.random() * STONES.length), 1, 0.07); }
        if (near > 0.4 && !k.calm && go < 0 && (smoke -= dt) < 0) { smoke = 1.4 + Math.random() * 2; k.puff(pipe(), 1, { size: 0.08, wide: 0.1, up: 0.5 }); hop.kick(0.45); } // Left alone, he revs now and then.
      },
    };
  },
};
