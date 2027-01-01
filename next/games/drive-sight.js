/* Can he be seen? What stands in a place, and the gate, is laid once into small cubes; from a few points of him a line goes towards the camera, and a line that runs into a cube is a point he hides behind.
   Laid a little with each picture, so that no picture waits for it; until it is done nothing hides him.
     const s = sight(place.group, place.floor)   s.work(ms)   s.done   s.hidden(he, yaw, whole, to)  0 … 1: so much of him is behind something   s.blocked(point, to)   to: the direction towards the camera */
import { Matrix4, Vector3 } from "../engine/three.js";

const CELL = 0.3, X0 = -12, Z0 = -11, NX = 80, NY = 20, NZ = 80, M = new Matrix4(), A = new Vector3(), B = new Vector3(), C = new Vector3(), P = new Vector3();
export function sight(group, floor) {
  const full = new Uint8Array(NX * NY * NZ), at = (x, y, z) => { const i = Math.floor((x - X0) / CELL), j = Math.floor(y / CELL), k = Math.floor((z - Z0) / CELL); return i < 0 || j < 0 || k < 0 || i >= NX || j >= NY || k >= NZ ? -1 : (k * NY + j) * NX + i; };
  const mark = (x, y, z) => { const n = at(x, y, z); if (n >= 0 && !full[n] && y > floor.high(x, z) + 0.45) full[n] = 1; };
  function* lay(geo, m) {
    const p = geo.attributes.position, index = geo.index, n = index ? index.count : p.count;
    for (let i = 0; i < n; i += 3) {
      if (i % 900 === 897) yield;
      A.fromBufferAttribute(p, index ? index.getX(i) : i).applyMatrix4(m); B.fromBufferAttribute(p, index ? index.getX(i + 1) : i + 1).applyMatrix4(m); C.fromBufferAttribute(p, index ? index.getX(i + 2) : i + 2).applyMatrix4(m);
      if (Math.max(A.y, B.y, C.y) < 0.45 || Math.min(A.z, B.z, C.z) > Z0 + NZ * CELL || Math.max(A.z, B.z, C.z) < Z0 || Math.min(A.x, B.x, C.x) > -X0 || Math.max(A.x, B.x, C.x) < X0) continue;
      const k = Math.min(24, Math.ceil(Math.sqrt(Math.max(A.distanceToSquared(B), B.distanceToSquared(C), C.distanceToSquared(A))) / CELL)) || 1;
      for (let u = 0; u <= k; u++) for (let v = 0; u + v <= k; v++) { const a = u / k, b = v / k, c = 1 - a - b; mark(A.x * a + B.x * b + C.x * c, A.y * a + B.y * b + C.y * c, A.z * a + B.z * b + C.z * c); }
    }
  };
  // What stands there now; the matrices are taken down at once, before anything moves.
  const list = []; group.updateMatrixWorld(true);
  group.traverse((o) => {
    if (!o.isMesh || !o.visible || (o.material.transparent && !o.material.depthWrite)) return;
    if (!o.isInstancedMesh) return list.push([o.geometry, o.matrixWorld.clone()]);
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.premultiply(o.matrixWorld); if (o.geometry.boundingSphere.radius * M.getMaxScaleOnAxis() > 0.45) list.push([o.geometry, M.clone()]); } // Snow and dust hide nobody.
  });
  const rest = (function* () { for (const [geo, m] of list) { yield* lay(geo, m); yield; } })();
  const blocked = (p, to) => { for (let t = 0.45; t < 14; t += 0.2) { const y = p.y + to.y * t; if (y > NY * CELL) return false; const n = at(p.x + to.x * t, y, p.z + to.z * t); if (n >= 0 && full[n]) return true; } return false; };
  // The truck: two sides, three along, two heights. The robot: narrow and tall.
  const TRUCK = [], ROBOT = []; for (const z of [-1.7, -0.6, 0.6, 1.7]) TRUCK.push([0, 2.3, z]); // Along his roof and his bed: what the camera sees of him is mostly from above.
  for (const x of [-0.85, 0.85]) { for (const z of [-1.7, -0.6, 0.6, 1.7]) for (const y of [0.8, 1.8]) TRUCK.push([x, y, z]); for (const y of [0.8, 1.8, 2.8, 3.8, 4.5]) ROBOT.push([x, y, 0.3]); }
  return { blocked, done: false, work(ms = Infinity) { const end = performance.now() + ms; while (!this.done && performance.now() < end) this.done = rest.next().done; return this.done; }, hidden(he, yaw, whole, to, most = 1) { const list = whole > 0.5 ? ROBOT : TRUCK, s = Math.sin(yaw), c = Math.cos(yaw), high = floor.high(he.x, he.z); let n = 0; for (const [x, y, z] of list) if (blocked(P.set(he.x + x * c + z * s, high + y, he.z - x * s + z * c), to) && ++n > most * list.length) break; return n / list.length; } };
}
