/* Builds models beside the page, so that the picture never stands still while something new is being made (forge-work.js does the work, on another core).
     const spec = await forge("rocket")     what next/models/rocket.js calls spec(), its shapes ready made: new Rig(spec, paint)
     spec.far                               the whole of it as one light shape, for seeing it from far away; missing where it was made right here
     const { ground, houses } = await bake(import.meta.url, "village", 3)     what this very file's own exported function village(3) gives back: finished shapes (part.build()), numbers, names. For the land of a game.
     prebake(url, name, ...)                the same, ahead of time: from the game's ahead(how, app), while he is still at home. The next bake() of exactly this has it at once.
   Where there is no second worker (tests, very old devices) it is made right here. */
import { BufferAttribute, BufferGeometry } from "./three.js";

let worker = null, next = 0; const wait = new Map();
/** Arrays of numbers to a shape. */
export const unpack = (m) => { const g = new BufferGeometry(); for (const [k, [array, size]] of Object.entries(m.a)) g.setAttribute(k, new BufferAttribute(array, size)); g.setIndex(new BufferAttribute(m.i, 1)); if (m.t) g.things = m.t; if (m.u) g.userData = m.u; g.computeBoundingBox(); g.computeBoundingSphere(); return g; };
const here = async (id) => (await import(`../models/${id}.js`)).default.spec();
export const forge = (id) => ask({ id }, () => here(id));
const made = (url, name, args) => ask({ url, name, args }, async () => (await import(url))[name](...args)), AHEAD = new Map(), key = (...all) => JSON.stringify(all);
export const bake = (url, name, ...args) => { const k = key(url, name, args), was = AHEAD.get(k); AHEAD.delete(k); return was ? was.catch(() => made(url, name, args)) : made(url, name, args); };
/** Kept until it is used once; of what he never went to, only the last few. */
export const prebake = (url, name, ...args) => { const k = key(url, name, args); if (!AHEAD.has(k)) { AHEAD.set(k, made(url, name, args)); AHEAD.get(k).catch(() => {}); if (AHEAD.size > 6) AHEAD.delete(AHEAD.keys().next().value); } return AHEAD.get(k); };
function ask(what, alone) {
  if (typeof Worker === "undefined" || worker === false) return alone();
  if (!worker) try {
    worker = new Worker(new URL("./forge-work.js", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }) => { const w = wait.get(data.n); wait.delete(data.n); if (!w) return; if (data.error) return w.alone().then(w.done, w.fail); if (data.made) return w.done(Object.fromEntries(Object.entries(data.made).map(([k, v]) => [k, v?.shape === undefined ? v : unpack(data.shapes[v.shape])]))); const made = (s) => (data.shapes[s.shape].g ||= ready(data.shapes[s.shape])); for (const n of Object.values(data.spec.nodes)) for (const k of ["part", "own", "glass"]) if (n[k]) n[k] = made(n[k]); data.spec.far = made(data.spec.far).build(); w.done(data.spec); };
    worker.onerror = () => { worker = false; for (const w of wait.values()) w.alone().then(w.done, w.fail); wait.clear(); }; // It would not start: then here.
  } catch (_) { worker = false; return alone(); }
  return new Promise((done, fail) => { wait.set(++next, { alone, done, fail }); worker.postMessage({ n: next, ...what }); });
}
// To the rig it looks like a Part that is built already.
const ready = (m) => { const g = unpack(m); return { build: () => g }; };
