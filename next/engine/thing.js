/* The thing of a word, standing in the world and able to do what it does.
   const cat = await make("cat", stage.paint.solid);   cat.group (its foot at 0, front to +z), await cat.act(film) plays it once, cat.free()
   { one: true }  while it does nothing it is drawn as one piece: for many that stand about. */
import { Group, Mesh } from "./three.js";
import { thing } from "../things/index.js";
import { Rest } from "./weld.js";

export async function make(word, paint, { one = false } = {}) {
  const spec = await thing(word), group = new Group(), parts = {}; group.userData.secret = true; // Touched, it does not say its name by itself: he may just have to read or spell it. A game that may tell names it (group.userData.name).
  for (const [name, part] of Object.entries(spec.parts())) {
    const from = spec.from?.[name] || [0, 0, 0], m = (parts[name] = new Mesh(part.build(from), paint));
    m.position.set(...from); m.castShadow = m.geometry.boundingSphere.radius > 0.16; m.receiveShadow = true; group.add(m);
  }
  spec.act?.(parts, 0); const rest = one && new Rest(group, paint); if (rest) rest.rest(true);
  return { word, spec, group, parts, act: (film, seconds = spec.long || 2.4) => { if (rest) rest.rest(false); return film.play(seconds, (t) => spec.act?.(parts, t), (t) => t).finally(() => rest && rest.rest(true)); }, free: () => { group.removeFromParent(); group.traverse((o) => o.geometry?.dispose()); } };
}
