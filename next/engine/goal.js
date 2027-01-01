/* The star he works for. It hangs there empty, in three parts. Each time he did it, a part flies in; the full star goes onto his robot's chest and stays there for good.
   const goal = new Goal(app, { up, at: [x, y, z], yaw, size, bits, of: ["gus", "read"] });   await goal.add(from)   goal.won()   goal.n   await goal.give(() => where in the world)   goal.leave()   goal.close()
   of: whose star, and for which job. What he has of it is kept: he may go away in the middle, and it still hangs there when he comes back. */
import { Group, Mesh, Vector3 } from "./three.js";
import { C, like } from "./colors.js";
import { Part, can, plate, ring, star } from "./shape.js";
import { Spring, ease, mix } from "./move.js";

const GOLD = like(C.gold, { r: 0.24, m: 0.35 }), DARK = like({ ...C.navy, r: 0.6 }, "#1a2644"), STEEL = C.steel, A = new Vector3(), B = new Vector3();
// One point of the star: from the middle over two inner corners to the tip. First the two lower ones, then the two at the sides, the top one last.
const kite = (i) => { const a = Math.PI / 2 + (i * Math.PI * 2) / 5, at = (r, b, soft) => [Math.cos(b) * r, Math.sin(b) * r, soft], mid = at(0.024, a, 0.004); return plate([mid, at(0.232, a - Math.PI / 5, 0.012), at(0.475, a, 0.05), at(0.232, a + Math.PI / 5, 0.012)].map(([x, y, s]) => [x * 0.95 + mid[0], y * 0.95 + mid[1], s]), 0.1, 0.035); };
const PARTS = [[2, 3], [1, 4], [0]];
export class Goal {
  constructor(app, { up, at, yaw = 0, size = 1, bits, rod = 5, of = null }) {
    Object.assign(this, { app, up, bits, of, n: (of && app.keep.own(of[0]).part?.[of[1]]) || 0 });
    const S = app.stage.paint.solid, solid = (p, to) => { const m = new Mesh(p.build(), S); m.castShadow = true; to.add(m); return m; };
    this.group = new Group(); this.group.position.set(...at); this.group.rotation.y = yaw; this.group.scale.setScalar(size);
    this.hang = new Group(); this.hang.position.y = rod; this.group.add(this.hang); // It swings from up there.
    this.body = new Group(); this.body.position.y = -rod; this.hang.add(this.body);
    solid(new Part().add(plate(star(0.6, 0.33, 0.1), 0.1, 0.035), DARK, [0, 0, -0.05]).add(can(0.022, rod, 0, 8), STEEL, [0, 0.6 + rod / 2, -0.05]).add(ring(0.085, 0.05, 0.05, 0.015, 16), STEEL, [0, 0.63, -0.05], [90, 0, 0]), this.body);
    this.parts = PARTS.map((list, i) => { const p = new Part(); for (const i of list) p.add(kite(i), GOLD, [0, 0, 0.035]); const m = solid(p, this.body); m.visible = i < this.n; return m; });
    this.swing = new Spring(0, 0.9, 0.12); this.y = new Spring(4, 1.1, 0.7); this.y.to = 0; this.at0 = at[1]; this.big = new Spring(1, 3, 0.35);
    up.add(this.group); this.tick = (dt) => { this.hang.rotation.z = this.swing.step(dt); this.group.position.y = this.at0 + this.y.step(dt); this.body.scale.setScalar(this.big.step(dt)); }; app.stage.steps.add(this.tick); this.tick(0);
    app.sound.ready("ding", "star");
  }
  where() { return this.body.getWorldPosition(new Vector3()); }
  has(n) { if (this.of) this.app.keep.put(this.of[0], "part", { ...this.app.keep.own(this.of[0]).part, [this.of[1]]: n }); }
  /** It is his the moment he did it, also when he goes home before it has flown in. (The whole star the same: keep.star() before give().) */
  won() { if (this.n < 3) this.has(this.n + 1); }
  /** A part comes flying from where he did it. */
  async add(from, demonstration = false) {
    const m = this.parts[this.n]; if (!m) return; if (!demonstration) this.has(++this.n);
    const { film, sound } = this.app; m.visible = true;
    await film.play(0.75, (t) => { const k = ease.inOut(t); this.body.worldToLocal(A.copy(from)); m.position.copy(A).multiplyScalar(1 - k); m.position.z += Math.sin(Math.PI * t) * 0.9; m.scale.setScalar(mix(0.4, 1, ease.out(t)) + Math.sin(Math.PI * t) * 0.5); m.rotation.z = (1 - k) * 5; }, (t) => t);
    m.position.set(0, 0, 0); m.rotation.z = 0; m.scale.setScalar(1);
    // A demonstration shows where a piece goes, then leaves that space for his own attempt.
    if (demonstration) {
      this.swing.kick(0.55);
      await film.play(0.32, t => m.scale.setScalar(1 - ease.in(t)));
      m.visible = false; m.scale.setScalar(1);
      return;
    }
    sound.play("ding", { rate: [1, 1.12, 1.335][this.n - 1] }); this.swing.kick(0.55); this.big.kick(2.4); this.bits?.spark(this.where(), 10);
  }
  /** The full star leaves its frame, turns once in front, and goes where to() says. */
  async give(to, size = 0.25) {
    this.has(0); size /= this.up.getWorldScale(new Vector3()).x;
    const { film, sound } = this.app, gold = new Group(); this.body.updateWorldMatrix(true, false);
    this.body.getWorldPosition(gold.position); this.body.getWorldQuaternion(gold.quaternion); gold.scale.setScalar(this.group.scale.x); this.up.attach?.(gold); this.up.add(gold);
    for (const m of this.parts) gold.add(m);
    const from = gold.position.clone(), s = this.group.scale.x, turn = new Group(); gold.add(turn); for (const m of this.parts) turn.add(m);
    sound.play("star"); this.swing.kick(-0.7);
    await film.play(0.8, (t) => { gold.scale.setScalar(s * mix(1, 1.5, ease.back(t))); turn.rotation.y = ease.inOut(t) * Math.PI * 2; }, (t) => t);
    await film.play(0.62, (t) => { const k = ease.in(t) * 0.6 + t * 0.4; gold.position.lerpVectors(from, this.up.worldToLocal(B.copy(to())), k); gold.position.y += Math.sin(Math.PI * k) * 0.5; gold.scale.setScalar(mix(s * 1.5, size, ease.inOut(t))); }, (t) => t);
    this.bits?.spark(to(), 16); gold.removeFromParent(); gold.traverse((o) => o.geometry?.dispose());
  }
  leave() { this.y.to = 5; }
  close() { this.app.stage.steps.delete(this.tick); this.group.removeFromParent(); this.group.traverse((o) => o.geometry?.dispose()); }
}
/** His won stars, golden in the holes of a chest: spec.stars { node, at: [[x, y, z], …], size }. */
export function chest(robot, n, paint) {
  const c = robot.spec.stars; robot.gold?.removeFromParent(); robot.gold?.geometry.dispose(); robot.gold = null; if (!n || !c) return;
  const p = new Part(); for (const at of c.at.slice(0, n)) p.add(plate(star(c.size, c.size * 0.56, c.size * 0.17), 0.05, 0.015), { ...GOLD, g: 0.28 }, at);
  robot.gold = new Mesh(p.build(robot.spec.nodes[c.node].from), paint); robot.nodes[c.node].add(robot.gold);
}
