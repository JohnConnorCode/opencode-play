/* The star tree on the hill, and the present beside it.
   The tree holds every star he ever won, by place value: small golden ones up to nine, big ones for ten, a giant on top for each hundred. The board says the number. Nothing on it ever goes down.
   Dark ones show the next, up to a present. The present has three lamps: each new star lights one, at the third it opens (gifts.js says what comes out).
   All stars are drawn at once, their threads too. A star is a plain thing: position, turn, scale, visible, home. */
import { Color, Euler, Group, Matrix4, Mesh, Quaternion, Vector3 } from "../engine/three.js";
import { clamp } from "../engine/move.js";
import { C, like } from "../engine/colors.js";
import { Part, ball, bolt, box, can, lathe, plate, rect, ring, star, tube } from "../engine/shape.js";
import { Many } from "../engine/many.js";
import { crown, pipe, roots, windy, at as laid, lay, chance } from "../engine/nature.js";
import { fit } from "../engine/print.js";

const { sin, cos, PI, max, min, abs } = Math, O = [0, 0, 0], FRONT = [90, 0, 0];
// The crown: six leafy balls into one another, [x, y, z, radius].
const CROWNS = [[0, 5.5, -0.5, 1.95], [-2.0, 4.5, -0.1, 1.55], [2.0, 4.65, -0.25, 1.55], [-1.2, 6.3, -1.0, 1.4], [1.25, 6.25, -0.9, 1.35], [0.1, 3.95, -1.2, 1.7]];
const MIDDLE = [0, 4.9, -0.4], SIZE = [0.44, 0.62, 0.95], THREAD = 0.7;
/** A place in front of the leaves: u right and v up as he sees them from `pitch`, then forward until it is clear of every crown. */
function front(u, v, pitch, gap = 0.36) {
  const s = sin(pitch), c = cos(pitch), q = [u, MIDDLE[1] + v * c, MIDDLE[2] - v * s], d = [0, s, c];
  let t = -9;
  for (const [x, y, z, r] of CROWNS) { const w = [q[0] - x, q[1] - y, q[2] - z], b = w[0] * d[0] + w[1] * d[1] + w[2] * d[2], in_ = b * b - w[0] ** 2 - w[1] ** 2 - w[2] ** 2 + (r * 1.14) ** 2; if (in_ > 0) t = max(t, Math.sqrt(in_) - b); }
  t = (t < -8 ? 0.6 : t) + gap;
  return q.map((x, i) => x + d[i] * t);
}
/** Where the stars hang, filled from the middle outwards: ten small ones below, ten big ones above them, the hundreds on top. */
const slots = (pitch) => {
  const rows = (vs, wide) => vs.flatMap((v, j) => [2, 1, 3, 0, 4].map((i) => front((i - 2) * wide + (j ? 0.22 : -0.22), v - (i % 2) * 0.2, pitch)));
  return [rows([-1.25, -0.3], 1.08), rows([0.8, 1.75], 1.12), [[0, 2.75], [-1.5, 2.35], [1.5, 2.35], [-2.8, 1.1], [2.8, 1.1], [0, 3.7]].map(([u, v]) => front(u, v, pitch, 0.55))];
};
/** A star like a cushion of gold: thick, its rims round. */
export const puffy = (r = 1, d = r * 0.42) => plate(star(r, r * 0.58, r * 0.17), d, d * 0.44, { rim: 4, steps: 4 });
const M = new Matrix4(), Q = new Quaternion(), S = new Vector3(), P = new Vector3(), E = new Euler(), DIM = ((a, b) => new Color(a.r / b.r, a.g / b.g, a.b / b.b))(new Color("#5d78c4"), new Color(C.gold.c)), GOLD = new Color(1, 1, 1);

export function starTree(stage, up, { winter = false, night = false, pitch = 0.4 } = {}) {
  const solid = stage.paint.solid, put = (part, to, o = {}) => { const m = new Mesh(part.build(o.from || O, o.shade ?? 0.6), solid); if (o.from) m.position.set(...o.from); m.castShadow = o.cast ?? true; m.receiveShadow = true; to.add(m); return m; };
  const top = new Group(), hang = new Group(), wind = windy(2.4, 7.4, 3.4, 0.5); up.add(top); top.position.y = 2.6; top.add(hang); hang.position.y = -2.6; // The crown rocks around the top of the trunk.
  // ---------- trunk, limbs, a little door ----------
  const p = new Part(), bark = C.bark;
  lay(p, pipe([[0, -0.1, 0], [-0.22, 0.9, 0.05], [0.18, 1.9, 0], [-0.08, 2.9, -0.2], [0.05, 4.4, -0.6]], (t) => 0.78 - 0.46 * min(1, t * 1.2), 0, 18, 5), bark);
  lay(p, roots(), bark, laid(O, [0, 28, 0], [0.8, 0.62, 0.8])); // The door stands between two of its feet.
  for (const [x, y, z] of CROWNS.slice(1, 5)) lay(p, pipe([[0, y * 0.46, -0.1], [x * 0.45, y * 0.68, z * 0.6], [x * 0.85, y * 0.9, z]], 0.32, 0.12, 11, 4), bark);
  lay(p, pipe([[0, 2.5, 0], [-1.2, 3.1, 0.4], [-2.2, 3.2, 0.66], [-3.05, 3.15, 0.7]], 0.27, 0.1, 10, 4, true), bark);
  p.add(can(0.42, 0.4, 0.05), C.teal, [-0.1, 0.76, 0.66], FRONT).add(ring(0.55, 0.4, 0.5, 0.06), C.plank, [-0.1, 0.76, 0.68], FRONT).add(ball(0.06), C.brass, [0.14, 0.74, 0.9]).add(ring(0.14, 0.09, 0.05, 0.015), C.brass, [-0.1, 0.94, 0.87], FRONT).add(can(0.09, 0.03, 0), C.warm, [-0.1, 0.94, 0.865], FRONT);
  for (const [y, z, w] of [[0.05, 1.58, 1.05], [0.17, 1.32, 0.9], [0.28, 1.1, 0.8]]) p.add(box(w, 0.13, 0.34, 0.045), C.plank, [-0.1, y, z]);
  put(p, up);
  // ---------- the crown ----------
  const greens = winter ? [C.fir, C.leaf3, like(C.leaf3, "#3d8a55")] : [C.leaf, C.leaf2, C.leaf, C.leaf3, C.leaf2, C.leaf3], c = new Part(), any = chance(4);
  crown(c, any, CROWNS.map(([x, y, z, r], i) => [x, y, z, r, 0.92, greens[i % greens.length]]), { lumps: 22, swell: 0.2, wind, long: 0.44, greens: winter ? [C.leaf3, C.fir, C.leaf] : [C.leaf2, C.leaf, like(C.leaf2, "#8fd048"), C.leaf3], up: -0.7, snow: winter });
  // Blossoms in the front.
  const petal = plate([...Array(10)].map((_, i) => { const a = (i / 10) * PI * 2, r = i % 2 ? 0.075 : 0.15; return [cos(a) * r, sin(a) * r, 0.03]; }), 0.05, 0.02, { rim: 1, steps: 2, back: false }), tip = 90 - (pitch * 180) / PI - 90;
  if (!winter) for (let i = 0; i < 40; i++) { const at = front(((i * 0.618) % 1) * 6.4 - 3.2, ((i * 0.755) % 1) * 4.6 - 1.9, pitch, 0.06); c.add(petal, i % 3 ? C.pink : C.white, at, [tip, 0, i * 40], 1, true).add(ball(0.04, 8), C.yellow, [at[0], at[1] + 0.012, at[2] + 0.03], O, 1, true); }
  put(c, hang, { shade: 0.9 });
  // ---------- what hangs in it: lanterns, a swing, in winter small lights ----------
  const LIGHTS = [[-2.75, 3.35, 0.75, C.red], [2.8, 3.45, 0.55, C.orange], [1.45, 2.95, 0.9, C.yellow]], lanterns = new Many(new Part("Lamp", "swing").add(can(0.022, 1.4, 0, 8), C.linen, [0, 0.3, 0]).add(ball(0.28, 24), like(C.tint, { g: night ? 0.85 : 0.22 }), [0, -0.64, 0], O, [1, 1.12, 1]).add(ring(0.17, 0.05, 0.08, 0.02, 20), C.cream, [0, -0.35, 0]).add(ring(0.14, 0.04, 0.07, 0.02, 20), C.cream, [0, -0.94, 0]).build(O, 0.6), solid, 3); // Three of one shape, each its own colour.
  LIGHTS.forEach(([, , , p], i) => lanterns.setColorAt(i, new Color(p.c))); lanterns.castShadow = lanterns.receiveShadow = true; lanterns.frustumCulled = false; hang.add(lanterns);
  const swing = put(new Part().add(tube([[-0.36, 0, 0], [-0.36, -1.9, 0]], 0.026, 0.026, { sides: 8, smooth: 0 }), C.linen).add(tube([[0.36, 0, 0], [0.36, -1.9, 0]], 0.026, 0.026, { sides: 8, smooth: 0 }), C.linen).add(box(1.0, 0.1, 0.4, 0.045, 2), C.plank, [0, -1.92, 0]), up); swing.position.set(-2.55, 3.1, 0.7);
  // ---------- the stars, each on a thread ----------
  const kinds = slots(pitch).map((list, k) => list.map((home) => ({ position: new Vector3(...home), home, size: SIZE[k], visible: false, turn: 0, scale: 1 }))), spare = [-0.75, 0.75].map((u) => front(u, -2.6, pitch));
  const dim = [0, 1, 2].map(() => ({ position: new Vector3(), home: spare[0], size: SIZE[0], visible: false, turn: 0, scale: 1, dark: true })), all = [...kinds.flat(), ...dim], n = all.length;
  const gold = new Many(new Part().add(puffy(1), C.gold).build(O, 0), solid, n), thread = new Many(new Part().add(can(0.016, 1, 0, 6), C.linen, [0, -0.5, 0]).build(O, 0), solid, n);
  for (const m of [gold, thread]) { m.castShadow = true; m.frustumCulled = false; hang.add(m); }
  thread.castShadow = false; let golden = -1;
  const glow = put(new Part().add(puffy(1, 0.06), like(C.lamp, "#fff3a6")), hang, { cast: false, shade: 0 });
  let shake = 9, newest = null, twist = 0;
  return {
    hang, kinds, dim,
    /** Where the i-th of ten stands when they line up, well in front of the leaves. */
    row: (i) => front((i - 4.5) * 0.96, 0.1, pitch, 1.3),
    /** n stars are his, and lit lamps of the present burn. */
    show(count, lit) {
      dim.forEach((s, j) => { const i = (count % 10) + j, home = (i < 10 ? kinds[0][i].home : spare[i - 10]) || spare[0]; if (j < 3 - lit && (!s.visible || s.home !== home)) s.hit = 0; s.visible = j < 3 - lit; s.home = home; });
      const many = [count % 10, Math.floor(count / 10) % 10, min(6, Math.floor(count / 100))];
      kinds.forEach((list, k) => list.forEach((s, i) => (s.visible = i < many[k])));
      const k = many.findIndex((m) => m);
      newest = k < 0 ? null : kinds[k][many[k] - 1];
    },
    /** The star that is the nth: which kind, which place. */
    slot: (count) => kinds[0][(count - 1) % 10],
    /** A star has come to where a dark one hung. */
    fill(s) { for (const d of dim) if (d.home === s.home) d.visible = false; },
    /** Up to ten of the stars he sees, to ring one after the other. */
    ringing: () => kinds.flat().filter((s) => s.visible).slice(0, 10),
    rustle() { shake = 0; },
    /** Where a star is in the world. */
    where: (s) => { hang.updateWorldMatrix(true, false); return hang.localToWorld(s.position.clone()); },
    /** spin: how fast the land turns. The crown is taken along a little, and its stars swing. */
    step(dt, time, spin = 0) {
      shake += dt; const k = shake < 1.6 ? 1 - shake / 1.6 : 0; twist += (clamp(spin * 0.12, -0.3, 0.3) - twist) * min(1, dt * 5);
      top.rotation.set(sin(time * 0.7) * 0.008, twist, sin(time * 0.9) * 0.012 + sin(shake * 17) * 0.03 * k);
      let k_ = 0; // Only those he sees are drawn: golden ones first, then the dark ones.
      all.forEach((s, i) => {
        if (s.hit < 0.5) s.hit += dt; if (!s.visible) return; const free = s.spin === undefined, a = sin(time * 1.5 + i * 1.7) * 0.075 + sin(shake * 11 + i) * 0.22 * k + twist * 1.1;
        if (free) s.position.set(s.home[0] + sin(a) * THREAD, s.home[1] + (1 - cos(a)) * THREAD, s.home[2]);
        s.scale = s.size * (s.big ?? 1 + (s.hit < 0.5 ? sin((s.hit / 0.5) * PI) * 0.6 : 0)); s.turn = s.spin ?? a;
        gold.setMatrixAt(k_, M.compose(s.position, Q.setFromEuler(E.set(0, free ? sin(time * 0.8 + i) * 0.16 : 0, s.turn)), S.setScalar(s.scale)));
        thread.setMatrixAt(k_++, M.compose(P.set(s.home[0], s.home[1] + THREAD, s.home[2]), Q.setFromEuler(E.set(0, 0, a)), S.set(1, free ? THREAD - s.size * 0.86 : 0, 1)));
      });
      const lit = all.filter((s) => s.visible && !s.dark).length; gold.count = thread.count = k_; if (lit !== golden) { golden = lit; for (let i = 0; i < n; i++) gold.setColorAt(i, i < lit ? GOLD : DIM); gold.instanceColor.needsUpdate = true; }
      gold.instanceMatrix.needsUpdate = thread.instanceMatrix.needsUpdate = true;
      glow.visible = !!newest?.visible && newest.spin === undefined;
      if (glow.visible) { glow.position.copy(newest.position); glow.position.z -= 0.2; glow.rotation.z = newest.turn; glow.scale.setScalar(newest.size * (1.4 + sin(time * 4) * 0.12)); }
      swing.rotation.set(sin(time * 1.3) * 0.22, 0, sin(time * 0.8) * 0.05 + sin(shake * 7) * 0.2 * k - twist * 0.8);
      LIGHTS.forEach(([x, y, z], i) => lanterns.setMatrixAt(i, M.makeRotationZ(sin(time * 1.1 + i * 2) * 0.09 + sin(shake * 8 + i) * 0.25 * k + twist * 0.9).setPosition(x, y, z))); lanterns.instanceMatrix.needsUpdate = true;
    },
  };
}

/** The board with his number: true shapes, in the print he learns, a golden star before it. */
export function board(stage, up) {
  const p = new Part(), group = new Group(); up.add(group);
  for (const x of [-0.8, 0.8]) p.add(can(0.085, 1.5, 0.03, 16), C.post, [x, 0.7, -0.09]).add(ball(0.11, 16), C.brass, [x, 1.5, -0.09]);
  p.add(plate(rect(2.15, 1.16, 0.24), 0.14, 0.05), C.wood, [0, 0.86, 0]).add(plate(rect(1.95, 0.96, 0.18), 0.05, 0.018, { back: false }), C.cream, [0, 0.86, 0.06]).add(puffy(0.27), C.gold, [-0.62, 0.86, 0.14]);
  for (const x of [-1, 1]) for (const y of [-1, 1]) p.add(bolt(0.045, 0.04), C.brass, [x * 0.98, 0.86 + y * 0.49, 0.07], O, 1, true);
  const base = new Mesh(p.build(O, 0.6), stage.paint.solid), m = new Mesh(undefined, stage.paint.solid); base.castShadow = base.receiveShadow = true; m.position.set(0.31, 0.86, 0.09); group.add(base, m);
  let told, jump = 9;
  return { group, get n() { return told; }, hop: () => (jump = 0), step(dt) { jump += dt; const k = jump < 0.6 ? sin((jump / 0.6) * PI) : 0; m.scale.setScalar(1 + k * 0.35); },
    set(n) { if (n === told) return; told = n; m.geometry.dispose(); m.geometry = fit(String(n), 1.1, 0.72, { paint: C.navy, thick: 0.08, round: 0.014 }).build(O, 0); } };
}

export function present(stage, up) {
  const solid = stage.paint.solid, p = new Part(), W = 1.3, box0 = new Group(), put = (part, to, from) => { const m = new Mesh(part.build(O, 0.6), solid); m.castShadow = m.receiveShadow = true; if (from) m.position.set(...from); to.add(m); return m; }; up.add(box0);
  p.add(box(W, 0.86, 1.0, 0.06, 2), C.plank, [0, 0.45, 0]); for (const y of [0.15, 0.76]) p.add(box(W + 0.08, 0.13, 1.08, 0.04), C.wood, [0, y, 0]);
  for (const x of [-0.58, 0.58]) for (const z of [-0.46, 0.46]) p.add(box(0.17, 0.9, 0.17, 0.04), C.post, [x, 0.45, z]);
  for (const x of [-0.58, 0.58]) for (const y of [0.15, 0.76]) p.add(bolt(0.035, 0.03), C.brass, [x, y, 0.555], O, 1, true);
  const body = put(p, box0), lid = put(new Part().add(box(W + 0.14, 0.18, 1.14, 0.06, 2), C.wood, [0, 0.09, 0.55]).add(box(0.24, 0.21, 1.17, 0.05), C.red, [0, 0.1, 0.55]).add(ring(0.21, 0.1, 0.13, 0.05, 26), C.red, [-0.18, 0.31, 0.55], [90, 25, 0]).add(ring(0.21, 0.1, 0.13, 0.05, 26), C.red, [0.18, 0.31, 0.55], [90, -25, 0]).add(ball(0.11, 18), C.red, [0, 0.25, 0.55]), box0, [0, 0.88, -0.55]);
  const shine = put(new Part().add(puffy(0.5, 0.08), like(C.lamp, "#fff3a6")), box0), lamp = puffy(0.17, 0.09);
  const lamps = new Many(new Part().add(lamp, like(C.tint, { g: 0.9 })).build(O, 0), solid, 3), DARK = new Color("#2b3050"), GOLDEN = new Color(C.gold.c); let burning = ""; lamps.frustumCulled = false; box0.add(lamps); // Dark or golden: only their colour changes.
  let open = 9, lit = 0, rattle = 9, peek = 9;
  return {
    node: box0,
    set(n) { lit = n; },
    /** A touch: it shakes, the lid lifts a little, light comes out, the lamps still dark call one after the other. */
    peek() { rattle = 0; peek = 0; },
    open() { open = 0; },
    step(dt, time) {
      open += dt; rattle += dt; peek += dt;
      const o = open < 1.3 ? min(1, open * 4) : 0, ajar = peek < 1 ? sin(peek * PI) : 0;
      shine.visible = ajar > 0.1; shine.scale.setScalar(0.4 + ajar * 0.9); shine.position.set(0, 0.92 + ajar * 0.55, 0); shine.rotation.z = peek * 3;
      lid.rotation.x += (-o * 2.1 - ajar * 0.6 - lid.rotation.x) * min(1, dt * 12);
      // The next one comes down from above and lands with a little bounce.
      const fall = open < 1.3 ? 0 : open < 1.75 ? 1 - (open - 1.3) / 0.45 : 0;
      box0.position.y = fall * fall * 6 + (open >= 1.75 && open < 2.1 ? sin(((open - 1.75) / 0.35) * PI) * 0.28 : 0); box0.visible = !(open > 0.9 && open < 1.3);
      body.rotation.z = rattle < 0.7 ? sin(rattle * 30) * 0.08 * (1 - rattle / 0.7) : 0;
      const on = [0, 1, 2].map((i) => (open < 1.3 ? sin(open * 22 + i * 2) > -0.3 : i < lit)); if (burning !== on.join()) { burning = on.join(); on.forEach((o, i) => lamps.setColorAt(i, o ? GOLDEN : DARK)); lamps.instanceColor.needsUpdate = true; }
      on.forEach((o, i) => lamps.setMatrixAt(i, M.makeScale(...Array(3).fill(o ? 1 + max(0, sin(time * 3 - i)) * 0.16 + (rattle < 0.7 ? 0.25 : 0) : peek < 1.6 && i >= lit ? 1 + max(0, sin((peek - 0.3 - (i - lit) * 0.3) * 7)) * 0.6 : 1)).setPosition((i - 1) * 0.38, 0.455, 0.54))); lamps.instanceMatrix.needsUpdate = true;
    },
  };
}

/** A star with three parts, as it hangs in the games (engine/goal.js), small: what he has of it is golden. n: how many he has. */
const kite = (i) => { const a = PI / 2 + (i * PI * 2) / 5, at = (r, b, round) => [cos(b) * r, sin(b) * r, round], mid = at(0.03, a, 0.004); return plate([mid, at(0.25, a - PI / 5, 0.012), at(0.5, a, 0.05), at(0.25, a + PI / 5, 0.012)], 0.14, 0.05, { rim: 2, steps: 2 }); };
export function unfinished(stage, up, n) {
  const p = new Part().add(plate(star(0.66, 0.37, 0.11), 0.14, 0.05, { rim: 3, steps: 3 }), C.navy, [0, 0, -0.05]).add(ring(0.1, 0.055, 0.07, 0.025, 18), C.steel, [0, 0.72, 0], FRONT).add(can(0.02, 0.5, 0, 8), C.steel, [0, 1.0, 0]);
  for (const k of [[2, 3], [1, 4], [0]].slice(0, n).flat()) p.add(kite(k), C.gold, [0, 0, 0.05]);
  const o = new Mesh(p.build(O, 0.4), stage.paint.solid); o.castShadow = true; up.add(o);
  return { o, step(time) { o.rotation.set(0, sin(time * 1.2) * 0.3, sin(time * 2.1) * 0.12); o.scale.setScalar(1 + max(0, sin(time * 2.4) - 0.6) * 0.25); } };
}
