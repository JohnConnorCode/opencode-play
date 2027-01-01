/* The small living things, as rigs (rig.js), each in its own measures, front toward +z:  const rig = new Rig(bird.spec(), stage.paint), live = bird.live(rig, k)
     live.touch()           it answers at once, with its own movement and sound
     live.step(dt, near)    every picture; near: 0 far away … 1 right in the middle
   Put it with rig.group (position, rotation, scale). k as in a place: play(sound, how), puff(at, n, how); `at` is given in the measures rig.group stands in.
   cloud({ seed, wide }) is no rig: a Part. */
import { C, like } from "./colors.js";
import { Part, plate, tinted, tube } from "./shape.js";
import { at, chance, cut, knob, lay, leaf, mesh, turned } from "./nature.js";
import { Spring, clamp, ease, mix } from "./move.js";
import { Euler, Vector3 } from "./three.js";

const TAU = Math.PI * 2, E = new Euler(), V = new Vector3(), any = (a, b) => a + Math.random() * (b - a);
const pose = (rig, name, x = 0, y = 0, z = 0) => rig.nodes[name].pose.setFromEuler(E.set(x, y, z, "YXZ"));
const shift = (rig, name, x = 0, y = 0, z = 0) => (rig.nodes[name].shift ||= new Vector3()).set(x, y, z);
const done = (rig, dt) => { rig.awake = true; rig.step(dt); };
const spring = (stiff, calm) => new Spring(0, stiff, calm);
const push = (s, v, most = v) => { s.v = clamp(s.v + v, -Math.abs(most), Math.abs(most)); };
const puff = (rig, k, x, y, z, n, how) => { rig.group.updateMatrix(); k.puff(V.set(x, y, z).applyMatrix4(rig.group.matrix).toArray(), n, how); };

// ---------- shapes ----------
const ball = (p, paint, c, size, n = 3, turn) => lay(p, knob(n, { swell: 0 }), paint, at(c, turn, size));
// A cap or belt of a ball of radius 1, between two angles from its underside: two colours meet in a clean line.
const dome = (seg, a, b, rows) => turned(seg, () => [...Array(rows + 1)].map((_, i) => { const t = a + ((b - a) * i) / rows; return [Math.sin(t) < 1e-3 ? 0 : Math.sin(t), -Math.cos(t)]; }), { box: [0.7, 0.7, 0.7], r: 0.6 });
/** An egg of two colours: `under` covers it up to the angle `line`, round an axis that leans by `lean` degrees. */
function egg(p, over, under, c, size, line, lean, seg = 24, rows = [5, 8]) {
  const m = at(c, [0, 0, 0], size).multiply(at([0, 0, 0], [lean, 0, 0]));
  lay(p, dome(seg, 0, line, rows[0]), under, m); lay(p, dome(seg, line, Math.PI, rows[1]), over, m.clone());
}
const pipe = (p, paint, points, r0, r1 = r0, sides = 6, smooth = 3) => p.add(tube(points, r0, r1, { sides, smooth }), paint);
// A flat shape lying level: outline [x, back] round against the clock.
const flat = (p, paint, outline, thick, c = [0, 0, 0], turn = [0, 0, 0], size = 1, rim = Math.min(thick * 0.3, 0.005)) => lay(p, plate(outline, thick, rim, { steps: 2, rim: 1 }), paint, at(c, turn, size).multiply(at([0, 0, 0], [-90, 0, 0])));
// An eye: white, pupil, and the light in it. look: the way it looks.
function eye(p, c, look, r, white = true) {
  const d = new Vector3(...look).normalize(), to = (out, up = 0, side = 0) => new Vector3(...c).addScaledVector(d, out).add(V.set(side, up, 0)).toArray();
  if (white) ball(p, C.white, c, r, 2);
  ball(p, C.ink, white ? to(r * 0.58) : c, r * (white ? 0.62 : 1), 2);
  ball(p, C.lamp, white ? to(r * 1.14, r * 0.24, -r * 0.18) : to(r * 0.86, r * 0.34, -r * 0.3), r * (white ? 0.2 : 0.3), 1);
}

// ---------- bird ----------
const WING = [[0, -0.07, 0.02], [0.13, -0.09, 0.05], [0.27, -0.035, 0.03], [0.3, 0.03, 0.02], [0.22, 0.045, 0.01], [0.2, 0.09, 0.02], [0.14, 0.07, 0.01], [0.09, 0.12, 0.02], [0, 0.085, 0.02]];
export const bird = {
  id: "bird", name: "Bird",
  spec({ color = C.blue } = {}) {
    const body = new Part(), head = new Part(), wing = new Part();
    egg(body, color, C.cream, [0, 0.215, 0], [0.165, 0.16, 0.2], 1.45, -38);
    for (const [x, lift, long] of [[-0.05, 0.35, 0.16], [0, 0.55, 0.2], [0.05, 0.35, 0.16]]) lay(body, leaf(), x ? C.sky : color, at([x, 0.25, -0.15], [-90 + lift * 50, x * 260, 0], [long * 0.9, long, long * 0.9]));
    for (const s of [-1, 1]) {
      pipe(body, C.orange, [[s * 0.055, 0.1, 0.01], [s * 0.065, 0.016, 0.025]], 0.017, 0.015, 6, 0);
      for (const t of [-0.55, 0, 0.55]) ball(body, C.orange, [s * 0.065 + t * 0.03, 0.012, 0.055], [0.014, 0.012, 0.04], 1, [0, t * 55, 0]);
    }
    egg(head, color, C.cream, [0, 0.385, 0.085], [0.128, 0.122, 0.122], 1.25, -55, 22, [4, 7]);
    for (const s of [-1, 1]) eye(head, [s * 0.062, 0.41, 0.178], [s * 0.3, 0.05, 1], 0.04);
    lay(head, turned(10, () => [[0.048, -0.01], [0.034, 0.038], [0, 0.092]]), C.orange, at([0, 0.368, 0.194], [95, 0, 0], [1, 1, 0.72]));
    lay(head, turned(10, () => [[0.03, -0.01], [0, 0.055]]), C.deep, at([0, 0.346, 0.192], [106, 0, 0], [1, 1, 0.6]));
    for (const [z, long, lean] of [[0.1, 0.11, -15], [0.06, 0.09, -45]]) lay(head, leaf(), C.sky, at([0, 0.485, z], [lean, 0, 0], long));
    const hinge = [0.14, 0.26, 0.015];
    flat(wing, color, WING, 0.026, hinge);
    flat(wing, C.sky, WING.map(([x, y, r]) => [0.012 + x * 0.62, y * 0.64 - 0.008, r * 0.6]), 0.036, hinge);
    return { pulls: [], nodes: { body: { from: [0, 0.2, 0], part: body }, head: { up: "body", from: [0, 0.31, 0.06], part: head }, wingL: { up: "body", from: hinge, part: wing }, wingR: { up: "body", from: [-0.14, 0.26, 0.015], like: "wingL" } } };
  },
  live(rig, k) {
    const lift = spring(2.2, 0.42), open = spring(2.6, 0.75), look = spring(2.2, 0.55), nod = spring(3, 0.4), tip = spring(2, 0.6);
    let time = any(0, 9), beat = 0, flap = 0, flight = null, turnIn = 1, hopIn = any(3, 6), call = 0;
    const api = {
      /** In an arc from one place to another (in the measures rig.group stands in), then it sits. */
      fly(from, to, seconds = 2) {
        const a = new Vector3(...(from.toArray?.() || from)), b = new Vector3(...(to.toArray?.() || to));
        flight = { a, b, t: 0, seconds: Math.max(0.4, seconds), rise: 0.25 + a.distanceTo(b) * 0.22, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
        rig.group.position.copy(a); k.play("flutter", { gain: 0.35 });
      },
      get flying() { return !!flight; },
      sit() { if (flight) { flight = null; push(lift, -0.9); } flap = 0; },
      /** A little jump on the spot. */
      hop(high = 1.3) { push(lift, high, 2.6); push(nod, high * 2, 5); },
      touch() {
        k.play(call++ % 2 ? "flutter" : "birds", { gain: 0.45, rate: 1 + any(-0.08, 0.12) });
        if (!flight) { api.hop(2.4); flap = 0.9; push(open, 6, 12); push(tip, 3, 6); }
        push(look, any(-6, 6), 9);
      },
      step(dt, near = 1) {
        time += dt; flap = Math.max(0, flap - dt);
        let wing = 0, pitch = 0;
        if (flight) {
          const f = flight; f.t += dt; const u = clamp(f.t / f.seconds), e = ease.inOut(u);
          rig.group.position.lerpVectors(f.a, f.b, e); rig.group.position.y += f.rise * 4 * e * (1 - e);
          const d = ((f.yaw - rig.group.rotation.y + Math.PI * 3) % TAU) - Math.PI; rig.group.rotation.y += d * (1 - Math.exp(-dt * 10));
          pitch = -0.35 * Math.cos(e * Math.PI) * Math.sin(u * Math.PI);
          if (u >= 1) { flight = null; push(lift, -1.1); push(nod, 3); }
        }
        const flying = !!flight || flap > 0;
        open.to = flying ? 1 : 0; const o = clamp(open.step(dt), -0.05, 1.08);
        if (flying) { // Up slowly, down fast; three beats, then a glide.
          beat += dt;
          const round = beat % 1.15, gliding = flight && round > 0.82, p = (round / 0.273) % 1;
          wing = gliding ? 0.14 + 0.03 * Math.sin(time * 9) : p < 0.62 ? mix(-0.6, 0.95, ease.inOut(p / 0.62)) : mix(0.95, -0.6, ease.inOut((p - 0.62) / 0.38));
        } else beat = 0;
        if ((turnIn -= dt) < 0) { turnIn = any(1.2, 3.4); look.to = any(-0.8, 0.8) * (0.3 + 0.7 * near); if (Math.random() < 0.4) push(tip, 2.5, 6); }
        if (!flying && near > 0.3 && (hopIn -= dt) < 0) { hopIn = any(3.5, 7); api.hop(0.9); }
        const y = lift.step(dt), up = Math.max(0, y), squash = Math.min(0, y) * 0.9 + (k.calm ? 0 : 0.014 * Math.sin(time * 3.1));
        shift(rig, "body", 0, up, 0); rig.nodes.body.scale.set(1 - squash * 0.5, 1 + squash, 1 - squash * 0.5);
        pose(rig, "body", pitch - tip.step(dt) * 0.12, 0, 0);
        pose(rig, "head", -pitch * 0.6 + nod.step(dt) * 0.12, look.step(dt) * (1 - clamp(o)), 0.1 * look.x * (1 - clamp(o)));
        // Folded: swept back along its side and hanging. Open: level, and it beats.
        const sweep = mix(1.72, 0.04, o), fold = mix(-0.16, wing, o), roll = mix(-1.35, 0, o);
        pose(rig, "wingL", roll, sweep, fold); pose(rig, "wingR", roll, -sweep, -fold);
        done(rig, dt);
      },
    };
    return api;
  },
};

// ---------- butterfly ----------
const LOBES = [[0.006, -0.03, 0.01], [0.09, -0.17, 0.05], [0.22, -0.18, 0.04], [0.23, -0.08, 0.05], [0.13, -0.008, 0.01], [0.19, 0.05, 0.04], [0.16, 0.15, 0.05], [0.07, 0.15, 0.04], [0.006, 0.04, 0.01]];
const round8 = (r) => [...Array(8)].map((_, i) => [Math.cos((i / 8) * TAU) * r, Math.sin((i / 8) * TAU) * r, r * 0.5]);
export const butterfly = {
  id: "butterfly", name: "Butterfly",
  spec({ color = C.orange } = {}) {
    const body = new Part(), wing = new Part();
    ball(body, C.navy, [0, 0, -0.045], [0.028, 0.028, 0.11], 3);
    ball(body, C.navy, [0, 0.008, 0.075], 0.038, 2);
    for (const s of [-1, 1]) { eye(body, [s * 0.026, 0.016, 0.102], [s, 0.2, 1], 0.015, false); pipe(body, C.navy, [[s * 0.012, 0.035, 0.085], [s * 0.04, 0.11, 0.12], [s * 0.07, 0.13, 0.15]], 0.007, 0.006, 5, 3); ball(body, color, [s * 0.072, 0.132, 0.153], 0.017, 1); }
    const hinge = [0.012, 0.012, 0];
    flat(wing, C.navy, LOBES, 0.018, hinge);
    flat(wing, color, LOBES.map(([x, y, r]) => [0.014 + x * 0.82, y * 0.82 - 0.002, r * 0.8]), 0.026, hinge);
    for (const [x, back, r, paint] of [[0.155, -0.115, 0.036, C.cream], [0.11, 0.095, 0.03, C.cream], [0.105, -0.1, 0.016, C.navy]]) flat(wing, paint, round8(r), 0.034, [hinge[0] + x, hinge[1], back]);
    return { pulls: [], nodes: { body: { part: body }, wingL: { up: "body", from: hinge, part: wing }, wingR: { up: "body", from: [-0.012, 0.012, 0], like: "wingL" } } };
  },
  live(rig, k) {
    const lift = spring(1.3, 0.55), whirl = spring(0.8, 0.9);
    let time = any(0, 20), beat = 0, fuss = 0, from = 0;
    return {
      touch() { k.play("flutter", { gain: 0.35, rate: 1.25 + any(-0.1, 0.1) }); fuss = 1.6; push(lift, 2.6, 3.5); whirl.to = from += TAU * (Math.random() < 0.5 ? -1 : 1); },
      step(dt, near = 1) {
        fuss = Math.max(0, fuss - dt); const quick = 1 + Math.min(1, fuss) * 0.8;
        time += dt * quick; beat += dt * TAU * (3.6 + 1.1 * Math.sin(time * 1.7)) * quick;
        const wide = (0.25 + 0.75 * near) * (k.calm ? 0.3 : 1), flapping = Math.sin(beat), turn = whirl.step(dt);
        const x = (0.34 * Math.sin(time * 0.83) + 0.13 * Math.sin(time * 2.1)) * wide + 0.18 * Math.sin(turn), z = (0.27 * Math.cos(time * 0.67) + 0.1 * Math.sin(time * 1.9)) * wide + 0.18 * (Math.cos(turn) - 1);
        const vx = 0.28 * Math.cos(time * 0.83) + 0.27 * Math.cos(time * 2.1), vz = -0.18 * Math.sin(time * 0.67) + 0.19 * Math.cos(time * 1.9);
        shift(rig, "body", x, (0.13 * Math.sin(time * 1.3) + 0.05 * Math.sin(time * 3.7)) * wide - 0.035 * flapping + lift.step(dt), z);
        pose(rig, "body", -0.35 + 0.14 * flapping, Math.atan2(vx, vz) + turn, 0.12 * Math.sin(time * 2.6));
        const a = 0.32 + 0.82 * flapping; pose(rig, "wingL", 0, 0, a); pose(rig, "wingR", 0, 0, -a);
        done(rig, dt);
      },
    };
  },
};

// ---------- bee ----------
const BEEWING = [[0.004, -0.012, 0.005], [0.05, -0.045, 0.03], [0.125, -0.035, 0.03], [0.145, 0.005, 0.03], [0.11, 0.04, 0.03], [0.04, 0.03, 0.02]];
export const bee = {
  id: "bee", name: "Bee",
  spec() {
    const body = new Part();
    const m = at([0, 0, -0.035], [0, 0, 0], [0.085, 0.082, 0.118]).multiply(at([0, 0, 0], [90, 0, 0])), cuts = [0, 0.62, 1.05, 1.5, 1.95, Math.PI];
    for (let i = 0; i < 5; i++) lay(body, dome(22, cuts[i], cuts[i + 1], i === 4 ? 5 : 2), i % 2 ? C.ink : C.yellow, m.clone()); // Its stripes.
    lay(body, turned(8, () => [[0.022, 0], [0, 0.055]]), C.ink, at([0, 0, -0.148], [-90, 0, 0]));
    ball(body, C.yellow, [0, 0.012, 0.1], 0.07, 4);
    for (const s of [-1, 1]) {
      eye(body, [s * 0.033, 0.028, 0.158], [s * 0.25, 0.1, 1], 0.024);
      pipe(body, C.ink, [[s * 0.025, 0.07, 0.12], [s * 0.045, 0.13, 0.14], [s * 0.065, 0.14, 0.175]], 0.008, 0.007, 5, 3); ball(body, C.ink, [s * 0.067, 0.14, 0.178], 0.017, 1);
      for (const z of [0.035, -0.035]) pipe(body, C.ink, [[s * 0.045, -0.06, z], [s * 0.065, -0.11, z + 0.015]], 0.009, 0.008, 5, 0);
    }
    pipe(body, C.ink, [[-0.022, -0.012, 0.166], [0, -0.025, 0.171], [0.022, -0.012, 0.166]], 0.0055, 0.0055, 5, 3);
    // Two clear wings with a vein in each.
    const wing = (s) => {
      const p = new Part(), o = BEEWING.map(([x, y, r]) => [x * s, y, r]);
      flat(p, C.white, s > 0 ? o : o.reverse(), 0.012, [s * 0.022, 0.074, -0.01]);
      pipe(p, C.sky, [[s * 0.022, 0.08, -0.004], [s * 0.092, 0.082, 0.002], [s * 0.142, 0.08, -0.01]], 0.005, 0.003, 4, 2);
      return p;
    };
    return { pulls: [], nodes: { body: { part: body }, wingL: { up: "body", from: [0.022, 0.074, -0.01], glass: wing(1) }, wingR: { up: "body", from: [-0.022, 0.074, -0.01], glass: wing(-1) } } };
  },
  live(rig, k) {
    const lift = spring(2, 0.45), loop = spring(0.75, 0.9);
    let time = any(0, 20), buzz = 0, gone = 0;
    return {
      touch() { k.play("buzz", { gain: 0.35, rate: 1.1 + any(-0.1, 0.15) }); buzz = 1.7; push(lift, 2.4, 3.2); loop.to = gone += TAU; },
      step(dt, near = 1) {
        time += dt; buzz = Math.max(0, buzz - dt);
        const wide = (0.3 + 0.7 * near) * (k.calm ? 0.3 : 1), a = loop.step(dt), h = lift.step(dt);
        shift(rig, "body", (0.16 * Math.sin(time * 0.9) + 0.05 * Math.sin(time * 2.7)) * wide + 0.28 * Math.sin(a), (0.05 * Math.sin(time * 3.2) + 0.02 * Math.sin(time * 7.3)) * wide + h + 0.12 * Math.sin(a * 2), 0.11 * Math.cos(time * 0.7) * wide + 0.28 * (Math.cos(a) - 1));
        pose(rig, "body", -h * 0.8 + 0.06 * Math.sin(time * 3.2), 0.5 * Math.sin(time * 0.6) * wide + a, 0.1 * Math.sin(time * 2.1) - Math.sin(a) * 0.35);
        const w = 0.3 + (buzz > 0 ? 0.65 : 0.5) * Math.sin(time * TAU * (buzz > 0 ? 17 : 11));
        pose(rig, "wingL", 0, 0.3, w); pose(rig, "wingR", 0, -0.3, -w);
        done(rig, dt);
      },
    };
  },
};

// ---------- fish ----------
export const fish = {
  id: "fish", name: "Fish",
  spec({ color = C.orange } = {}) {
    const body = new Part(), tail = new Part();
    egg(body, color, C.cream, [0, 0, 0.03], [0.095, 0.14, 0.23], 1.2, -8, 24, [5, 9]);
    for (const s of [-1, 1]) {
      eye(body, [s * 0.074, 0.035, 0.15], [s, 0.12, 0.55], 0.038);
      lay(body, leaf(), C.yellow, at([s * 0.088, -0.035, 0.05], [-115, s * 28, 0], [0.085, 0.12, 0.085]));
      pipe(body, C.deep, [[s * 0.082, 0.07, 0.085], [s * 0.1, 0, 0.065], [s * 0.082, -0.07, 0.085]], 0.007, 0.007, 5, 4); // The gills.
    }
    ball(body, C.pink, [0, -0.02, 0.254], [0.036, 0.022, 0.02], 2);
    lay(body, plate([[-0.1, 0, 0.01], [0.08, 0, 0.01], [-0.02, 0.1, 0.035], [-0.11, 0.11, 0.02]], 0.022, 0.008, { steps: 2, rim: 1 }), C.yellow, at([0, 0.128, 0.02], [0, -90, 0]));
    lay(tail, turned(16, () => [[0, -0.02], [0.078, 0], [0.056, 0.08], [0.03, 0.15], [0, 0.165]], { box: [0.05, 0.08, 0.05], r: 0.04, mid: [0, 0.07, 0] }), color, at([0, 0, -0.14], [-90, 0, 0], [0.82, 1, 1.25]));
    lay(tail, plate([[0, -0.025, 0.01], [0.1, -0.12, 0.04], [0.16, -0.11, 0.02], [0.09, 0, 0.03], [0.16, 0.11, 0.02], [0.1, 0.12, 0.04], [0, 0.025, 0.01]], 0.024, 0.009, { steps: 2, rim: 1 }), C.yellow, at([0, 0, -0.27], [0, 90, 0]));
    return { pulls: [], nodes: { body: { part: body }, tail: { up: "body", from: [0, 0, -0.15], part: tail } } };
  },
  live(rig, k) {
    const roll = spring(1.6, 0.5), wag = spring(2.4, 0.3);
    let time = any(0, 20), angle = any(0, TAU), jump = -1;
    const centre = new Vector3(), head = new Vector3(), H = 0.75, L = 0.85, R = 0.2, path = (u) => (u < 0.12 ? -0.1 * Math.sin((u / 0.12) * Math.PI) : 4 * H * ((u - 0.12) / 0.88) * (1 - (u - 0.12) / 0.88));
    const water = (x, z, n, size, wide) => puff(rig, k, x, 0.02, z, n, { color: "#dff6ff", size, wide });
    const api = {
      jump() {
        if (jump >= 0) { push(roll, 7, 9); push(wag, 8, 10); return; }
        jump = 0; head.set(Math.cos(angle), 0, -Math.sin(angle)); push(wag, 7, 10);
      },
      touch() { k.play("plop", { gain: 0.45, rate: 1 + any(-0.1, 0.1) }); water(rig.nodes.body.position.x, rig.nodes.body.position.z, 4, 0.09, 0.6); api.jump(); },
      step(dt, near = 1) {
        time += dt;
        let y = -0.045 + 0.012 * Math.sin(time * 1.7), along = 0, pitch = 0, late = 0;
        if (jump >= 0) {
          const was = jump; jump += dt / 1.3;
          const u = clamp(jump), slope = (v) => -Math.atan2((path(clamp(v + 0.02)) - path(clamp(v - 0.02))) / 0.04, L * 1.6) * clamp(v * 9) * clamp((1 - v) * 7);
          along = L * ease.inOut(clamp((u - 0.1) / 0.9)); y += path(u); pitch = slope(u); late = slope(u - 0.13) - pitch; // The tail follows the same way, a little later.
          if (was < 0.93 && jump >= 0.93) { k.play("splash", { gain: 0.4 }); water(centre.x + Math.sin(angle) * R + head.x * L, centre.z + Math.cos(angle) * R + head.z * L, 7, 0.13, 1.2); }
          if (jump >= 1) { jump = -1; centre.addScaledVector(head, L); along = 0; }
        } else { angle += dt * (0.55 + 0.25 * near); centre.multiplyScalar(Math.exp(-dt * 0.9)); }
        const swim = Math.sin(time * 6.5 * (jump >= 0 ? 2 : 1));
        shift(rig, "body", centre.x + Math.sin(angle) * R + head.x * along, y, centre.z + Math.cos(angle) * R + head.z * along);
        pose(rig, "body", pitch, angle + Math.PI / 2 + 0.05 * swim, roll.step(dt));
        pose(rig, "tail", late * 1.5 + (jump >= 0 ? 0.06 * swim : 0), 0.4 * swim + wag.step(dt) * 0.25, 0);
        done(rig, dt);
      },
    };
    return api;
  },
};

// ---------- duck ----------
export const duck = {
  id: "duck", name: "Duck",
  spec({ color = C.yellow } = {}) {
    const body = new Part(), head = new Part(), tail = new Part();
    ball(body, color, [0, 0.085, -0.02], [0.19, 0.15, 0.25], 6);
    ball(body, color, [0, 0.13, 0.11], [0.13, 0.13, 0.12], 4);
    for (const s of [-1, 1]) {
      lay(body, leaf(), C.gold, at([s * 0.162, 0.13, 0.08], [-97, s * 6, s * -12], [0.2, 0.27, 0.22]));
      lay(body, leaf(), color, at([s * 0.172, 0.165, 0.06], [-92, s * 9, s * -18], [0.14, 0.2, 0.18]));
    }
    ball(head, color, [0, 0.33, 0.165], [0.122, 0.118, 0.122], 5);
    ball(head, color, [0, 0.235, 0.14], [0.085, 0.11, 0.08], 3);
    for (const s of [-1, 1]) eye(head, [s * 0.064, 0.362, 0.262], [s * 0.45, 0.1, 1], 0.033);
    ball(head, C.orange, [0, 0.305, 0.29], [0.062, 0.022, 0.085], 3); ball(head, C.deep, [0, 0.282, 0.278], [0.048, 0.015, 0.066], 2);
    for (const s of [-1, 1]) ball(head, C.deep, [s * 0.018, 0.325, 0.318], [0.007, 0.006, 0.01], 1);
    for (const [x, l, lean] of [[0, 0.085, -20], [0.012, 0.065, -55]]) lay(head, leaf(), color, at([x, 0.435, 0.15], [lean, 0, -x * 900], l));
    for (const [x, long] of [[-0.035, 0.13], [0, 0.17], [0.035, 0.13]]) lay(tail, leaf(), color, at([x, 0.1, -0.235], [-52, x * 500, 0], [long * 1.1, long, long * 1.3]));
    return { pulls: [], nodes: { body: { from: [0, 0.05, 0], part: body }, head: { up: "body", from: [0, 0.19, 0.12], part: head }, tail: { up: "body", from: [0, 0.12, -0.22], part: tail } } };
  },
  live(rig, k) {
    const lift = spring(1.9, 0.4), nod = spring(2.3, 0.45), wag = spring(3.2, 0.22), rock = spring(1.4, 0.3);
    let time = any(0, 20), dipIn = any(2, 4), dip = 0, wagIn = 1.5, glad = 0;
    return {
      touch() { k.play("quack", { gain: 0.5, rate: 1 + any(-0.08, 0.14) }); glad = 1.2; dip = 0; push(lift, 1.6, 2.2); push(nod, -5, 8); push(wag, 9, 12); push(rock, any(-2, 2), 3); puff(rig, k, rig.nodes.body.position.x, 0.02, rig.nodes.body.position.z, 5, { color: "#dff6ff", size: 0.08, wide: 0.8 }); },
      step(dt, near = 1) {
        time += dt; glad = Math.max(0, glad - dt); dip = Math.max(0, dip - dt);
        if ((dipIn -= dt) < 0) { dipIn = any(4, 7); if (near > 0.3 && !glad) dip = 1.5; }
        if ((wagIn -= dt) < 0) { wagIn = any(1.8, 4); push(wag, 6 * (0.3 + near), 9); }
        nod.to = dip > 0.35 ? 1 : glad > 0.5 ? -0.3 : 0;
        const d = nod.step(dt), h = lift.step(dt), wide = k.calm ? 0.2 : 0.4 + 0.6 * near, a = time * 0.42;
        shift(rig, "body", Math.sin(a) * 0.16 * wide, Math.max(-0.05, h) + 0.012 * Math.sin(time * 2.4) - 0.025 * clamp(d), Math.cos(a) * 0.16 * wide);
        pose(rig, "body", 0.035 * Math.sin(time * 2.4 + 1) + d * 0.28, Math.cos(a) * 0.55 * wide, 0.05 * Math.sin(time * 1.6) + rock.step(dt) * 0.3);
        pose(rig, "head", d * 1.3 + 0.04 * Math.sin(time * 4.8), 0.25 * Math.sin(time * 0.7) * (1 - clamp(d)), 0);
        pose(rig, "tail", -0.12 * clamp(d), wag.step(dt) * 0.35, 0);
        done(rig, dt);
      },
    };
  },
};

// ---------- whale ----------
// Its shape along z: [z, half as wide, height of the middle].
const WHALE = [[-0.98, 0.17, 0.02], [-0.85, 0.25, 0.01], [-0.65, 0.36, 0], [-0.42, 0.47, 0], [-0.18, 0.56, 0], [0.08, 0.62, 0], [0.34, 0.63, 0], [0.6, 0.6, -0.01], [0.82, 0.52, -0.02], [0.99, 0.41, -0.03], [1.11, 0.27, -0.04], [1.17, 0.14, -0.045], [1.19, 0, -0.05]];
const girth = (z) => { let i = 0; while (i < WHALE.length - 2 && z > WHALE[i + 1][0]) i++; const [a, b] = [WHALE[i], WHALE[i + 1]], t = clamp((z - a[0]) / (b[0] - a[0])); return [mix(a[1], b[1], t), mix(a[2], b[2], t)]; };
const HIGH = 0.84, BELLY = (z) => 1.45 * ease.inOut(clamp((z + 0.75) / 0.85)) + 0.05;
// A point of its skin: round = angle from underneath, toward its left.
const hide = (z, round, out = 0, [w, y] = girth(z)) => [Math.sin(round) * (w + out), y - Math.cos(round) * (w * HIGH + out), z];
function hull(cols, round, out = () => 0) {
  const P = [], faces = [], n = cols + 1;
  for (const [z, w, y] of WHALE) for (let j = 0; j < n; j++) P.push(hide(z, round(z, j / cols), out(j / cols, w), [w, y]));
  for (let i = 0; i < WHALE.length - 1; i++) for (let j = 0; j < cols; j++) { const a = i * n + j, b = a + 1, c = a + n, e = c + 1; faces.push([a, b, c], [b, e, c]); }
  return mesh(P, [faces], 0, { box: [0.42, 0.34, 0.8], r: 0.3, mid: [0, 0, 0.1] });
}
const FLIPPER = [[0, -0.12, 0.05], [0.22, -0.1, 0.1], [0.44, 0.08, 0.09], [0.46, 0.2, 0.06], [0.33, 0.21, 0.08], [0.14, 0.13, 0.08], [0, 0.13, 0.05]];
const FLUKE = [[0, -0.07, 0.03], [0.16, -0.035, 0.1], [0.42, 0.08, 0.12], [0.6, 0.27, 0.03], [0.4, 0.3, 0.1], [0.17, 0.26, 0.1], [0, 0.14, 0.02]];
const sided = (outline, s) => (s > 0 ? outline : outline.map(([x, y, r]) => [-x, y, r]).reverse());
// The show: how high the whale is and how its nose dips. It gathers itself, comes up, blows, and goes down, the tail last.
const UP = [[0, 0.02], [0.25, -0.14], [0.75, 0.38], [1.35, 0.34], [1.85, -0.08], [2.3, -0.8], [2.75, -1], [3.3, -0.5], [4, 0.02]], NOSE = [[0, 0], [0.25, -0.05], [0.75, -0.16], [1.3, 0], [1.8, 0.45], [2.3, 0.75], [2.8, 0.25], [3.4, -0.18], [4, 0]];
const read = (list, t) => { let i = 0; while (i < list.length - 2 && t > list[i + 1][0]) i++; const [a, b] = [list[i], list[i + 1]]; return mix(a[1], b[1], ease.inOut(clamp((t - a[0]) / (b[0] - a[0])))); };
export const whale = {
  id: "whale", name: "Whale",
  spec({ color = C.blue } = {}) {
    const body = new Part(), fins = new Part(), tail = new Part(), fluke = new Part(), dark = like(color, "#1f5fae");
    body.add(hull(32, (z, u) => BELLY(z) + u * (TAU - 2 * BELLY(z))), color);
    body.add(hull(36, (z, u) => -BELLY(z) + u * 2 * BELLY(z), (u, w) => -0.05 * w * (0.5 - 0.5 * Math.cos(u * TAU * 7)) ** 0.6 * Math.sin(u * Math.PI) ** 0.3), C.cream); // The belly, in grooves.
    ball(body, color, [0, 0.02, -0.98], [0.172, 0.145, 0.1], 3);
    for (const s of [-1, 1]) {
      const [x, y, z] = hide(0.8, s * 2.05, -0.012);
      ball(body, dark, [x * 0.985, y, z], [0.05, 0.096, 0.096], 2);
      eye(body, [x * 1.04, y, z + 0.008], [s, 0.05, 0.6], 0.064);
      pipe(body, C.ink, [0.42, 0.62, 0.82, 0.99, 1.11, 1.17].map((v) => hide(v, s * (BELLY(v) + (v < 0.5 ? 0.09 : 0.015)), 0.004)), 0.011, 0.015, 6, 2); // Its smile.
    }
    const top = girth(0.42)[0] * HIGH;
    lay(body, turned(16, () => [[0.115, -0.03], [0.095, 0.022], [0.062, 0.034], [0.04, 0.006], [0, 0.004]], { tube: [0.09, 0.03] }), dark, at([0, top, 0.42]));
    ball(body, C.ink, [0, top + 0.008, 0.42], [0.042, 0.012, 0.05], 2);
    for (const s of [-1, 1]) flat(fins, dark, sided(FLIPPER, s), 0.075, [s * 0.5, -0.2, 0.3], [0, s * -12, s * -24], 1, 0.018);
    lay(tail, turned(24, () => [[0, -0.14], [0.17, -0.06], [0.178, 0.05], [0.13, 0.3], [0.085, 0.52], [0.062, 0.62], [0, 0.65]], { box: [0.1, 0.3, 0.1], r: 0.08, mid: [0, 0.2, 0] }), color, at([0, 0.02, -0.95], [-83, 0, 0], [1.05, 1, 0.82]));
    for (const s of [-1, 1]) flat(fluke, color, sided(FLUKE, s), 0.072, [s * 0.008, 0.095, -1.55], [0, 0, s * 8], 1, 0.016); // The tail, in two halves.
    ball(fluke, color, [0, 0.095, -1.57], [0.08, 0.055, 0.11], 3);
    return { pulls: [], nodes: { body: { part: body }, fins: { up: "body", from: [0, -0.2, 0.3], part: fins }, tail: { up: "body", from: [0, 0.02, -0.95], part: tail }, fluke: { up: "tail", from: [0, 0.09, -1.53], part: fluke } } };
  },
  live(rig, k) {
    const bob = spring(0.9, 0.6), wave = spring(1.6, 0.3), roll = spring(1.1, 0.4);
    let time = any(0, 20), show = -1, spoutIn = any(5, 9);
    const hole = () => 0.55 + rig.nodes.body.position.y;
    const blow = (n) => { puff(rig, k, 0, hole(), 0.42, n, { color: "#ffffff", size: 0.2, wide: 0.45, up: 2.6 }); puff(rig, k, 0, hole() + 0.4, 0.42, n, { color: "#eaf8ff", size: 0.14, wide: 1, up: 1.4 }); };
    return {
      touch() {
        k.play("splash", { gain: 0.55, rate: 0.8 }); push(wave, 4, 6); push(roll, any(-1.2, 1.2), 2);
        if (show < 0) { show = 0; push(bob, -0.7, 0.9); }
        else { push(bob, 0.8, 1.2); if (show > 0.5 && show < 1.8) blow(5); }
      },
      step(dt, near = 1) {
        time += dt;
        if (show >= 0) {
          const was = show; show += dt;
          if (was < 0.85 && show >= 0.85) { blow(9); k.play("spray", { gain: 0.45 }); }
          if (was < 2.35 && show >= 2.35) { k.play("splosh", { gain: 0.4, rate: 0.75 }); puff(rig, k, 0, 0.02, -0.9, 10, { color: "#dff6ff", size: 0.24, wide: 1.8 }); }
          if (show > 4) show = -1;
        } else if (near > 0.4 && (spoutIn -= dt) < 0) { spoutIn = any(7, 12); puff(rig, k, 0, hole(), 0.42, 4, { color: "#ffffff", size: 0.13, wide: 0.3, up: 1.6 }); }
        const y = show < 0 ? 0.02 : read(UP, show), nose = show < 0 ? 0 : read(NOSE, show), idle = k.calm ? 0.3 : 0.45 + 0.55 * near, w = wave.step(dt);
        shift(rig, "body", 0, y + bob.step(dt) + 0.035 * Math.sin(time * 1.25) * idle, 0);
        pose(rig, "body", nose + 0.025 * Math.sin(time * 1.25 + 1) * idle, 0.05 * Math.sin(time * 0.5) * idle, roll.step(dt) * 0.25);
        pose(rig, "fins", 0.16 * Math.sin(time * 1.9) * idle + w * 0.25 - nose * 0.4, 0, 0);
        // As the nose goes down the tail comes up, and it beats as it sinks.
        const beat = 0.16 * Math.sin(time * 1.9 - 1.1) * idle + w * 0.2 + (show > 1.6 && show < 3 ? 0.24 * Math.sin((show - 1.6) * 9) * Math.sin(((show - 1.6) / 1.4) * Math.PI) : 0);
        pose(rig, "tail", beat + Math.max(0, nose) * 0.45, 0, 0); pose(rig, "fluke", beat * 0.9 - Math.max(0, nose) * 0.2, 0, 0);
        done(rig, dt);
      },
    };
  },
};

// ---------- rabbit ----------
export const rabbit = {
  id: "rabbit", name: "Rabbit",
  spec({ color = like(C.cream, "#e9d3b4") } = {}) {
    const body = new Part(), head = new Part(), ears = new Part();
    ball(body, color, [0, 0.2, -0.04], [0.165, 0.18, 0.2], 4);
    ball(body, C.cream, [0, 0.19, 0.075], [0.105, 0.13, 0.095], 2);
    for (const s of [-1, 1]) {
      ball(body, color, [s * 0.115, 0.135, -0.08], [0.085, 0.12, 0.13], 2);
      ball(body, C.cream, [s * 0.12, 0.033, 0.05], [0.055, 0.036, 0.125], 2);
      pipe(body, color, [[s * 0.065, 0.2, 0.1], [s * 0.07, 0.04, 0.165]], 0.042, 0.036, 6, 0);
      ball(body, C.cream, [s * 0.07, 0.033, 0.19], [0.045, 0.035, 0.058], 2);
    }
    lay(body, knob(2, { lumps: 9, swell: 0.3 }), C.white, at([0, 0.2, -0.245], [0, 0, 0], 0.078));
    ball(head, color, [0, 0.45, 0.085], [0.14, 0.13, 0.128], 4);
    for (const s of [-1, 1]) {
      eye(head, [s * 0.078, 0.475, 0.183], [s * 0.5, 0.1, 1], 0.031, false);
      ball(head, C.cream, [s * 0.038, 0.408, 0.19], [0.047, 0.037, 0.036], 2);
      for (const d of [-0.014, 0.016]) head.add(tube([[s * 0.06, 0.41, 0.2], [s * 0.17, 0.41 + d * 2, 0.19]], 0.0045, 0.0035, { sides: 4, smooth: 0, caps: false }), C.cream);
      const m = at([s * 0.062, 0.54, 0.065], [-8, s * -14, s * -13]);
      lay(ears, knob(3, { swell: 0 }), color, m.clone().multiply(at([0, 0.14, 0], [0, 0, 0], [0.052, 0.165, 0.033])));
      lay(ears, knob(2, { swell: 0 }), C.pink, m.multiply(at([0, 0.145, 0.022], [0, 0, 0], [0.029, 0.125, 0.018])));
    }
    ball(head, C.pink, [0, 0.438, 0.218], [0.026, 0.019, 0.017], 2);
    ball(head, C.white, [0, 0.374, 0.19], [0.022, 0.024, 0.012], 1);
    return { pulls: [], nodes: { body: { part: body }, head: { up: "body", from: [0, 0.35, 0.05], part: head }, ears: { up: "head", from: [0, 0.55, 0.065], part: ears } } };
  },
  live(rig, k) {
    const ears = spring(2.3, 0.2), flick = spring(3.5, 0.25), look = spring(1.8, 0.6), squash = spring(3.4, 0.35);
    let time = any(0, 20), hop = -1, high = 0, long = 0, z = 0, from = 0, next = null, lookIn = 1, hopIn = any(3, 6), was = 0;
    const api = {
      /** One hop, `h` high, forward and back by turns. */
      hop(h = 0.3) { if (hop >= 0) { next = h; return; } hop = 0; high = h; long = (z > 0.02 ? -1 : 1) * h * 0.7; from = z; push(squash, -3.2, 4); },
      touch() { k.play("boing", { gain: 0.45, rate: 1.1 + any(-0.08, 0.1) }); push(squash, -1.6, 3); push(flick, any(-5, 5), 8); push(ears, -3, 6); api.hop(0.34); },
      step(dt, near = 1) {
        time += dt;
        let y = 0, pitch = 0;
        if (hop >= 0) {
          hop += dt; const u = clamp((hop - 0.12) / 0.48);
          y = high * 4 * u * (1 - u); z = mix(from, from + long, u); pitch = 0.3 * Math.sin(u * TAU) * clamp(high * 4);
          if (hop >= 0.6) { hop = -1; push(squash, -2.4, 4); if (next) { api.hop(next); next = null; } }
        }
        if ((lookIn -= dt) < 0) { lookIn = any(1.2, 3.2); look.to = any(-0.55, 0.55) * (0.3 + 0.7 * near); if (Math.random() < 0.5) push(flick, any(-4, 4), 7); }
        if (hop < 0 && near > 0.4 && (hopIn -= dt) < 0) { hopIn = any(4, 8); api.hop(0.13); }
        // The ears come after: they stay behind on the way up and fly on at the landing.
        const v = (y - was) / Math.max(dt, 1e-3); was = y; ears.to = clamp(-v * 0.42, -0.9, 0.9);
        const s = squash.step(dt) * 0.55, e = ears.step(dt), f = flick.step(dt);
        shift(rig, "body", 0, y, z); rig.nodes.body.scale.set(1 - s * 0.5, 1 + s + (k.calm ? 0 : 0.012 * Math.sin(time * 3.4)), 1 - s * 0.3);
        pose(rig, "body", pitch, 0, 0);
        pose(rig, "head", -pitch * 0.5 + 0.02 * Math.sin(time * 11) * clamp(Math.sin(time * 1.1) * 3), look.step(dt), look.x * 0.15);
        pose(rig, "ears", e * 0.85 - 0.04 + 0.03 * Math.sin(time * 1.7), 0, f * 0.16);
        done(rig, dt);
      },
    };
    return api;
  },
};

// ---------- frog ----------
export const frog = {
  id: "frog", name: "Frog",
  spec({ color = C.green } = {}) {
    const body = new Part(), legs = new Part(), throat = new Part(), dark = like(color, "#2f8a3a");
    egg(body, color, C.cream, [0, 0.12, 0], [0.15, 0.11, 0.155], 1.25, -48, 22, [4, 7]);
    for (const s of [-1, 1]) {
      ball(body, color, [s * 0.072, 0.215, 0.065], 0.058, 2);
      eye(body, [s * 0.078, 0.232, 0.103], [s * 0.3, 0.2, 1], 0.037);
      pipe(body, color, [[s * 0.095, 0.11, 0.09], [s * 0.13, 0.055, 0.12], [s * 0.115, 0.018, 0.155]], 0.03, 0.022, 6, 2);
      for (const t of [-0.6, 0, 0.6]) ball(body, color, [s * 0.115 + t * 0.028, 0.014, 0.18], [0.013, 0.012, 0.032], 1, [0, t * 60, 0]);
      for (const [x, y, z] of [[0.06, 0.205, -0.06], [0.105, 0.165, -0.02]]) ball(body, dark, [s * x, y, z], [0.026, 0.012, 0.03], 1);
      ball(legs, color, [s * 0.14, 0.085, -0.055], [0.062, 0.058, 0.11], 3, [-18, s * 14, 0]);
      pipe(legs, color, [[s * 0.15, 0.06, -0.13], [s * 0.185, 0.028, -0.04], [s * 0.19, 0.018, 0.04]], 0.028, 0.019, 6, 2);
      for (const t of [-0.6, 0, 0.6]) ball(legs, color, [s * 0.19 + t * 0.03, 0.014, 0.075], [0.013, 0.012, 0.042], 1, [0, t * 55, 0]);
    }
    pipe(body, C.ink, [[-0.095, 0.15, 0.112], [-0.045, 0.133, 0.147], [0, 0.13, 0.156], [0.045, 0.133, 0.147], [0.095, 0.15, 0.112]], 0.0065, 0.0065, 5, 2);
    ball(throat, C.cream, [0, 0.087, 0.1], [0.075, 0.05, 0.062], 2);
    return { pulls: [], nodes: { body: { part: body }, legs: { up: "body", from: [0, 0.09, -0.08], part: legs }, throat: { up: "body", from: [0, 0.09, 0.09], part: throat } } };
  },
  live(rig, k) {
    const sac = spring(3, 0.3), squash = spring(3.2, 0.3), turn = spring(1.6, 0.6);
    let time = any(0, 20), hop = -1, croakIn = any(2, 5), lookIn = 2;
    return {
      touch() { k.play("frog", { gain: 0.5, rate: 1 + any(-0.1, 0.15) }); push(sac, 14, 20); push(squash, -2.2, 3.5); if (hop < 0) hop = 0; else push(turn, any(-3, 3), 5); },
      step(dt, near = 1) {
        time += dt;
        let y = 0, u = 0;
        if (hop >= 0) { hop += dt; u = clamp((hop - 0.1) / 0.55); y = 0.3 * 4 * u * (1 - u); if (hop >= 0.65) { hop = -1; push(squash, -2.4, 3.5); push(sac, 9, 16); } }
        if ((croakIn -= dt) < 0) { croakIn = any(2.5, 6); if (near > 0.3) push(sac, 8, 12); }
        if ((lookIn -= dt) < 0) { lookIn = any(1.5, 4); turn.to = any(-0.3, 0.3) * near; }
        const s = squash.step(dt) * 0.55, a = Math.sin(u * Math.PI);
        shift(rig, "body", 0, y, 0); rig.nodes.body.scale.set(1 - s * 0.5, 1 + s + 0.015 * Math.sin(time * 4), 1 - s * 0.3);
        pose(rig, "body", -0.35 * Math.sin(u * TAU), turn.step(dt), 0);
        pose(rig, "legs", a * 0.95, 0, 0); shift(rig, "legs", 0, -a * 0.03, -a * 0.04);
        rig.nodes.throat.scale.setScalar(1 + clamp(sac.step(dt), -0.25, 0.9) * 0.55 + 0.04 * Math.sin(time * 9));
        done(rig, dt);
      },
    };
  },
};

export const LIVING = { bird, butterfly, bee, fish, duck, whale, rabbit, frog };

// ---------- cloud ----------
const PUFF = like(C.white, { g: 0.27, r: 0.95 }), WARM = [1, 0.865, 0.74];
/** A soft white cloud `wide` across, resting on y = 0: white above, warm underneath, one colour into the other. */
export function cloud({ seed = 0, wide = 2.4 } = {}) {
  const p = new Part("Cloud", "hop"), r = chance(seed + 40), n = Math.round(clamp(wide * 1.7 + r.in(-0.5, 0.5), 3, 6)), step = wide / (n + 0.6), v = new Vector3();
  const made = [...Array(n)].map((_, i) => {
    const middle = Math.sin((Math.PI * (i + 0.6)) / (n + 0.2)), rad = step * r.in(0.88, 1.05) * (0.72 + 0.55 * middle), m = at([(i - (n - 1) / 2) * step * 1.04, rad * 0.44, (i % 2 ? 1 : -1) * r.in(0.02, 0.12) * wide * 0.5], [0, r() * 360, 0], [rad, rad * 0.88, rad * 0.86]);
    return { m, inv: m.clone().invert(), g: knob(3, { lumps: 11, swell: 0.2, seed: (i + seed) % 4 }).finer(rad) };
  }), top = Math.max(...made.map(({ m }) => m.elements[13] * 2.6));
  made.forEach(({ m, g }, i) => {
    const part = cut(g, (_, corner) => corner.every((c) => { const w = new Vector3(...c).applyMatrix4(m); return made.some((o, j) => j !== i && v.copy(w).applyMatrix4(o.inv).length() < 0.87); })), q = part.attributes.position, k = part.attributes.normal;
    // It lies softly on the air: what hangs lower goes less and less deep, no edge anywhere.
    for (let j = 0; j < q.count; j++) { const y = q.getY(j); if (y >= 0) continue; const e = Math.exp(y * 1.9); q.setY(j, (e - 1) / 1.9); V.set(k.getX(j), k.getY(j) / e, k.getZ(j)).normalize(); k.setXYZ(j, V.x, V.y, V.z); }
    lay(p, tinted(part, (x, y, z) => { const t = clamp((m.elements[1] * x + m.elements[5] * y + m.elements[9] * z + m.elements[13]) / (top * 0.55)), s = t * t * (3 - 2 * t); return WARM.map((c) => c + (1 - c) * s); }), PUFF, m);
  });
  return p;
}
