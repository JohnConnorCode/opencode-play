/* The robots as they stand on his world. Their shapes are made beside the page (engine/forge.js: bake) and with fewer steps in every curve than in their hall: here they are small, and there are four of them.
     limbs("gus")   { spec, body, head, eyes, kneeL … }   one shape for every joint that moves here, and where the joints are: new Robot(spec) moves them
     little("rex")  { low, top, arm, at }                 the whole robot in three shapes: legs, everything above the hips, and the arm that waves (at: its shoulder) */
import { Matrix4 } from "../engine/three.js";
import { Robot } from "../engine/robot.js";
import { coarse } from "../engine/shape.js";
import { far } from "../engine/far.js";

const beside = typeof WorkerGlobalScope !== "undefined" || globalThis.BESIDE, JOINT = /^(body|head|shoulder|elbow|hip[LR]|knee)/;
/** He stands there as a robot. */
async function up(id, k) {
  let spec; coarse(beside ? k : 1); try { spec = (await import(`../robots/${id}.js`)).default; } finally { coarse(); }
  const robot = new Robot(spec, {}); for (const p of spec.pulls) robot.t[p] = 1; robot.shape(); robot.group.updateMatrixWorld(true); return { spec, robot };
}
const list = (o) => [o.body, o.glass].filter(Boolean), one = (meshes, into, cell) => { const back = new Matrix4().copy(into).invert(); return far(meshes.map((m) => [m.geometry, back.clone().multiply(m.matrixWorld)]), cell); };
export async function limbs(id) {
  const { spec, robot } = await up(id, 0.6), { nodes } = robot, groups = new Map(), out = {};
  for (const [name, o] of Object.entries(nodes)) { let at = o; while (!JOINT.test(at.name) && at.parent?.name) at = at.parent; const key = name.startsWith("eye") ? "eyes" : JOINT.test(at.name) ? at.name : "body"; (groups.get(key) || groups.set(key, []).get(key)).push(...list(o)); }
  const eyes = new Matrix4().copy(nodes.eyeL.matrixWorld).setPosition(...[12, 13, 14].map((i) => (nodes.eyeL.matrixWorld.elements[i] + nodes.eyeR.matrixWorld.elements[i]) / 2));
  for (const [key, meshes] of groups) if (meshes.length) out[key] = one(meshes, key === "eyes" ? eyes : nodes[key].matrixWorld, 0.016);
  const { pulls, stand, mid, feet, size } = spec; out.spec = { pulls, stand, mid, feet, size, nodes: Object.fromEntries(Object.entries(spec.nodes).map(([n, { up, from, moves }]) => [n, { ...(up && { up }), ...(from && { from }), ...(moves && { moves }) }])) };
  return out;
}
export async function little(id) {
  const { robot } = await up(id, 0.5), { nodes } = robot, belongs = (o, test) => { for (; o; o = o.parent) if (test.test(o.name || "")) return true; return false; }, parts = { low: [], top: [], arm: [] };
  for (const o of Object.values(nodes)) parts[belongs(o, /^shoulderL$/) ? "arm" : belongs(o, /^(hip|leg)/) ? "low" : "top"].push(...list(o));
  const at = new Matrix4().setPosition(...nodes.shoulderL.matrixWorld.elements.slice(12, 15)); return { low: one(parts.low, new Matrix4(), 0.022), top: one(parts.top, new Matrix4(), 0.022), arm: one(parts.arm, at, 0.022), at: at.elements.slice(12, 15) };
}
