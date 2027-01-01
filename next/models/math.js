/* The number machine: a round teal drum with a great cog wheel that turns, three fat glossy numerals riding before it, and a crank.
   Touched, the crank whirls, 1, 2, 3 hop one after the other on three rising tones, and a 4 pops out of the middle. */
import { plinth } from "../home/plinth.js";
import { C, like } from "../engine/colors.js";
import { Part, ball, can, cog, lathe, plate, ring, star, tube } from "../engine/shape.js";
import { ink, letter } from "../engine/print.js";
import { clamp, ease } from "../engine/move.js";
import { Vector3 } from "../engine/three.js";

const TAU = Math.PI * 2, FRONT = [90, 0, 0], HUB = 1.45, TINY = 0.04;
const gloss = (p) => like(p, { r: 0.16 });
const SEATS = [["1", gloss(C.red), -1.1, 1.4], ["2", gloss(C.yellow), 0, 2.42], ["3", gloss(C.green), 1.1, 1.4]];
const FOUR = [0, HUB - 0.04, 0.6], CRANK = [1.6, 0.9, 0.44];

// A numeral with its ink in the very middle of the place given.
function figure(ch, paint, high) {
  const [l, r, low, top] = ink(ch);
  return new Part().join(letter(ch, { high, paint, thick: 0.3, round: 0.05 }), [(-(l + r) / 2) * high, (-(low + top) / 2) * high, 0]);
}
function numeral([ch, paint, x, y]) {
  return new Part().join(figure(ch, paint, 1.6), [x, y, 0.17])
    .add(lathe([[0, -0.07], [0.2, -0.06, 0.03], [0.33, 0.03, 0.02], [0.27, 0.06], [0, 0.04]], 18), C.brass, [x, y - 0.63, 0.17]);
}
function machine() {
  const p = new Part();
  p.add(lathe([[0, 0], [1.42, 0, 0.05], [1.45, 0.3, 0.1], [1.18, 0.5, 0.08], [0.6, 0.6, 0.1], [0, 0.62]], 30), C.teal)
    .add(ring(1.47, 1.36, 0.09, 0.035, 36), C.brass, [0, 0.27, 0]);
  for (let i = 0; i < 9; i++) { const a = ((i - 4) / 9) * 2.6; p.add(ball(0.055, 8), i % 2 ? C.lamp : C.amber, [Math.sin(a) * 1.44, 0.14, Math.cos(a) * 1.44]); }
  [-1, 1].forEach((s) => p.add(tube([[s * 0.72, 0.45, -0.52], [s * 0.08, HUB, -0.52]], 0.13, 0.1, { sides: 10, smooth: 0 }), C.navy).add(ball(0.17, 10), C.brass, [s * 0.72, 0.5, -0.52]));
  p.add(can(0.12, 0.3, 0.03, 14), C.iron, [0, HUB, -0.42], FRONT);
  // Arms out to the three seats.
  SEATS.forEach(([, , x, y]) => p.add(tube([[0, HUB, -0.06], [x, y - 0.69, -0.02]], 0.055, 0.05, { sides: 8, smooth: 0 }), C.steel));
  p.add(tube([[1.2, 0.45, 0.1], [1.5, 0.66, 0.34], [1.6, 0.9, 0.28]], 0.11, 0.09, { sides: 10 }), C.navy);
  // A lamp on a post, at the other side.
  p.add(tube([[-1.3, 0.35, 0.1], [-1.72, 0.7, 0.1], [-1.74, 1.02, 0.1]], 0.07, 0.06, { sides: 8 }), C.navy).add(can(0.16, 0.07, 0.02, 16), C.brass, [-1.74, 1.05, 0.1]).add(ball(0.15, 14), C.warm, [-1.74, 1.18, 0.1]);
  return p;
}
function wheel() {
  const p = new Part(), z = -0.3;
  p.add(cog(1.32, 16, 0.18, 0.98, 0.025), C.navy, [0, HUB, z]).add(ring(1.09, 0.95, 0.24, 0.05, 36), C.brass, [0, HUB, z], FRONT);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; p.add(tube([[0, HUB, z], [Math.cos(a) * 0.99, HUB + Math.sin(a) * 0.99, z]], 0.075, 0.065, { sides: 8, smooth: 0, caps: false }), C.cream); }
  p.add(can(0.3, 0.24, 0.07, 24), C.orange, [0, HUB, z], FRONT).add(plate(star(0.17, 0.09, 0.015), 0.05, 0.012, { steps: 1, back: false }), C.cream, [0, HUB, z + 0.13]);
  return p;
}
function crank() {
  const [x, y, z] = CRANK, p = new Part();
  p.add(cog(0.31, 9, 0.15, 0, 0.02), C.brass, [x, y, z - 0.08]).add(can(0.09, 0.12, 0.03, 14), C.iron, [x, y, z + 0.03], FRONT)
    .add(tube([[x, y, z + 0.08], [x, y + 0.24, z + 0.08]], 0.055, 0.055, { sides: 8, smooth: 0 }), C.steel).add(ball(0.1, 14), gloss(C.red), [x, y + 0.24, z + 0.14]);
  return p;
}

export default {
  id: "math", name: "Math",
  spec: () => ({
    pulls: {},
    nodes: {
      machine: { part: machine().join(plinth(C.cream, C.blue)) },
      wheel: { from: [0, HUB, -0.3], axis: "z", part: wheel() },
      crank: { from: CRANK, axis: "z", part: crank() },
      one: { from: [SEATS[0][2], SEATS[0][3] - 0.63, 0.17], part: numeral(SEATS[0]) },
      two: { from: [SEATS[1][2], SEATS[1][3] - 0.63, 0.17], part: numeral(SEATS[1]) },
      three: { from: [SEATS[2][2], SEATS[2][3] - 0.63, 0.17], part: numeral(SEATS[2]) },
      // Written very small, so that it is nowhere to be seen until it grows.
      four: { from: FOUR, part: new Part().join(figure("4", gloss(C.sky), 1.0), FOUR, [0, 0, 0], TINY) },
    },
  }),
  live(rig, k) {
    const { nodes } = rig, names = ["one", "two", "three"], hop = [9, 9, 9], Z = new Vector3(0, 0, 1);
    let t = 0, go = -1, whirl = 0, said = 0;
    const set = (near) => {
      names.forEach((name, i) => {
        const o = nodes[name], u = clamp(hop[i] / 0.5), up = Math.sin(u * Math.PI), bob = k.calm ? 0 : Math.sin(t * 2.2 - i * 1.4);
        (o.shift ||= new Vector3()).set(0, up * 0.22 + bob * (0.015 + 0.025 * near), up * 0.1);
        o.pose.setFromAxisAngle(Z, bob * (0.02 + 0.04 * near));
        const squash = hop[i] > 0.5 && hop[i] < 0.75 ? Math.sin(((hop[i] - 0.5) / 0.25) * Math.PI) * 0.12 : 0;
        o.scale.set(1 + squash, 1 - squash + up * 0.04, 1);
      });
      const four = nodes.four, s = go > 1.6 ? ease.out(clamp((go - 1.6) / 0.25)) * (1 - clamp((go - 2.6) / 0.3)) : 0;
      four.visible = s > 0.02; four.scale.setScalar(Math.max(0.001, s) / TINY);
      (four.shift ||= new Vector3()).set(0, Math.sin(clamp((go - 1.6) / 0.6) * Math.PI) * 0.16, 0);
      rig.awake = true;
    };
    set(0); rig.shape();
    return {
      touch(node) {
        const i = names.indexOf(node);
        if (i >= 0 && hop[i] > 0.5) hop[i] = 0;
        whirl = 11;
        if (go < 0) { go = 0; said = 0; k.play("ratchet", { gain: 0.35 }); } else k.play("tick", { gain: 0.4 });
        set(1); rig.shape();
      },
      step(dt, near) {
        t += dt; whirl *= Math.exp(-dt * 1.5);
        for (let i = 0; i < 3; i++) hop[i] += dt;
        if (go >= 0) {
          go += dt;
          while (said < 3 && go >= 0.12 + said * 0.45) { hop[said] = 0; k.play("ding", { gain: 0.45, rate: [1, 1.26, 1.5][said] }); said++; }
          if (said === 3 && go >= 1.6) { said = 4; k.play("pop", { gain: 0.6 }); k.puff([0, HUB + 0.2, 0.75], 6, { size: 0.07, color: "#ffffff", wide: 1, up: 0.6 }); }
          if (go > 2.95) go = -1;
        }
        const slow = k.calm ? 0.4 : 1;
        rig.spin("wheel", dt * slow * (0.12 + 0.28 * near + whirl * 0.22));
        rig.spin("crank", -dt * slow * (0.35 + 0.8 * near + whirl));
        set(near); rig.step(dt);
      },
    };
  },
};
