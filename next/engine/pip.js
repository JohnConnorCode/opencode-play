/* Pip, the little helper in every game where no big robot stands: a ball that rolls in, turns up his visor and is a small robot. Gus's family, cheap to draw (7 parts, 5,000 triangles).
   He never tells the answer. He looks at what the boy holds, is glad, wonders, and catches the star.
   const pip = new Pip(app, { up, at: [x, y, z], yaw, size });   stands there at once; { rolled: true } begins as a ball
   pip.look(point or () => point or null)   pip.hop()   await pip.cheer()   pip.wonder()   pip.wave()   await pip.go([x, y, z])   rolls there as a ball
   pip.where()   a little over his head, in the world: goal.give(() => pip.where()), then pip.star()   pip.close()
   A touch on him: he laughs. */
import { Group, Mesh, Object3D, Vector3 } from "./three.js";
import { Part, ball, box, can, disc, lathe, plate, ring, star } from "./shape.js";
import { Spring, clamp, ease, mix } from "./move.js";
import { C, like } from "./colors.js";

const R = 0.4, UP = 0.13, TEAL = like(C.teal, "#10b3a6"), DEEP = like(C.deepteal, "#0a8f88"), CREAM = C.cream, NAVY = like(C.navy, "#1d2947"), NIGHT = like({ ...C.navy, r: 0.1 }, "#0d1424"), ORANGE = C.orange, AMBER = like(C.amber, "#ffb52a"), LIGHT = C.glow, GOLD = C.gold;
// A piece of a ball's skin: from one height to another (degrees over the middle), so many degrees wide, in front.
const skin = (r, low, top, wide, seg, inner) => { const at = (k, a) => [Math.max(0, Math.cos(a) * k), Math.sin(a) * k], a = (low * Math.PI) / 180, b = (top * Math.PI) / 180, n = 8, out = [...Array(n + 1)].map((_, i) => at(r, a + ((b - a) * i) / n)), back = inner ? [...Array(n + 1)].map((_, i) => at(inner, b + ((a - b) * i) / n)) : []; return lathe([...out, ...back, ...(inner ? [out[0]] : [])], seg, wide / 360); };
const front = (wide) => [0, -wide / 2, 0];
const PARTS = {
  core: () => { const p = new Part().add(ball(R, 28), TEAL).add(skin(R + 0.004, -16, 62, 128, 18), NIGHT, [0, 0, 0], front(128), 1, true); // The dark face.
    p.add(skin(R + 0.012, -19, -14, 136, 18), CREAM, [0, 0, 0], front(136), 1, true).add(skin(R + 0.003, -64, -58, 360, 30), DEEP, [0, 0, 0], [0, 0, 0], 1, true);
    p.add(ring(0.085, 0.064, 0.014, 0.005, 14, 0.36, -0.18), LIGHT, [0, 0.05, R + 0.004], [88, 0, 0], 1, true); // His smile.
    return p.add(plate(star(0.075, 0.042, 0.01), 0.02, 0.006, { back: false }), DEEP, [0, -0.215, 0.338], [32, 0, 0], 1, true); },
  visor: () => new Part().add(skin(R + 0.045, -20, 90, 166, 22, R + 0.02), CREAM, [0, 0, 0], front(166)).add(skin(R + 0.05, 8, 90, 30, 6, R + 0.03), ORANGE, [0, 0, 0], front(30), 1, true),
  eye: () => new Part().add(plate(disc(0.066, 18), 0.014, 0.005, { back: false }), LIGHT, [0, 0, 0], [0, 0, 0], [0.86, 1.2, 1]),
  arm: () => new Part().add(can(0.068, 0.27, 0.05, 14), CREAM, [0, -0.15, 0]).add(ball(0.088, 14), ORANGE, [0, -0.32, 0]).add(ball(0.04, 8), ORANGE, [0, -0.29, 0.085]),
  hubs: () => new Part().pair(can(0.125, 0.09, 0.03, 20), ORANGE, [R, 0, 0], [0, 0, 90]).pair(can(0.06, 0.03, 0.01, 14), NAVY, [R + 0.05, 0, 0], [0, 0, 90]).add(can(0.014, 0.26, 0, 8), NAVY, [-R - 0.02, 0.2, -0.03], [-10, 0, 0]).add(ball(0.045, 12), AMBER, [-R - 0.02, 0.34, -0.055]),
  feet: () => new Part().pair(can(0.055, 0.2, 0.01, 12), NAVY, [0.16, 0.16, 0]).pair(box(0.19, 0.1, 0.29, 0.045), ORANGE, [0.16, 0.05, 0.05]),
};
let made = null; // One set of shapes for all of him, everywhere.
export class Pip {
  constructor(app, { up, at = [0, 0, 0], yaw = 0, size = 1, rolled = false }) {
    this.app = app; const S = app.stage.paint.solid, solid = (g, to, shade = true) => { const m = new Mesh(g, S); m.castShadow = shade; m.receiveShadow = shade; to.add(m); return m; };
    made ||= Object.fromEntries(Object.entries(PARTS).map(([k, f]) => [k, f().build()]));
    this.group = new Group(); this.group.position.set(...at); this.group.rotation.y = yaw; this.group.scale.setScalar(size); up.add(this.group);
    this.body = new Object3D(); this.head = new Object3D(); this.group.add(this.body); this.body.add(this.head);
    this.core = solid(made.core, this.head); this.visor = solid(made.visor, this.head); this.hubs = solid(made.hubs, this.body); this.feet = solid(made.feet, this.group);
    this.eyes = [-1, 1].map((s) => { const o = new Object3D(), m = solid(made.eye, o, false); o.rotation.set(-0.36, s * 0.36, 0, "YXZ"); m.position.z = R + 0.008; this.head.add(o); return m; });
    this.arms = [1, -1].map((s) => { const m = solid(made.arm, this.body); m.side = s; return m; });
    const sp = (x, f, c) => new Spring(x, f, c);
    this.open = sp(rolled ? 0 : 1, 1.7, 0.5); this.y = sp(0, 2.2, 0.35); this.squash = sp(0, 3.4, 0.35); this.yaw = sp(0, 1.8, 0.8); this.nod = sp(0, 1.8, 0.8); this.tilt = sp(0, 1.8, 0.45); this.swing = [sp(0.25, 2.6, 0.45), sp(0.25, 2.6, 0.45)]; this.turn = sp(yaw, 1.4, 0.75);
    this.roll = 0; this.lid = 1; this.blink = 1 + Math.random() * 3; this.air = 0; this.v = 0; this.seen = null; this.idle = Math.random() * 9;
    this.tick = (dt, time) => this.step(dt, time); app.stage.steps.add(this.tick);
    this.off = app.touch.add({ at: () => this.body.getWorldPosition(new Vector3()), reach: () => { const a = this.body.getWorldPosition(new Vector3()), p = app.stage.spot(a), q = app.stage.spot(a.addScaledVector(app.stage.camera.up, this.group.getWorldScale(new Vector3()).y)); return 0.62 * Math.hypot(p[0] - q[0], p[1] - q[1]); }, down: () => this.laugh() });
    this.step(0, 0);
  }
  where() { return this.body.localToWorld(new Vector3(0, R + 0.42, 0)); }
  look(at) { this.seen = typeof at === "function" ? at : at ? () => at : null; }
  hop(v = 2.6) { if (this.air <= 0) { this.v = v; this.air = 0.001; this.squash.kick(-2); } }
  hands(l, r = l) { this.swing[0].to = l; this.swing[1].to = r; }
  laugh() { this.hop(2.4); this.tilt.kick(Math.random() < 0.5 ? 5 : -5); this.happy = 0.8; this.app.sound.play("yip", { gain: 0.45, rate: 1.25 }); }
  async cheer() { const { film } = this.app; this.happy = 1.6; this.hands(2.7); this.hop(3.4); await film.wait(0.3); const a = this.turn.to; await film.play(0.55, (t) => (this.spin = t * Math.PI * 2)); this.spin = 0; this.turn.to = a; this.hop(2.4); await film.wait(0.55); this.hands(0.25); }
  /** Hm? Not that. He tilts his head and scratches it. */
  async wonder() { const { film } = this.app; this.tilt.to = 0.34; this.hands(0.25, 2.5); this.app.sound.play("bloop", { gain: 0.35, rate: 0.9 }); await film.wait(1); this.tilt.to = 0; this.hands(0.25); }
  async wave() { const { film } = this.app; this.swing[0].to = 2.5; await film.play(1.3, (t) => (this.swing[0].to = 2.45 + Math.sin(t * 22) * 0.32)); this.hands(0.25); }
  /** Rolls there as a ball: in the space he stands in. */
  async go(at, { fast = 3.2 } = {}) {
    const { film, sound } = this.app, g = this.group, a = g.position.clone(), b = new Vector3(...at), way = b.clone().sub(a), far = Math.hypot(way.x, way.z), old = this.turn.to; if (far < 0.05) return;
    this.turn.to = Math.atan2(way.x, way.z); this.open.to = 0; await film.wait(0.42); const s = sound.loop("roll", { gain: 0.16, rate: 1.3 });
    try { await film.play(Math.max(0.5, far / fast), (t) => { g.position.lerpVectors(a, b, t); this.roll = (t * far) / (R * g.scale.x); }); } finally { s.stop(); }
    this.roll = 0; this.turn.to = old; this.open.to = 1; this.squash.kick(3); sound.play("click", { gain: 0.4 }); await film.wait(0.4);
  }
  /** The star he caught: from now on it shines on his chest. */
  star() { if (this.gold) return; this.gold = new Mesh(new Part().add(plate(star(0.115, 0.064, 0.016), 0.034, 0.01), GOLD).build(), this.app.stage.paint.solid); this.gold.position.set(0, -0.215, 0.36); this.gold.rotation.x = 0.56; this.head.add(this.gold); }
  step(dt, time) {
    const g = this.group, k = clamp(this.open.step(dt), 0, 1.15), far = 1 - Math.min(1, k);
    if (this.air > 0 || this.v > 0) { this.air += this.v * dt; this.v -= 11 * dt; if (this.air <= 0) { this.air = 0; this.squash.kick(clamp(-this.v, 0, 5)); this.v = 0; } }
    const sq = clamp(this.squash.step(dt) * 0.09, -0.16, 0.2);
    g.rotation.y = this.turn.step(dt) + (this.spin || 0);
    this.body.position.y = R + UP * k + this.air + Math.sin(time * 2.1) * 0.012 * k - sq * 0.3; this.body.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5);
    // Where he looks: at the thing, or a little around.
    let yaw = 0, nod = 0; const p = this.seen?.();
    if (p) { const q = g.worldToLocal(p.clone()).sub(this.body.position), d = Math.hypot(q.x, q.z); yaw = clamp(Math.atan2(q.x, q.z), -1.15, 1.15); nod = clamp(-Math.atan2(q.y, d), -0.75, 0.6); } else { this.idle += dt; const i = Math.floor(this.idle / 2.3) % 5; yaw = [0, 0.4, 0, -0.45, 0.1][i]; nod = [0, 0.08, -0.12, 0, 0][i]; }
    this.yaw.to = yaw * k; this.nod.to = nod * k; this.head.rotation.set(this.nod.step(dt) + this.roll, this.yaw.step(dt), this.tilt.step(dt), "YXZ"); this.body.rotation.z = this.tilt.x * 0.25; this.hubs.rotation.set(this.roll, this.yaw.x * 0.3, 0, "YXZ");
    this.visor.rotation.x = -mix(0, 1.32, k); // Up and back over the top.
    const f = Math.min(1, k); this.feet.position.y = far * 0.3 + this.air * 0.9; this.feet.scale.setScalar(Math.max(0.01, f)); this.feet.visible = f > 0.04;
    for (const [i, m] of this.arms.entries()) { m.position.set(m.side * mix(0.12, R + 0.05, f), 0.02, 0.02); m.rotation.set(0, 0, m.side * (this.swing[i].step(dt) * f)); m.scale.setScalar(Math.max(0.01, f)); m.visible = f > 0.04; }
    // Eyes: they blink; glad, they are narrow and high.
    this.blink -= dt; if (this.blink < -0.13) this.blink = 1.6 + Math.random() * 3.4; this.happy = Math.max(0, (this.happy || 0) - dt); const shut = this.blink < 0 ? 0.12 : 1, glad = this.happy > 0 ? 0.55 : 1; this.lid += (Math.min(shut, glad) - this.lid) * Math.min(1, dt * 26);
    for (const m of this.eyes) { m.scale.y = this.lid; m.visible = k > 0.5; m.position.y = this.happy > 0 ? 0.012 : 0; }
  }
  close() { this.app.stage.steps.delete(this.tick); this.off(); this.group.removeFromParent(); this.gold?.geometry.dispose(); }
}
