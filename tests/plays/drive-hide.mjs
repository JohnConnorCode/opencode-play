/* In one place (PLACE) he is sent, or set down, behind everything big: the gate, the sleeping animals, the logs and walls. Sent by his finger he is never more than half hidden for longer than one second; held where only the camera can help, it brings him into sight.
   Measured by itself, with true lines from the camera to points of his own shape against every triangle of the place. Prints HIDE {…}. */
import { Matrix4, Ray, Vector3 } from "../../next/engine/three.js";

const SPOTS = { beach: [[1.5, -8.5], [-1.5, -8.5], [-6, -3.4], [6.6, -3]], ice: [[4.5, -8.5], [1.5, -8.5], [1.5, -7], [-7, -0.6]], jungle: [[-6.4, 4.1], [1.5, -8.5], [-7.6, 1], [7, 0.8]], moon: [[1.5, -8.5], [-1.5, -8.5], [7.5, -7], [-6.5, -4.5]] };
// Spots where only the camera can help: he is held there, as at the end of a way.
const HELD = { ice: [[-7, -0.6]], jungle: [[-7, 2.8], [5.8, 0.6]], moon: [[2.3, -8.4]] };

export default async ({ app, run, tap, env, log, drag, wide: W, high: H }) => {
  const place_ = env.PLACE || "beach", out = { place: place_, sent: 0, set: 0, taps: 0, drags: 0 }, s = app.stage;
  app.keep.put("gus", "done", 1); app.keep.once("gus:fetch"); await app.go(env.GAME || "drive", { place: place_ }); await run(1);
  let g = app.now; const he = () => g.robot.group.position, A = new Vector3(), B = new Vector3(), C = new Vector3(), HIT = new Vector3(), M = new Matrix4(), ray = new Ray();
  app.keep.put("gus", "out", place_); // Every triangle of the place, the gate with it, laid into squares of the ground.
  const cells = new Map(), skip = new Set([g.robot.group]), add = (m, geo) => {
    const p = geo.attributes.position, index = geo.index, n = index ? index.count : p.count;
    for (let i = 0; i < n; i += 3) {
      const t = [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(p, index ? index.getX(i + k) : i + k).applyMatrix4(m));
      const x0 = Math.floor(Math.min(t[0].x, t[1].x, t[2].x)), x1 = Math.floor(Math.max(t[0].x, t[1].x, t[2].x)), z0 = Math.floor(Math.min(t[0].z, t[1].z, t[2].z)), z1 = Math.floor(Math.max(t[0].z, t[1].z, t[2].z));
      if (Math.max(t[0].y, t[1].y, t[2].y) < 0.4 || x1 < -15 || x0 > 15 || z1 < -12 || z0 > 20) continue;
      for (let x = Math.max(-15, x0); x <= Math.min(15, x1); x++) for (let z = Math.max(-12, z0); z <= Math.min(20, z1); z++) { const k = x * 100 + z; (cells.get(k) || cells.set(k, []).get(k)).push(t); }
    }
  };
  s.scene.updateMatrixWorld(true);
  const walk = (o) => { if (skip.has(o) || !o.visible) return; if (o.isMesh && !(o.material.transparent && !o.material.depthWrite)) { if (o.isInstancedMesh) { o.geometry.computeBoundingSphere(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.premultiply(o.matrixWorld); if (o.geometry.boundingSphere.radius * M.getMaxScaleOnAxis() > 0.45) add(M, o.geometry); } } else add(o.matrixWorld, o.geometry); } o.children.forEach(walk); };
  const lay = () => { cells.clear(); skip.clear(); skip.add(g.robot.group); s.scene.updateMatrixWorld(true); walk(s.place.group); };
  lay();
  const hidden = () => {
    s.scene.updateMatrixWorld(true); s.camera.updateMatrixWorld(true);
    // Points spread over what of him faces the camera, each for an equal piece of what is seen.
    const tris = [], eye = s.camera.position; let area = 0;
    g.robot.group.traverse((m) => { if (!m.isMesh || !m.visible) return; const p = m.geometry.attributes.position, index = m.geometry.index, n = index ? index.count : p.count;
      for (let i = 0; i < n; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(p, index ? index.getX(i + k) : i + k).applyMatrix4(m.matrixWorld)); const normal = b.clone().sub(a).cross(c.clone().sub(a)), w = normal.dot(eye.clone().sub(a).normalize()) / 2; if (w > 0) tris.push([a, b, c, (area += w)]); } });
    const use = []; for (let i = 0, k = 0; i < 60; i++) { const want = ((i + 0.5) / 60) * area; while (tris[k][3] < want) k++; const [a, b, c] = tris[k]; use.push(a.clone().add(b).add(c).divideScalar(3)); }
    let n = 0;
    for (const p of use) {
      const to = s.camera.position.clone().sub(p), far = to.length(); ray.set(p, to.normalize()); let hit = false;
      for (let d = 0; !hit && d < Math.min(far, 18); d += 0.5) { const q = ray.at(d, HIT.clone()); for (const t of cells.get(Math.floor(q.x) * 100 + Math.floor(q.z)) || []) { if (ray.intersectTriangle(A.copy(t[0]), B.copy(t[1]), C.copy(t[2]), false, HIT) && HIT.distanceTo(p) > 0.05 && HIT.distanceTo(p) < far) { hit = true; break; } } }
      if (hit) n++;
    }
    return n / use.length;
  };
  const watch = async (seconds, what, key) => { let long = 0, most = 0; for (let t = 0; t < seconds - 0.01; t += 0.2) { await run(0.2); if (app.now !== g) return; const h = hidden(); long = h > 0.5 ? long + 0.2 : 0; most = Math.max(most, long); } if (most > out[key]) { out[key] = +most.toFixed(1); out[key + "At"] = what; } };
  await run(6); // The board is down and the things stand about.
  // Driving in at the gate takes him to the next place: then this one is built again.
  const here = async () => { if (app.now === g) return; await app.go(env.GAME || "drive", { place: place_ }); await run(1); g = app.now; lay(); await run(6); };
  for (const [x, z] of SPOTS[place_]) {
    await here();
    // Sent there by his finger, from a little way off.
    const l = Math.hypot(x, z - 1), back = Math.min(4.5, l); g.drive.put(x - (x / l) * back, z - ((z - 1) / l) * back, Math.PI / 2); await run(1.4);
    const sp = s.spot(new Vector3(x, 0, z));
    if (sp[0] > 4 && sp[0] < W - 4 && sp[1] > 4 && sp[1] < H - 4 && !app.touch.find(sp[0], sp[1])) { out.taps++; await tap({ x: sp[0], y: sp[1] }); await watch(5, `${x},${z}`, "sent"); }
    await here();
  }
  // His finger slides along the ground to the far side of the gate, and lets go there.
  for (const x of [0, 1.5, -1.5]) {
    await here();
    g.drive.put(x, -2, Math.PI); await run(1.4);
    const free = [[x, 2.5], [x + 2, 2], [x - 2, 2], [x, 3.5], [x + 3, -1], [x - 3, -1]].map(([a, b]) => s.spot(new Vector3(a, 0, b))).find((p) => p[0] > 4 && p[0] < W - 4 && p[1] > 4 && p[1] < H - 4 && !app.touch.find(p[0], p[1])), p = free, q = s.spot(new Vector3(x, 0, -8.5));
    if (p && q[1] > 4 && q[0] > 4 && q[0] < W - 4) { out.drags++; await drag({ x: p[0], y: p[1] }, { x: q[0], y: q[1] }, 1); await watch(5, `dragged to ${x},-8.5`, "sent"); }
  }
  for (const [x, z] of HELD[place_] || []) {
    await here(); if (g.d.view?.()) continue; // With a word up the picture stays with the field: nothing holds him behind anything.
    g.drive.put(0, 1, Math.PI / 2); await run(3);
    const pin = () => app.now === g && g.drive.put(x, z, Math.PI / 2); s.steps.add(pin); await watch(4, `${x},${z}`, "set"); s.steps.delete(pin);
  }
  const bad = [];
  if (out.sent > 1) bad.push(`sent there he is more than half hidden for ${out.sent} s (${out.sentAt})`);
  if (out.set > 2.5) bad.push(`held behind it he stays more than half hidden for ${out.set} s (${out.setAt})`);
  if (out.drags < 1) bad.push("no finger could be slid behind the gate");
  log("HIDE", JSON.stringify({ bad, ...out, board: !!g.d.view }));
};
