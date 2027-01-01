/* The twenty things that come out of the present, one for every three stars, and stay on his world. The order never changes: what he has, he keeps.
   where: "hill" stands in a meadow (its foot goes 0.35 down), "beach" on a slope of sand (0.4 down), "sea" floats on y = 0. */
import { C, like } from "../engine/colors.js";
import { Part, bend, box, brick, can, lathe, plate, ring, star, tube } from "../engine/shape.js";
import { at, knob, lay, leaf, mushroom, fence, tree, tuft, turned } from "../engine/nature.js";
import { frog } from "../engine/life.js";
import { Spring, clamp, ease, mix } from "../engine/move.js";
import { Euler, Vector3 } from "../engine/three.js";

const TAU = Math.PI * 2, E = new Euler(), Y = new Vector3(0, 1, 0), V = new Vector3(), P = () => new Part(), both = [-1, 1], flat = [-90, 0, 0];
const many = (n, f) => { for (let i = 0; i < n; i++) f(i, (i / n) * TAU); };
const orb = (p, paint, c, r, n = 2, turn) => lay(p, knob(n, { swell: 0 }), paint, at(c, turn, r)); // A round thing: r one size or three.
const cup = (p, paint, line, c, seg = 12, turn) => lay(p, turned(seg, () => line), paint, at(c, turn)); // Turned, soft all over.
const rod = (a, b, r = 0.02, sides = 6) => tube([a, b], r, r, { sides, smooth: 0, caps: r > 0.03 });
const wire = (points, r = 0.012) => tube(points, r, r, { sides: 5, smooth: 2, caps: false });
const eye = (p, [x, y, z], r, [lx, ly, lz] = [0, 0, 1]) => { const to = (d, up = 0) => [x + lx * d, y + ly * d + up, z + lz * d]; orb(p, C.white, [x, y, z], r, 2); orb(p, C.ink, to(r * 0.55), r * 0.62, 1); orb(p, C.lamp, to(r * 1.1, r * 0.28), r * 0.22, 1); };
const eyes = (p, x, y, z, r) => both.forEach((s) => eye(p, [s * x, y, z], r));
const stub = (p, paint, x, z, r, deep = 0.36) => cup(p, paint, [[0, -deep], [r * 0.8, -deep], [r, -deep + 0.07], [r, 0], [0, 0.02]], [x, 0, z], 10);
const grass = (p, ...spots) => spots.forEach(([x, z], i) => p.join(tuft({ seed: i, size: 0.9 }), [x, 0, z]));

/* How all of them behave. sounds: the one at a touch, then [second, name, gain, rate]. make(nodes, rig, k) gives frame(g, t, near, wob, dt), and may give start() and end().
   g: seconds since its little thing began, 0 when it is not doing it. */
const S = (g, a, b) => ease.inOut(clamp((g - a) / (b - a))), up = (g, a, b, c, d) => S(g, a, b) - S(g, c, d);
const aim = (o, x = 0, y = 0, z = 0) => o.pose.setFromEuler(E.set(x, y, z));
const put = (o, x = 0, y = 0, z = 0) => (o.shift ||= new Vector3()).set(x, y, z);
const show = (dur, [first, ...cues], make) => (rig, k) => {
  const m = make(rig.nodes, rig, k), wob = new Spring(0, 3, 0.25), play = (name, gain = 0.4, rate = 1) => k.play(name, { gain, rate });
  let t = Math.random() * 9, go = -1, quiet = true, wait = 3 + Math.random() * 6;
  const start = (hush) => { go = 0; quiet = hush; m.start?.(); };
  m.frame(0, t, 1, 0, 0); rig.shape();
  return {
    touch() { play(...first); wob.kick(2.6); wait = 8 + Math.random() * 6; if (go < 0) start(false); else quiet = false; },
    step(dt, near) {
      t += dt;
      if (go >= 0) {
        const was = go; go += dt;
        if (!quiet) for (const [s, ...sound] of cues) if (go >= s && was < s) play(...sound);
        if (go >= dur) { m.end?.(); go = -1; }
      } else if (near > 0.3 && (wait -= dt) < 0) { wait = 7 + Math.random() * 7; start(true); } // Now and then by itself, without a sound.
      wob.step(dt); m.frame(Math.max(0, go), t, k.calm ? near * 0.3 : near, wob.x, dt);
      rig.awake = true; rig.step(dt);
    },
  };
};

// ---------- 1 the ladybird on her stepping stones ----------
const STONES = [[-0.56, 0.4, 0.25], [-0.2, 0.1, 0.22], [0.18, 0.4, 0.25], [0.48, -0.02, 0.24], [0.1, -0.38, 0.23]];
const ladybird = {
  name: "Ladybird", where: "hill",
  spec() {
    const stones = P(), bug = P(), shell = P();
    STONES.forEach(([x, z, r], i) => cup(stones, i % 2 ? C.sand : C.stone, [[0, -0.36], [r * 0.75, -0.36], [r, -0.1], [r * 1.04, 0.03], [r * 0.86, 0.09], [0, 0.1]], [x, 0, z]));
    grass(stones, [-0.52, -0.16], [0.52, 0.42]);
    const b = P();
    orb(b, C.ink, [0, 0.07, 0], [0.13, 0.06, 0.17]); orb(b, C.ink, [0, 0.115, 0.17], [0.1, 0.09, 0.09]); eyes(b, 0.047, 0.14, 0.24, 0.042);
    for (const s of both) { b.add(wire([[s * 0.03, 0.18, 0.2], [s * 0.07, 0.27, 0.23], [s * 0.11, 0.28, 0.27]]), C.ink); orb(b, C.ink, [s * 0.11, 0.28, 0.27], 0.024, 1); for (const z of [-0.09, 0, 0.09]) b.add(rod([s * 0.09, 0.07, z], [s * 0.18, 0.012, z * 1.4], 0.018, 5), C.ink); }
    bug.join(b, [0, 0, 0], [0, 0, 0], 1.6);
    const h = P();
    lay(h, turned(14, () => [[0, -0.02], [1, -0.02]]), C.ink, at([0, 0.1, -0.02], [0, 0, 0], [0.16, 1, 0.18]));
    lay(h, turned(16, () => [[1, -0.05], [0.96, 0.32], [0.74, 0.68], [0.4, 0.92], [0, 1]]), C.red, at([0, 0.1, -0.02], [0, 0, 0], [0.168, 0.155, 0.19]));
    for (const [x, y, z] of [[0.6, 0.72, 0.3], [0.72, 0.56, -0.38], [0.3, 0.85, -0.4]]) for (const s of both) orb(h, C.ink, [s * x * 0.163, 0.1 + y * 0.148, -0.02 + z * 0.184], [0.036, 0.026, 0.038], 2);
    h.add(wire([[0, 0.17, 0.155], [0, 0.245, 0.06], [0, 0.257, -0.02], [0, 0.243, -0.11], [0, 0.165, -0.2]], 0.01), C.ink);
    shell.join(h, [0, 0, 0], [0, 0, 0], 1.6);
    return { nodes: { stones: { part: stones }, bug: { part: bug }, shell: { up: "bug", from: [0, 0.18, 0.2], part: shell } } };
  },
  live: show(1.35, [["tiptap", 0.4], [0.3, "flutter", 0.25, 1.3], [0.96, "pop", 0.3, 1.3]], (n) => {
    let i = 0;
    const spot = (j) => STONES[(i + j) % 5], way = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
    return {
      end: () => (i = (i + 1) % 5),
      frame(g, t, near, w) {
        const a = spot(0), b = spot(1), u = S(g, 0.15, 0.95), y0 = way(a, b), open = up(g, 0.05, 0.25, 0.85, 1.1);
        let turn = ((way(b, spot(2)) - y0 + Math.PI * 3) % TAU) - Math.PI;
        put(n.bug, mix(a[0], b[0], u), 0.1 + 0.34 * Math.sin(u * Math.PI) + Math.max(0, w) * 0.2, mix(a[1], b[1], u));
        aim(n.bug, -0.25 * Math.sin(u * TAU), y0 + turn * S(g, 0.95, 1.3) + 0.12 * Math.sin(t * 0.7) * near * (1 - open), 0.05 * Math.sin(t * 9) * Math.sin(t * 0.8) * near);
        aim(n.shell, open * (0.6 + 0.12 * Math.sin(t * 38)) + Math.abs(w) * 1.4 + 0.03 * (1 + Math.sin(t * 1.7)) * near);
      },
    };
  }),
};

// ---------- 2 tulips, the big one opens: somebody sits inside ----------
const half = () => bend(lathe([[0, 0], [0.14, 0.02, 0.05], [0.235, 0.17, 0.1], [0.205, 0.42], [0.178, 0.42], [0.195, 0.18, 0.09], [0.11, 0.055, 0.05], [0, 0.05]], 12, 0.5, 1), ([x, y, z]) => [x, y + 0.11 * clamp((y - 0.22) / 0.2) * Math.cos(3 * Math.atan2(x, z)) ** 2, z]);
const tulips = {
  name: "Tulips", where: "hill",
  spec() {
    const p = P(), front = P().add(half(), C.red, [0, 0.72, -0.05], [0, -90, 0]), back = P().add(half(), C.red, [0, 0.72, -0.05], [0, 90, 0]);
    for (const [x, z, h, paint] of [[-0.52, 0.14, 0.52, C.yellow], [0.5, 0.06, 0.68, C.pink], [0, -0.05, 0.74, null]]) {
      p.add(tube([[x, -0.36, z], [x * 1.08, h * 0.5, z], [x, h, z]], 0.042, 0.036, { sides: 8 }), C.leaf3);
      for (const s of both) lay(p, leaf(), s < 0 ? C.leaf : C.leaf2, at([x + s * 0.02, -0.02, z + 0.03], [s * 8, s * 25, -s * 30], [0.3, 0.52 + s * 0.06, 0.3]));
      if (!paint) continue;
      cup(p, paint, [[0, -0.01], [0.11, 0.03], [0.155, 0.13], [0.13, 0.24], [0.07, 0.28], [0, 0.27]], [x, h, z], 14);
      many(3, (i, a) => lay(p, leaf(), paint, at([x + Math.sin(a) * 0.11, h + 0.05, z + Math.cos(a) * 0.11], [-6, (a * 180) / Math.PI, 0], [0.21, 0.32, 0.12])));
    }
    // A very small bee, asleep in the middle one.
    orb(p, C.yellow, [0, 0.87, -0.05], [0.1, 0.11, 0.095]); p.add(ring(0.104, 0.08, 0.035, 0.012, 10), C.ink, [0, 0.84, -0.05]); eyes(p, 0.042, 0.91, 0.035, 0.036);
    for (const s of both) { p.add(wire([[s * 0.03, 0.96, -0.03], [s * 0.07, 1.04, -0.02]]), C.ink); orb(p, C.ink, [s * 0.07, 1.04, -0.02], 0.022, 1); }
    grass(p, [-0.3, 0.42], [0.3, 0.4]);
    return { nodes: { stems: { part: p }, front: { from: [0, 0.73, -0.05], part: front }, back: { from: [0, 0.73, -0.05], part: back } } };
  },
  live: show(1.7, [["chime", 0.35, 1.2], [0.55, "buzz", 0.2, 1.4], [1.3, "pling", 0.3]], (n) => ({
    frame(g, t, near, w) {
      const open = up(g, 0.05, 0.55, 1.2, 1.65) * 0.85 + 0.05 * (1 + Math.sin(t * 1.3)) * near + Math.abs(w) * 0.9, sway = 0.035 * Math.sin(t * 1.6) * near + w * 0.25;
      aim(n.front, open, 0, sway); aim(n.back, -open, 0, sway);
    },
  })),
};

// ---------- 3 a round tree with an owl in it ----------
// A tree of the kit, its trunk and its crown apart, so the crown can shake.
const split = (kind, seed, size) => { const whole = tree({ kind, seed, size }), trunk = P(), crown = P(); for (const x of whole.pieces) (x.paint.c === C.bark.c ? trunk : crown).pieces.push(x); stub(trunk, C.bark, 0, 0, 0.24); grass(trunk, [0.34, 0.18], [-0.3, 0.26]); return [trunk, crown]; };
const roundTree = {
  name: "Tree", where: "hill",
  spec() {
    const [trunk, crown] = split("round", 2, 0.88), o = P(), owl = P();
    orb(o, C.brown, [0, 0, 0], [0.2, 0.23, 0.17], 3); orb(o, C.cream, [0, 0.05, 0.115], [0.155, 0.13, 0.08]); eyes(o, 0.072, 0.08, 0.175, 0.064);
    cup(o, C.orange, [[0.038, 0], [0.024, 0.045], [0, 0.08]], [0, 0.015, 0.2], 8, [115, 0, 0]);
    for (const s of both) { cup(o, C.brown, [[0.06, 0], [0.035, 0.08], [0, 0.14]], [s * 0.11, 0.17, 0.01], 8, [0, 0, -s * 22]); orb(o, C.darkwood, [s * 0.18, -0.03, 0], [0.055, 0.13, 0.1], 2); orb(o, C.orange, [s * 0.07, -0.22, 0.08], [0.045, 0.03, 0.05], 1); }
    owl.join(o, [0, 0, 0], [0, 0, 0], 1.1);
    return { nodes: { trunk: { part: trunk }, crown: { from: [0, 0.95, 0], part: crown }, owl: { part: owl } } };
  },
  live: show(1.75, [["rustle", 0.4], [0.55, "peep", 0.35, 0.8], [1.0, "peep", 0.25, 1]], (n) => ({
    frame(g, t, near, w) {
      const shake = up(g, 0, 0.12, 0.4, 0.75) * 0.06 * Math.sin(g * 21), out = up(g, 0.25, 0.6, 1.2, 1.65);
      aim(n.crown, 0.015 * Math.sin(t * 0.7) * near + w * 0.3, 0, 0.022 * Math.sin(t * 0.9) * near + shake + w * 0.45);
      put(n.owl, 0.04, 1.42 + 0.04 * out, 0.12 + 0.63 * out);
      aim(n.owl, 0, 0.2 * Math.sin(g * 5) * out, 0.3 * Math.sin(g * 9) * out * S(g, 0.7, 0.9));
    },
  })),
};

// ---------- 4 the long-necked dinosaur and its bush ----------
const dino = {
  name: "Dinosaur", where: "hill",
  spec() {
    const body = P(), neck = P(), bush = P(), belly = like(C.green, "#cfe67a");
    orb(body, C.green, [-0.16, 0.52, 0], [0.47, 0.35, 0.34], 3); orb(body, belly, [-0.08, 0.43, 0.07], [0.39, 0.25, 0.31]);
    for (const x of [-0.44, 0.1]) for (const z of [-0.21, 0.21]) { cup(body, C.green, [[0, -0.36], [0.1, -0.36], [0.125, -0.28], [0.1, 0.18], [0.13, 0.42], [0, 0.5]], [x, 0, z], 12); for (const t of [-0.05, 0.05]) orb(body, C.cream, [x + t, 0.035, z + 0.11], 0.033, 1); }
    body.add(tube([[-0.52, 0.55, 0], [-0.82, 0.38, 0.02], [-0.92, 0.4, 0.2], [-0.83, 0.52, 0.29]], 0.17, 0.035, { sides: 10, smooth: 4 }), C.green);
    for (let i = 0; i < 4; i++) { const x = -0.46 + i * 0.17; body.add(plate([[-0.085, 0, 0.02], [0.085, 0, 0.02], [0, 0.15, 0.035]], 0.055, 0.016, { steps: 1, rim: 1 }), C.yellow, [x, 0.5 + 0.35 * Math.sqrt(1 - ((x + 0.16) / 0.47) ** 2) - 0.025, 0]); }
    neck.add(tube([[-0.02, 0.6, 0], [0.2, 1.0, 0], [0.3, 1.46, 0]], 0.18, 0.11, { sides: 12, smooth: 4 }), C.green);
    orb(neck, C.green, [0.4, 1.57, 0], [0.22, 0.18, 0.19], 3); orb(neck, C.green, [0.57, 1.5, 0], [0.14, 0.11, 0.13]);
    for (const s of both) { eye(neck, [0.48, 1.67, s * 0.12], 0.072, [0.85, 0, s * 0.52]); orb(neck, C.ink, [0.695, 1.53, s * 0.045], 0.016, 1); orb(neck, C.pink, [0.54, 1.49, s * 0.135], [0.04, 0.028, 0.02], 1); }
    neck.add(wire([[0.6, 1.455, 0.11], [0.69, 1.44, 0], [0.6, 1.455, -0.11]]), C.ink);
    for (const [x, y] of [[0.3, 1.74], [0.14, 1.3]]) neck.add(plate([[-0.06, 0, 0.02], [0.06, 0, 0.02], [0, 0.11, 0.03]], 0.05, 0.014, { steps: 1, rim: 1 }), C.yellow, [x, y - 0.04, 0], [0, 0, 40]);
    bush.add(tube([[0.68, -0.36, 0.48], [0.72, 0.5, 0.48], [0.69, 0.92, 0.46]], 0.035, 0.022, { sides: 7 }), C.leaf3);
    many(9, (i, a) => lay(bush, leaf(), i % 2 ? C.leaf : C.leaf2, at([0.69, 0.6 + (i % 3) * 0.16, 0.47], [0, (a * 180) / Math.PI + i * 20, 0], 1).multiply(at([0, 0, 0], [48 + (i % 3) * 8, 0, 0], [0.19, 0.24, 0.19]))));
    grass(body, [0.34, -0.3], [-0.66, 0.34]);
    return { nodes: { body: { part: body }, neck: { from: [0, 0.62, 0], part: neck }, bush: { from: [0.69, 0, 0.47], part: bush } } };
  },
  live: show(1.8, [["dino", 0.35, 1.3], [0.6, "crunch", 0.3, 1.1], [1.0, "crunch", 0.25, 1.3]], (n) => ({
    frame(g, t, near, w) {
      const eat = up(g, 0.05, 0.55, 1.25, 1.75), chew = up(g, 0.5, 0.65, 1.15, 1.3) * Math.sin((g - 0.5) * 22);
      aim(n.neck, w * 0.3, -0.6 + 0.12 * Math.sin(t * 0.6) * near * (1 - eat), 0.045 * Math.sin(t * 1.4) * near - 0.64 * eat + 0.07 * chew + w * 0.4);
      aim(n.bush, 0.08 * chew, 0, 0.1 * chew + 0.02 * Math.sin(t * 2) * near + w * 0.3); n.bush.scale.y = 1 - 0.05 * Math.abs(chew);
      n.body.scale.set(1, 1 + 0.012 * Math.sin(t * 2.2) * near + w * 0.12, 1);
    },
  })),
};

// ---------- 5 a windmill ----------
const windmill = {
  name: "Windmill", where: "beach",
  spec() {
    const p = P(), sails = P(), vane = P();
    p.add(lathe([[0, -0.42], [0.38, -0.42], [0.4, -0.1], [0.45, 0.06, 0.03], [0.36, 0.11], [0.25, 1.42], [0, 1.45]], 14, 1, 1), C.plaster);
    p.add(lathe([[0, 1.37], [0.34, 1.39, 0.03], [0.29, 1.6, 0.1], [0.09, 1.85, 0.06], [0, 1.87]], 14, 1, 1), C.red);
    p.add(ring(0.47, 0.34, 0.07, 0.025, 14), C.stone, [0, 0.05, 0]).add(ring(0.345, 0.24, 0.05, 0.018, 14), C.wood, [0, 1.38, 0]);
    p.add(plate([[-0.11, -0.17, 0.02], [0.11, -0.17, 0.02], [0.11, 0.17, 0.1], [-0.11, 0.17, 0.1]], 0.05, 0.015, { steps: 2, back: false }), C.teal, [0, 0.29, 0.39], [-5, 0, 0]);
    orb(p, C.brass, [0.06, 0.28, 0.43], 0.024, 1);
    p.add(ring(0.1, 0.062, 0.05, 0.015, 10), C.wood, [0, 0.82, 0.315], [86, 0, 0]).add(can(0.068, 0.03, 0.008, 14), C.glass, [0, 0.82, 0.31], [86, 0, 0]);
    sails.add(can(0.09, 0.2, 0.03, 16), C.navy, [0, 1.48, 0.33], [90, 0, 0]); orb(sails, C.brass, [0, 1.48, 0.44], 0.05, 2);
    for (let i = 0; i < 4; i++) {
      const a = P().add(rod([0, 0.02, 0], [0, 0.58, 0], 0.028), C.darkwood).add(box(0.15, 0.4, 0.022, 0.008), i % 2 ? C.cream : C.orange, [0.1, 0.35, -0.004]);
      for (let j = 0; j < 4; j++) a.add(brick(0.19, 0.022, 0.014), C.darkwood, [0.085, 0.17 + j * 0.122, 0.012]);
      sails.join(a, [0, 1.48, 0.4], [0, 0, i * 90]);
    }
    vane.add(rod([0, 1.85, 0], [0, 2.12, 0], 0.018), C.iron).add(rod([-0.14, 2.02, 0], [0.14, 2.02, 0], 0.014), C.brass).add(plate([[-0.13, 0, 0.03], [0.02, 0.01, 0.02], [0.07, 0.14, 0.03], [0.12, 0.11, 0.01], [0.09, 0.07, 0.02], [0.05, -0.02, 0.02], [-0.07, -0.03, 0.03], [-0.15, 0.1, 0.02]], 0.035, 0.01, { steps: 1 }), C.red, [0, 2.14, 0]);
    grass(p, [0.44, 0.16], [-0.4, 0.27]);
    return { nodes: { tower: { part: p }, sails: { from: [0, 1.48, 0.38], part: sails, axis: "z" }, vane: { from: [0, 1.9, 0], part: vane } } };
  },
  live: show(1.6, [["whoosh", 0.35], [0.5, "creak", 0.25, 1.2]], (n, rig) => {
    let turned = 0;
    return {
      frame(g, t, near, w, dt) {
        rig.spin("sails", dt * (0.25 + 0.55 * near + 7 * up(g, 0, 0.4, 0.6, 1.55)));
        aim(n.vane, 0, turned + 0.5 * Math.sin(t * 0.5) * near + TAU * S(g, 0.1, 1.4) + w);
        n.sails.scale.setScalar(1 + w * 0.3);
      },
    };
  }),
};

// ---------- 6 water lilies and a frog ----------
const PADS = [[-0.45, 0.18, 0.34], [0.43, 0.22, 0.32], [0.02, -0.43, 0.33]];
const frogPond = {
  name: "Frog", where: "sea",
  spec() {
    const pads = P(), it = P(), ripple = P().add(ring(0.36, 0.32, 0.014, 0, 10), C.foam, [0, 0.01, 0]);
    PADS.forEach(([x, z, r], i) => pads.add(plate([[0, 0, 0.02], ...[...Array(9)].map((_, j) => { const a = 0.3 + (j / 8) * (TAU - 0.6); return [Math.cos(a) * r, Math.sin(a) * r, 0.02]; })], 0.035, 0.012, { steps: 1, back: false }), i === 1 ? C.green : C.leaf2, [x, 0.008, z], [-90, 0, 70 + i * 130]));
    for (const [x, z, paint, s] of [[0.66, -0.2, C.pink, 1]]) { pads.add(plate(star(0.17 * s, 0.09 * s, 0.025 * s, 7), 0.04, 0.012, { steps: 1, back: false }), paint, [x, 0.02, z], flat).add(plate(star(0.11 * s, 0.06 * s, 0.015, 6), 0.05, 0.012, { steps: 1, back: false }), paint, [x, 0.055, z], [-90, 0, 30]); orb(pads, C.yellow, [x, 0.09, z], 0.045 * s, 2); }
    const f = frog.spec().nodes;
    it.join(P().join(f.body.part).join(f.legs.part).join(f.throat.part), [0, 0, 0], [0, 0, 0], 1.65);
    return { nodes: { pads: { part: pads }, frog: { part: it }, ripple: { part: ripple } } };
  },
  live: show(1.3, [["frog", 0.45], [0.8, "plop", 0.4]], (n) => {
    let i = 0;
    return {
      end: () => (i = (i + 1) % 3),
      frame(g, t, near, w) {
        const a = PADS[i], b = PADS[(i + 1) % 3], u = S(g, 0.2, 0.82), air = Math.sin(u * Math.PI), squat = up(g, 0, 0.15, 0.18, 0.28) + up(g, 0.76, 0.86, 0.9, 1.15) - w * 1.2, breath = 0.025 * Math.sin(t * 4) * near;
        put(n.frog, mix(a[0], b[0], u), 0.02 + 0.6 * air, mix(a[1], b[1], u));
        aim(n.frog, -0.4 * Math.sin(u * TAU), Math.atan2(b[0] - a[0], b[1] - a[1]) * up(g, 0, 0.22, 0.85, 1.2) + 0.25 * Math.sin(t * 0.5) * near * (1 - air));
        n.frog.scale.set(1 + 0.14 * squat, 1 - 0.22 * squat + breath, 1 + 0.14 * squat);
        put(n.ripple, b[0], -0.07 + 0.075 * up(g, 0.78, 0.86, 1.08, 1.28), b[1]); n.ripple.scale.setScalar(0.5 + 0.9 * S(g, 0.8, 1.25));
      },
    };
  }),
};

// ---------- 7 two ducks ----------
const duck = () => {
  const d = P(), wing = like(C.yellow, "#f5a614");
  orb(d, C.yellow, [0, 0.07, -0.02], [0.2, 0.15, 0.26], 3); orb(d, C.yellow, [0, 0.31, 0.15], 0.125, 3); eyes(d, 0.056, 0.34, 0.245, 0.044);
  orb(d, C.orange, [0, 0.285, 0.285], [0.07, 0.032, 0.08], 2); orb(d, C.deep, [0, 0.255, 0.27], [0.048, 0.02, 0.06], 1);
  cup(d, C.yellow, [[0.1, 0], [0.055, 0.09], [0, 0.15]], [0, 0.11, -0.21], 10, [-52, 0, 0]);
  for (const s of both) orb(d, wing, [s * 0.175, 0.11, -0.04], [0.055, 0.09, 0.155], 2, [-14, 0, 0]);
  lay(d, leaf(), C.yellow, at([0, 0.41, 0.14], [-25, 0, 0], [0.1, 0.12, 0.1]));
  return d;
};
const ducks = {
  name: "Ducks", where: "sea",
  spec: () => ({ nodes: { one: { part: P().join(duck(), [0, 0, 0], [0, 0, 0], 1.35) }, two: { part: P().join(duck(), [0, 0, 0], [0, 0, 0], 1.0) }, wake: { part: P().add(ring(0.7, 0.66, 0.014, 0, 14), C.foam, [0, 0.008, 0]).add(ring(0.26, 0.23, 0.014, 0, 16), C.foam, [0, 0.008, 0]) } } }),
  live: show(1.55, [["quack", 0.4], [0.45, "splash", 0.3, 1.2], [0.85, "quack", 0.3, 1.35]], (n) => {
    let a = 0;
    return {
      frame(g, t, near, w, dt) {
        a += dt * 0.28 * (0.3 + 0.7 * near);
        [n.one, n.two].forEach((o, i) => {
          const q = a - i * (i ? 2.2 : 0), dip = up(g, 0.05 + i * 0.35, 0.4 + i * 0.35, 0.7 + i * 0.35, 1.15 + i * 0.35);
          put(o, Math.cos(q) * 0.44, 0.018 * Math.sin(t * 2.6 + i * 2) - 0.05 * dip + w * 0.2, Math.sin(q) * 0.42);
          aim(o, 1.15 * dip, Math.atan2(-Math.sin(q) * 0.44, Math.cos(q) * 0.42), 0.06 * Math.sin(t * 2.1 + i) * near + w * 0.6 * (i ? -1 : 1));
        });
        n.wake.scale.setScalar(1 + 0.04 * Math.sin(t * 1.5) * near + 0.12 * up(g, 0.3, 0.6, 0.9, 1.5));
      },
    };
  }),
};

// ---------- 8 a lamp, and a moth that likes it ----------
const lamp = {
  name: "Lamp", where: "beach",
  spec() {
    const p = P(), light = P(), moth = P();
    p.add(lathe([[0, -0.42], [0.2, -0.42], [0.23, 0.02, 0.04], [0.16, 0.11, 0.03], [0, 0.13]], 14, 1, 1), C.stone);
    p.add(lathe([[0.085, 0.09], [0.052, 0.22, 0.02], [0.04, 1.44], [0.07, 1.48, 0.01], [0, 1.5]], 14, 1, 1), C.navy).add(ring(0.075, 0.035, 0.05, 0.015, 10), C.brass, [0, 0.75, 0]);
    p.add(lathe([[0, 1.49], [0.18, 1.52, 0.02], [0.17, 1.57, 0.01], [0, 1.58]], 12, 1, 1), C.navy).add(lathe([[0, 1.57], [0.125, 1.58], [0.175, 1.87, 0.02], [0, 1.88]], 12, 1, 1), C.glass);
    many(4, (i, a) => p.add(rod([Math.sin(a + 0.8) * 0.14, 1.56, Math.cos(a + 0.8) * 0.14], [Math.sin(a + 0.8) * 0.192, 1.88, Math.cos(a + 0.8) * 0.192], 0.019), C.navy));
    p.add(lathe([[0, 1.86], [0.27, 1.88, 0.02], [0.22, 1.95, 0.04], [0.08, 2.07, 0.05], [0, 2.08]], 14, 1, 1), C.teal); orb(p, C.brass, [0, 2.11, 0], 0.05, 2);
    light.add(lathe([[0, 1.575], [0.14, 1.585], [0.192, 1.865, 0.02], [0, 1.87]], 12, 1, 1), C.lamp);
    many(8, (i, a) => orb(light, C.warm, [Math.cos(a) * 0.31, 1.72 + Math.sin(a) * 0.31, 0], [0.13, 0.026, 0.026], 1, [0, 0, (a * 180) / Math.PI]));
    orb(moth, C.cream, [0, 0, 0], [0.035, 0.035, 0.065], 2); eyes(moth, 0.022, 0.012, 0.058, 0.017);
    for (const turn of [0, 180]) moth.add(plate([[0, -0.02, 0.01], [0.11, -0.06, 0.04], [0.13, 0.04, 0.04], [0, 0.03, 0.01]], 0.012, 0.004, { steps: 1 }), C.white, [0, 0.01, 0], [-90, turn, 0]);
    grass(p, [0.3, 0.1], [-0.24, 0.24]);
    return { nodes: { post: { part: p }, light: { from: [0, 1.72, 0], part: light }, moth: { part: moth } } };
  },
  live: show(1.8, [["click", 0.4], [0.2, "chime", 0.3, 1.1]], (n) => ({
    frame(g, t, near, w) {
      const lit = up(g, 0, 0.3, 1.3, 1.78), a = t * (1.1 + 0.6 * near), r = 0.42 - 0.12 * lit;
      n.light.scale.setScalar(Math.max(0.001, lit * (1 + 0.03 * Math.sin(t * 9)) + Math.abs(w) * 0.5));
      put(n.moth, Math.cos(a) * r, 1.72 + 0.16 * Math.sin(t * 2.3) + w * 0.3, Math.sin(a) * r);
      aim(n.moth, 0, -a, 0.3 * Math.sin(t * 3)); n.moth.scale.y = 1 + 0.4 * Math.sin(t * 24);
    },
  })),
};

// ---------- 9 a flag that is hauled down and up again ----------
const flag = {
  name: "Flag", where: "beach",
  spec() {
    const p = P(), near = P(), far = P(), X = -0.26;
    p.add(lathe([[0, -0.42], [0.2, -0.42], [0.25, 0, 0.05], [0.14, 0.13, 0.05], [0, 0.14]], 14, 1, 1), C.stone, [X, 0, 0]);
    p.add(lathe([[0.048, 0.1], [0.033, 2.3], [0, 2.31]], 12, 1, 1), C.steel, [X, 0, 0]).add(ring(0.07, 0.035, 0.05, 0.015, 10), C.brass, [X, 0.16, 0]); orb(p, C.brass, [X, 2.35, 0], 0.07);
    p.add(box(0.11, 0.03, 0.035, 0.012), C.brass, [X, 0.55, 0.045]);
    for (const [x, z, r] of [[-0.02, 0.14, 0.11], [0.12, -0.06, 0.08], [-0.42, 0.2, 0.07]]) orb(p, C.slate, [x, 0.02, z], [r, r * 0.65, r], 2);
    near.add(box(0.33, 0.46, 0.03, 0.012), C.orange, [X + 0.19, 1.98, 0]).add(box(0.332, 0.09, 0.042, 0.012), C.cream, [X + 0.19, 1.84, 0]);
    for (const z of both) near.add(plate(star(0.1, 0.05, 0.012), 0.016, 0.004, { steps: 1, back: false }), C.yellow, [X + 0.19, 2.04, z * 0.02], [0, z > 0 ? 0 : 180, 0]);
    for (const y of [1.82, 2.14]) near.add(ring(0.062, 0.035, 0.05, 0.012, 10), C.navy, [X, y, 0]);
    far.add(box(0.29, 0.46, 0.028, 0.012), C.orange, [X + 0.5, 1.98, 0]).add(box(0.292, 0.09, 0.04, 0.012), C.cream, [X + 0.5, 1.84, 0]).add(box(0.05, 0.46, 0.042, 0.012), C.navy, [X + 0.62, 1.98, 0]);
    grass(p, [0.2, 0.2], [-0.45, -0.15]);
    return { nodes: { pole: { part: p }, near: { from: [X, 1.98, 0], part: near }, far: { up: "near", from: [X + 0.355, 1.98, 0], part: far } } };
  },
  live: show(1.7, [["flap", 0.4], [0.1, "ratchet", 0.2, 1.3], [1.45, "flap", 0.3, 1.2]], (n) => ({
    frame(g, t, near, w) {
      const gust = 0.4 + 0.6 * near + 0.7 * up(g, 0, 0.3, 1.2, 1.7);
      put(n.near, 0, -1.15 * up(g, 0.02, 0.6, 0.75, 1.5), 0);
      aim(n.near, 0, 0.2 * Math.sin(t * 4.2) * gust + w * 0.7 + TAU * S(g, 0.8, 1.65)); aim(n.far, 0, 0.36 * Math.sin(t * 4.2 - 1.4) * gust + w);
    },
  })),
};

// ---------- 10 a rainbow with a toy car on it, and the sun coming up under it ----------
const rainbow = {
  name: "Rainbow", where: "hill",
  spec() {
    const bow = P(), car = P(), c = P(), sun = P();
    [C.red, C.yellow, C.green, C.blue].forEach((paint, i) => bow.add(ring(0.84 - i * 0.09, 0.75 - i * 0.09, 0.24, 0.02, 14, 0.5, 0.25), paint, [0, 0, 0], [90, 0, 0]));
    for (const s of both) for (const [x, y, z, r] of [[0.69, 0.05, 0, 0.21], [0.85, -0.03, 0.05, 0.15], [0.69, -0.2, 0, 0.165]]) orb(bow, C.white, [s * x, y, z], [r, r * 0.95, r], 2);
    c.add(box(0.34, 0.1, 0.21, 0.035), C.teal, [0, 0.11, 0]).add(box(0.18, 0.11, 0.18, 0.035), C.cream, [-0.03, 0.2, 0]).add(box(0.012, 0.065, 0.13, 0.005), C.glass, [0.062, 0.21, 0]);
    for (const s of both) { c.add(box(0.1, 0.055, 0.012, 0.005), C.glass, [-0.03, 0.215, s * 0.09]); orb(c, C.lamp, [0.17, 0.12, s * 0.06], 0.024, 1); for (const x of [-0.11, 0.11]) { c.add(can(0.062, 0.05, 0.016, 12), C.rubber, [x, 0.062, s * 0.11], [90, 0, 0]); orb(c, C.steel, [x, 0.062, s * 0.138], 0.024, 1); } }
    car.join(c, [0, 0, 0], [0, 0, 0], 1.3);
    orb(sun, C.yellow, [0, 0, 0], [0.2, 0.2, 0.13]); eyes(sun, 0.067, 0.04, 0.12, 0.045);
    sun.add(wire([[-0.07, -0.04, 0.13], [0, -0.075, 0.14], [0.07, -0.04, 0.13]]), C.ink);
    for (const s of both) orb(sun, C.pink, [s * 0.12, -0.035, 0.11], [0.033, 0.024, 0.02], 1);
    many(8, (i, a) => cup(sun, C.orange, [[0.045, 0], [0.028, 0.06], [0, 0.11]], [Math.sin(a) * 0.19, Math.cos(a) * 0.19, 0], 8, [0, 0, (-a * 180) / Math.PI]));
    return { nodes: { bow: { part: bow }, car: { part: car }, sun: { part: sun } } };
  },
  live: show(1.6, [["beep", 0.35, 1.2], [0.3, "sparkle", 0.25], [1.3, "beep", 0.25, 1.5]], (n) => {
    let side = 1;
    return {
      end: () => (side = -side),
      frame(g, t, near, w) {
        const a = Math.PI / 2 + side * 0.92 * (1 - 2 * S(g, 0.15, 1.35)), rise = up(g, 0.1, 0.55, 1.05, 1.55);
        put(n.car, Math.cos(a) * 0.84, Math.sin(a) * 0.84, 0); aim(n.car, 0, 0, a - Math.PI / 2 + w * 0.5);
        n.car.scale.set(1, 1 + 0.02 * Math.sin(t * 13) * near + w * 0.6, 1);
        put(n.sun, 0, 0.04 + 0.26 * rise + 0.015 * Math.sin(t * 1.4) * near + w * 0.3, -0.06); aim(n.sun, 0, 0.2 * Math.sin(t * 0.7) * near, 0.08 * Math.sin(t * 0.9) * near + 0.3 * Math.sin(g * 8) * rise);
      },
    };
  }),
};

// ---------- 11 a kennel, and a robot dog who comes out ----------
const dog = {
  name: "Dog", where: "hill",
  spec() {
    const home = P(), d = P(), pup = P(), tail = P();
    home.add(box(0.86, 0.4, 0.74, 0.035), C.stone, [0, -0.16, -0.24]).add(box(0.7, 0.54, 0.58, 0.035), C.plaster, [0, 0.3, -0.25]);
    for (const z of [0.035, -0.535]) home.add(plate([[-0.34, 0, 0.02], [0.34, 0, 0.02], [0, 0.27, 0.05]], 0.04, 0.012, { steps: 2 }), C.plaster, [0, 0.55, z]);
    for (const s of both) home.add(box(0.5, 0.08, 0.72, 0.03), C.red, [s * 0.19, 0.69, -0.25], [0, 0, -s * 39]);
    home.add(can(0.045, 0.73, 0.015, 10), C.dark, [0, 0.845, -0.25], [90, 0, 0]).add(plate([[-0.2, 0, 0.02], [0.2, 0, 0.02], [0.2, 0.34, 0.19], [-0.2, 0.34, 0.19]], 0.03, 0.008, { steps: 3, back: false }), C.hole, [0, 0.04, 0.042]);
    home.add(rod([-0.07, 0.66, 0.07], [0.07, 0.66, 0.07], 0.022), C.white); for (const x of both) for (const y of both) orb(home, C.white, [x * 0.085, 0.66 + y * 0.022, 0.07], 0.028, 1);
    cup(home, C.blue, [[0, 0.02], [0.11, 0.02], [0.09, 0.09], [0.07, 0.09], [0.06, 0.05], [0, 0.05]], [0.3, 0.02, 0.1], 12); orb(home, C.brown, [0.3, 0.08, 0.1], [0.06, 0.025, 0.06], 1);
    orb(d, C.steel, [0, 0.2, 0], [0.145, 0.12, 0.19], 3); orb(d, C.orange, [0, 0.245, -0.02], [0.15, 0.09, 0.095]);
    for (const x of both) for (const z of both) d.add(rod([x * 0.085, 0.02, z * 0.11], [x * 0.085, 0.17, z * 0.11], 0.045), C.navy); for (const x of both) for (const z of both) orb(d, C.orange, [x * 0.09, 0.03, z * 0.11 + 0.02], [0.052, 0.033, 0.065]);
    orb(d, C.cream, [0, 0.33, 0.29], [0.085, 0.05, 0.065]); orb(d, C.ink, [0, 0.37, 0.355], [0.038, 0.028, 0.028], 2); eyes(d, 0.068, 0.43, 0.285, 0.048);
    d.add(box(0.05, 0.015, 0.07, 0.006), C.pink, [0, 0.277, 0.33], [18, 0, 0]).add(rod([0, 0.5, 0.15], [0, 0.57, 0.15], 0.012), C.iron); orb(d, C.amber, [0, 0.58, 0.15], 0.028, 1);
    for (const s of both) orb(d, C.orange, [s * 0.165, 0.43, 0.15], [0.042, 0.1, 0.032], 2, [0, 0, s * 20]);
    pup.join(d, [0, 0, 0], [0, 0, 0], 1.05);
    tail.add(tube([[0, 0.27, -0.16], [0, 0.34, -0.27], [0, 0.45, -0.28]], 0.026, 0.022, { sides: 5, smooth: 3 }), C.iron); orb(tail, C.red, [0, 0.47, -0.28], 0.048, 2);
    grass(home, [-0.55, 0.1], [0.55, -0.3]);
    return { nodes: { home: { part: home }, pup: { part: pup }, tail: { up: "pup", from: [0, 0.27, -0.16], part: tail } } };
  },
  live: show(1.8, [["yip", 0.4], [0.12, "servo", 0.25], [0.9, "yip", 0.35, 1.2]], (n) => ({
    frame(g, t, near, w) {
      const out = up(g, 0.05, 0.6, 1.25, 1.75), trot = up(g, 0.05, 0.15, 0.55, 0.65) + up(g, 1.2, 1.3, 1.65, 1.78);
      put(n.pup, 0, 0.04 + 0.05 * trot * Math.abs(Math.sin(g * 19)) + Math.max(0, w) * 0.2, -0.17 + 0.52 * out);
      aim(n.pup, -0.1 * up(g, 0.75, 0.9, 0.95, 1.1), 0.09 * Math.sin(t * 0.8) * near * (1 - out), 0.07 * Math.sin(t * 1.3) * near * (1 - out) + 0.12 * Math.sin(g * 6) * up(g, 0.55, 0.7, 1.1, 1.25));
      aim(n.tail, 0, 0, Math.sin(t * 15) * 0.7 * out + 0.2 * Math.sin(t * 3) * near + w * 2);
    },
  })),
};

// ---------- 12 a fence and a little bird ----------
const PERCH = [-0.29, 0.86, -0.86, 0.29];
const birdFence = {
  name: "Bird", where: "hill",
  spec() {
    const f = P(), it = P(), wings = P();
    f.join(fence({ long: 1.7 }), [0, 0, 0], [0, 0, 0], 1.1);
    for (const x of PERCH) stub(f, C.post, x, 0, 0.075);
    grass(f, [-0.6, 0.14], [0.55, 0.14]);
    orb(it, C.blue, [0, 0.2, -0.02], [0.17, 0.165, 0.2], 3); orb(it, C.cream, [0, 0.17, 0.08], [0.135, 0.125, 0.12]); orb(it, C.blue, [0, 0.41, 0.06], 0.15, 3); eyes(it, 0.066, 0.45, 0.18, 0.052);
    cup(it, C.orange, [[0.045, 0], [0.028, 0.055], [0, 0.1]], [0, 0.385, 0.19], 8, [95, 0, 0]);
    for (const s of both) { orb(it, C.deep, [s * 0.155, 0.21, -0.04], [0.045, 0.09, 0.135], 2, [-20, 0, 0]); it.add(rod([s * 0.06, 0.08, 0], [s * 0.065, 0.005, 0.02], 0.018, 5), C.orange); orb(wings, C.deep, [s * 0.24, 0.3, -0.03], [0.17, 0.028, 0.09], 2, [0, 0, s * 24]); }
    lay(it, leaf(), C.deep, at([0, 0.2, -0.17], [-62, 0, 0], [0.16, 0.22, 0.16])); lay(it, leaf(), C.blue, at([0, 0.53, 0.05], [-30, 0, 0], [0.09, 0.11, 0.09]));
    return { nodes: { fence: { part: f }, bird: { part: it }, wings: { up: "bird", from: [0, 0.24, -0.02], part: wings } } };
  },
  live: show(1.5, [["birds", 0.4], [0.2, "flutter", 0.3, 1.1]], (n) => {
    let i = 0;
    return {
      end: () => (i = (i + 1) % 4),
      frame(g, t, near, w) {
        const a = PERCH[i], b = PERCH[(i + 1) % 4], u = S(g, 0.2, 1.25), fly = up(g, 0.05, 0.25, 1.1, 1.35), nod = Math.max(0, Math.sin(t * 2.4)) ** 8 * near * (1 - fly);
        put(n.bird, mix(a, b, u), 0.69 + 0.62 * Math.sin(u * Math.PI) + Math.max(0, w) * 0.4, 0);
        aim(n.bird, 0.35 * nod - 0.3 * Math.sin(u * TAU), (b > a ? 1.3 : -1.3) * up(g, 0, 0.25, 1.15, 1.45) + 0.45 * Math.sin(t * 0.6) * near * (1 - fly), w * 0.5);
        n.bird.scale.set(1, 1 - 0.14 * up(g, 0, 0.1, 0.12, 0.22) - w * 0.5, 1);
        const k = Math.max(0.001, fly); n.wings.scale.set(k, k * Math.cos(t * 24), k);
      },
    };
  }),
};

// ---------- 13 two balloons on their strings ----------
const balloon = (p, paint, x, y, s) => {
  p.add(tube([[0, 0.02, 0], [x * 0.4, y * 0.55, 0], [x, y, 0]], 0.019, 0.019, { sides: 5 }), C.cream);
  cup(p, paint, [[0, -0.01], [0.055 * s, 0], [0, 0.07]], [x, y - 0.02, 0], 10);
  lay(p, turned(14, () => [[0, 0], [0.09, 0.03], [0.23, 0.15], [0.33, 0.36], [0.315, 0.55], [0.2, 0.7], [0, 0.76]]), paint, at([x, y + 0.02, 0], [0, 0, 0], s));
  orb(p, C.white, [x - 0.16 * s, y + 0.54 * s, 0.25 * s], [0.055 * s, 0.09 * s, 0.035 * s], 2, [-18, -32, 25]);
};
const balloons = {
  name: "Balloon", where: "beach",
  spec() {
    const weight = P(), red = P(), yellow = P();
    weight.add(box(0.24, 0.52, 0.24, 0.035), C.post, [0, -0.14, 0]).add(box(0.27, 0.07, 0.27, 0.025), C.teal, [0, 0.09, 0]).add(ring(0.07, 0.04, 0.035, 0.012, 10), C.iron, [0, 0.165, 0], [90, 0, 0]);
    for (const [x, z, r] of [[0.19, 0.13, 0.09], [-0.2, -0.05, 0.11]]) orb(weight, C.stone, [x, 0.02, z], [r, r * 0.6, r], 2);
    balloon(red, C.red, -0.16, 1.74, 1); balloon(yellow, C.yellow, 0.24, 1.26, 0.8);
    grass(weight, [0.15, -0.2], [-0.16, 0.22]);
    return { nodes: { weight: { part: weight }, red: { from: [0, 0.15, 0], part: red }, yellow: { from: [0, 0.15, 0], part: yellow } } };
  },
  live: show(1.6, [["squeak", 0.3, 1.2], [0.45, "boing", 0.25, 1.4], [1.18, "thud", 0.3, 1.3]], (n) => ({
    frame(g, t, near, w) {
      const pull = up(g, 0, 0.35, 0.8, 1.5), k = 0.3 + 0.7 * near, hop = 0.24 * (ease.out(clamp((g - 0.25) / 0.5)) - clamp((g - 0.9) / 0.3) ** 2), land = up(g, 1.18, 1.28, 1.28, 1.45);
      put(n.weight, 0, hop, 0); aim(n.weight, 0, 0, 0.55 * hop * Math.sin(g * 8)); n.weight.scale.set(1 + 0.12 * land, 1 - 0.12 * land, 1 + 0.12 * land);
      [n.red, n.yellow].forEach((o, i) => {
        const s = i ? 1 : -1;
        put(o, 0, hop + 0.025 * Math.sin(t * 1.5 + i * 2) * near + 0.07 * pull + w * 0.25, 0);
        aim(o, 0.05 * Math.sin(t * 0.7 + i) * k, 0, 0.055 * Math.sin(t * 1.1 + i * 2.4) * k + s * (0.09 * pull * Math.sin(g * 7) + w * 0.4));
      });
    },
  })),
};

// ---------- 14 mushrooms that hop one after another ----------
const CAPS = [[0, -0.14, 1, 2.2], [0.5, 0.3, 3, 1.45], [-0.5, 0.25, 7, 1.65]];
const mushrooms = {
  name: "Mushrooms", where: "hill",
  spec: () => ({
    nodes: Object.fromEntries(CAPS.map(([x, z, seed, size], i) => {
      const p = P().join(mushroom({ seed, size }), [x, 0, z]);
      stub(p, C.cream, x, z, 0.1 * size); grass(p, [x + 0.16 * size * (i - 1 || 1) * 0.7, z + 0.14]);
      return ["cap" + i, { from: [x, 0, z], part: p }];
    })),
  }),
  live: show(1.45, [["boing", 0.4], [0.35, "boing", 0.35, 1.25], [0.65, "boing", 0.35, 1.5]], (n) => ({
    frame(g, t, near, w) {
      CAPS.forEach((_, i) => {
        const s = i * 0.3, squat = up(g, s, s + 0.1, s + 0.1, s + 0.22) + up(g, s + 0.42, s + 0.5, s + 0.52, s + 0.7) * 0.6 - w * (i % 2 ? -0.9 : 0.9), air = up(g, s + 0.1, s + 0.3, s + 0.3, s + 0.52), o = n["cap" + i];
        put(o, 0, 0.34 * air, 0);
        o.scale.set(1 + 0.16 * squat, 1 - 0.26 * squat + 0.1 * air + 0.022 * Math.sin(t * 1.8 + i * 2) * near, 1 + 0.16 * squat);
        aim(o, 0, 0, 0.12 * air * Math.sin(g * 9 + i));
      });
    },
  })),
};

// ---------- 15 a letterbox with a letter in it ----------
const letterbox = {
  name: "Letterbox", where: "beach",
  spec() {
    const p = P(), mark = P(), door = P();
    p.add(box(0.13, 1.36, 0.13, 0.035), C.post, [0, 0.28, 0]).add(box(0.46, 0.25, 0.58, 0.035), C.teal, [0, 1.07, 0]).add(can(0.23, 0.58, 0.035, 18), C.teal, [0, 1.19, 0], [90, 0, 0]);
    for (const z of [-0.17, 0.17]) p.add(ring(0.24, 0.215, 0.05, 0.01, 14, 0.5, 0.25), C.deepteal, [0, 1.19, z], [90, 0, 0]);
    for (const s of both) p.add(rod([s * 0.04, 0.75, 0], [s * 0.18, 0.96, 0], 0.03), C.post);
    p.add(box(0.28, 0.19, 0.025, 0.008), C.white, [0, 1.13, 0.295]);
    for (const s of both) p.add(rod([s * 0.13, 1.215, 0.312], [0, 1.135, 0.312], 0.008), C.stone);
    orb(p, C.red, [0, 1.12, 0.315], [0.042, 0.038, 0.014], 2);
    mark.add(can(0.045, 0.04, 0.012, 14), C.brass, [0.245, 1.12, -0.04], [0, 0, 90]).add(box(0.024, 0.5, 0.055, 0.009), C.iron, [0.265, 1.35, -0.04]).add(box(0.032, 0.18, 0.25, 0.012), C.red, [0.268, 1.5, 0.07]);
    const arch = [...Array(9)].map((_, i) => { const a = (i / 8) * Math.PI; return [Math.cos(a) * 0.232, 0.25 + Math.sin(a) * 0.232, 0]; });
    door.add(plate([[-0.232, 0, 0.03], [0.232, 0, 0.03], ...arch], 0.04, 0.012, { steps: 1 }), C.cream, [0, 0.945, 0.345]).add(box(0.2, 0.035, 0.015, 0.006), C.hole, [0, 1.24, 0.366]); orb(door, C.brass, [0, 1.37, 0.375], 0.035, 2);
    for (const [x, z, r] of [[0.16, 0.12, 0.09], [-0.17, 0.02, 0.11]]) orb(p, C.stone, [x, 0.02, z], [r, r * 0.6, r], 2);
    grass(p, [-0.1, 0.18], [0.12, -0.16]);
    return { nodes: { box: { part: p }, flag: { from: [0.25, 1.12, -0.04], part: mark }, door: { from: [0, 0.95, 0.335], part: door } } };
  },
  live: show(1.8, [["click", 0.45], [0.35, "paper", 0.35], [1.6, "clack", 0.25]], (n) => ({
    frame(g, t, near, w) {
      aim(n.door, 1.75 * up(g, 0.03, 0.45, 1.25, 1.65) + Math.abs(w) * 1.2 + 0.015 * (1 + Math.sin(t * 2)) * near);
      aim(n.flag, -1.5 * (1 - up(g, 0.2, 0.55, 1.45, 1.8)) + w * 0.8 + 0.03 * Math.sin(t * 2.3) * near);
    },
  })),
};

// ---------- 16 an apple tree ----------
const appleTree = {
  name: "Apple tree", where: "hill",
  spec() {
    const [trunk, crown] = split("apple", 1, 0.9), apple = P();
    orb(apple, C.red, [0, 0, 0], [0.135, 0.125, 0.135], 3); apple.add(rod([0, 0.1, 0], [0.025, 0.2, 0], 0.019), C.darkwood); lay(apple, leaf(), C.leaf2, at([0.015, 0.15, 0], [0, 0, -65], [0.14, 0.14, 0.14]));
    orb(apple, C.lamp, [-0.06, 0.05, 0.11], 0.022, 1);
    return { nodes: { trunk: { part: trunk }, crown: { from: [0, 0.75, 0], part: crown }, apple: { part: apple } } };
  },
  live: show(1.8, [["rustle", 0.35], [0.52, "thud", 0.3, 1.4], [1.45, "pop", 0.25, 1.2]], (n) => ({
    frame(g, t, near, w) {
      const fall = clamp((g - 0.08) / 0.44) ** 2, bounce = up(g, 0.52, 0.68, 0.68, 0.84), gone = S(g, 0.95, 1.22), grown = S(g, 1.25, 1.75), back = g >= 1.235, size = back ? Math.max(0.001, grown) : Math.max(0.001, 1 - gone);
      aim(n.crown, 0.014 * Math.sin(t * 0.8) * near + w * 0.25, 0, 0.02 * Math.sin(t * 1.1) * near + up(g, 0, 0.1, 0.25, 0.6) * 0.05 * Math.sin(g * 24) + w * 0.4);
      put(n.apple, 0.2 + (back ? 0 : 0.2 * S(g, 0.52, 1.1)), back ? 1.14 - 0.08 * (1 - grown) : mix(1.14, 0.12, fall) + 0.2 * bounce, 0.68 + (back ? 0 : 0.14 * S(g, 0.52, 1.1)));
      aim(n.apple, 0, 0, back ? 0.09 * Math.sin(t * 1.9) * near + w : -2.2 * S(g, 0.52, 1.1)); n.apple.scale.setScalar(size);
    },
  })),
};

// ---------- 17 a kite with a face ----------
const kite = {
  name: "Kite", where: "beach",
  spec() {
    const peg = P(), k = P(), line = P().add(rod([0, 0, 0], [0, 1, 0], 0.018, 5), C.cream);
    cup(peg, C.post, [[0, -0.42], [0.035, -0.42], [0.075, 0.18], [0.07, 0.24], [0, 0.25]], [0, 0, 0], 10); peg.add(can(0.1, 0.07, 0.02, 14), C.red, [0, 0.15, 0]);
    for (const [x, z, r] of [[0.17, 0.08, 0.1], [-0.13, -0.1, 0.12], [-0.16, 0.14, 0.07]]) orb(peg, C.stone, [x, 0.02, z], [r, r * 0.65, r], 2);
    grass(peg, [0.1, -0.18], [-0.26, 0]);
    k.add(plate([[0, -0.4, 0.04], [0.31, 0.09, 0.04], [0, 0.38, 0.04], [-0.31, 0.09, 0.04]], 0.045, 0.014, { steps: 1 }), C.yellow);
    for (const [x, y, s] of [[0.155, -0.155, 0], [-0.155, -0.155, 1]]) k.add(plate([[0, -0.2, 0.02], [s ? -0.11 : 0.11, 0.065, 0.02], [0, 0.065, 0.02]].sort((a, b) => Math.atan2(a[1] + 0.02, a[0]) - Math.atan2(b[1] + 0.02, b[0])), 0.012, 0.004, { steps: 1, back: false }), C.orange, [x * 0.12, y * 0.7, 0.024]);
    eyes(k, 0.095, 0.14, 0.038, 0.055); k.add(wire([[-0.075, 0.035, 0.038], [0, -0.005, 0.042], [0.075, 0.035, 0.038]]), C.ink);
    for (const s of both) orb(k, C.pink, [s * 0.17, 0.065, 0.028], [0.038, 0.028, 0.012], 1);
    k.add(wire([[0, -0.38, 0], [0.09, -0.54, 0], [-0.06, -0.7, 0], [0.04, -0.8, 0]], 0.018), C.cream);
    [[0.085, -0.53, C.red], [-0.055, -0.7, C.teal], [0.04, -0.8, C.red]].forEach(([x, y, paint]) => { for (const s of both) orb(k, paint, [x + s * 0.052, y, 0], [0.058, 0.036, 0.022], 2, [0, 0, s * 22]); orb(k, C.cream, [x, y, 0.01], 0.022, 1); });
    return { nodes: { peg: { part: peg }, line: { from: [0, 0.2, 0], part: P().join(line, [0, 0.2, 0]) }, kite: { part: k } } };
  },
  live: show(1.55, [["swish", 0.35], [0.45, "whoosh", 0.3, 1.3]], (n) => ({
    frame(g, t, near, w) {
      const a = TAU * S(g, 0.1, 1.45), k = 0.3 + 0.7 * near, x = 0.11 * Math.sin(t * 0.8) * k + 0.15 * Math.sin(a), y = 1.64 + 0.05 * Math.sin(t * 1.7) * k + 0.15 * (1 - Math.cos(a)) + w * 0.4, roll = -a - 0.12 * Math.cos(t * 0.8) * k + w * 0.7;
      put(n.kite, x, y, 0); aim(n.kite, 0, 0.25 * Math.sin(t * 1.1) * k, roll);
      V.set(x + 0.4 * Math.sin(roll), y - 0.4 * Math.cos(roll) - 0.2, 0);
      n.line.scale.y = V.length(); n.line.pose.setFromUnitVectors(Y, V.normalize());
    },
  })),
};

// ---------- 18 a sandpit with a toy digger ----------
const digger = {
  name: "Digger", where: "beach",
  spec() {
    const pit = P(), base = P(), arm = P(), m = P(), a = P();
    pit.add(box(0.82, 0.5, 0.82, 0.035), C.sand, [0, -0.15, 0]);
    for (const s of both) pit.add(box(0.95, 0.17, 0.09, 0.035), C.plank, [0, 0.075, s * 0.43]).add(box(0.09, 0.15, 0.8, 0.035), C.wood, [s * 0.43, 0.07, 0]);
    orb(pit, C.sand, [0.24, 0.09, -0.19], [0.18, 0.12, 0.17]); cup(pit, C.red, [[0, 0], [0.07, 0], [0.1, 0.15], [0.085, 0.15], [0.065, 0.04], [0, 0.04]], [0.25, 0.09, 0.24], 14);
    for (const s of both) { m.add(box(0.36, 0.1, 0.085, 0.035), C.rubber, [0, 0.05, s * 0.11]); for (const x of [-0.11, 0, 0.11]) orb(m, C.steel, [x, 0.05, s * 0.155], 0.03, 1); }
    m.add(box(0.3, 0.05, 0.22, 0.018), C.navy, [0, 0.12, 0]).add(box(0.19, 0.2, 0.19, 0.035), C.yellow, [0, 0.25, -0.01]).add(box(0.21, 0.035, 0.21, 0.014), C.orange, [0, 0.365, -0.01]).add(box(0.1, 0.12, 0.2, 0.035), C.yellow, [-0.13, 0.2, -0.01]);
    m.add(box(0.012, 0.11, 0.13, 0.005), C.glass, [0.097, 0.27, -0.01]); for (const s of both) m.add(box(0.1, 0.1, 0.012, 0.005), C.glass, [0.005, 0.275, -0.01 + s * 0.097]); orb(m, C.amber, [-0.04, 0.4, -0.01], 0.028, 1);
    a.add(tube([[0.06, 0.18, 0.125], [0.17, 0.37, 0.125], [0.29, 0.36, 0.125]], 0.034, 0.028, { sides: 7 }), C.yellow).add(rod([0.29, 0.36, 0.125], [0.37, 0.14, 0.125], 0.025), C.yellow);
    for (const [x, y] of [[0.06, 0.18], [0.29, 0.36], [0.37, 0.14]]) a.add(can(0.034, 0.075, 0.012, 10), C.navy, [x, y, 0.125], [90, 0, 0]);
    a.add(plate([[0.32, 0.06, 0.04], [0.4, 0.03, 0.02], [0.48, 0.08, 0.02], [0.47, 0.11, 0.01], [0.38, 0.16, 0.03]], 0.14, 0.018, { steps: 1 }), C.orange, [0, 0, 0.125]); orb(a, C.sand, [0.41, 0.105, 0.125], [0.055, 0.035, 0.055], 2);
    base.join(m, [-0.14, 0.09, 0], [0, 0, 0], 1.4); arm.join(a, [-0.14, 0.09, 0], [0, 0, 0], 1.4);
    return { nodes: { pit: { part: pit }, digger: { from: [-0.14, 0.09, 0], part: base }, arm: { up: "digger", from: [-0.056, 0.34, 0.175], part: arm } } };
  },
  live: show(1.75, [["whirr", 0.3, 1.2], [0.35, "dig", 0.35], [1.2, "rattle", 0.25, 1.3]], (n, rig, k) => {
    let dumped = false;
    return {
      start: () => (dumped = false),
      frame(g, t, near, w) {
        const down = up(g, 0.03, 0.4, 0.55, 0.9), high = up(g, 0.6, 0.95, 1.3, 1.7), turn = up(g, 0.7, 1.1, 1.3, 1.72);
        aim(n.digger, 0, -0.85 * turn + 0.1 * Math.sin(t * 0.6) * near, w * 0.2 + 0.006 * Math.sin(t * 27) * near);
        aim(n.arm, 0, 0, -0.36 * down + 0.45 * high + 0.07 * Math.sin(t * 1.4) * near + w * 0.6);
        if (g > 1.18 && !dumped) { dumped = true; V.set(0.56, 0.02, 0).applyAxisAngle(Y, -0.85); k.puff([V.x - 0.14, 0.45, V.z + 0.1], 4, { size: 0.09, color: "#e8c27c", wide: 0.4, up: 0.1 }); }
      },
    };
  }),
};

// ---------- 19 a little rocket ----------
const rocket = {
  name: "Rocket", where: "beach",
  spec() {
    const pad = P(), r = P(), fire = P();
    pad.add(lathe([[0, -0.42], [0.25, -0.42], [0.31, -0.06, 0.04], [0.45, 0.02, 0.03], [0.44, 0.1, 0.02], [0, 0.11]], 14, 1, 1), C.slate).add(ring(0.38, 0.29, 0.03, 0.012, 14), C.yellow, [0, 0.115, 0]);
    many(3, (i, a) => orb(pad, C.amber, [Math.sin(a + 1) * 0.39, 0.13, Math.cos(a + 1) * 0.39], 0.045, 2));
    r.add(lathe([[0.13, 0.36], [0.245, 0.56, 0.2], [0.24, 1.08, 0.3], [0.165, 1.34]], 14, 1, 1), C.white).add(lathe([[0.17, 1.32], [0.11, 1.52, 0.1], [0, 1.68, 0.03]], 14, 1, 1), C.red).add(ring(0.185, 0.14, 0.04, 0.012, 14), C.brass, [0, 1.33, 0]).add(ring(0.262, 0.2, 0.08, 0.02, 14), C.teal, [0, 0.68, 0]);
    r.add(lathe([[0.1, 0.38], [0.16, 0.25, 0.03], [0.13, 0.25], [0.08, 0.36]], 12, 1, 1), C.iron).add(ring(0.12, 0.078, 0.06, 0.018, 14), C.brass, [0, 1.02, 0.238], [90, 0, 0]).add(can(0.082, 0.03, 0.008, 16), C.glass, [0, 1.02, 0.24], [90, 0, 0]); orb(r, C.lamp, [-0.03, 1.05, 0.262], 0.017, 1);
    many(3, (i, a) => r.add(plate([[0.17, 0.78, 0.04], [0.19, 0.42, 0.02], [0.3, 0.2, 0.03], [0.41, 0.2, 0.04], [0.39, 0.5, 0.14]], 0.06, 0.02, { steps: 1 }), C.red, [0, 0, 0], [0, (a * 180) / Math.PI - 30, 0]));
    cup(fire, C.amber, [[0, -0.34], [0.07, -0.18], [0.11, -0.04], [0.08, 0.02], [0, 0.02]], [0, 0.26, 0], 12); cup(fire, C.lamp, [[0, -0.2], [0.05, -0.09], [0.04, 0], [0, 0]], [0, 0.24, 0.07], 8);
    grass(pad, [0.4, 0.2], [-0.36, -0.28]);
    return { nodes: { pad: { part: pad }, rocket: { part: r }, fire: { up: "rocket", from: [0, 0.27, 0], part: fire } } };
  },
  live: show(1.8, [["hiss", 0.35], [0.35, "jet", 0.3, 1.2], [1.65, "thump", 0.3, 1.3]], (n, rig, k) => {
    let smoked = 0;
    return {
      start: () => (smoked = 0),
      frame(g, t, near, w) {
        const lift = up(g, 0.35, 0.95, 1.1, 1.68), burn = up(g, 0.25, 0.45, 1.3, 1.65), shake = up(g, 0, 0.3, 0.35, 0.55);
        put(n.rocket, 0.012 * Math.sin(t * 47) * shake, -0.12 + 0.55 * lift + Math.max(0, w) * 0.25, 0);
        aim(n.rocket, 0, 0.35 * Math.sin(t * 0.5) * near + w * 0.6, 0.02 * Math.sin(t * 1.6) * near + 0.05 * Math.sin(g * 6) * lift);
        const f = Math.max(0.001, burn); n.fire.scale.set(f, f * (1 + 0.22 * Math.sin(t * 37)), f);
        if (smoked < 1 && g > 0.36) { smoked = 1; for (const s of both) k.puff([s * 0.3, 0.16, 0.1], 3, { size: 0.16, wide: 0.9 }); }
      },
    };
  }),
};

// ---------- 20 a dinosaur egg ----------
const jag = (a) => 0.54 + 0.075 * Math.abs((((a * 6) / TAU) % 1) * 2 - 1), shellLine = (lines) => turned(24, (a) => lines(jag(a)));
const spots = (p, list) => { for (const [a, r, y, s] of list) orb(p, C.mint, [Math.sin(a) * r, y, Math.cos(a) * r], [s, s, s * 0.4], 2, [0, (a * 180) / Math.PI, 0]); };
const egg = {
  name: "Egg", where: "hill",
  spec() {
    const nest = P(), shell = P(), baby = P();
    stub(nest, C.earth, 0, 0, 0.48);
    for (const [r, y, thick, paint] of [[0.53, 0.05, 0.07, C.darkwood], [0.47, 0.13, 0.055, C.brown]]) nest.add(tube([...Array(10)].map((_, i) => [Math.sin((i / 10) * TAU) * r, y + (i % 2) * 0.035, Math.cos((i / 10) * TAU) * r]), thick, thick, { sides: 5, smooth: 2, closed: true }), paint);
    many(11, (i, a) => nest.add(rod([Math.sin(a) * 0.4, 0.05 + (i % 3) * 0.05, Math.cos(a) * 0.4], [Math.sin(a + 0.55) * 0.66, 0.08 + (i % 2) * 0.09, Math.cos(a + 0.55) * 0.66], 0.022, 5), i % 3 ? C.paleposts : C.wood));
    lay(shell, shellLine((top) => [[0, 0.08], [0.21, 0.11], [0.33, 0.22], [0.375, 0.36], [0.36, top], [0.335, top - 0.008], [0.33, 0.36], [0.28, 0.23], [0, 0.15]]), C.cream);
    spots(shell, [[-0.6, 0.355, 0.32, 0.075], [0.5, 0.37, 0.4, 0.055], [0.2, 0.3, 0.2, 0.05]]);
    orb(baby, C.green, [0, 0.43, 0.01], [0.23, 0.25, 0.22], 3); orb(baby, C.green, [0, 0.39, 0.17], [0.14, 0.095, 0.11]); eyes(baby, 0.09, 0.51, 0.19, 0.072);
    baby.add(wire([[-0.08, 0.37, 0.265], [0, 0.34, 0.285], [0.08, 0.37, 0.265]]), C.ink); for (const s of both) orb(baby, C.ink, [s * 0.037, 0.42, 0.277], 0.014, 1);
    lay(baby, shellLine((top) => [[0, 0.79], [0.17, 0.76], [0.29, 0.67], [0.335, top + 0.006], [0.36, top + 0.002], [0.32, 0.71], [0.2, 0.84], [0, 0.88]]), C.cream);
    spots(baby, [[0.3, 0.3, 0.73, 0.06], [-0.9, 0.33, 0.68, 0.05]]);
    grass(nest, [0.68, 0.2], [-0.6, 0.38]);
    return { nodes: { nest: { part: nest }, shell: { from: [0, 0.1, 0], part: shell }, baby: { up: "shell", from: [0, 0.5, 0], part: baby } } };
  },
  live: show(1.8, [["crack", 0.3, 1.2], [0.75, "peep", 0.4], [1.2, "peep", 0.25, 1.3]], (n) => ({
    frame(g, t, near, w) {
      const rock = up(g, 0, 0.1, 0.4, 0.75), peep = up(g, 0.5, 0.85, 1.35, 1.75);
      aim(n.shell, 0, 0, 0.17 * rock * Math.sin(g * 17) + 0.028 * Math.sin(t * 2.6) * Math.max(0, Math.sin(t * 0.9)) * near + w * 0.55);
      put(n.baby, 0, 0.36 * peep + Math.max(0, w) * 0.3, 0);
      aim(n.baby, 0, 0.45 * peep * Math.sin(g * 6), 0.09 * peep * Math.sin(g * 8));
    },
  })),
};

export default [ladybird, tulips, roundTree, dino, windmill, frogPond, ducks, lamp, flag, rainbow, dog, birdFence, balloons, mushrooms, letterbox, appleTree, kite, digger, rocket, egg];
