/* Small flying things: dust, steam, sparks, drops, snow, paper. All of them are one mesh and one draw.
   const bits = new Bits(stage);  bits.puff(at, 6)  bits.spark(at, 10)  bits.drop(at, floor)  bits.snow(at)  bits.paper(at, 24)   bits.close() */
import { Color, InstancedMesh, Matrix4, Quaternion, Vector3 } from "./three.js";
import { Part, ball } from "./shape.js";
import { clamp } from "./move.js";

const MOST = 180, M = new Matrix4(), S = new Vector3(), Q = new Quaternion(), AXIS = new Vector3(), C = new Color(), any = (a, b) => a + Math.random() * (b - a), PAPER = ["#ff9b1f", "#ffd03a", "#18b3ab", "#f2542a", "#fff0d4"].map((c) => new Color(c));
export class Bits {
  constructor(stage) {
    this.stage = stage; this.list = [];
    const m = (this.mesh = new InstancedMesh(new Part().add(ball(1, 14), { c: "#ffffff", r: 0.6, g: 0.3 }).build(), stage.paint.solid, MOST));
    m.count = 0; m.visible = m.frustumCulled = false; for (let i = 0; i < MOST; i++) m.setColorAt(i, PAPER[0]);
    stage.scene.add(m); this.tick = (dt) => this.step(dt); stage.steps.add(this.tick);
  }
  close() { this.stage.steps.delete(this.tick); this.mesh.removeFromParent(); this.mesh.geometry.dispose(); }
  add(b) { if (this.list.length < MOST) this.list.push({ age: 0, pull: 0, drag: 0, size: [1, 1, 1], turn: any(0, 6), spin: 0, floor: -99, ...b }); }
  puff(at, n = 6, { color = "#f3e7d3", size = 0.3, wide = 1.4, up = 0.7 } = {}) { const c = new Color(color); for (let i = 0; i < n; i++) { const a = (i / n) * 6.3 + any(0, 0.6); this.add({ kind: "puff", p: at.clone(), v: new Vector3(Math.cos(a) * wide * any(0.6, 1), up * any(0.6, 1.3), Math.sin(a) * wide * any(0.6, 1)), life: any(0.6, 1.1), big: size * any(0.7, 1.2), drag: 3.2, c }); } }
  spark(at, n = 10, { color = "#ffd23c", fast = 3.4, size = 0.055 } = {}) { const c = new Color(color).multiplyScalar(2.2); for (let i = 0; i < n; i++) this.add({ kind: "spark", p: at.clone(), v: new Vector3(any(-1, 1), any(-0.2, 1.3), any(-1, 1)).normalize().multiplyScalar(fast * any(0.5, 1)), life: any(0.35, 0.7), big: size, pull: 8, c }); }
  drop(at, floor, { color = "#5fc0ee", fast = 7 } = {}) { this.add({ kind: "drop", p: at.clone(), v: new Vector3(0, -fast, 0), life: 3, big: 0.055, size: [0.7, 2.6, 0.7], c: new Color(color), floor, splash: true }); }
  snow(at, floor) { this.add({ kind: "snow", p: at.clone(), v: new Vector3(any(-0.3, 0.3), any(-1.1, -0.7), any(-0.2, 0.2)), life: 9, big: any(0.05, 0.09), c: new Color("#ffffff"), floor }); }
  /** Paper is for joy, and follows how much is celebrated (grow.js). */
  paper(at, n = 24) { n = globalThis.Cheer?.some(n) ?? n; for (let i = 0; i < n; i++) this.add({ kind: "paper", p: at.clone(), v: new Vector3(any(-2.6, 2.6), any(2.5, 6), any(-1.6, 2)), life: any(1.6, 2.6), big: any(0.07, 0.11), size: [1, 0.16, 1.5], spin: any(-9, 9), pull: 5.5, drag: 1.3, c: PAPER[i % PAPER.length] }); }
  step(dt) {
    const keep = [];
    for (const b of this.list) {
      b.age += dt; b.v.y -= b.pull * dt; b.v.multiplyScalar(Math.exp(-b.drag * dt)); b.p.addScaledVector(b.v, dt); b.turn += b.spin * dt;
      if (b.age > b.life) continue;
      if (b.p.y < b.floor) { if (b.splash) for (let i = 0; i < 2; i++) this.add({ kind: "spark", p: b.p.clone().setY(b.floor + 0.02), v: new Vector3(any(-1, 1), any(0.8, 1.6), any(-1, 1)), life: 0.3, big: 0.035, pull: 9, c: b.c }); continue; }
      keep.push(b);
    }
    // What was thrown while stepping (a splash) comes after the ones that were there.
    this.list = keep.concat(this.list.filter((b) => b.age === 0));
    this.list.forEach((b, i) => {
      const t = b.age / b.life, k = b.kind === "puff" ? b.big * (0.35 + 0.9 * Math.sqrt(t)) * clamp((1 - t) * 2.2) : b.big * clamp((1 - t) * 4);
      M.compose(b.p, Q.setFromAxisAngle(AXIS.set(0.5, 0.8, 0.33).normalize(), b.spin ? b.turn : 0), S.set(...b.size).multiplyScalar(k)); this.mesh.setMatrixAt(i, M); this.mesh.setColorAt(i, C.copy(b.c));
    });
    this.mesh.visible = this.list.length > 0; this.mesh.count = this.list.length; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true;
  }
}
