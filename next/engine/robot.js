/* A robot that is also a vehicle, from the same parts. Nothing is swapped: every part turns on a hinge or slides on a rail.
   A robot's own file (robots/gus.js) says what the parts look like, where the hinges are, and which pull moves them. This file moves them.
   All shapes and hinges are written down as they stand in the vehicle, front toward +z, wheels on y = 0.

   nodes: { name: { up: parent, from: [x, y, z] hinge, part: Part (or like: another node, for its mirror picture; or own: a Part around its own middle, back: turned round), glass: Part, moves: [{ by: pull, at: [start, end], turn: [axis, degrees] } or { by, at, go: [x, y, z] }] } }
   by is one of the robot's pulls; every pull goes from 0 (vehicle) to 1 (robot). at: in which stretch of the pull this part moves. */
import { Group, Quaternion, Vector3 } from "./three.js";
import { AXIS, assemble } from "./rig.js";
import { weld } from "./weld.js";

const q = new Quaternion(), v = new Vector3();
export const smooth = (t) => { const k = Math.min(1, Math.max(0, t)); return k * k * k * (k * (k * 6 - 15) + 10); };

export class Robot {
  constructor(spec, paint) {
    this.spec = spec;
    this.paint = paint?.solid;
    this.group = new Group(); // Where he stands, and which way he looks.
    if (spec.id) this.group.userData.name = spec.id[0].toUpperCase() + spec.id.slice(1); // Whatever of him is touched: his name (answer.js).
    this.sit = new Group(); // Up and down, and leaning: never touched from outside.
    this.group.add(this.sit);
    this.t = Object.fromEntries(spec.pulls.map((p) => [p, 0]));
    this.give = {}; // By pull: how far its parts swing past their end when they lock, and back (hands.js).
    this.lift = 0;
    this.air = 0; // How high he jumps.
    this.flip = 0; // Head over heels in the air, round his own middle.
    this.tilt = { x: 0, z: 0 }; // Leaning: nose down is x, to his right is z.
    this.whirl = 0; // Turning on the spot while he does something, on top of where he looks.
    this.shove = { x: 0, z: 0 }; // A step to the side or to the front, the same way.
    this.nodes = assemble(spec, paint, this.sit);
    for (const [name, o] of Object.entries(this.nodes)) if (o.body && /^(wheel|hand|fingers|thumb|toe|eye|swing)/.test(name)) o.body.castShadow = false; // Lost in the shadow of what carries them.
    this.feet = spec.feet.map((f) => ({ ...f, o: this.nodes[f.node], at: new Vector3(...f.at).sub(new Vector3(...spec.nodes[f.node].from)) }));
    // As a robot, standing straight: how every joint is turned and where it is, in his own space (left is +x, front is +z). Poses are said in these directions.
    for (const p of spec.pulls) this.t[p] = 1;
    this.shape();
    const back = this.group.getWorldQuaternion(new Quaternion()).invert();
    for (const o of Object.values(this.nodes)) { o.base = o.getWorldQuaternion(new Quaternion()).premultiply(back); o.mid = this.group.worldToLocal(o.getWorldPosition(new Vector3())); }
    for (const p of spec.pulls) this.t[p] = 0;
    this.shape();
  }
  /** While he only drives, nothing of him moves but the wheels: rest(true) draws all the rest as one piece, rest(false) gives him his parts back. Off before he transforms, does a trick or gets paint.
      loose(name): which nodes stay their own parts; where he stands and only his arms play, those are the arms, and the wheels rest with the rest. */
  rest(on, loose = (n) => this.spec.nodes[n]?.wheel) {
    if (this.one && (!on || loose.toString() !== this.loose)) {
      for (const m of this.parts) m.layers.mask = 1;
      this.one.geometry.dispose(); this.one.removeFromParent(); this.one = null;
    }
    if (!on || this.one) return;
    const parts = [];
    this.group.traverseVisible((o) => { if (o.isMesh && !o.isInstancedMesh && o.material === this.paint && !loose(o.node ?? o.parent.name)) parts.push(o); });
    if (parts.length < 2) return;
    this.parts = parts; this.loose = loose.toString(); this.one = weld(parts, this.sit, this.paint, { keep: true }); for (const m of parts) m.layers.mask = 0; // Unseen, untouched and without a shadow; still where they were.
  }
  /** Turn a joint, on top of how it stands as a robot: r is a quaternion in his own directions. */
  turn(name, r) { const o = this.nodes[name]; if (o) o.pose.copy(o.base).invert().multiply(r).multiply(o.base); }
  /** How much of him is robot already, 0 to 1. */
  get whole() { const all = Object.values(this.t); return all.reduce((a, b) => a + b, 0) / all.length; }
  /** Every part to where the pulls say. Then down onto the ground, whatever touches it first. */
  shape() {
    const { spec, nodes, t } = this;
    for (const [name, n] of Object.entries(spec.nodes)) {
      const o = nodes[name];
      o.position.copy(o.rest);
      if (o.shift) o.position.add(o.shift);
      o.quaternion.identity();
      for (const m of n.moves || []) {
        const k = smooth((t[m.by] - m.at[0]) / (m.at[1] - m.at[0])) * (1 + (this.give[m.by] || 0));
        if (m.go) o.position.addScaledVector(v.fromArray(m.go), k);
        if (m.turn) o.quaternion.multiply(q.setFromAxisAngle(AXIS[m.turn[0]], (m.turn[1] * k * Math.PI) / 180));
      }
      o.quaternion.multiply(o.pose);
      if (o.spin) o.quaternion.multiply(q.setFromAxisAngle(AXIS.x, o.spin));
    }
    const s = smooth(t[spec.stand]);
    const mid = -(spec.mid[0] + (spec.mid[1] - spec.mid[0]) * s);
    this.sit.position.set(this.shove.x + Math.sin(this.whirl) * mid, 0, this.shove.z + Math.cos(this.whirl) * mid);
    this.sit.rotation.set(this.tilt.x, this.whirl, this.tilt.z, "YXZ");
    this.group.updateWorldMatrix(true, false);
    this.sit.updateMatrixWorld(true);
    const floor = this.group.matrixWorld.elements[13];
    let low = Infinity;
    for (const f of this.feet) low = Math.min(low, f.o.localToWorld(v.copy(f.at)).y - (f.r || 0) - floor);
    this.lift = -low;
    this.sit.position.y = this.lift + this.air;
    if (this.flip) { const at = v.set(0, 0.95 + s * 1.5, -mid), was = at.clone().applyQuaternion(this.sit.quaternion); this.sit.quaternion.multiply(q.setFromAxisAngle(AXIS.x, -this.flip)); this.sit.position.add(was).sub(at.applyQuaternion(this.sit.quaternion)); }
    this.sit.updateMatrixWorld(true);
  }
}
