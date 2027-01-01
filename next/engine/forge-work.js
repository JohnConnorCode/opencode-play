/* The other worker: makes the shapes of a model, or of a game's land, and sends them over as plain arrays (forge.js). With them the whole model as one light piece, for seeing it from far away (far.js). */
import { Rig } from "./rig.js";
import { far } from "./far.js";

let line = Promise.resolve(); onmessage = ({ data }) => { line = line.then(() => work(data)); }; // One after the other.
const work = async ({ n, id, url, name, args }) => {
  try {
    const shapes = [], made = new Map(), send = new Set(), light = new Map();
    const pack = (g) => {
      if (made.has(g)) return { shape: made.get(g) };
      const a = Object.fromEntries(Object.entries(g.attributes).map(([k, v]) => [k, [v.array, v.itemSize]])), i = g.index.array; for (const v of [i, ...Object.values(a).map(([v]) => v)]) send.add(v.buffer);
      made.set(g, shapes.push({ a, i, t: g.things?.map(({ name, how, from, to }) => ({ name, how, from, to })), u: g.userData }) - 1); return { shape: made.get(g) };
    };
    if (url) { const all = await (await import(url))[name](...args); return postMessage({ n, made: Object.fromEntries(Object.entries(all).map(([k, v]) => [k, v?.isBufferGeometry ? pack(v) : v])), shapes }, [...send]); }
    const spec = (await import(`../models/${id}.js`)).default.spec(), rig = new Rig(spec), nodes = {}, list = [];
    rig.group.updateMatrixWorld(true); rig.group.traverse((o) => { if (o.isMesh && !Object.values(rig.nodes).some((x) => x.glass === o)) list.push([o.geometry, o.matrixWorld]); });
    const whole = pack(far(list, 0.013)), fine = (g) => light.get(g) || light.set(g, far([[g]], 0.004)).get(g); // What nobody can see is left out of the pieces too.
    for (const [name, node] of Object.entries(spec.nodes)) { const { part, own, glass, ...rest } = node, o = rig.nodes[name]; nodes[name] = { ...rest, ...(part && { part: pack(fine(o.body.geometry)) }), ...(own && !node.like && { own: pack(fine(o.body.geometry)) }), ...(glass && { glass: pack(o.glass.geometry) }) }; }
    postMessage({ n, spec: { ...spec, nodes, far: whole }, shapes }, [...send]);
  } catch (e) { postMessage({ n, error: String(e) }); }
};
