/* The blocks: a little yellow crane holding a big studded block over a tower, a tall strip of ten beside it, and loose ones on a crate.
   Touched, the crane runs out, lets the block fall on the tower, the tower wobbles and settles, and the crane takes the block back. */
import { plinth } from "../home/plinth.js";
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, plate, rect, tube } from "../engine/shape.js";
import { clamp, ease } from "../engine/move.js";
import { Vector3 } from "../engine/three.js";

const FRONT = [90, 0, 0], SIDE = [0, 0, 90], gloss = (p) => like(p, { r: 0.18 });
const TX = -0.12, FOOT = 0.06, H = 0.46, TOP = FOOT + 3 * H; // The tower: where it stands, one block, its top.
const HX = -0.86, RAIL = 2.98, HELD = 0.2, DOWN = RAIL - 0.16 - (TOP + H); // Where the trolley waits, and how long the rope is up and down.
const HANG = RAIL - 1 - 0.16; // The held block's top as written: with the rope 1 long.
const stud = (r) => lathe([[r, 0], [r, 0.085, 0.025], [0, 0.085]], 12);

function brick(paint, x, y, z, yaw = 0) {
  const b = new Part().add(box(0.8, H - 0.015, 0.68, 0.09, 2), paint, [0, 0, 0]);
  for (const a of [-0.19, 0.19]) for (const c of [-0.17, 0.17]) b.add(stud(0.12), paint, [a, H / 2 - 0.02, c]);
  return new Part().join(b, [x, y, z], [0, yaw, 0]);
}
function ground() {
  const p = new Part(), x = -1.55;
  // The crane: tracks, a cab with a face, a mast and its arm.
  for (const z of [-0.33, 0.33]) {
    p.add(plate(rect(0.82, 0.34, 0.17), 0.2, 0.05), C.rubber, [x, 0.19, z]);
    for (const a of [-0.24, 0, 0.24]) p.add(can(0.09, 0.04, 0.012, 12), C.steel, [x + a, 0.19, z + Math.sign(z) * 0.1], FRONT);
  }
  p.add(box(0.7, 0.2, 0.62, 0.07, 1), C.iron, [x, 0.42, 0]).add(box(0.66, 0.72, 0.72, 0.16, 2), gloss(C.yellow), [x, 0.88, 0.02])
    .add(plate(rect(0.48, 0.34, 0.11), 0.05, 0.018), C.glass, [x, 0.98, 0.385]);
  for (const s of [-1, 1]) p.add(ball(0.075, 12), C.white, [x + s * 0.11, 1.0, 0.41]).add(ball(0.038, 8), C.ink, [x + s * 0.1, 0.99, 0.478]).add(ball(0.05, 10), C.lamp, [x + s * 0.22, 0.66, 0.37]);
  for (const s of [-1, 1]) p.add(tube([[x + s * 0.14, 1.2, -0.12], [x + s * 0.14, 3.12, -0.12]], 0.055, 0.055, { sides: 8, smooth: 0 }), gloss(C.yellow));
  for (let i = 0; i < 6; i++) p.add(tube([[x - 0.14 * (i % 2 ? -1 : 1), 1.3 + i * 0.28, -0.12], [x + 0.14 * (i % 2 ? -1 : 1), 1.58 + i * 0.28, -0.12]], 0.028, 0.028, { sides: 6, smooth: 0, caps: false }), C.yellow);
  p.add(box(2.3, 0.13, 0.18, 0.04, 1), gloss(C.yellow), [-0.75, 3.1, -0.06]).add(box(0.3, 0.3, 0.3, 0.07, 2), C.red, [-1.77, 2.98, -0.06]).add(ball(0.075, 12), C.amber, [x, 3.22, -0.06]);
  // The tower's plate.
  p.add(box(1.05, 0.08, 0.92, 0.035, 1), C.slate, [TX, 0.04, 0]);
  // A crate for the loose ones.
  p.add(box(0.64, 0.66, 0.52, 0.06, 2), C.plank, [1.54, 0.33, 0.3]);
  for (const y of [0.14, 0.52]) p.add(box(0.67, 0.09, 0.55, 0.025, 1), C.wood, [1.54, y, 0.3]);
  [[1.39, 0.83, 0.34, 14, C.blue], [1.71, 0.83, 0.28, -12, C.green], [1.54, 1.165, 0.3, 30, C.red]].forEach(([a, y, z, yaw, m]) => p.join(new Part().add(box(0.3, 0.3, 0.3, 0.06, 2), gloss(m)).add(stud(0.085), gloss(m), [0, 0.135, 0]), [a, y, z], [0, yaw, 0]));
  return p;
}
function tower() {
  const p = new Part();
  [[C.red, 7], [C.green, -8], [C.blue, 5]].forEach(([m, yaw], i) => p.join(brick(gloss(m), TX, FOOT + H * (i + 0.5), 0, yaw)));
  return p;
}
const TEN = [0.88, 0.02, -0.08];
function ten() {
  const p = new Part(), [x, y, z] = TEN;
  for (let i = 0; i < 10; i++) p.add(box(0.36, 0.255, 0.36, 0.06, 2), gloss(C.orange), [x, y + 0.135 + i * 0.265, z]);
  return p.add(stud(0.11), gloss(C.orange), [x, y + 2.65, z]);
}
const trolley = () => new Part().add(box(0.32, 0.14, 0.3, 0.045, 1), C.navy, [HX, RAIL + 0.02, -0.02]).add(can(0.07, 0.34, 0.015, 10), C.steel, [HX, RAIL, -0.02], SIDE);
const rope = () => new Part().add(tube([[HX, RAIL, 0], [HX, RAIL - 1, 0]], 0.025, 0.025, { sides: 6, smooth: 0, caps: false }), C.iron);
const hook = () => new Part().add(box(0.22, 0.13, 0.2, 0.05, 1), C.red, [HX, HANG + 0.1, 0]).add(tube([[HX, HANG + 0.05, 0], [HX + 0.07, HANG - 0.02, 0], [HX, HANG - 0.06, 0]], 0.028, 0.028, { sides: 6, smooth: 3 }), C.steel);

export default {
  id: "blocks", name: "Blocks",
  spec: () => ({
    pulls: { sway: { stiff: 2.6, calm: 0.13 }, hop: { stiff: 2.4, calm: 0.2 } },
    nodes: {
      ground: { part: ground().join(plinth(C.sand, C.orange)) },
      tower: { from: [TX, FOOT, 0], part: tower() },
      ten: { from: TEN, part: ten() },
      trolley: { from: [HX, RAIL, 0], part: trolley() },
      rope: { up: "trolley", from: [HX, RAIL, 0], part: rope() },
      hook: { up: "trolley", from: [HX, RAIL - 1, 0], part: hook() },
      block: { up: "hook", from: [HX, HANG - H / 2, 0], part: brick(gloss(C.violet), HX, HANG - H / 2, 0) },
    },
  }),
  live(rig, k) {
    const { nodes } = rig, Z = new Vector3(0, 0, 1), over = TX - HX, fall = DOWN - HELD;
    let t = 0, go = -1, hit = 0;
    const between = (a, b) => clamp((go - a) / (b - a));
    const set = (near) => {
      let out = 0, long = HELD, drop = 0;
      if (go >= 0) {
        out = ease.inOut(between(0, 0.45)) - ease.inOut(between(2.4, 2.95));
        drop = go < 2.0 ? -fall * between(0.48, 0.74) ** 2 : 0;
        // The rope goes down to the block, takes it, and brings it up.
        long = HELD + fall * (ease.inOut(between(1.55, 2.0)) - ease.inOut(between(2.05, 2.45)));
      }
      const idle = k.calm ? 0 : Math.sin(t * 1.7), lean = rig.t.sway.x, swing = idle * (0.025 + 0.04 * near) * (go < 0 ? 1 : 0);
      long += go < 0 ? Math.sin(t * 1.1) * 0.035 * (0.4 + near) : 0;
      (nodes.trolley.shift ||= new Vector3()).set(over * out, 0, 0);
      nodes.rope.scale.y = long;
      (nodes.hook.shift ||= new Vector3()).set(0, 1 - long, 0);
      nodes.hook.pose.setFromAxisAngle(Z, swing);
      // What lies on the tower leans with it.
      const lies = go > 0.74 && go < 2.05, a = lies ? lean : 0;
      (nodes.block.shift ||= new Vector3()).set(-Math.sin(a) * (TOP + H / 2 - FOOT), drop, 0);
      nodes.block.pose.setFromAxisAngle(Z, a);
      nodes.tower.pose.setFromAxisAngle(Z, lean + (go < 0 && !k.calm ? Math.sin(t * 2.3) * 0.006 * near : 0));
      const h = rig.t.hop.x; nodes.ten.scale.set(1 - h * 0.25, 1 + h * 0.5 + (k.calm ? 0 : Math.sin(t * 2) * 0.008 * (0.3 + near)), 1 - h * 0.25);
      rig.awake = true;
    };
    set(0); rig.shape();
    return {
      touch(node) {
        if (node === "tower") rig.kick("sway", 0.7);
        if (node === "ten") { rig.kick("hop", 1.3); k.play("boing", { gain: 0.35, rate: 1.2 }); }
        if (go < 0) { go = 0; hit = 0; k.play("whirr", { gain: 0.4 }); } else { rig.kick("sway", 0.35); k.play("wood-tap", { gain: 0.5 }); }
        set(1); rig.shape();
      },
      step(dt, near) {
        t += dt;
        if (go >= 0) {
          go += dt;
          if (!hit && go >= 0.74) { hit = 1; rig.kick("sway", k.calm ? 0.4 : 1.1); k.play("clack", { gain: 0.7 }); k.play("thud", { gain: 0.45 }); k.puff([TX, TOP + 0.05, 0.4], 6, { size: 0.08, color: "#ffffff", wide: 1.2, up: 0.3 }); }
          if (hit === 1 && go >= 2.0) { hit = 2; k.play("clunk", { gain: 0.35 }); }
          if (go > 2.95) go = -1;
        }
        set(near); rig.step(dt);
      },
    };
  },
};
