/* What stands on the road of a race: a wall (three towers with their answers, the board with the question over them, the ramp and the row behind), and the finish. */
import { Group, Mesh } from "../engine/three.js";
import { Spring, clamp } from "../engine/move.js";
import { Rest } from "../engine/weld.js";
import { C } from "../engine/colors.js";
import { Part, box, lathe, ring } from "../engine/shape.js";
import { LANE, LONG, amounts } from "./race-rules.js";
import { BOARD, TALL, arch, blocks, face, frame, penguin, question, ramp, score, spots } from "./race-things.js";

const solid = (stage, part, to, shade = 0.5) => { const m = new Mesh(part.build([0, 0, 0], shade), stage.paint.solid); m.castShadow = m.receiveShadow = true; to.add(m); return m; };
const swap = (mesh, part, shade = 0.4) => { mesh.geometry.dispose(); mesh.geometry = part.build([0, 0, 0], shade); };
// Where the two stand: beyond the posts, a little behind the towers.
const BY = 4.6, BACK = -2.4;
const empty = () => new Part().add(box(0.1, 0.1, 0.1, 0.02, 1), C.cream);

export class Wall {
  constructor(stage, parent) {
    this.stage = stage;
    const g = (this.group = new Group()); parent.add(g);
    this.towers = [0, 1, 2].map((i) => {
      const t = new Group(); t.position.x = (i - 1) * LANE; t.userData.name = "Box"; g.add(t);
      const parts = blocks(i).map((b) => { const m = solid(stage, b.part, t); m.userData.at = [0, b.y, 0]; m.userData.size = b.h / 2; m.position.y = b.y; return m; });
      const plate = solid(stage, empty(), t, 0); plate.userData.at = [0, 1.12, 0.72]; plate.userData.size = 0.1; plate.position.set(0, 1.12, 0.72);
      return { group: t, parts: [...parts, plate], plate, rest: null, hop: new Spring(0, 2.4, 0.3), fly: null };
    });
    this.board = new Group(); this.board.position.z = -0.35; g.add(this.board);
    solid(stage, frame(), this.board, 0.3);
    this.ask = solid(stage, empty(), this.board, 0); this.ask.position.y = BOARD.y; this.ask.castShadow = false;
    this.pointer = new Mesh(new Part("Ring").add(ring(0.34, 0.24, 0.08, 0.03), C.go, [0, 0, 0], [90, 0, 0]).build(), stage.paint.solid); this.pointer.visible = false; this.board.add(this.pointer);
    solid(stage, ramp(), g, 0.4).position.z = -2;
    this.row = solid(stage, empty(), g, 0); this.row.position.z = -5.8;
    this.shown = solid(stage, empty(), g, 0); this.shown.castShadow = false; this.shown.visible = false; this.shown.scale.setScalar(0.66);
    this.bump = new Spring(0, 2, 0.3); this.t = 0;
    // One who lives in this country stands on a stone at each side and watches.
    const stones = new Part("Rock");
    for (const s of [-1, 1]) stones.add(lathe([[0, 0], [0.75, 0, 0.12], [0.62, 0.26, 0.16], [0, 0.3]]), C.stone, [s * BY, 0, BACK]);
    solid(stage, stones, g);
    this.friends = [-1, 1].map((s) => { const m = solid(stage, empty(), g, 0); m.position.set(s * BY, 0.27, BACK); m.userData.side = s; return m; });
  }
  /** Another question on the same wall. row: what is jumped over in this country; kind: what the things on the board look like. */
  set(q, row, kind, friend, who) {
    for (const m of this.friends) { if (m.geometry !== friend) { if (!this.met) m.geometry.dispose(); m.geometry = friend; } m.userData.name = who.name; m.userData.who = who; }
    this.met = true;
    this.q = q; this.spots = spots(q); this.shown.visible = this.pointer.visible = false;
    swap(this.ask, question(q, kind));
    if (this.row.geometry !== row) { if (!this.borrowed) this.row.geometry.dispose(); this.row.geometry = row; this.borrowed = true; }
    this.towers.forEach((t, i) => {
      t.rest?.rest(false); t.rest?.one?.geometry.dispose(); t.rest?.one?.removeFromParent();
      swap(t.plate, face(q.answers[i], q.form, kind));
      t.fly = null; t.group.scale.set(1, 1, 1);
      for (const m of t.parts) { m.position.set(...m.userData.at); m.rotation.set(0, 0, 0); m.visible = true; }
      t.rest = new Rest(t.group, this.stage.paint.solid); t.rest.rest(true);
    });
  }
  /** The right one: it bursts, and what flies lands beside the road. */
  burst(i) {
    const t = this.towers[i]; t.rest.rest(false); this.shown.visible = this.pointer.visible = false;
    t.fly = t.parts.map((m, k) => { const side = i === 0 ? -1 : i === 2 ? 1 : k % 2 ? 1 : -1; return { m, x: side * (4.5 + k * 0.9), y: 5.5 + k * 1.1, z: -1.5 + (k % 3), spin: side * (3 + k), age: 0 }; });
  }
  /** The wrong one: it gives, softly. */
  wobble(i) { this.towers[i].hop.kick(6); }
  hop(i) { this.towers[i].hop.kick(-4); }
  /** What a tower holds, shown the other way: an amount as its numeral, a numeral as its amount. */
  show(i) {
    const v = this.q.answers[i];
    swap(this.shown, face(v, amounts(this.q.form) ? "numeral" : "show", 0));
    this.shown.position.set((i - 1) * LANE, TALL + 0.52, 0.75); this.shown.visible = true;
  }
  /** Where the ring stands on the board: the nth spot. */
  point(n) { const p = this.spots[n]; this.pointer.visible = !!p; if (p) { this.pointer.position.set(p[0], BOARD.y + p[1], 0.42); this.bump.kick(1.5); } return p; }
  /** ahead: how far in front of him the wall is. The one behind it is far off: its watchers, and what stands behind the towers, grow up as it comes near. */
  step(dt, ahead = 0) {
    const near = clamp((LONG + 4 - ahead) / 3);
    for (const m of this.friends) { m.visible = near > 0; m.scale.setScalar(near || 1); } this.row.visible = near > 0; this.row.scale.setScalar(near || 1);
    this.board.position.y = this.bump.step(dt) * 0.3; this.t += dt;
    for (const m of this.friends) { const { side, who } = m.userData; if (!who) continue; const a = this.t * who.pace + side; m.position.y = 0.27 + Math.abs(Math.sin(a)) * who.hop; m.rotation.set(0, side < 0 ? who.turn : who.other, Math.sin(a) * who.rock); }
    this.pointer.scale.setScalar((this.q?.form === "row" ? 2.3 : 1) * (1 + this.bump.x * 2)); // Round a numeral, never across it.
    for (const t of this.towers) {
      const h = t.hop.step(dt); t.group.scale.set(1 + h * 0.12, 1 - h * 0.2, 1 + h * 0.12); t.group.rotation.z = h * 0.08;
      if (t.fly) for (const f of t.fly) {
        if (f.age > 2.2) continue; f.age += dt; f.y -= 15 * dt;
        const m = f.m; m.position.x += f.x * dt; m.position.y += f.y * dt; m.position.z += f.z * dt; m.rotation.z -= f.spin * dt;
        if (m.position.y < m.userData.size) { m.position.y = m.userData.size; f.y = Math.abs(f.y) * 0.35; f.x *= 0.6; f.z *= 0.6; f.spin *= 0.4; if (f.y < 1) { f.y = f.x = f.z = f.spin = 0; m.rotation.z = Math.round(m.rotation.z / (Math.PI / 2)) * (Math.PI / 2); f.age = 9; } }
      }
    }
  }
  /** Its own geometries that are not in the group any more are none: all is freed with the place. */
}

/** The arch over the finish with his number on it, and who waves there. */
export class Finish {
  constructor(stage, parent) {
    this.stage = stage;
    const g = (this.group = new Group()); parent.add(g);
    solid(stage, arch(), g, 0.3);
    this.score = solid(stage, score(0), g, 0); this.score.position.set(0, 5.95, 0.1);
    const stand = new Part("Box");
    for (const s of [-1, 1]) stand.add(box(2.6, 1.1, 1, 0.2, 2), C.teal, [s * 2.7, 0.55, -1.8]).add(box(2.7, 0.18, 1.1, 0.08, 1), C.cream, [s * 2.7, 1.16, -1.8]);
    solid(stage, stand, g);
    const who = penguin().build([0, 0, 0], 0.5);
    this.friends = [-3.4, -2.1, 2.1, 3.4].map((x) => { const m = new Mesh(who, stage.paint.solid); m.position.set(x, 1.24, -1.8); m.scale.setScalar(1.1); m.userData.name = "Penguin"; g.add(m); return m; });
    this.glad = 0; this.t = 0;
  }
  number(n) { this.stage && swap(this.score, score(n), 0); }
  step(dt) {
    this.t += dt; this.glad = Math.max(0, this.glad - dt * 0.25);
    this.friends.forEach((m, i) => { const k = this.t * (3 + this.glad * 5) + i * 1.7; m.position.y = 1.24 + Math.abs(Math.sin(k)) * (0.05 + this.glad * 0.4); m.rotation.z = Math.sin(k) * (0.08 + this.glad * 0.2); });
  }
}
