/* Things with moving parts, made the way the robots are made: nothing is swapped, every part turns on a hinge or slides on a rail, and has weight.
   A spec says what the parts look like, where their hinges are and which pull moves them. Everything is written down as it stands at rest, front toward +z, its foot on y = 0.

     const spec = { pulls: ["open"], nodes: {
       body: { part: Part },
       door: { up: "body", from: [x, y, z] its hinge, part: Part, moves: [{ by: "open", at: [0, 0.8], turn: ["y", -110] }] },   at: in which stretch of the pull it moves; go: [x, y, z] instead of turn slides it
       wheel: { up: "body", from: […], part: Part, axis: "x" } } };                                                             axis: rig.spin("wheel", dt * 3) turns it on and on
     const rig = new Rig(spec, stage.paint);  rig.group …  rig.to("open", 1)  rig.kick("open", 2)  rig.step(dt)

   A pull runs from 0 to 1 on a spring, so it swings a little past its end and back: things have weight. pulls may say how: { open: { stiff: 1.4, calm: 0.45 } }.
   like: another node, for its mirror picture. own: a Part around its own middle, used many times. glass: a Part you can see through. */
import { Group, Mesh, Object3D, Quaternion, Vector3 } from "./three.js";
import { mirrored } from "./shape.js";
import { Rest } from "./weld.js";
import { Spring } from "./move.js";

export const AXIS = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) };
const Q = new Quaternion(), V = new Vector3();
/** Every part of a spec as a mesh on its hinge, below `root`. The robots are made by this too. */
export function assemble(spec, paint, root, shade = 1) {
  const nodes = {}, made = new Map();
  for (const [name, n] of Object.entries(spec.nodes)) {
    const o = new Object3D(), from = n.from || [0, 0, 0];
    o.name = name;
    o.rest = new Vector3(...from).sub(n.up ? new Vector3(...(spec.nodes[n.up].from || [0, 0, 0])) : new Vector3());
    o.pose = new Quaternion(); // By hand, on top of everything else.
    o.spin = 0; // Wheels.
    // like: the mirror picture of a part that is there already. own: this part is written down around its own middle, and may be used many times.
    const g = n.like ? mirrored(nodes[n.like].body.geometry) : n.own ? (made.get(n.own) || made.set(n.own, n.own.build([0, 0, 0], shade)).get(n.own)) : n.part?.build(from, shade);
    if (g) { const m = new Mesh(g, paint?.solid); m.castShadow = g.boundingSphere.radius > 0.29; m.receiveShadow = true; /* A finger's own shadow nobody sees. */ m.node = name; if (n.back) m.rotation.y = Math.PI; o.add(m); o.body = m; }
    if (n.glass) { const m = new Mesh(n.glass.build(from, 0), paint?.glass); m.renderOrder = 2; m.node = name; o.add(m); o.glass = m; }
    (n.up ? nodes[n.up] : root).add(o);
    nodes[name] = o;
  }
  return nodes;
}
export class Rig {
  constructor(spec, paint) {
    this.spec = spec; this.group = new Group(); this.one = new Rest(this.group, paint?.solid);
    this.nodes = assemble(spec, paint, this.group);
    const how = Array.isArray(spec.pulls) ? Object.fromEntries(spec.pulls.map((p) => [p, {}])) : spec.pulls || {};
    this.t = Object.fromEntries(Object.entries(how).map(([p, h]) => [p, new Spring(h.start || 0, h.stiff || 1.5, h.calm || 0.45)]));
    this.shape();
  }
  /** A pull to 0 … 1. How it gets there is up to its spring. */
  to(pull, goal) { this.t[pull].to = goal; this.awake = true; return this; }
  kick(pull, v) { this.t[pull].kick(v); this.awake = true; return this; }
  set(pull, x) { this.t[pull].set(x); this.shape(); return this; }
  /** Turn a part on and on around its axis, by this much. */
  spin(name, by) { const o = this.nodes[name]; o.spin += by; o.quaternion.multiply(Q.setFromAxisAngle(AXIS[this.spec.nodes[name].axis || "x"], by)); }
  /** Every part to where the pulls say. */
  shape() {
    for (const [name, n] of Object.entries(this.spec.nodes)) {
      const o = this.nodes[name];
      o.position.copy(o.rest); if (o.shift) o.position.add(o.shift); o.quaternion.identity();
      for (const m of n.moves || []) {
        const [a, b] = m.at || [0, 1], k = Math.max(-0.35, Math.min(1.35, (this.t[m.by].x - a) / (b - a))); // Past its end by as much as the spring swings.
        if (m.go) o.position.addScaledVector(V.fromArray(m.go), k);
        if (m.turn) o.quaternion.multiply(Q.setFromAxisAngle(AXIS[m.turn[0]], (m.turn[1] * k * Math.PI) / 180));
      }
      o.quaternion.multiply(o.pose);
      if (o.spin) o.quaternion.multiply(Q.setFromAxisAngle(AXIS[n.axis || "x"], o.spin));
    }
  }
  /** Far off, or asleep: drawn as one piece, standing as it stands now. */
  rest(on) { this.one.rest(on); }
  step(dt) { let moves = this.awake; this.awake = false; for (const s of Object.values(this.t)) if (!s.still) { s.step(dt); moves = true; } if (moves) this.shape(); }
  close() { this.group.removeFromParent(); this.group.traverse((o) => o.geometry?.dispose()); }
}
