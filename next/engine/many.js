/* Many of one shape, drawn at once: new Many(shape, paint, n), used like three's InstancedMesh. Every one has a colour of its own, white at first:
   without colours the graphics card needs a second program of the same paint, and preparing that stops the picture the first time.
     new Around(shape, paint, [[which way, matrix], …])   they stand round the middle of a world that turns: around.face(yaw) draws only those on his side of it
     const face = facing(mesh, ends)                      the same for one merged shape whose pieces go all the way round: face(yaw)
     new Wheels(shape, paint, [[x, y, z, radius], …])     wheels.roll(how far) */
import { BufferAttribute, Color, InstancedMesh, Matrix4, Vector3 } from "./three.js";
const WHITE = new Color(1, 1, 1), TAU = Math.PI * 2, turned = (a) => a - TAU * Math.round(a / TAU);
export class Many extends InstancedMesh {
  constructor(shape, paint, n) { super(shape, paint, n); this.setColorAt(0, WHITE); }
}
export class Around extends Many {
  constructor(shape, paint, list) { super(shape, paint, list.length); this.list = list; this.part = 1; this.yaw = null; this.frustumCulled = false; this.face(0); }
  /** On a slow device what is only decoration stands thinner (stage.simple). */
  thin(k) { this.part = k; this.yaw = null; }
  face(yaw, arc = 2) {
    if (this.yaw !== null && Math.abs(turned(yaw - this.yaw)) < 0.1) return; this.yaw = yaw; let n = 0;
    this.list.forEach(([a, m], i) => { if ((i * 0.618) % 1 < this.part && Math.abs(turned(a + yaw)) < arc) this.setMatrixAt(n++, m); });
    this.count = n; this.instanceMatrix.needsUpdate = true;
  }
}
/** ends: where in the index each of the equal parts of the circle ends, one after the other from 0 on. */
export function facing(mesh, ends) {
  const g = mesh.geometry, was = g.index.array, n = ends.length, all = was.length, two = new was.constructor(all * 2), from = (i) => (i ? ends[i - 1] : 0), step = TAU / n; two.set(was); two.set(was, all); g.setIndex(new BufferAttribute(two, 1));
  return (yaw, arc = 2.1) => { const a = Math.floor((-yaw - arc) / step), count = Math.min(n, Math.floor((-yaw + arc) / step) - a + 1), s = ((a % n) + n) % n, e = s + count, end = e > n ? all + from(e - n) : e === n ? all : from(e); g.setDrawRange(from(s), end - from(s)); };
}
const M = new Matrix4(), V = new Vector3();
/** Wheels of one shape (rail.js: radius 1, turning round z), all in one draw. list: [[x, y, z, radius], …]. roll(d): it has gone so far toward +x. */
export class Wheels extends Many {
  constructor(shape, paint, list) { super(shape, paint, list.length); this.list = list; this.castShadow = true; this.roll(0); }
  roll(d) { this.list.forEach(([x, y, z, r], i) => this.setMatrixAt(i, M.makeRotationZ(-d / r).scale(V.setScalar(r)).setPosition(x, y, z))); this.instanceMatrix.needsUpdate = true; }
}
const NOW = new Matrix4(), NONE = new Matrix4().makeScale(0, 0, 0);
/** Many of one shape, each where its handle is: new Flock(shape, paint, handles, top). A handle is anything with a place of its own (an Object3D somewhere in `top`, where the flock hangs),
    moved by hand as a mesh would be; one that is not visible is not drawn. follow() after they have moved. */
export class Flock extends Many {
  constructor(shape, paint, handles, top) {
    super(shape, paint, handles.length); Object.assign(this, { handles, top, was: handles.map(() => new Matrix4()) });
    this.castShadow = this.receiveShadow = true; this.frustumCulled = false; shape.addEventListener("dispose", () => this.dispose()); this.follow();
  }
  follow() {
    let any = false;
    this.handles.forEach((o, i) => {
      o.updateMatrix(); NOW.copy(o.matrix);
      for (let up = o.parent; up && up !== this.top; up = up.parent) { up.updateMatrix(); NOW.premultiply(up.matrix); }
      if (o.visible) any = true; else NOW.copy(NONE);
      if (!this.was[i].equals(NOW)) { this.was[i].copy(NOW); this.setMatrixAt(i, NOW); this.instanceMatrix.needsUpdate = true; this.boundingSphere = null; }
    });
    this.visible = any;
  }
}
