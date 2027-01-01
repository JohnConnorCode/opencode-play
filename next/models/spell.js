/* Spell: the word machine. A round brass drum with a funnel and a gauge, a ginger cat in its hatch, and on its belt three letter blocks: c, a, t.
   A touch: the belt rattles, the blocks hop one after the other with a knock each, then the cat pops up. */
import { plinth } from "../home/plinth.js";
import { C, like } from "../engine/colors.js";
import { Part, ball, can, lathe, plate, rect, ring, tube } from "../engine/shape.js";
import { word } from "../engine/print.js";
import { Spring, clamp } from "../engine/move.js";
import { Vector3 } from "../engine/three.js";

const { brass, copper, cream, iron, navy, steel, white, ink, pink } = C, OUT = [90, 0, 0], X = [0, 0, 90], LR = [-1, 1], TAU = Math.PI * 2;
const Y = 1.75, Z = -0.75, FACE = -0.17, HATCH = 2.2, TOP = 0.92, BZ = 0.5, STEP = 0.3;
const ginger = like(like(C.orange, "#f08a24"), { r: 0.75 }), stripe = like(ginger, "#c4601a");

function machine() {
  const p = new Part();
  p.add(lathe([[0, -0.6], [1.06, -0.6, 0.08], [1.17, -0.45, 0.1], [1.17, 0.42, 0.1], [1.04, 0.56, 0.06], [0, 0.56]], 32), brass, [0, Y, Z], OUT);
  for (const z of [Z - 0.32, Z + 0.22]) p.add(ring(1.2, 1.12, 0.1, 0.02, 32), copper, [0, Y, z], OUT);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; p.add(ball(0.05, 6), steel, [Math.sin(a) * 0.98, Y + Math.cos(a) * 0.98, FACE - 0.01]); }
  // Its back: a round door with bolts and a vent.
  p.add(ring(0.6, 0.48, 0.09, 0.025, 28), copper, [0, Y, Z - 0.61], OUT).add(ball(0.1, 12), steel, [0, Y, Z - 0.62]);
  for (let i = -2; i <= 2; i++) p.add(plate(rect(0.7 - Math.abs(i) * 0.1, 0.07, 0.03), 0.04, 0.008, { steps: 1 }), navy, [0, Y + i * 0.15, Z - 0.61]);
  // Its feet and base.
  p.add(plate(rect(2.3, 0.2, 0.08), 1.1, 0.03, { steps: 1 }), navy, [0, 0.1, Z]);
  for (const s of LR) p.add(can(0.16, 0.6, 0.03, 12), iron, [s * 0.75, 0.45, Z]);
  // The hatch: a brass ring, dark inside, a sill, the lid swung open above.
  p.add(can(0.52, 0.04, 0, 28), C.hole, [0, HATCH, FACE - 0.01], OUT).add(ring(0.62, 0.5, 0.12, 0.035, 28), copper, [0, HATCH, FACE + 0.02], OUT);
  p.add(plate(rect(0.9, 0.11, 0.05), 0.24, 0.03, { steps: 1 }), copper, [0, HATCH - 0.53, FACE + 0.1]);
  // Funnel.
  p.add(lathe([[0, 0], [0.19, 0, 0.02], [0.17, 0.17, 0.03], [0.38, 0.46, 0.02], [0.4, 0.55, 0.03], [0.31, 0.55, 0.02], [0, 0.4]], 22), copper, [-0.55, 2.7, Z]).add(ring(0.24, 0.16, 0.08, 0.02, 18), steel, [-0.55, 2.84, Z]);
  // The gauge on its stem.
  p.add(tube([[0.72, 2.45, -0.5], [0.95, 2.62, -0.2]], 0.07, 0.07, { sides: 8, smooth: 0 }), copper).add(can(0.33, 0.14, 0.04, 26), navy, [0.95, 2.66, -0.14], OUT).add(can(0.26, 0.02, 0, 24), white, [0.95, 2.66, -0.063], OUT).add(ring(0.33, 0.26, 0.07, 0.025, 26), brass, [0.95, 2.66, -0.06], OUT);
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.55; p.add(ball(0.025, 6), i > 2 ? C.stop : ink, [0.95 + Math.sin(a) * 0.19, 2.66 + Math.cos(a) * 0.19, -0.05]); }
  // The mouth the belt comes out of, and its pipe back into the drum.
  p.add(plate([[-0.24, 0, 0.02], [0.24, 0, 0.02], [0.24, 0.55, 0.22], [-0.24, 0.55, 0.22]], 0.86, 0.04, { steps: 2 }), copper, [-1.58, TOP - 0.02, BZ - 0.02]);
  p.add(tube([[-1.55, 1.3, 0.2], [-1.45, 1.5, -0.3], [-1.05, 1.65, -0.65]], 0.2, 0.2, { sides: 14, smooth: 4 }), brass);
  // The belt, its rollers, rails and legs.
  p.add(plate(rect(3.4, 0.28, 0.14), 0.76, 0.03, { steps: 2 }), C.rubber, [0, TOP - 0.17, BZ]);
  for (const x of [-1.56, 1.56]) p.add(can(0.09, 0.86, 0.02, 14), steel, [x, TOP - 0.17, BZ], OUT).add(can(0.05, 0.9, 0.01, 8), C.red, [x, TOP - 0.17, BZ], OUT);
  p.add(plate(rect(3.1, 0.1, 0.05), 0.07, 0.02, { steps: 1 }), brass, [0, TOP - 0.17, BZ + 0.41]);
  for (const x of [-1.3, 1.3]) for (const z of [BZ - 0.28, BZ + 0.28]) p.add(can(0.07, TOP - 0.3, 0.02, 10), navy, [x, (TOP - 0.3) / 2, z]);
  return p;
}
function slats() {
  const p = new Part();
  for (let i = -5; i <= 4; i++) p.add(plate(rect(0.09, 0.045, 0.02), 0.72, 0.008, { steps: 1, back: false }), iron, [i * STEP + STEP / 2, TOP - 0.028, BZ]);
  return p;
}
const BLOCKS = [["c", -0.89, C.red, 0], ["a", 0, C.blue, 0.02], ["t", 0.89, C.green, -0.07]];
function block([ch, x, paint, down]) {
  const y = TOP + 0.4;
  return new Part().add(plate(rect(0.8, 0.8, 0.16), 0.66, 0.09, { steps: 3, rim: 2 }), paint, [x, y, BZ])
    .add(plate(rect(0.66, 0.66, 0.12), 0.03, 0.012, { steps: 1, back: false }), like(paint, { r: 0.55 }), [x, y, BZ + 0.335])
    .join(word(ch, { high: 1.1, paint: white, thick: 0.09, round: 0.008 }), [x, y + down, BZ + 0.335]);
}
function cat() {
  const p = new Part(), y = HATCH, z = FACE + 0.08;
  p.add(ball(0.4, 24), ginger, [0, y, z], [0, 0, 0], [1.08, 0.92, 0.8]);
  for (const s of LR) {
    p.add(lathe([[0, 0], [0.16, 0, 0.02], [0.02, 0.3, 0.02], [0, 0.3]], 12), ginger, [s * 0.27, y + 0.23, z], [0, 0, -s * 24]).add(lathe([[0, 0], [0.085, 0], [0.01, 0.17], [0, 0.17]], 10), pink, [s * 0.275, y + 0.27, z + 0.095], [0, 0, -s * 24]);
    p.add(ball(0.115, 14), white, [s * 0.165, y + 0.06, z + 0.27], [0, 0, 0], [1, 1.1, 0.6]).add(ball(0.072, 12), C.go, [s * 0.155, y + 0.055, z + 0.325], [0, 0, 0], [1, 1.1, 0.5]).add(ball(0.043, 10), ink, [s * 0.15, y + 0.055, z + 0.355], [0, 0, 0], [0.8, 1.2, 0.5]).add(ball(0.018, 6), C.lamp, [s * 0.135, y + 0.09, z + 0.378]);
    p.add(ball(0.11, 12), cream, [s * 0.085, y - 0.13, z + 0.3], [0, 0, 0], [1.1, 0.85, 0.75]);
    for (const d of [-0.035, 0.05]) p.add(tube([[s * 0.15, y - 0.12 + d * 0.3, z + 0.37], [s * 0.52, y - 0.1 + d * 1.8, z + 0.28]], 0.011, 0.008, { sides: 5, smooth: 0 }), white);
    p.add(ball(0.12, 12), cream, [s * 0.27, y - 0.43, z + 0.2], [0, 0, 0], [1, 0.75, 1.1]);
  }
  p.add(ball(0.048, 8), pink, [0, y - 0.07, z + 0.39], [0, 0, 0], [1.3, 0.9, 0.8]);
  for (const x of [-0.1, 0, 0.1]) p.add(tube([[x, y + 0.34, z + 0.14], [x * 0.8, y + 0.23, z + 0.3]], 0.03, 0.015, { sides: 6, smooth: 0 }), stripe);
  return p;
}
const needle = () => new Part().add(tube([[0.95, 2.66, -0.035], [0.95, 2.87, -0.035]], 0.024, 0.01, { sides: 6, smooth: 0 }), C.red).add(can(0.045, 0.04, 0.01, 10), brass, [0.95, 2.66, -0.035], OUT);

export default {
  id: "spell", name: "Spell",
  spec: () => ({
    pulls: {},
    nodes: {
      machine: { part: machine().join(plinth(C.plaster, C.red)) },
      belt: { part: slats() },
      c: { from: [BLOCKS[0][1], TOP, BZ], part: block(BLOCKS[0]) },
      a: { from: [BLOCKS[1][1], TOP, BZ], part: block(BLOCKS[1]) },
      t: { from: [BLOCKS[2][1], TOP, BZ], part: block(BLOCKS[2]) },
      cat: { from: [0, HATCH - 0.3, FACE], part: cat() },
      needle: { from: [0.95, 2.66, -0.035], part: needle() },
    },
  }),
  live(rig, k) {
    const { nodes } = rig, ids = ["c", "a", "t"], jump = ids.map(() => new Spring(0, 2.6, 0.35)), up = new Spring(0, 2.2, 0.42), dial = new Spring(0, 1.8, 0.25);
    for (const n of ["belt", "c", "a", "t", "cat"]) nodes[n].shift = new Vector3();
    let time = 0, go = -1, was = 0, run = 0, rattle = 0, puff = 1;
    const hop = (i, v = 1) => { jump[i].kick(6 * v); };
    const SHOW = [[0.35, 0], [0.7, 1], [1.05, 2]].map(([at, i]) => [at, () => { hop(i); k.play("knock", { gain: 0.55, rate: 0.9 + i * 0.14 }); }]);
    SHOW.push([1.5, () => { up.to = 1; k.play("cat", { gain: 0.55 }); k.puff([-0.55, 3.3, Z], 6, { size: 0.16, color: "#ffffff", wide: 0.4, up: 0.9 }); }], [2.4, () => (up.to = 0)]);
    return {
      touch(node) {
        const i = ids.indexOf(node);
        if (i >= 0) hop(i, 0.55);
        if (node === "cat") { up.kick(5); k.play("cat", { gain: 0.45, rate: 1.15 }); }
        rattle = 1; dial.kick(14);
        k.play("rattle", { gain: 0.4 });
        if (go < 0 || go > 2.4) { go = 0; was = 0; }
      },
      step(dt, near) {
        time += dt;
        if (go >= 0) {
          go += dt;
          while (was < SHOW.length && go >= SHOW[was][0]) SHOW[was++][1]();
          if (go > 2.9) go = -1;
        }
        rattle = Math.max(0, rattle - dt * 0.8);
        run = (run + dt * (0.05 + 0.1 * near + 0.9 * rattle)) % STEP;
        const shake = k.calm ? 0 : rattle;
        nodes.belt.shift.set(run - STEP / 2, shake * 0.025 * Math.abs(Math.sin(time * 37)), 0);
        ids.forEach((id, i) => {
          const y = jump[i].step(dt);
          nodes[id].shift.y = Math.abs(y) + shake * 0.015 * Math.abs(Math.sin(time * 31 + i * 2));
          nodes[id].scale.set(1, clamp(1 + (y < 0 ? y * 0.6 : y * 0.12), 0.85, 1.1), 1);
        });
        const u = up.step(dt), peek = (0.012 + 0.025 * near) * Math.sin(time * 2.1);
        nodes.cat.shift.set(0, u * 0.36 + peek, u * 0.12);
        nodes.cat.pose.setFromAxisAngle({ x: 0, y: 0, z: 1 }, 0.11 * near * Math.sin(time * 0.9) + u * 0.12 * Math.sin(time * 9));
        nodes.needle.pose.setFromAxisAngle({ x: 0, y: 0, z: 1 }, 0.5 - clamp(dial.step(dt), -1, 1.4) - 0.14 * (0.3 + near) * Math.sin(time * 3.3));
        if (near > 0.5 && !k.calm && (puff -= dt) < 0) { puff = 1.8; k.puff([-0.55, 3.3, Z], 2, { size: 0.12, color: "#ffffff", wide: 0.3, up: 0.7 }); }
        rig.awake = true; rig.step(dt);
      },
    };
  },
};
