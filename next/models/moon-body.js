/* A round red heart with a plaster across it and a stethoscope looped around it. It floats and beats: lub-dub. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, lathe, tube } from "../engine/shape.js";
import { Spring, ease, ramp } from "../engine/move.js";
import { Euler, Quaternion, Vector3 } from "../engine/three.js";

const { red, cream, teal, steel, brass, ink } = C;
const SIZE = 0.71, LOW = -0.08, DEEP = 1.85, O = [0, 0, 0], PI = Math.PI;
// The heart, as far from its middle as it is in every direction.
const f = (x, y, z) => (x * x + DEEP * z * z + y * y - 1) ** 3 - x * x * y ** 3 - 0.1125 * z * z * y ** 3;
const rad = (x, y, z) => { let a = 0.3, b = 0.4; while (b < 1.8 && f(x * b, y * b, z * b) < 0) { a = b; b += 0.1; } for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (f(x * m, y * m, z * m) < 0) a = m; else b = m; } return a; };
const heart = ([x, y, z], out = 0) => { const l = Math.hypot(x, y, z) || 1, r = rad(x / l, y / l, z / l) * SIZE + out / l; return [x * r, y * r + LOW, z * r]; };
// A direction from how far around (0 the front) and how high.
const way = (a, e) => [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)];
const out = (a, e, by) => heart(way(a, e), by);
// The plaster runs around it aslant.
const TILT = -0.56, aslant = ([x, y, z]) => { const c = Math.cos(TILT), s = Math.sin(TILT); return [x * c - y * s, x * s + y * c, z]; };
const strip = (w, seg, arc, off) => { const a = -arc * PI, c = Math.cos(a), s = Math.sin(a); return bend(lathe([[Math.cos(w), -Math.sin(w)], [1, 0], [Math.cos(w), Math.sin(w)]], seg, arc), ([x, y, z]) => heart(aslant([x * c + z * s, y, z * c - x * s]), off)); };

function body() {
  const p = new Part();
  p.add(bend(ball(1, 44), ([x, y, z]) => heart([x, -z, y])), red, O, O, 1, true);
  p.add(strip(0.15, 48, 1, 0.014), cream, O, O, 1, true).add(strip(0.215, 10, 0.13, 0.026), like(cream, "#f4d9ab"), O, O, 1, true);
  for (const e of [-0.15, 0.15]) p.add(tube([...Array(40)].map((_, i) => heart(aslant(way((i / 40) * PI * 2, e)), 0.018)), 0.018, 0.018, { sides: 5, smooth: 0, closed: true, caps: false }), brass, O, O, 1, true);
  for (const a of [-0.24, 0, 0.24]) for (const e of [-0.07, 0.07]) p.add(ball(0.024, 8), like(cream, "#c08a55"), heart(aslant(way(a, e)), 0.022), O, 1, true);
  return p;
}
// The soft tube: from the chest piece around its back to the fork in front.
const AROUND = [[1.25, -0.22], [1.9, -0.02], [2.55, 0.1], [3.14, 0.14], [3.75, 0.12], [4.35, 0.06], [4.95, -0.03], [5.4, -0.1]];
const FORK = out(5.76, -0.13, 0.09), BELL = out(0.62, -0.38, 0.075);
function loop() {
  const p = new Part().add(tube([BELL, ...AROUND.map(([a, e]) => out(a, e, 0.07)), FORK], 0.058, 0.058, { sides: 12, smooth: 4 }), teal);
  p.add(ball(0.082, 14), steel, FORK).add(ball(0.066, 12), brass, out(0.82, -0.32, 0.072));
  return p;
}
// Its chest piece, flat against the heart.
function bell() {
  const [x, y, z] = heart(way(0.62, -0.38)), n = new Vector3(x, y - LOW, z * DEEP).normalize();
  const e = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), n)), turn = [e.x, e.y, e.z].map((v) => (v * 180) / PI);
  const at = (d) => [x + n.x * d, y + n.y * d, z + n.z * d];
  return new Part()
    .add(lathe([[0, -0.025], [0.17, -0.025, 0.02], [0.18, 0.015, 0.02], [0.13, 0.065, 0.03], [0.06, 0.09, 0.02], [0, 0.095]], 32), steel, at(0.045), turn)
    .add(lathe([[0.155, -0.03], [0.2, -0.03, 0.018], [0.2, 0.02, 0.018], [0.165, 0.02]], 32), teal, at(0.028), turn)
    .add(ball(0.04, 12), brass, at(0.135));
}
// The two ear pieces hang from the fork and swing.
function ears() {
  const p = new Part(), [x, y, z] = FORK, dx = Math.cos(5.76), dz = -Math.sin(5.76);
  for (const s of [-1, 1]) {
    const to = (side, down, fore) => [x + dx * side * s + 0.03 * fore, y - down, z + dz * side * s + fore];
    p.add(tube([to(0, 0, 0), to(0.045, 0.13, 0.06), to(0.16, 0.24, 0.09), to(0.17, 0.38, 0.09), to(0.1, 0.47, 0.08)], 0.028, 0.028, { sides: 10 }), steel);
    p.add(ball(0.055, 14), ink, to(0.085, 0.485, 0.08), O, [1.1, 0.95, 1]).add(tube([to(0.145, 0.43, 0.088), to(0.105, 0.47, 0.082)], 0.042, 0.042, { sides: 10, smooth: 0 }), teal);
  }
  p.add(tube([[x - dx * 0.09, y - 0.2, z - dz * 0.09 + 0.08], [x, y - 0.24, z + 0.085], [x + dx * 0.09, y - 0.2, z + dz * 0.09 + 0.08]], 0.019, 0.019, { sides: 6 }), steel);
  return p;
}

export default {
  id: "moon-body", name: "Body",
  spec: () => ({
    nodes: {
      float: {},
      heart: { up: "float", part: body() },
      loop: { up: "float", part: loop() },
      bell: { up: "float", part: bell() },
      ears: { up: "float", from: FORK, part: ears() },
    },
  }),
  live(rig, k) {
    const { float, heart: red_, loop: band, bell: disc, ears: hang } = rig.nodes, e = new Euler();
    const swell = new Spring(0, 3.4, 0.28), late = new Spring(0, 2.4, 0.3), hop = new Spring(0, 1.5, 0.3), swing = new Spring(0, 1.1, 0.14);
    let time = 0, beat = 0.4, dub = -1, hurry = 0, go = -1, kickAt = 9, strong = 1;
    float.shift = new Vector3();
    const n = new Vector3(...BELL).sub(new Vector3(0, LOW, 0)).normalize();
    disc.shift = new Vector3();
    const lub = (power) => { swell.kick(2 * power); dub = 0.2; strong = power; };
    return {
      touch(node) {
        swell.kick(-2); hurry = 1; swing.kick(node === "ears" ? 6 : 2.5); k.play("pulse", { gain: 0.7 });
        if (node === "bell") { hop.kick(1); k.play("tap", { gain: 0.5 }); }
        if (go >= 0 && go < 1.4) { hop.kick(1.4); return k.spark([0, 0.35, 0.6], 6, { color: "#ff4a3a", size: 0.09 }); }
        go = 0; kickAt = 0.14;
      },
      step(dt, near) {
        time += dt;
        if (go >= 0) {
          const was = go; go += dt;
          if (was < kickAt && go >= kickAt) { lub(2.3); hop.kick(2.4); k.play("boing", { gain: 0.4, rate: 1.2 }); for (const s of [-1, 1]) k.spark([s * 0.55, 0.4, 0.45], 9, { color: "#ff4a3a", size: 0.11, fast: 1.4 }); k.spark([0, 0.75, 0.2], 6, { color: "#ff86a0", size: 0.08 }); beat = 0.55; }
          if ((was < 1.35 && go >= 1.35) || (was < 1.9 && go >= 1.9)) { k.play("pulse", { gain: 0.4, rate: 1.15 }); k.spark([0, 0.2, 0.62], 4, { color: "#ff4a3a", size: 0.07 }); }
          if (go > 2.4) go = -1;
        }
        // Its own beat: quicker for a while after he touched it.
        hurry *= Math.exp(-dt * 0.55);
        if ((beat -= dt) <= 0) { beat = (1.25 - 0.68 * hurry) * (0.95 + 0.1 * Math.random()); lub((0.35 + 0.65 * near) * (1 + 0.6 * hurry)); }
        if (dub >= 0 && (dub -= dt) < 0) swell.kick(1.2 * strong);
        const s = swell.step(dt); late.to = s; const l = late.step(dt), h = hop.step(dt), w = swing.step(dt), calm = k.calm ? 0.35 : 1;
        red_.scale.set(1 + s * 0.95, 1 + s * 0.7, 1 + s * 1.25);
        band.scale.set(1 + l * 0.85, 1 + l * 0.5, 1 + l);
        disc.shift.copy(n).multiplyScalar(s * 0.62);
        float.shift.y = (Math.sin(time * 1.5) * 0.035 * (0.3 + near) + h * 0.9) * calm;
        // Touched, it turns once all the way round, so he sees the tube go around its back.
        const turn = go < 0 || k.calm ? 0 : PI * 2 * ease.inOut(ramp(go, 0.14, 1.35));
        float.pose.setFromEuler(e.set(Math.sin(time * 1.9) * 0.04 * near * calm, Math.sin(time * 1.25) * 0.13 * near * calm + turn, Math.sin(time * 0.67) * 0.035 * near * calm));
        hang.pose.setFromEuler(e.set((w * 0.12 - h * 0.9) * calm, 0, (w * 0.16 + Math.sin(time * 1.9) * 0.05 * near) * calm));
        rig.awake = true; rig.step(dt);
      },
    };
  },
};
