/* A little round planet with a race track around its middle, a start arch with a checkered flag, and a monster truck on big wheels. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, lump, plate, rect, ring, tube } from "../engine/shape.js";
import { Spring, ease, ramp } from "../engine/move.js";
import { Euler, Vector3 } from "../engine/three.js";

const { cream, red, white, ink, gold, iron, steel, rubber, brass, yellow, teal, orange } = C;
const PI = Math.PI, O = [0, 0, 0], FLAT = [90, 0, 0], X = [0, 0, -90];
// Where the truck runs, how high the road is, and the ramp at the back: where it starts, how long, how high.
const LANE = 0.822, ROAD = 0.035, FROM = PI - 0.45, LONG = 0.45, HIGH = 0.1;

function planet() {
  const p = new Part(), R = 0.63, cut = (a) => [Math.cos(a) * R, Math.sin(a) * R];
  p.add(lathe([cut(0), cut(0.45), cut(0.9), cut(1.25), [0, R]], 26), C.grass, O, O, 1, true);
  // Underneath: bands of ground, and snow at the very bottom.
  p.add(lathe([cut(-0.9), cut(-0.45), cut(0)], 26), C.earth, O, O, 1, true).add(lathe([cut(-1.25), cut(-0.9)], 26), C.sand, O, O, 1, true).add(lathe([[0, -R], cut(-1.25)], 26), C.snow, O, O, 1, true);
  // The road, its dashes, and a kerb in red and white on both of its edges.
  // A flat hoop with soft edges, in as few points as it can be: inner and outer edge, top, bottom.
  const hoop = (r0, r1, top, seg, arc) => lathe([[r0, -top], [r1, -top], [r1, top, 0.012], [r0, top, 0.012], [r0, -top]], seg, arc, 1);
  p.add(hoop(0.6, 0.99, ROAD, 28), C.road);
  for (let i = 0; i < 14; i++) { const a = ((i + 0.5) / 14) * PI * 2; p.add(box(0.11, 0.016, 0.026, 0, 0), cream, [Math.sin(a) * LANE, ROAD + 0.003, Math.cos(a) * LANE], [0, (a * 180) / PI, 0], 1, true); }
  for (const x of [1.01, 0.665]) {
    p.add(hoop(x - 0.048, x, 0.046, 28), white);
    for (let i = 0; i < 9; i++) p.add(hoop(x - 0.051, x + 0.003, 0.049, 2, 1 / 18), red, O, [0, i * 40, 0], 1, true);
  }
  // The start arch, and a checkered line under it.
  for (const z of [0.635, 1.005]) p.add(can(0.026, 0.46, 0.01, 10), steel, [0, 0.26, z]).add(can(0.038, 0.05, 0.014, 10), iron, [0, 0.07, z]).add(ball(0.032, 6), brass, [0, 0.49, z]);
  p.add(box(0.07, 0.06, 0.4, 0.022), teal, [0, 0.478, 0.82]);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) p.add(box(0.05, 0.012, 0.05, 0, 0), (i + j) % 2 ? white : ink, [(j - 0.5) * 0.05, ROAD + 0.004, 0.7 + i * 0.048], O, 1, true);
  p.add(can(0.016, 0.24, 0.004, 8), steel, [0, 0.6, 0.66]);
  // The ramp he jumps from, with yellow boards.
  p.add(plate([[-0.02, 0, 0.012], [0.4, 0, 0.012], [-0.02, HIGH + 0.012, 0.012]], 0.36, 0.01, { steps: 1 }), orange, [0, ROAD, -LANE]);
  const lean = (Math.atan2(HIGH, LONG - 0.03) * 180) / PI;
  for (const x of [0.09, 0.25]) p.add(box(0.055, 0.016, 0.34, 0.006), yellow, [x, ROAD + HIGH * (1 - (x + 0.02) / 0.42) + 0.014, -LANE], [0, 0, -lean], 1, true);
  // On top: a golden cup on its stand, and two round trees.
  p.add(can(0.17, 0.09, 0.025, 18), C.plank, [0, R + 0.02, 0]).add(lathe([[0, 0.06], [0.1, 0.065, 0.015], [0.035, 0.1, 0.02], [0.03, 0.17], [0.11, 0.21, 0.05], [0.15, 0.34, 0.01], [0.125, 0.34, 0.008], [0.09, 0.25, 0.04], [0, 0.23]], 16), gold, [0, R, 0]);
  for (const s of [-1, 1]) p.add(tube([[s * 0.13, R + 0.31, 0], [s * 0.21, R + 0.29, 0], [s * 0.19, R + 0.22, 0], [s * 0.1, R + 0.205, 0]], 0.019, 0.019, { sides: 6, smooth: 2 }), gold);
  for (const [x, z, s] of [[-0.34, -0.12, 1], [0.32, -0.22, 0.85]]) { const y = Math.sqrt(R * R - x * x - z * z); p.add(can(0.03 * s, 0.16 * s, 0.008, 8), C.bark, [x, y + 0.05 * s, z]).add(lump(0.13 * s, { seg: 10, swell: 0.1, lumps: 11, seed: s * 7 }), C.leaf2, [x, y + 0.21 * s, z]); }
  return p;
}
// The flag: black and white squares on a little pole, flying toward +x.
function flag() {
  const p = new Part();
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) p.add(box(0.057, 0.052, 0.036, 0, 0), (i + j) % 2 ? white : ink, [0.04 + i * 0.057, 0.626 + j * 0.052, 0.66], O, 1, true);
  p.add(ball(0.026, 6), brass, [0, 0.722, 0.66]);
  return p;
}
// The truck, written down nose toward +z, its wheels on the road at y = 0: body on four coil springs.
function body() {
  const p = new Part();
  p.add(box(0.11, 0.04, 0.38, 0.014), iron, [0, 0.135, 0]).add(box(0.22, 0.03, 0.075, 0.012), iron, [0, 0.114, 0]);
  p.add(box(0.18, 0.09, 0.42, 0.035, 1), red, [0, 0.245, 0]).add(box(0.165, 0.095, 0.19, 0.045, 1), red, [0, 0.325, -0.02]);
  p.add(box(0.171, 0.05, 0.13, 0.018), C.glass, [0, 0.33, -0.02]).add(box(0.125, 0.052, 0.198, 0.018), C.glass, [0, 0.33, -0.02]);
  p.add(box(0.19, 0.026, 0.3, 0.01), cream, [0, 0.245, 0]).add(box(0.2, 0.045, 0.045, 0.018), steel, [0, 0.215, 0.215]).add(box(0.2, 0.045, 0.045, 0.018), steel, [0, 0.215, -0.215]);
  for (const s of [-1, 1]) {
    p.add(ball(0.025, 6), C.lamp, [s * 0.055, 0.252, 0.207]).add(ball(0.019, 6), C.stop, [s * 0.062, 0.252, -0.208]).add(ball(0.022, 6), C.amber, [s * 0.045, 0.37, 0.03]);
    p.add(tube([[s * 0.062, 0.24, -0.16], [s * 0.062, 0.37, -0.15]], 0.018, 0.018, { sides: 8, smooth: 0 }), steel);
    p.add(tube([...Array(19)].map((_, i) => { const a = (i / 6) * PI * 2; return [s * 0.088 + Math.cos(a) * 0.028, 0.128 + i * 0.0041, Math.sin(a) * 0.033]; }), 0.0095, 0.0095, { sides: 4, smooth: 0, caps: false }), yellow, O, O, 1, true).add(box(0.075, 0.024, 0.08, 0.01), C.dark, [s * 0.09, 0.208, 0]);
  }
  return p;
}
// One axle with two fat wheels, round its own middle.
function axle() {
  const p = new Part(), tyre = lathe([[0.05, -0.034], [0.08, -0.042, 0.012], [0.108, -0.038, 0.024], [0.108, 0.038, 0.024], [0.08, 0.042, 0.012], [0.05, 0.034]], 14, 1, 1);
  p.add(can(0.022, 0.19, 0.006, 8), steel, O, X);
  for (const s of [-1, 1]) {
    p.add(tyre, rubber, [s * 0.1, 0, 0], X).add(can(0.052, 0.088, 0.014, 10), cream, [s * 0.1, 0, 0], X).add(ball(0.018, 6), red, [s * 0.142, 0, 0]);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; p.add(box(0.07, 0.022, 0.032, 0, 0), rubber, [s * 0.1, Math.cos(a) * 0.108, Math.sin(a) * 0.108], [(a * 180) / PI, 0, 0], 1, true); }
  }
  return p;
}

export default {
  id: "moon-races", name: "Races",
  spec: () => {
    const wheels = axle();
    return {
      nodes: {
        planet: { part: planet() },
        flag: { from: [0, 0.68, 0.66], part: flag() },
        truck: {},
        body: { up: "truck", part: body() },
        front: { up: "truck", from: [0, 0.108, 0.165], own: wheels, axis: "x" },
        back: { up: "truck", from: [0, 0.108, -0.165], own: wheels, axis: "x" },
      },
    };
  },
  live(rig, k) {
    const { flag: cloth, truck, body: shell } = rig.nodes, e = new Euler(), sit = new Spring(0, 2.6, 0.22), nod = new Spring(0, 2.2, 0.25);
    let time = 0, go = -1, at = 0.62, from = 0, air = -1, up = 0, rise = 0, wave = 0;
    truck.shift = new Vector3(); shell.shift = new Vector3();
    const spot = (y) => [Math.sin(at) * LANE, y, Math.cos(at) * LANE];
    // Put the truck on the road at its angle, with whatever height and tip it has.
    const place = (speed) => {
      const a = ((at % (PI * 2)) + PI * 2) % (PI * 2), on = a > FROM && a <= FROM + LONG ? (a - FROM) / LONG : -1;
      const y = air >= 0 ? up : on >= 0 ? HIGH * on : 0, tip = air >= 0 ? Math.atan2(rise, Math.max(1.6, speed * LANE)) : on >= 0 ? Math.atan(HIGH / (LONG * LANE)) : 0;
      truck.shift.set(Math.sin(at) * LANE, ROAD + y + 0.004, Math.cos(at) * LANE);
      truck.pose.setFromEuler(e.set(-tip, at + PI / 2, 0, "YXZ"));
    };
    place(0); rig.shape();
    return {
      touch(node) {
        sit.kick(node === "planet" ? 0.9 : 1.4); wave = 1;
        if (go >= 0) { nod.kick(2); return k.play("horn", { gain: 0.4, rate: 1.3 }); }
        go = 0; from = at; k.play("engine", { gain: 0.6 });
        if (node === "flag") k.play("flap", { gain: 0.5 });
        k.puff(spot(0.12), 4, { size: 0.1, wide: 0.4 });
      },
      step(dt, near) {
        time += dt;
        const before = at, was = go;
        if (go >= 0) {
          go += dt;
          // It squats and roars, then once all the way round.
          if (go < 0.4) sit.kick(Math.sin(go * 55) * dt * 9 + dt * 4);
          if (was < 0.4 && go >= 0.4) { k.play("zip", { gain: 0.45 }); nod.kick(2.6); k.puff(spot(0.1), 6, { size: 0.13, wide: 0.6 }); }
          at = from + PI * 2 * ease.inOut(ramp(go, 0.4, 2.5));
          if (was < 2.5 && go >= 2.5) { sit.kick(1.8); nod.kick(-2.5); k.play("tada", { gain: 0.45 }); k.spark([0, 1.02, 0.05], 14, { color: "#ffd75a", size: 0.09, fast: 1.2 }); }
          if (go > 2.9) go = -1;
        } else at += dt * (0.06 + 0.55 * near);
        const speed = dt > 0 ? (at - before) / dt : 0;
        // Off the end of the ramp it flies.
        const end = FROM + LONG, turns = (x) => Math.floor((x - end) / (PI * 2));
        if (turns(at) > turns(before) && air < 0) { air = 0; up = HIGH; rise = Math.min(1.1, speed * LANE * 0.32); if (speed > 1.5) k.play("boing", { gain: 0.5 }); }
        if (air >= 0) {
          air += dt; up += rise * dt; rise -= 4.6 * dt;
          if (up <= 0) { up = 0; air = -1; sit.kick(-rise * 1.3); nod.kick(rise * 1.5); if (rise < -0.6) { k.play("thump", { gain: 0.5 }); k.puff(spot(0.08), 6, { size: 0.13, wide: 0.9 }); } }
        }
        const s = sit.step(dt), n = nod.step(dt);
        shell.shift.y = Math.min(0.008, -s * 0.22) + 0.006 * near * Math.sin(time * 19) * (go < 0 ? 0.5 : 1.5);
        shell.pose.setFromEuler(e.set(-n * 0.3, 0, 0.02 * near * Math.sin(time * 13)));
        const roll = go >= 0 && go < 0.4 ? dt * 14 : ((at - before) * LANE) / 0.108;
        rig.spin("front", roll); rig.spin("back", roll);
        wave *= Math.exp(-dt * 0.9);
        cloth.pose.setFromEuler(e.set(0, Math.sin(time * (3 + wave * 7)) * (0.12 + 0.3 * near + wave * 0.35), Math.sin(time * 2.1) * 0.05 * near));
        place(speed);
        rig.awake = true; rig.step(dt);
      },
    };
  },
};
