/* Somebody from each place who looks out of a box in the workshop, hops down and runs to the gate: a crab from the beach, a penguin
   from the ice, a baby dinosaur from the jungle, a small moon person from the moon.
     const g = await guest("ice", stage.paint.solid);   g.group (its feet at 0, front to +z)   g.move(k)   k from 0 to 1, round and round
   big: the size it is shown in. side: it walks sideways. slide: it slides on its belly. sounds: [it looks out, it runs off]. */
import { Group, Mesh } from "../engine/three.js";
import { make } from "../engine/thing.js";

const PI = Math.PI, TAU = PI * 2;
export async function guest(name, S) {
  const group = new Group(), solid = (geometry) => { const m = new Mesh(geometry, S); m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  if (name === "beach") {
    const t = await make("crab", S);
    group.add(t.group);
    return { group, big: 2.1, side: true, slide: false, sounds: ["snip", "scurry"], move: (k) => t.spec.act(t.parts, k) };
  }
  if (name === "ice") {
    const p = (await import("./penguin.js")).penguin(), body = solid(p.body), flippers = [1, -1].map((s) => { const m = solid(p.flipper); m.position.set(s * 0.4, 0.82, 0); return m; });
    return { group, big: 1.35, side: false, slide: true, sounds: ["peep", "slide"], move(k) { flippers.forEach((m, i) => (m.rotation.z = (i ? -1 : 1) * (0.3 + 0.8 * Math.abs(Math.sin(k * TAU * 2))))); body.rotation.z = Math.sin(k * TAU * 2) * 0.05; } };
  }
  // The other two are one piece each: they rock from foot to foot and give a little hop.
  const moon = name === "moon", one = solid((moon ? (await import("./moon.js")).person() : (await import("./jungle.js")).baby()).build([0, 0, 0], 0.5));
  return {
    group, big: moon ? 1.3 : 1.6, side: false, slide: false, sounds: moon ? ["bloop", "yip"] : ["peep", "yip"],
    move(k) { const a = k * TAU * 3; one.rotation.z = Math.sin(a) * 0.16; one.position.y = Math.abs(Math.sin(a)) * (moon ? 0.3 : 0.12); one.rotation.y = Math.sin(k * TAU) * 0.3; },
  };
}
