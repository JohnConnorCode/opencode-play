// Eyes and mouth stay free, for one robot (WHO): under his hat, under whatever hops onto his head, and while he holds a box. Prints FACE {…}: what covered what.
import { make } from "../../next/engine/thing.js";
import { THINGS } from "../../next/engine/words.js";
import { Raycaster, Vector3 } from "../../next/engine/three.js";
// Where the mouth is, seen from the neck (the head's own point).
const MOUTH = { gus: [0, 0.35, 0.44], rex: [0, 0.02, 1.22], zap: [0, -0.3, 1.27], dig: [0, 0.23, 0.37] };
export default async ({ app, stage, run, tap, log, env }) => {
  const who = env.WHO || "gus", bad = new Set(), ray = new Raycaster(), V = Vector3;
  for (const n of ["count", "read", "spell"]) app.keep.once("gus:" + n); app.keep.put("gus", "done", 1); app.keep.star("gus", "read"); app.keep.setLevel("read", 1);
  Object.assign(app.keep.own(who), { stars: ["read", "spell", "count"], more: 13, gifts: ["siren", "paint", "fist", "gold"], done: 1 }); await app.go("workshop", who === "gus" ? {} : { who });
  const g = app.now, { robot, hands, body, w } = g, S = stage.paint.solid, head = robot.nodes.head;
  const face = () => [...["eyeL", "eyeR"].map((n) => { const m = robot.nodes[n].children.find((c) => c.isMesh); m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, c = b.getCenter(new V()); c.z = b.max.z; return [n, m.localToWorld(c)]; }), ["mouth", head.localToWorld(new V(...MOUTH[who]))]];
  const look = (when, things) => { stage.scene.updateMatrixWorld(true); for (const [name, p] of face()) { const d = p.clone().sub(stage.camera.position), far = d.length(); ray.set(stage.camera.position, d.normalize()); ray.far = far - 0.04; if (ray.intersectObjects(things, true).length) bad.add(`${when}: ${name}`); } };
  hands.go(1); await run(4);
  // Everything on his head that is not part of him: hat, lamps, stickers.
  const own = new Set([...Object.values(robot.nodes), head.body]), worn = () => head.children.filter((c) => !own.has(c) && c.visible);
  const hat = await make("hat", S); g.x.put(hat.group);
  for (const nod of [0, 16]) { body.pose({ head: [0, nod] }); await run(1); look(`hat, head down ${nod}`, worn()); }
  body.pose(); await run(0.6); g.x.off(); hat.group.removeFromParent();
  // Whatever he reads wrongly lands on top of his head.
  for (const word of Object.values(THINGS).flat()) { const t = await make(word, S); t.group.scale.setScalar(0.95); t.group.position.copy(w.crown()); t.group.rotation.y = 0.45; stage.scene.add(t.group); look("on his head " + word, [t.group]); t.free(); }
  // A job of reading: the box he chose is held in front of him.
  app.keep.own(who).stars = ["spell", "count"]; app.keep.own(who).trip = app.keep.own(who).jobs; await run(3); await tap(() => g.crate.getWorldPosition(new V()).setY(0.5));
  for (let i = 0; i < 100 && !(w.goal && w.busy && !w.busy()); i++) await run(0.1);
  const it = w.tray.items.find((x) => x.name !== w.q.right) || w.tray.items[0]; await tap(() => it.mesh.localToWorld(new V(0, 0.4, 0.45)));
  for (let i = 0; i < 12; i++) await run(0.1);
  look("holding a box", [it.mesh]);
  // And with every other thing that could rise out of it.
  for (const word of Object.values(THINGS).flat()) { const t = await make(word, S); t.group.scale.setScalar(0.8); t.group.position.y = 0.84; it.mesh.add(t.group); look("out of the box " + word, [t.group]); t.free(); }
  log("FACE", JSON.stringify([...bad]));
};
