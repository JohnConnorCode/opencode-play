/* Scenery that answers a touch. Everything still stands in one mesh; what he touches moves for a moment inside of it, so it costs no draw and no memory.
     const p = new Part(), live = new Alive(p);
     live.piece({ at: [3.4, 1, -5.5], r: 0.7, sound: "wood", how: "wobble" }, () => { p.add(…); p.add(…); });   as many pieces as belong together
     live.on(mesh)   the finished mesh, built without a point of its own (build())      live.toys(sing)   what place.toys needs      live.step(dt)
   how: wobble (tips to and fro on its foot), swing (hangs from its top), slide (comes out towards him and goes back), hop, spin (round its middle, on the axis that looks at him), shake */
import { Matrix4, Quaternion, Vector3 } from "./three.js";
import { Spring } from "./move.js";

const M = new Matrix4(), A = new Vector3(), B = new Vector3(), Q = new Quaternion(), ONE = new Vector3(1, 1, 1), X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
export class Alive {
  constructor(part) { this.part = part; this.list = []; this.now = new Set(); }
  piece(o, build) { const count = () => this.part.pieces.reduce((n, p) => n + p.shape.attributes.position.count, 0), from = count(); build(); this.list.push({ how: "wobble", far: 0.5, ...o, from, to: count(), k: new Spring(0, o.stiff || 2.4, 0.16) }); }
  on(mesh) { this.mesh = mesh; return mesh; }
  kick(t, force = 1) {
    if (!t.first) { const a = this.mesh.geometry.attributes; t.first = { p: a.position.array.slice(t.from * 3, t.to * 3), n: a.normal.array.slice(t.from * 3, t.to * 3) }; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < t.first.p.length; i += 3) { const [x, y, z] = t.first.p.subarray(i, i + 3); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } t.mid = new Vector3((x0 + x1) / 2, t.how === "wobble" || t.how === "hop" ? y0 : t.how === "swing" ? y1 : (y0 + y1) / 2, (z0 + z1) / 2); }
    t.k.kick(force * 3.4); this.now.add(t);
  }
  toys(sing) { return this.list.map((t) => ({ name: t.name, at: new Vector3(...t.at), r: t.r || 0.6, still: true, tap: () => { sing(t.sound || "wood", { gain: t.gain || 0.5, rate: (t.rate || 1) * (0.94 + Math.random() * 0.12) }); this.kick(t); }, push: () => { sing(t.sound || "wood", { gain: 0.4 }); this.kick(t, 0.7); } })); }
  step(dt) {
    if (!this.now.size) return; const a = this.mesh.geometry.attributes, pos = a.position.array, nor = a.normal.array;
    for (const t of this.now) {
      let k = t.k.step(dt) * t.far; if (Math.abs(t.k.x) < 0.004 && Math.abs(t.k.v) < 0.03) { k = 0; t.k.set(0); this.now.delete(t); }
      Q.identity(); A.set(0, 0, 0); if (t.how === "wobble" || t.how === "swing") Q.setFromAxisAngle(Z, k * 0.5); else if (t.how === "slide") A.set(0, 0, Math.abs(k) * 1.2); else if (t.how === "hop") A.set(0, Math.abs(k) * 0.9, 0); else if (t.how === "spin") Q.setFromAxisAngle(t.axis === "x" ? X : t.axis === "y" ? Y : Z, k * 4); else A.set(k * 0.3, 0, 0);
      M.compose(A.add(t.mid), Q, ONE); const { p, n } = t.first; for (let i = 0, o = t.from * 3; i < p.length; i += 3, o += 3) { B.set(p[i] - t.mid.x, p[i + 1] - t.mid.y, p[i + 2] - t.mid.z).applyMatrix4(M); pos[o] = B.x; pos[o + 1] = B.y; pos[o + 2] = B.z; B.set(n[i], n[i + 1], n[i + 2]).applyQuaternion(Q); nor[o] = B.x; nor[o + 1] = B.y; nor[o + 2] = B.z; }
      for (const x of [a.position, a.normal]) { x.addUpdateRange(t.from * 3, (t.to - t.from) * 3); x.needsUpdate = true; }
    }
  }
}
