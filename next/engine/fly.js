/* Things that fly, and light that says "here". One way for every screen, so that the same thing always looks the same.
     await fly(app, mesh, to, { seconds: 0.7, high: 1.2, turn: 6, land: true })     in an arc, leaning into it; to: a Vector3 or a function (it may move); land: it arrives with weight, a little dust and a sound
     const halo = new Halo(app, group, { r: 1 })   halo.at([x, y, z])  halo.show(true)  halo.step(dt)     a ring of light on the ground under what is meant */
import { Mesh, Quaternion, Vector3 } from "./three.js";
import { Spring, ease, mix } from "./move.js";
import { C, like } from "./colors.js";
import { Part, ring } from "./shape.js";

const A = new Vector3(), Q = new Quaternion(), AX = new Vector3();
export async function fly(app, o, to, { seconds, high, turn = 0, land = true, sound = "thump", gain = 0.4, size } = {}) {
  const from = o.position.clone(), was = o.quaternion.clone(), s0 = o.scale.x, goal = () => (typeof to === "function" ? to() : to), long = from.distanceTo(goal()), up = high ?? 0.5 + long * 0.28; seconds ??= 0.38 + long * 0.075;
  AX.set(goal().z - from.z, 0, from.x - goal().x); const axis = AX.lengthSq() > 1e-6 ? AX.clone().normalize() : new Vector3(1, 0, 0); // It turns over the way it goes.
  await app.film.play(seconds, (t) => { const k = mix(t, ease.inOut(t), 0.35), g = goal(); o.position.lerpVectors(from, A.copy(g), k); o.position.y += Math.sin(Math.PI * k) * up; o.quaternion.copy(was).premultiply(Q.setFromAxisAngle(axis, (turn ? turn * ease.inOut(t) : Math.sin(Math.PI * 2 * t) * -0.16))); if (size) o.scale.setScalar(mix(s0, size, ease.inOut(t))); }, (t) => t);
  o.position.copy(goal()); o.quaternion.copy(was); if (!land) return;
  app.sound.play(sound, { gain }); app.bits.puff(o.getWorldPosition(new Vector3()), 4, { size: 0.16, wide: 0.8 }); const s = o.scale.x;
  await app.film.play(0.3, (t) => { const k = Math.sin(Math.PI * t) * (1 - t) * 0.24; o.scale.set(s * (1 + k * 0.6), s * (1 - k), s * (1 + k * 0.6)); }, (t) => t); o.scale.setScalar(s);
}
export class Halo {
  constructor(app, up, { r = 1, paint = like(C.lamp, { g: 1.25 }), thick = 0.09 } = {}) {
    const m = (this.mesh = new Mesh(new Part().add(ring(r, r - thick * 1.8, thick * 0.7, thick * 0.3, Math.max(40, Math.round(r * 40))), paint).build([0, 0, 0], 0), app.stage.paint.solid)); m.userData.deaf = true; m.visible = false; up.add(m);
    this.calm = app.stage.calm; this.k = new Spring(0, 1.8, 0.5); this.t = 0; this.big = 1;
  }
  at(p, size = 1) { if (p.isVector3) this.mesh.position.copy(p); else this.mesh.position.set(...p); this.big = size; return this; }
  show(on) { this.k.to = on ? 1 : 0; return this; }
  step(dt) { this.t += dt; const k = this.k.step(dt), b = this.calm ? 1 : 1 + Math.sin(this.t * 2.6) * 0.015; this.mesh.visible = k > 0.02; this.mesh.scale.set(this.big * mix(1.14, 1, k) * b, Math.max(0.01, k), this.big * mix(1.14, 1, k) * b); }
}
