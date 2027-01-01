/* Letters: one giant glossy "a" with a road along it, the way it is written; a ladybird that runs it, a giant pencil, a paint pot.
   A touch: the ladybird runs the whole letter and the road lights up behind it. */
import { plinth } from "../home/plinth.js";
import { C, like } from "../engine/colors.js";
import { Part, ball, can, lathe, plate, rect, ring, tube } from "../engine/shape.js";
import { letter } from "../engine/print.js";
import { Spring, clamp, ease } from "../engine/move.js";
import { CatmullRomCurve3, Vector3 } from "../engine/three.js";

const OUT = [90, 0, 0], LR = [-1, 1], TAU = Math.PI * 2, ZAXIS = { x: 0, y: 0, z: 1 };
const S = 0.0046, LOW = 0.45, FACE = 0.25, road = like(C.road, { r: 0.6 });
// The way the small a is written, in the font's own units: round the bowl from the top right, up, and straight down.
const WAY = [[420, 438], [325, 458], [215, 428], [142, 355], [116, 250], [132, 142], [178, 70], [248, 46], [325, 72], [405, 160], [452, 270], [463, 380], [470, 462], [480, 380], [475, 265], [478, 160], [488, 80], [510, 34]];
const at = (z) => WAY.map(([u, v]) => [(u - 306.5) * S, LOW + (v + 12) * S, z]);
const path = () => new CatmullRomCurve3(at(0).map((p) => new Vector3(...p)), false, "centripetal");
const START = at(FACE + 0.1)[0], heading = (t) => Math.atan2(t.y, t.x) - Math.PI / 2;

function ground() {
  const p = new Part();
  p.add(plate(rect(2.7, LOW, 0.14), 0.9, 0.06, { steps: 2 }), C.plank, [0, LOW / 2, 0]).add(plate(rect(2.4, 0.09, 0.04), 0.03, 0.01, { steps: 1, back: false }), C.teal, [0, LOW * 0.55, 0.46]);
  // The paint pot: blue paint to the brim, a run down its side, a splash before it.
  const x = -1.48, z = 0.56;
  p.add(lathe([[0, 0], [0.36, 0, 0.05], [0.4, 0.66, 0.02], [0, 0.66]], 26), C.cream, [x, 0, z]).add(ring(0.43, 0.35, 0.09, 0.025, 26), C.steel, [x, 0.69, z]).add(can(0.36, 0.04, 0.01, 24), C.blue, [x, 0.68, z]).add(ring(0.405, 0.37, 0.22, 0.015, 26), C.blue, [x, 0.34, z]);
  for (const [a, h] of [[-0.5, 0.24], [0.15, 0.15], [0.65, 0.3]]) p.add(tube([[x + Math.sin(a) * 0.42, 0.7, z + Math.cos(a) * 0.42], [x + Math.sin(a) * 0.41, 0.7 - h, z + Math.cos(a) * 0.41]], 0.035, 0.055, { sides: 8, smooth: 0 }), C.blue);
  p.add(can(0.2, 0.03, 0.012, 18), C.blue, [-1.0, 0.015, 1.1]);
  return p;
}
function big() {
  const p = new Part().join(letter("a", { high: S * 1000, paint: C.red, thick: FACE * 2, round: 0.07 }), [0, LOW + 262 * S, 0]);
  // In two pieces, so that the turn at the top does not fold over itself.
  for (const part of [at(FACE - 0.055).slice(0, 13), at(FACE - 0.055).slice(12)]) p.add(tube(part, 0.115, 0.115, { sides: 12, smooth: 6 }), road);
  const c = path();
  const laid = [];
  for (let i = 1; i < 22; i++) { const v = c.getPoint(i / 22); if (laid.every((o) => o.distanceTo(v) > 0.17)) laid.push(v), p.add(ball(0.028, 6), C.cream, [v.x, v.y, FACE + 0.062], [0, 0, 0], [1, 1, 0.5]); }
  return p;
}
// Lies buried inside the letter until it is lit (so it is not in the far shape).
const glow = () => new Part().add(tube(at(0.04), 0.068, 0.068, { sides: 8, smooth: 8, caps: false }), C.warm);
function bug() { // A ladybird seen from its back, its head the way it goes (at the start: to the left).
  const b = new Part(), ink = C.ink;
  b.add(ball(0.19, 20), like(like(C.red, "#ff4a1c"), { r: 0.18 }), [0, -0.03, 0.02], [0, 0, 0], [1, 1.12, 0.72]).add(ball(0.115, 14), ink, [0, 0.18, 0.02], [0, 0, 0], [1.1, 0.85, 0.85]);
  b.add(tube([[0, -0.23, 0.06], [0, -0.03, 0.165], [0, 0.15, 0.1]], 0.012, 0.012, { sides: 6, smooth: 4 }), ink);
  for (const s of LR) {
    for (const [x, y, z] of [[0.09, 0.06, 0.135], [0.11, -0.11, 0.125]]) b.add(ball(0.04, 8), ink, [s * x, y, z], [0, 0, 0], [1, 1, 0.5]);
    b.add(ball(0.04, 8), C.white, [s * 0.052, 0.22, 0.1]).add(ball(0.02, 6), ink, [s * 0.052, 0.23, 0.135]).add(tube([[s * 0.05, 0.24, 0.04], [s * 0.11, 0.35, 0.06]], 0.012, 0.012, { sides: 5, smooth: 0 }), ink).add(ball(0.028, 6), C.amber, [s * 0.11, 0.35, 0.06]);
  }
  const t = path().getTangent(0);
  return new Part().join(b, START, [0, 0, (heading(t) * 180) / Math.PI]);
}
const PX = 1.72, PZ = 0.15, LEAN = 11;
function pencil() {
  const p = new Part(), q = new Part(), hex = (line) => lathe(line, 6, 1, 1);
  q.add(can(0.215, 0.2, 0.08, 18), C.pink, [0, 0.14, 0]).add(can(0.23, 0.22, 0.02, 18), C.steel, [0, 0.34, 0]);
  for (const y of [0.29, 0.39]) q.add(ring(0.245, 0.2, 0.035, 0.012, 18), C.brass, [0, y, 0]);
  q.add(hex([[0, 0.44], [0.235, 0.44, 0.02], [0.235, 1.96, 0.01], [0, 1.96]]), C.yellow).add(lathe([[0, 1.95], [0.225, 1.95], [0.075, 2.3], [0, 2.3]], 18, 1, 1), C.paleposts).add(lathe([[0, 2.29], [0.08, 2.29], [0.012, 2.47, 0.02], [0, 2.48]], 12, 1, 1), C.blue);
  p.join(q, [PX, 0, PZ], [0, 0, LEAN]);
  return p;
}
function brush() {
  const q = new Part();
  q.add(tube([[0, 0, 0], [0, 0.55, 0]], 0.05, 0.075, { sides: 10, smooth: 0 }), C.teal).add(can(0.085, 0.14, 0.02, 12), C.steel, [0, -0.01, 0]).add(lathe([[0, -0.3], [0.09, -0.19, 0.06], [0.07, -0.06], [0, -0.06]], 12), C.blue);
  return new Part().join(q, [-1.48, 0.92, 0.54], [0, 0, 28]);
}

export default {
  id: "letters", name: "Letters",
  spec: () => ({
    pulls: {},
    nodes: {
      ground: { part: ground().join(plinth(C.cream, C.teal)) },
      a: { from: [0, LOW, 0], part: big() },
      glow: { up: "a", from: [0, LOW, 0], part: glow() },
      bug: { up: "a", from: START, part: bug() },
      pencil: { from: [PX, 0.05, PZ], part: pencil() },
      brush: { from: [-1.48, 0.7, 0.54], part: brush() },
    },
  }),
  live(rig, k) {
    const { a, glow, bug, pencil, brush } = rig.nodes, c = path(), from = c.getPoint(0), a0 = heading(c.getTangent(0)), lit = glow.body?.geometry, all = lit ? lit.index.count : 0;
    const squash = new Spring(0, 2.4, 0.3), sway = new Spring(0, 1.8, 0.2), stir = new Spring(0, 1.6, 0.25);
    bug.shift = new Vector3(); glow.shift = new Vector3();
    const light = (u) => { if (!lit) return; glow.shift.z = u > 0 ? 0.29 : 0; lit.setDrawRange(0, u > 0 ? Math.floor((u * all) / 48) * 48 : Infinity); };
    let time = 0, go = -1, u = 0, tick = 0, done = false;
    return {
      touch(node) {
        if (node === "pencil") { sway.kick(2.5); k.play("wood-tap", { gain: 0.5 }); }
        if (node === "brush" || node === "ground") { stir.kick(5); k.play("plop", { gain: 0.45 }); k.puff([-1.48, 0.8, 0.56], 5, { size: 0.08, color: "#4aa0f0", wide: 0.5, up: 0.8 }); }
        squash.kick(1.1); sway.kick(0.8);
        if (go < 0 || go > 2.3) { go = 0; u = 0; done = false; k.play("scurry", { gain: 0.45 }); }
        else squash.kick(0.6), k.play("boing", { gain: 0.3 });
      },
      step(dt, near) {
        time += dt;
        if (go >= 0) {
          go += dt;
          u = ease.inOut(clamp((go - 0.05) / 2.1));
          if (u > 0 && !done && (tick -= dt) < 0) { tick = 0.22; k.play("tick", { gain: 0.3, rate: 0.9 + u * 0.5 }); }
          if (u >= 1 && !done) { done = true; squash.kick(1.6); k.play("ding", { gain: 0.5 }); const e = c.getPoint(1); k.spark([e.x, e.y, FACE + 0.2], 10, { color: "#ffe27a", size: 0.06, fast: 0.9 }); }
          if (go > 2.85) { go = -1; u = 0; }
        }
        light(go < 0 ? 0 : u);
        // At rest it shuffles about where the letter begins.
        const idle = go < 0 ? (0.012 + 0.025 * near) * (1 - Math.cos(time * 1.7)) : 0, t = go < 0 ? idle : u, p = c.getPoint(t);
        bug.shift.set(p.x - from.x, p.y - from.y, 0);
        bug.pose.setFromAxisAngle(ZAXIS, heading(c.getTangent(t)) - a0 + (k.calm ? 0 : (0.08 + 0.08 * near) * Math.sin(time * (go < 0 ? 5 : 26))));
        const s = squash.step(dt);
        a.scale.set(1 + s * 0.05, 1 - s * 0.08, 1);
        pencil.pose.setFromAxisAngle(ZAXIS, 0.1 * sway.step(dt) + (k.calm ? 0 : 0.012 * (0.5 + near) * Math.sin(time * 1.4)));
        const r = stir.step(dt);
        brush.pose.setFromAxisAngle({ x: 0, y: 1, z: 0 }, r * 2 + (0.25 + 0.35 * near) * Math.sin(time * 1.6));
        rig.awake = true; rig.step(dt);
      },
    };
  },
};
