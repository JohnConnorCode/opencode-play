/* A clockwork sky: a glowing sun, four planets on brass arms, a cog for every arm and a key below that winds it all. */
import { C, like } from "../engine/colors.js";
import { Part, ball, can, lathe, lump, plate, ring, tube } from "../engine/shape.js";
import { Spring } from "../engine/move.js";

const { brass, iron, steel, copper, red, cream, white } = C;
const O = [0, 0, 0], FLAT = [90, 0, 0], RAD = Math.PI / 180, SUN = 0.16, UP = 0.2; // UP: all of it floats this much higher than it is written.
// Each arm: how far out its planet rides, how high the planet and the arm are, how big it is, its cog, how fast it goes.
const ARMS = { red: { d: 0.51, y: 0.42, a: -0.33, r: 0.1, wheel: 0.19, teeth: 10, speed: 0.95, from: 0.5 }, blue: { d: 0.66, y: 0.17, a: -0.42, r: 0.125, wheel: 0.25, teeth: 11, speed: -0.62, from: 2.5 },
  big: { d: 0.89, y: -0.08, a: -0.51, r: 0.175, wheel: 0.29, teeth: 12, speed: 0.43, from: 4.2 }, ring: { d: 0.75, y: -0.57, a: -0.72, r: 0.12, wheel: 0.23, teeth: 10, speed: 0.3, from: 1.25 } };

// A chunky ratchet wheel, lying flat.
const wheel = (r, teeth) => plate([...Array(teeth)].flatMap((_, i) => [[0, r - 0.044], [0.28, r], [0.62, r]].map(([t, k]) => { const a = ((i + t) / teeth) * Math.PI * 2; return [Math.cos(a) * k, Math.sin(a) * k, 0.016]; })), 0.052, 0.01, { steps: 1 });
// An arm: a collar on the shaft, its toothed wheel, the brass rod that bends up under its planet, and a weight behind.
function arm(o) {
  const p = new Part(), { d, y, a, r } = o, top = y - r + 0.015;
  p.add(wheel(o.wheel, o.teeth), o.teeth % 2 ? copper : brass, [0, a, 0], FLAT).add(can(0.085, 0.075, 0.014, 12), iron, [0, a, 0]);
  p.add(tube([[0.05, a, 0], [d - 0.08, a, 0], [d - 0.02, a + 0.02, 0], [d, a + 0.08, 0], [d, top, 0]], 0.022, 0.022, { sides: 6, smooth: 0, caps: false }), brass);
  p.add(tube([[-0.05, a, 0], [-0.33, a, 0]], 0.02, 0.02, { sides: 6, smooth: 0, caps: false }), brass).add(ball(0.05, 10), iron, [-0.34, a, 0]);
  p.add(lathe([[0, -0.02], [0.038, -0.02, 0.008], [0.022, 0.018, 0.008], [0, 0.018]], 8), steel, [d, top, 0]);
  return p;
}
// A point on a ball of the radius r around c, e degrees east of its front and n north.
const on = (c, e, n, r) => [c[0] + Math.cos(n * RAD) * Math.sin(e * RAD) * r, c[1] + Math.sin(n * RAD) * r, c[2] + Math.cos(n * RAD) * Math.cos(e * RAD) * r];
function small() {
  const p = arm(ARMS.red), { d, y, r } = ARMS.red, c = [d, y, 0];
  p.add(ball(r, 16), red, c).add(ball(r * 0.4, 8), C.dark, on(c, 30, 22, r * 0.86), [-22, 30, 0], [1, 1, 0.45]).add(ball(r * 0.3, 8), C.dark, on(c, -42, -20, r * 0.88), [20, -42, 0], [1, 1, 0.45]).add(ball(r * 0.46, 10), white, [d, y + r * 0.86, 0], O, [1, 0.42, 1]);
  return p;
}
function earthy() {
  const p = arm(ARMS.blue), { d, y, r } = ARMS.blue, c = [d, y, 0];
  p.add(ball(r, 18), C.blue, c);
  // Green lands lie on it, a white cap on top.
  for (const [e, n, size, w] of [[10, 12, 0.56, 0.8], [55, -18, 0.45, 1], [150, 28, 0.6, 0.7], [-95, 5, 0.52, 1], [-60, -35, 0.38, 1]]) p.add(ball(r * size, 6), C.grass, on(c, e, n, r * 0.8), [-n, e, 0], [1, w, 0.5], true);
  p.add(ball(r * 0.45, 10), white, [d, y + r * 0.88, 0], O, [1, 0.38, 1]);
  return p;
}
function striped() {
  const p = arm(ARMS.big), { d, y, r } = ARMS.big, cuts = [-90, -54, -34, -16, 2, 20, 38, 58, 90], paints = [C.brown, cream, C.orange, C.cream, C.deep, cream, C.orange, C.brown];
  paints.forEach((paint, i) => p.add(lathe([...Array(3)].map((_, j) => { const t = (cuts[i] + ((cuts[i + 1] - cuts[i]) * j) / 2) * RAD; return [Math.max(0, Math.cos(t) * r), Math.sin(t) * r]; }), 20, 1, 1), paint, [d, y, 0], O, 1, true));
  p.add(ball(r * 0.27, 10), red, on([d, y, 0], 17, -16, r * 0.93), [16, 17, 0], [1.25, 0.8, 0.4], true);
  return p;
}
function ringed() {
  const p = arm(ARMS.ring), { d, y, r } = ARMS.ring, tilt = [14, 0, 10];
  p.add(ball(r, 18), like(cream, "#f6dc80"), [d, y, 0]).add(ring(0.19, 0.154, 0.036, 0.012, 24), C.gold, [d, y, 0], tilt).add(ring(0.146, 0.105, 0.036, 0.012, 20), cream, [d, y, 0], tilt);
  // The sun in the middle of it all, warm lumps on it, and the shaft it stands on.
  p.add(lump(0.415, { seg: 24, swell: 0.045, lumps: 30 }), like(C.gold, { g: 0.62 }), [0, SUN, 0], O, 1, true);
  for (const [e, n, s] of [[25, 20, 0.1], [140, -10, 0.11], [250, 34, 0.09]]) p.add(ball(s, 10), like(C.amber, { g: 0.55 }), [Math.cos(n * RAD) * Math.sin(e * RAD) * 0.392, SUN + Math.sin(n * RAD) * 0.392, Math.cos(n * RAD) * Math.cos(e * RAD) * 0.392], [-n, e, 0], [1, 1, 0.3], true);
  p.add(ring(0.17, 0.02, 0.05, 0.016, 20), brass, [0, SUN - 0.405, 0]).add(can(0.038, 0.66, 0.01, 10), steel, [0, -0.54, 0]);
  p.add(lathe([[0, -0.92], [0.06, -0.91, 0.02], [0.13, -0.85, 0.03], [0.11, -0.8, 0.02], [0.05, -0.77, 0.02], [0, -0.77]], 18), brass);
  // The key: two round wings.
  p.add(can(0.028, 0.1, 0.008, 10), steel, [0, -0.94, 0]);
  for (const s of [-1, 1]) p.add(ring(0.075, 0.032, 0.04, 0.014, 12), brass, [s * 0.075, -1.0, 0], FLAT);
  return p;
}
// The little moon on its wire, around the blue one.
function moon() {
  const { d, y } = ARMS.blue;
  return new Part().add(ball(0.04, 12), C.stone, [d + 0.185, y + 0.02, 0]).add(tube([[d, y - 0.148, 0], [d + 0.15, y - 0.138, 0], [d + 0.185, y - 0.1, 0], [d + 0.185, y, 0]], 0.014, 0.012, { sides: 6, smooth: 0 }), steel).add(ring(0.045, 0.02, 0.03, 0.008, 12), brass, [d, y - 0.148, 0]);
}

export default {
  id: "moon-planets", name: "Planets",
  spec: () => ({
    nodes: {
      ring: { part: ringed(), axis: "y" },
      red: { part: small(), axis: "y" },
      blue: { part: earthy(), axis: "y" },
      moon: { up: "blue", from: [ARMS.blue.d, ARMS.blue.y, 0], part: moon(), axis: "y" },
      big: { part: striped(), axis: "y" },
    },
  }),
  live(rig, k) {
    const names = Object.keys(ARMS), pop = new Spring(0, 2.6, 0.25), bob = new Spring(0, 1.4, 0.25);
    let time = 0, go = -1, whirl = 0, tick = 0;
    for (const n of names) { rig.spin(n, ARMS[n].from); rig.nodes[n].shift = rig.nodes[n].rest.clone().set(0, UP, 0); }
    rig.shape();
    return {
      touch(node) {
        pop.kick(node === "ring" ? 2.4 : 1.4); bob.kick(-0.5);
        if (ARMS[node] || node === "moon") { whirl = Math.min(11, whirl + 3); k.play("ting", { gain: 0.4, rate: node === "red" ? 1.5 : node === "big" ? 0.8 : 1.1 }); }
        k.play("ratchet", { gain: 0.6 });
        if (go < 0) { go = 0; tick = 0; } else whirl = Math.min(11, whirl + 2.5);
      },
      step(dt, near) {
        time += dt;
        let wind = 0;
        if (go >= 0) {
          const was = go; go += dt;
          // Wound up click by click, then let go.
          if (go < 0.5) { wind = -5 * Math.max(0, Math.sin(go * 38)) - 0.6; if (go > tick * 0.165) { tick++; pop.kick(0.45); } }
          if (was < 0.5 && go >= 0.5) { whirl = 10; pop.kick(2.6); bob.kick(1.2); k.play("spin", { gain: 0.5 }); k.spark([0, SUN + UP, 0.45], 12, { color: "#ffd75a", size: 0.1, fast: 1.3 }); }
          if (was < 1.3 && go >= 1.3) { k.play("sparkle", { gain: 0.45 }); k.spark([0, SUN + UP + 0.4, 0], 8, { color: "#fff3cf", size: 0.08 }); }
          if (go > 2.7) go = -1;
        }
        whirl *= Math.exp(-dt * 1.25);
        const run = 0.2 + 0.8 * near, s = pop.step(dt), h = bob.step(dt);
        for (const n of names) {
          const o = ARMS[n];
          rig.spin(n, dt * (wind ? wind * Math.abs(o.speed) : o.speed * (run + whirl * (go < 0 || go >= 0.5 ? 1 : 0))));
          rig.nodes[n].shift.y = UP + h * 0.12 + Math.sin(time * 1.3) * 0.02 * near;
        }
        rig.spin("moon", dt * (2.6 * run + whirl * 1.2));
        // The sun breathes, the planets hop when the spring lets go.
        rig.nodes.ring.scale.setScalar(1 + s * 0.3 + Math.sin(time * 2.2) * 0.006 * near);
        for (const n of ["red", "blue", "big"]) rig.nodes[n].scale.set(1 + s * 0.2, 1 + s * 0.45, 1 + s * 0.2);
        rig.awake = true; rig.step(dt);
      },
    };
  },
};
