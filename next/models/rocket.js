/* The rocket on its launch pad. The pattern for all places of his world: one file, one toy machine, true to how such a thing works.
   A place stands on a round plate, radius 2.15 at most, its ground at y = 0.1, front toward +z, up to 5.2 high. The strip in front (z over 1.5) stays low: there stands its name.
     id, name        the game it opens, and what its sign says
     spec()          its parts, hinges and pulls (engine/rig.js)
     live(rig, k)    what moves: touch(node) when he touches it (at once, at most 3 s, any time again), step(dt, near) for every picture; near: 0 far away … 1 right in the middle
                     k.play(sound, { gain, rate })   k.puff([x, y, z], n, { size, color, wide, up })   k.spark([x, y, z], n, { color, size, fast })   k.calm */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, bolt, box, can, disc, lathe, plate, rect, ring, tube } from "../engine/shape.js";
import { clamp } from "../engine/move.js";
import { Vector3 } from "../engine/three.js";

const TAU = Math.PI * 2, Z = new Vector3(0, 0, 1), around = (n, f, from = 0) => { for (let i = 0; i < n; i++) { const a = from + (i / n) * TAU; f(Math.sin(a), Math.cos(a), (a * 180) / Math.PI, i); } };
// His belly, as wide as it is at every height.
const LINE = [[0.62, 0.36], [0.95, 0.53], [1.35, 0.665], [1.8, 0.735], [2.2, 0.745], [2.65, 0.695], [3.05, 0.585], [3.4, 0.445], [3.7, 0.29], [3.95, 0.14], [4.08, 0.05]];
const R = (y) => { let i = 0; while (i < LINE.length - 2 && y > LINE[i + 1][0]) i++; const p = (k) => LINE[clamp(k, 0, LINE.length - 1)], [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)], t = clamp((y - b[0]) / (c[0] - b[0])), m = (u, v) => (v[1] - u[1]) / (v[0] - u[0]), h = c[0] - b[0], s = m(a === b ? b : a, c), e = m(b, d === c ? c : d); return (2 * t ** 3 - 3 * t * t + 1) * b[1] + (t ** 3 - 2 * t * t + t) * h * s + (3 * t * t - 2 * t ** 3) * c[1] + (t ** 3 - t * t) * h * e; };
const skin = (y0, y1, n = 8, out = 0) => lathe([...Array(n + 1)].map((_, i) => { const y = y0 + ((y1 - y0) * i) / n; return [R(y) + out, y]; }), 40);
const band = (y, h, out, paint, p) => p.add(lathe([[R(y - h) - 0.02, y - h], [R(y - h) + out, y - h, 0.015], [R(y + h) + out, y + h, 0.015], [R(y + h) - 0.02, y + h]], 40, 1, 1), paint);
const onHull = (p, shape, paint, y, deg, out = 0, tip = 0) => { const a = (deg * Math.PI) / 180, r = R(y) + out, lean = (Math.atan2(R(y - 0.05) - R(y + 0.05), 0.1) * 180) / Math.PI; return p.add(shape, paint, [Math.sin(a) * r, y, Math.cos(a) * r], [-lean + tip, deg, 0]); };

function pad() {
  const p = new Part();
  p.add(lathe([[0, -0.4], [2.12, -0.4], [2.15, 0.02, 0.06], [2.06, 0.1, 0.06], [0, 0.1]], 48), C.stone).add(ring(1.92, 1.72, 0.03, 0.012, 48), C.yellow, [0, 0.11, 0]);
  around(12, (x, z, a) => p.add(plate(rect(0.2, 0.36, 0.02), 0.02, 0, { rim: 0, back: false, steps: 1 }), C.navy, [x * 1.82, 0.127, z * 1.82], [-90, 0, a + 32], 1, true));
  p.add(lathe([[0.62, 0.02], [0.66, 0.2, 0.03], [0.92, 0.22, 0.04], [1.02, 0.1]], 40), C.iron).add(can(0.66, 0.06, 0, 32), C.hole, [0, 0.1, 0]); // Where the fire goes.
  around(8, (x, z, a) => p.add(box(0.1, 0.07, 0.34, 0.02), C.iron, [x * 0.86, 0.23, z * 0.86], [0, a, 0]).add(can(0.055, 0.06, 0.02, 14), C.steel, [x * 1.22, 0.13, z * 1.22]).add(ball(0.075, 14), C.amber, [x * 2.0, 0.13, z * 2.0]), 0.4);
  // Two fat pipes bring him what he burns.
  for (const s of [-1, 1]) p.add(tube([[s * 1.95, 0.2, -0.55], [s * 1.5, 0.2, -0.5], [s * 1.2, 0.24, -0.3], [s * 0.94, 0.24, -0.1]], 0.085, 0.085, { sides: 14 }), s < 0 ? C.teal : C.orange).add(ring(0.125, 0.07, 0.09, 0.02, 18), C.brass, [s * 1.5, 0.2, -0.5], [0, 0, 90]).add(can(0.11, 0.05, 0.015, 8), C.brass, [s * 1.72, 0.36, -0.53]).add(can(0.03, 0.12, 0.01, 10), C.steel, [s * 1.72, 0.3, -0.53]);
  return p;
}
function tower() { // Four posts, crosses between them, two floors and a lamp on top.
  const p = new Part(), X = 0.3, H = 3.55, at = [-1.28, 0, -0.72];
  const t = new Part();
  for (const x of [-X, X]) for (const z of [-X, X]) t.add(box(0.085, H, 0.085, 0.02), C.navy, [x, 0.1 + H / 2, z]).add(box(0.2, 0.08, 0.2, 0.025), C.iron, [x, 0.13, z]);
  for (let i = 0; i < 4; i++) { const y = 0.25 + i * 0.82, h = 0.82; for (const s of [-1, 1]) { t.add(tube([[-X, y, s * X], [X, y + h, s * X]], 0.024, 0.024, { sides: 6, smooth: 0, caps: false }), C.iron).add(tube([[X, y, s * X], [-X, y + h, s * X]], 0.024, 0.024, { sides: 6, smooth: 0, caps: false }), C.iron).add(tube([[s * X, y, -X], [s * X, y + h, X]], 0.024, 0.024, { sides: 6, smooth: 0, caps: false }), C.iron); } t.add(box(0.7, 0.06, 0.7, 0.02), i % 2 ? C.orange : C.navy, [0, y + h, 0]); }
  for (let i = 0; i < 12; i++) t.add(can(0.02, 0.26, 0, 8), C.steel, [0, 0.32 + i * 0.27, X + 0.06], [0, 0, 90], 1, true); // The ladder.
  for (const s of [-1, 1]) t.add(box(0.035, 3.3, 0.035, 0.01), C.steel, [s * 0.14, 1.78, X + 0.06]);
  for (const [x, z, a] of [[0, -0.33, 0], [-0.33, 0, 90]]) t.add(tube([[-0.33, 3.65, 0], [-0.33, 3.95, 0], [0.33, 3.95, 0], [0.33, 3.65, 0]], 0.022, 0.022, { sides: 8, smooth: 0 }), C.yellow, [x, 0, z], [0, a, 0]);
  t.add(can(0.05, 0.34, 0.02, 12), C.steel, [0, 3.85, 0]).add(ball(0.13, 18), C.stop, [0, 4.08, 0]).add(can(0.1, 0.05, 0.015, 16), C.iron, [0, 4.0, 0]);
  return p.join(t, at);
}
function arm() { // The bridge he climbs aboard by. It swings away on the tower's corner post.
  const p = new Part(), long = 0.74, a = 34;
  const t = new Part().add(box(long, 0.06, 0.34, 0.02), C.orange, [long / 2, 0, 0]).add(ring(0.075, 0.03, 0.22, 0.015, 16), C.iron, [0, 0.05, 0]);
  for (const s of [-1, 1]) t.add(tube([[0.06, 0.03, s * 0.15], [0.06, 0.26, s * 0.15], [long - 0.05, 0.26, s * 0.15], [long - 0.05, 0.03, s * 0.15]], 0.018, 0.018, { sides: 8, smooth: 0 }), C.yellow).add(can(0.015, 0.22, 0, 6), C.yellow, [long / 2, 0.14, s * 0.15]);
  t.add(box(0.07, 0.4, 0.4, 0.03), C.rubber, [long + 0.02, 0.1, 0]);
  return p.join(t, [-0.98, 2.36, -0.42], [0, -a, 0]);
}
function hull() {
  const p = new Part();
  p.thing({ name: "Rocket" }, () => {
    p.add(skin(0.78, 1.32, 5), C.orange).add(skin(1.32, 3.02, 12), C.cream).add(skin(3.02, 4.08, 9), C.orange).add(ball(0.075, 16), C.brass, [0, 4.1, 0]).add(tube([[0, 4.12, 0], [0, 4.34, 0]], 0.022, 0.014, { sides: 8, smooth: 0 }), C.steel);
    band(1.32, 0.035, 0.022, C.brass, p); band(3.02, 0.035, 0.022, C.brass, p); band(0.8, 0.04, 0.03, C.navy, p); band(2.72, 0.05, 0.008, C.teal, p); band(1.56, 0.05, 0.008, C.teal, p);
    around(20, (x, z, a) => { onHull(p, bolt(0.018, 0.02), C.iron, 1.42, a, 0.004); onHull(p, bolt(0.018, 0.02), C.iron, 2.92, a, 0.004); });
    // The big window, and a small one above it.
    for (const [y, r] of [[2.2, 0.31], [3.24, 0.13]]) { onHull(p, ring(r, r * 0.72, r * 0.34, r * 0.1, 34), C.brass, y, 0, 0.01, 90); onHull(p, can(r * 0.74, 0.02, 0, 26), C.warm, y, 0, -0.03, 90); }
    around(8, (x, z, a, i) => p.add(bolt(0.022, 0.03), C.iron, [x * 0.268, 2.2 + z * 0.268, R(2.2) + 0.055], [0, 0, i * 20]));
    // His door, at the end of the bridge.
    onHull(p, plate([[-0.17, -0.27, 0.05], [0.17, -0.27, 0.05], [0.17, 0.2, 0.15], [-0.17, 0.2, 0.15]], 0.05, 0.018), C.teal, 2.5, -72, 0.005); onHull(p, ball(0.035, 10), C.brass, 2.46, -62, 0.05);
    // The engine: a bell, ribbed, with a dark throat.
    p.add(lathe([[0.2, 0.86], [0.24, 0.7, 0.05], [0.36, 0.44, 0.1], [0.4, 0.36, 0.02], [0.36, 0.36, 0.02], [0.2, 0.68]], 34), C.iron).add(can(0.24, 0.03, 0, 24), C.hole, [0, 0.62, 0]);
    for (const [y, r] of [[0.62, 0.275], [0.52, 0.325]]) p.add(ring(r + 0.02, r - 0.03, 0.035, 0.012, 30), C.steel, [0, y, 0]);
  });
  return p;
}
const FIN = [[0, 0.98, 0.02], [0.2, 0.62, 0.12], [0.46, 0.36, 0.14], [0.5, 0.02, 0.05], [0.66, 0.02, 0.05], [0.7, 0.55, 0.22], [0.44, 1.05, 0.3], [0, 1.5, 0.05]]; // Out from the hull, up from the ground.
const fins = () => { const p = new Part(); around(4, (x, z, a) => { const t = new Part().add(plate(FIN, 0.11, 0.035), C.orange).add(plate(FIN.map(([u, v, r]) => [0.1 + u * 0.72, 0.18 + v * 0.8, r]), 0.13, 0.01, { rim: 1 }), C.deep).add(can(0.15, 0.09, 0.03, 20), C.rubber, [0.58, 0.045, 0]).add(can(0.08, 0.1, 0.02, 16), C.steel, [0.58, 0.12, 0]); p.join(t, [x * 0.5, 0.12, z * 0.5], [0, a - 90, 0]); }, TAU / 8); return p; };
const flame = () => new Part().add(bend(ball(1, 20), ([x, y, z]) => [x * 0.3 * (1 + y * 0.35), y < 0 ? y * 1.05 : y * 0.16, z * 0.3 * (1 + y * 0.35)]), like(C.amber, { g: 1.5, c: "#ff8a1c" }), [0, 0.4, 0]).add(bend(ball(1, 16), ([x, y, z]) => [x * 0.2 * (1 + y * 0.3), y < 0 ? y * 0.7 : y * 0.1, z * 0.2 * (1 + y * 0.3)]), like(C.lamp, { g: 1.6 }), [0, 0.42, 0.13]);

export default {
  id: "rocket", name: "Rocket",
  spec: () => ({
    pulls: { away: { stiff: 1.3, calm: 0.5 }, up: { stiff: 0.75, calm: 0.62 }, sit: { stiff: 3.2, calm: 0.28 } },
    nodes: {
      pad: { part: pad().join(tower()) },
      arm: { from: [-0.98, 2.36, -0.42], part: arm(), moves: [{ by: "away", turn: ["y", 105] }] },
      feet: { from: [0, 0.12, 0], part: fins(), moves: [{ by: "up", go: [0, 0.85, 0] }] },
      hull: { from: [0, 1.6, 0], part: hull(), moves: [{ by: "up", go: [0, 0.85, 0] }, { by: "sit", go: [0, -0.16, 0] }] },
      fire: { up: "hull", from: [0, 0.4, 0], part: flame() },
    },
  }),
  live(rig, k) {
    const { nodes, t } = rig, spots = [[0.7, 0.15, 0.7], [-0.75, 0.15, 0.6], [0.8, 0.15, -0.5], [0, 0.15, 0.95]];
    let time = 0, go = -1, burn = 0, puffs = 0, seen = 0; nodes.fire.visible = false;
    const at = (s, was) => go >= s && was < s;
    return {
      touch(node) {
        if (node === "arm" || node === "pad") { rig.kick("away", 4); k.play("servo", { gain: 0.4 }); if (go >= 0) return; }
        if (go >= 0) return rig.kick("sit", 5); // Already on his way: he shakes.
        go = 0; rig.to("away", 1).to("sit", 1); k.play("hiss", { gain: 0.5 }); k.play("ding", { gain: 0.5, rate: 1.2 }); for (const p of spots) k.puff(p, 2, { size: 0.24, wide: 0.9 });
      },
      step(dt, near) {
        time += dt; const was = go;
        if (go >= 0) {
          go += dt;
          if (at(0.42, was)) { nodes.fire.visible = true; rig.to("up", 1).to("sit", 0); k.play("jet", { gain: 0.5 }); for (const p of spots) k.puff(p, 4, { size: 0.36, wide: 1.7 }); }
          if (at(1.35, was)) rig.to("up", 0);
          if (at(2.05, was)) { nodes.fire.visible = false; rig.kick("sit", 7).to("away", 0); k.play("thump", { gain: 0.5 }); for (const p of spots) k.puff(p, 3, { size: 0.26, wide: 1.4 }); }
          if (go > 2.8) go = -1;
        }
        burn += ((nodes.fire.visible ? 1 : 0) - burn) * (1 - Math.exp(-dt * 16));
        if (nodes.fire.visible) nodes.fire.scale.set(0.9 + 0.12 * Math.sin(time * 41), burn * (0.95 + 0.2 * Math.sin(time * 33) + 0.12 * Math.sin(time * 57)), 0.9 + 0.12 * Math.cos(time * 37));
        if (go < 0 && near > 0.4 && (puffs -= dt) < 0) { puffs = 1.6 + Math.random() * 1.6; k.puff(spots[seen++ % 4], 1, { size: 0.14, wide: 0.3, up: 0.5 }); }
        // A tall thing in the wind.
        const o = nodes.hull, sway = k.calm ? 0 : 0.011 * near * Math.sin(time * 1.3); o.pose.setFromAxisAngle(Z, sway); if (go < 0 && near > 0 && !k.calm) rig.awake = true;
        rig.step(dt);
      },
    };
  },
};
