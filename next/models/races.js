/* Races: a big monster truck with flames, lamps and roll bar, on a dirt ramp over three crushed toy cars, before a start arch with a checkered banner and a flag.
   Touched: it revs, rears up, jumps over the cars, lands on its springs in a cloud of dust, and rolls back. The truck is written round its rear axle, nose toward +z. */
import { plinth } from "../home/plinth.js";
import { C, like } from "../engine/colors.js";
import { Part, ball, box, brick, can, coarse, lathe, lump, plate, rect, ring, star, taper, tube } from "../engine/shape.js";
import { Spring, clamp, ease, ramp } from "../engine/move.js";
import { Euler, Matrix4, Vector3 } from "../engine/three.js";

const { red, deep, orange, yellow, cream, white, ink, navy, steel, iron, brass, gold, rubber, glass, earth, teal, blue, green, lamp, amber, stop } = C;
const PI = Math.PI, TAU = PI * 2, DEG = 180 / PI, X = [0, 0, 90], two = (f) => [-1, 1].forEach(f);
// The truck: tyre radius, wheelbase, half track, its middle. The road: its heading, where its middle stands.
const R = 0.5, WB = 1.45, TR = 0.72, MID = 0.72, YAW = 48 / DEG, START = -0.2, JUMP = 0.66;
const DX = Math.sin(YAW), DZ = Math.cos(YAW), at = (u, y, side = 0) => [DX * u + DZ * side, y, DZ * u - DX * side], TURN = [0, 48, 0], SIDE = [0, -90, 0];
// How high the dirt is along the road (the cars lie on it).
const HILL = [[-1.75, 0.03], [-0.55, 0.3], [-0.3, 0.27], [-0.12, 0.05], [1, 0.05], [1.3, 0.19], [1.75, 0.03]];
const under = (u) => { if (u > -0.2 && u < 1.05) return 0.27; let i = 1; while (i < HILL.length - 1 && HILL[i][0] < u) i++; const [a, p] = HILL[i - 1], [b, q] = HILL[i]; return p + (q - p) * clamp((u - a) / (b - a)); };

// A side picture (along the truck, up) as thick as w.
const slab = (p, paint, w, line, b = 0.05, x = 0, rim) => p.add(plate(line, w, b, { steps: 2, rim }), paint, [x, 0, 0], SIDE);

function wheels(lite) { // Two huge lugged tyres on their axle, round its own middle.
  const p = new Part("Wheel");
  const tyre = lite ? lathe([[0.27, -0.18], [0.4, -0.23], [0.5, -0.17], [0.5, 0.17], [0.4, 0.23], [0.27, 0.18]], 28) : lathe([[0.27, -0.18], [0.4, -0.23, 0.05], [0.49, -0.2, 0.08], [0.49, 0.2, 0.08], [0.4, 0.23, 0.05], [0.27, 0.18]], 19);
  const lug = lite ? brick(0.25, 0.075, 0.13) : taper(brick(0.25, 0.1, 0.14), 0.1, 0.82, 0.62); // Sloped sides, cheap.
  p.add(can(0.07, TR * 2, 0.01, 10), iron, [0, 0, 0], X).add(ball(0.15, 12), iron);
  two((s) => {
    const x = s * TR;
    p.add(tyre, rubber, [x, 0, 0], X);
    for (let i = 0; i < 12; i++) for (const h of [-1, 1]) { const a = ((i + (h > 0 ? 0.5 : 0)) / 12) * TAU; p.add(lug, rubber, [x + h * 0.11, Math.cos(a) * 0.49, Math.sin(a) * 0.49], [a * DEG, h * s * 22, 0], 1, true); }
    p.add(can(0.3, 0.3, 0.04, 20), C.brushed, [x, 0, 0], X).add(ring(0.31, 0.23, 0.07, 0.025, 20), yellow, [x + s * 0.17, 0, 0], X).add(can(0.11, 0.12, 0.035, 12), red, [x + s * 0.18, 0, 0], X).add(ball(0.055, 8), gold, [x + s * 0.25, 0, 0]);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; p.add(brick(0.05, 0.055, 0.055), iron, [x + s * 0.165, Math.cos(a) * 0.17, Math.sin(a) * 0.17], [0, 0, 0], 1, true); }
  });
  return p;
}
function truck(lite) {
  const p = new Part("Truck");
  // Frame, then springs on both axles.
  two((s) => slab(p, iron, 0.09, rect(2, 0.13, 0.05).map(([x, y, r]) => [x + MID, y + 0.27, r]), 0.02, s * 0.27));
  for (const z of [0, WB]) two((s) => {
    p.add(can(0.05, 0.42, 0.01, 8), steel, [s * 0.4, 0.17, z]);
    if (!lite) p.add(tube([...Array(25)].map((_, i) => { const a = (i / 6) * TAU; return [s * 0.4 + Math.cos(a) * 0.1, 0.03 + i * 0.0126, z + Math.sin(a) * 0.1]; }), 0.026, 0.026, { sides: 5, smooth: 0, caps: false }), yellow, [0, 0, 0], [0, 0, 0], 1, true);
    // Wide fenders over the wheels.
    p.add(ring(0.68, 0.59, 0.42, 0.03, 28, 0.27, 0.115), deep, [s * 0.71, 0, z], X);
    p.add(box(0.26, 0.09, 0.24, 0.03, 1), deep, [s * 0.5, 0.57, z]);
  });
  // Body: long nose, cab, short bed.
  slab(p, red, 0.96, [[-0.55, 0.32, 0.13], [1.98, 0.32, 0.13], [2.03, 0.68, 0.16], [1.82, 0.82, 0.14], [1.1, 0.9], [-0.55, 0.9, 0.14]], 0.1);
  slab(p, red, 0.9, [[0, 0.82, 0.1], [1.14, 0.82, 0.1], [0.87, 1.42, 0.16], [0.02, 1.45, 0.17]], 0.085);
  slab(p, glass, 0.93, [[0.13, 0.99, 0.05], [0.97, 0.99, 0.05], [0.79, 1.31, 0.07], [0.14, 1.32, 0.07]], 0.012);
  slab(p, red, 0.945, rect(0.08, 0.36, 0.02).map(([x, y, r]) => [x + 0.49, y + 1.15, r]), 0.01);
  p.add(box(0.72, 0.42, 0.05, 0.022, 1), glass, [0, 1.15, 1.005], [-24, 0, 0]);
  // Flames down both sides and over the hood.
  slab(p, yellow, 0.99, [[1.99, 0.38], [1.99, 0.74], [1.45, 0.86], [1.62, 0.75], [0.5, 0.89], [1.25, 0.67], [-0.3, 0.68], [1.1, 0.52], [0.15, 0.38], [1.6, 0.38]], 0, 0, 0);
  slab(p, orange, 1.01, [[1.97, 0.44], [1.97, 0.65], [1.45, 0.73], [1.55, 0.65], [0.5, 0.67], [1.35, 0.56], [0.7, 0.45], [1.7, 0.43]], 0, 0, 0);
  const fire = [[-0.3, -0.34], [0.3, -0.34], [0.32, -0.02], [0.27, 0.34, 0.01], [0.14, 0.06], [0.02, 0.44, 0.01], [-0.12, 0.08], [-0.28, 0.32, 0.01], [-0.32, -0.02]];
  p.add(plate(fire.map(([x, y]) => [x * 1.3, y * 1.12]), 0.05, 0, { rim: 0, back: false }), yellow, [0, 0.868, 1.47], [-83.5, 0, 0]).add(plate(fire.map(([x, y]) => [x * 0.75, y * 0.74 - 0.09]), 0.05, 0, { rim: 0, back: false }), orange, [0, 0.887, 1.47], [-83.5, 0, 0]);
  // Face of the truck: grille, lamps, bumpers, tail lights.
  p.add(box(0.5, 0.25, 0.08, 0.035, 1), C.brushed, [0, 0.5, 2.02]);
  for (const y of [0.43, 0.5, 0.57]) p.add(brick(0.4, 0.028, 0.03), ink, [0, y, 2.065]);
  two((s) => {
    p.add(ring(0.12, 0.08, 0.08, 0.02, 12), steel, [s * 0.34, 0.57, 2.03], [90, 0, 0]).add(ball(0.09, 8), lamp, [s * 0.34, 0.57, 2.02]).add(ball(0.06, 8), stop, [s * 0.35, 0.68, -0.53]);
    p.add(tube([[s * 0.46, 0.34, 2.0], [s * 0.4, 0.3, 2.14]], 0.05, 0.05, { sides: 8, smooth: 0 }), steel);
  });
  p.add(tube([[-0.52, 0.33, 2.05], [-0.3, 0.3, 2.14], [0.3, 0.3, 2.14], [0.52, 0.33, 2.05]], 0.065, 0.065, { sides: 10, smooth: 3 }), steel);
  p.add(tube([[-0.46, 0.36, -0.6], [0.46, 0.36, -0.6]], 0.065, 0.065, { sides: 10, smooth: 0 }), steel);
  // Roof lamps on their bar.
  p.add(box(0.82, 0.07, 0.11, 0.025, 1), navy, [0, 1.52, 0.7]);
  for (const x of [-0.3, -0.1, 0.1, 0.3]) p.add(can(0.085, 0.11, 0.025, 10), navy, [x, 1.62, 0.7], [90, 0, 0]).add(ball(0.065, 8), lamp, [x, 1.62, 0.745]);
  // Roll bar in the bed, and two tall exhaust pipes.
  two((s) => {
    p.add(tube([[s * 0.4, 0.85, -0.48], [s * 0.4, 1.48, -0.3], [s * 0.4, 1.5, 0.02]], 0.05, 0.05, { sides: 10, smooth: 4 }), steel);
    p.add(can(0.085, 0.9, 0.02, 12), steel, [s * 0.34, 1.3, -0.1]).add(ring(0.11, 0.065, 0.12, 0.02, 12), steel, [s * 0.34, 1.77, -0.1]).add(can(0.072, 0.02, 0, 10), C.hole, [s * 0.34, 1.77, -0.1]).add(ring(0.1, 0.075, 0.07, 0.015, 12), brass, [s * 0.34, 1.05, -0.1]);
  });
  p.add(tube([[-0.4, 1.46, -0.31], [0.4, 1.46, -0.31]], 0.045, 0.045, { sides: 8, smooth: 0 }), steel);
  return p;
}
function flames() {
  const p = new Part(), tongue = (r, h) => lathe([[0, 0], [r, h * 0.22, 0.05], [r * 0.55, h * 0.6, 0.05], [0, h]], 10);
  two((s) => p.add(tongue(0.13, 0.55), amber, [s * 0.34, 1.78, -0.1], [-18, 0, -s * 8]).add(tongue(0.07, 0.36), lamp, [s * 0.34, 1.8, -0.04], [-18, 0, -s * 8]));
  return p;
}
function car(paint) { // Squashed flat: it lies along x.
  const p = new Part("Car");
  p.add(box(1.72, 0.15, 0.36, 0.055, 1), paint, [0, 0.11, 0]).add(box(0.7, 0.1, 0.32, 0.04, 1), paint, [-0.08, 0.21, 0], [0, 0, -6]).add(box(0.56, 0.045, 0.34, 0.015, 1), glass, [-0.08, 0.2, 0], [0, 0, -6]);
  two((s) => {
    p.add(can(0.11, 0.09, 0.03, 10), rubber, [s * 0.66, 0.1, 0.2], [90 - s * 18, 0, s * 8]).add(can(0.05, 0.11, 0.01, 8), steel, [s * 0.66, 0.1, 0.21], [90 - s * 18, 0, s * 8]);
    p.add(ball(0.045, 8), s > 0 ? lamp : stop, [s * 0.85, 0.13, 0.08]);
  });
  return p;
}
function cars() {
  const p = new Part("Cars");
  [[blue, 0.02, 7, 0.03], [yellow, 0.43, -6, -0.05], [green, 0.84, 5, 0.04]].forEach(([paint, u, lean, side]) => p.join(car(paint), at(u, 0.03, side), [0, 48 + lean, 0]));
  return p;
}
function ground() {
  const p = new Part("Road"), dirt = like(earth, "#a4652f");
  const hill = (a, b) => [...[[a, 0, 0.06], [b, 0, 0.06]], ...HILL.filter(([u]) => u >= a && u <= b).reverse().map(([u, y]) => [u, y + 0.012, 0.09])];
  p.add(plate(hill(-1.75, 1.75), 1.76, 0, { steps: 2, rim: 0 }), dirt, [0, 0, 0], [0, -42, 0]);
  // Ruts, chevrons on the take-off, stones, and yellow posts.
  two((s) => { p.add(box(0.95, 0.03, 0.26, 0.012, 1), like(earth, "#7c4a22"), at(-1.13, 0.168, s * 0.6), [0, -42, 12.7]); });
  for (const u of [-1.4, -1.05, -0.7]) two((s) => p.add(brick(0.09, 0.025, 0.34), cream, at(u, under(u) + 0.022, s * 0.15), [0, 48 - s * 35, 0]));
  [[-1.45, 0.92], [-0.7, 0.95], [0.2, -0.98], [0.75, 0.96], [1.45, -0.9], [1.6, 0.8], [-0.2, 0.99], [-1.1, -0.96]].forEach(([u, s], i) => p.add(lump(0.11 + (i % 3) * 0.025, { seg: 9, seed: i, flat: 0.7 }), i % 2 ? dirt : C.rock, at(u, 0.05, s)));
  // The start arch with its checkered banner.
  two((s) => {
    const x = s * 1.36, z = -1.35;
    p.add(can(0.105, 2.9, 0.03, 16), white, [x, 1.45, z]).add(lathe([[0, 0], [0.24, 0, 0.04], [0.17, 0.16, 0.06], [0, 0.19]], 16), C.stone, [x, 0, z]).add(ball(0.13, 12), gold, [x, 2.95, z]);
    for (const y of [0.55, 1.05, 1.55, 2.05]) p.add(ring(0.125, 0.09, 0.22, 0.015, 12), red, [x, y, z]);
  });
  for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) p.add(brick(0.262, 0.24, 0.1), (i + j) % 2 ? ink : white, [-1.179 + i * 0.262, 2.37 + j * 0.24, -1.35]);
  for (const y of [2.22, 2.76]) p.add(tube([[-1.36, y, -1.35], [1.36, y, -1.35]], 0.04, 0.04, { sides: 8, smooth: 0 }), red);
  return p;
}
const POLE = [1.36, 2.88, -1.35];
function flag() {
  const p = new Part("Flag"), [x, y, z] = POLE, wave = [[0, -0.16], [0.2, -0.2, 0.1], [0.42, -0.13, 0.1], [0.62, -0.18, 0.02], [0.57, 0.02], [0.64, 0.19, 0.02], [0.42, 0.22, 0.1], [0.2, 0.14, 0.1], [0, 0.17]];
  p.add(can(0.028, 0.44, 0.008, 8), steel, [x, y + 0.14, z]).add(ball(0.045, 8), gold, [x, y + 0.37, z]);
  p.add(plate(wave.map(([a, b, r]) => [-a, b, r]).reverse(), 0.04, 0, { steps: 2, rim: 0 }), C.felt, [x, y + 0.14, z]).add(plate(star(0.11, 0.055, 0.012), 0.065, 0.01, { steps: 1 }), yellow, [x - 0.29, y + 0.15, z]);
  return p;
}
// Where the rear axle is when the truck's middle is at u.
const stand = (u) => { const a = under(u - MID), b = under(u - MID + WB); return { pos: at(u - MID, R + a - 0.01), pitch: Math.atan2(b - a, WB) }; };

export default {
  id: "races", name: "Races",
  spec: () => {
    const axle = wheels(), was = coarse(0.4), far = new Part(), s = stand(START);
    far.join(ground()).join(cars()).join(flag());
    const pose = [-s.pitch * DEG, 48, 0], put = (part, z = 0) => { const v = new Vector3(0, 0, z).applyEuler(new Euler(-s.pitch, YAW, 0, "YXZ")); const m = new Part().join(part); for (const q of m.pieces) q.m.premultiply(turned); far.join(m, [v.x + s.pos[0], v.y + s.pos[1], v.z + s.pos[2]]); };
    const turned = new Matrix4().makeRotationFromEuler(new Euler(pose[0] / DEG, pose[1] / DEG, 0, "YXZ"));
    put(truck(true)); put(wheels(true)); put(wheels(true), WB);
    // Seen from far: what is small is left out.
    far.pieces = far.pieces.filter(({ shape, m }) => { shape.computeBoundingBox(); return shape.boundingBox.getSize(new Vector3()).multiply(new Vector3().setFromMatrixScale(m)).length() > 0.33; });
    const light = far.build(); coarse(was);
    return {
      far: light,
      nodes: {
        ground: { part: ground().join(plinth(C.sand, C.earth)) },
        cars: { from: at(0.43, 0.03), part: cars() },
        flag: { from: POLE, part: flag() },
        truck: {},
        body: { up: "truck", from: [0, 0.3, MID], part: truck() },
        fire: { up: "body", from: [0, 1.78, -0.1], part: flames() },
        front: { up: "truck", from: [0, 0, WB], own: axle, axis: "x" },
        back: { up: "truck", own: axle, axis: "x" },
      },
    };
  },
  live(rig, k) {
    const { truck: car_, body, cars: heap, flag: cloth, fire } = rig.nodes, e = new Euler(), sit = new Spring(0, 2.6, 0.2), nod = new Spring(0, 2.1, 0.22), squash = new Spring(0, 3, 0.25);
    let time = 0, go = -1, u = START, wave = 0, rev = 0, puffed = 0, flap = 0;
    car_.shift = new Vector3(); body.shift = new Vector3();
    const smoke = () => { for (const s of [-1, 1]) { const v = fire.getWorldPosition(new Vector3()); rig.group.worldToLocal(v); k.puff([v.x + DZ * s * 0.34, v.y + 0.1, v.z - DX * s * 0.34], 2, { size: 0.13, color: "#c9ced8", wide: 0.35, up: 1.2 }); } };
    const dust = (n) => { for (const o of [-MID, WB - MID]) for (const s of [-1, 1]) k.puff(at(u + o, 0.2, s * TR), n, { size: 0.2, color: "#d9a066", wide: 1.1, up: 0.6 }); };
    const set = (lift, pitch) => {
      const s = stand(u);
      car_.shift.set(s.pos[0], s.pos[1] + lift, s.pos[2]);
      car_.pose.setFromEuler(e.set(-(s.pitch + pitch), YAW, 0, "YXZ"));
    };
    fire.scale.setScalar(0.001); fire.visible = false; set(0, 0); rig.shape();
    return {
      touch(node) {
        if (node === "flag") { wave = 1.6; k.play("flap", { gain: 0.5 }); }
        if (node === "cars") { squash.kick(5); k.play("crunch", { gain: 0.5 }); }
        sit.kick(-1.4); nod.kick(node === "front" ? -1.8 : 1.1); wave = Math.max(wave, 1);
        if (go >= 0) return void k.play("horn", { gain: 0.45, rate: 1.2 });
        go = 0; rev = 1; k.play("engine", { gain: 0.75 }); smoke();
      },
      step(dt, near) {
        time += dt;
        let lift = 0, pitch = 0, roll = 0, flare = 0;
        const before = u, was = go, passed = (t) => was < t && go >= t;
        if (go >= 0) {
          go += dt;
          // Rev, rear up, leap, land, roll home.
          if (go < 0.45) { flare = 1; roll = dt * 9 * ramp(go, 0.15, 0.45); }
          if (passed(0.25)) smoke();
          if (passed(0.45)) { k.play("wheee", { gain: 0.45 }); dust(3); }
          pitch = 0.56 * ease.inOut(ramp(go, 0.4, 0.9)) * (1 - ease.inOut(ramp(go, 1.0, 1.55)));
          const q = ramp(go, 0.85, 1.6);
          u = START + JUMP * q * (1 - ease.inOut(ramp(go, 2.05, 2.9)));
          lift = Math.sin(PI * q) * 0.55;
          if (go > 0.85 && go < 1.6) { flare = 1; roll = dt * 16; }
          if (passed(1.6)) { sit.kick(-3.4); nod.kick(-2.6); squash.kick(6); k.play("thump", { gain: 0.8 }); k.play("crunch", { gain: 0.45 }); dust(7); k.spark(at(u, 0.3, 0.6), 8, { color: "#ffd75a", fast: 2 }); }
          if (passed(2.05)) k.play("horn", { gain: 0.4 });
          if (go > 2.95) { go = -1; u = START; }
        }
        rev *= Math.exp(-dt * 1.6); wave *= Math.exp(-dt * 1.4); flap += dt * (4 + wave * 6);
        const hard = near + rev * 2.5, s = sit.step(dt), n = nod.step(dt), c = squash.step(dt);
        // The motor shakes it; the springs carry it.
        body.shift.y = clamp(s * 0.5, -0.11, 0.1) + (0.008 + 0.008 * hard) * Math.sin(time * 33) * (go > 0.85 && go < 1.6 ? 0.3 : 1);
        body.pose.setFromEuler(e.set(-n * 0.1, 0, (0.006 + 0.012 * hard) * Math.sin(time * 21)));
        const rock = (0.02 + 0.07 * near) * (go < 0 ? Math.cos(time * 2.4) * 2.4 * dt : 0);
        for (const w of ["front", "back"]) rig.spin(w, rock + roll + (u - before) / R);
        heap.scale.set(1, clamp(1 - c * 0.45, 0.55, 1.3), 1);
        cloth.pose.setFromEuler(e.set(0, Math.sin(flap) * (0.2 + 0.2 * near + wave * 0.35), Math.sin(flap * 1.3) * (0.04 + wave * 0.1)));
        fire.visible = flare > 0; fire.scale.setScalar(flare ? 0.85 + 0.3 * Math.abs(Math.sin(time * 41)) : 0.001);
        puffed -= dt; if (near > 0.5 && go < 0 && puffed < 0) { puffed = 0.55; smoke(); }
        set(lift, pitch);
        rig.awake = true; rig.step(dt);
      },
    };
  },
};
