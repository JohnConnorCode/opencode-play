/* Several meshes drawn as one: every piece of its own costs the tablet a draw, and one more for its shadow.
     weld(meshes, into, paint)     one shape for good, as they stand now, in the measure of `into`, where it hangs
     const r = new Rest(group, paint)     something that moves only now and then:  r.rest(true) it is one piece while it stands still,  r.rest(false) its own parts again */
import { BufferAttribute, BufferGeometry, Mesh, Vector3 } from "./three.js";

const V = new Vector3(), DATA = { position: 3, normal: 3, color: 3, look: 4 };
export function weld(meshes, into, paint, { keep = false } = {}) {
  into.updateWorldMatrix(true, true);
  const back = into.matrixWorld.clone().invert(), total = (of) => meshes.reduce((s, m) => s + of(m.geometry), 0), points = total((g) => g.attributes.position.count), data = {};
  for (const k in DATA) data[k] = new BufferAttribute(new Float32Array(points * DATA[k]), DATA[k]);
  const idx = new (points > 65535 ? Uint32Array : Uint16Array)(total((g) => g.index.count)); let v = 0, f = 0;
  for (const m of meshes) {
    const g = m.geometry, to = back.clone().multiply(m.matrixWorld), n = g.attributes.position.count;
    for (const k in data) data[k].array.set(g.attributes[k].array, v * DATA[k]);
    for (const [k, move] of [["position", "applyMatrix4"], ["normal", "transformDirection"]]) for (let i = v; i < v + n; i++) V.fromBufferAttribute(data[k], i)[move](to).toArray(data[k].array, i * 3);
    for (const i of g.index.array) idx[f++] = v + i;
    v += n;
    if (!keep) { g.dispose(); m.removeFromParent(); }
  }
  const g = new BufferGeometry(), mesh = new Mesh(g, paint);
  for (const k in data) g.setAttribute(k, data[k]);
  g.setIndex(new BufferAttribute(idx, 1)); g.computeBoundingBox(); g.computeBoundingSphere(); mesh.castShadow = mesh.receiveShadow = true; into.add(mesh);
  return mesh;
}
export class Rest {
  constructor(group, paint) { this.group = group; this.paint = paint; this.on = false; }
  rest(on) {
    if (on === this.on) return; this.on = on;
    if (!this.one) { this.parts = []; this.group.traverseVisible((o) => { if (o.isMesh && !o.isInstancedMesh && o.material === this.paint) this.parts.push(o); }); if (this.parts.length < 2) this.parts = []; else this.one = weld(this.parts, this.group, this.paint, { keep: true }); }
    if (!this.one) return; this.one.visible = on; for (const m of this.parts) m.layers.mask = on ? 0 : 1; // Unseen, untouched, without a shadow; whether it is visible stays its own affair.
  }
}
