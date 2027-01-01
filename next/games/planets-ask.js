/* After he has played freely: a friendly question by voice, one at a time (ladder "know"). Three planets come forward and stand in a row; he touches one.
   Right: a third of the star, and they fly there. A miss shows what it did and everything stays; after the second the right one is shown and he still touches it.
   What has no recording yet is also seen: a little picture of what is asked. The question never stops free play: a touch on the sky puts it away, and it comes back later. */
import { AdditiveBlending, Group, Mesh, Vector3 } from "../engine/three.js";
import { C, like } from "../engine/colors.js";
import { Part, ball, box, lathe, plate } from "../engine/shape.js";
import { unlit } from "../engine/paint.js";
import { Task } from "../engine/task.js";
import { clamp, ease, mix } from "../engine/move.js";
import { around } from "../engine/carry.js";
import { GIFTS, nameOf, question } from "./planets-rules.js";
import { ORBITS } from "./planets-world.js";

const { sin, cos, PI, max, min, abs, sqrt } = Math, TAU = PI * 2, V = new Vector3();
const HOW_HIGH = { moon: 2.3, mars: 1.05, earth: 0.42 }; // How high the same jump goes there: one over the weight.

export class Asking {
  constructor(w) {
    Object.assign(this, { w, open: false, q: null, task: null, kept: null, last: "", card: null, row: [], extra: [], jumpers: [], token: null });
    const { app, mesh, shapes, hud } = w, S = app.stage.paint.solid;
    this.glow = unlit({ transparent: true, blending: AdditiveBlending, depthWrite: false, color: C.yellow.c });
    this.halo = mesh(shapes.rim, this.glow, w.group, { deaf: true }); this.halo.visible = false;
    this.card = new Group(); this.card.userData.name = "Planets"; w.group.add(this.card); this.card.visible = false;
    this.mark = mesh(shapes.flag, S, w.group, { name: "Flag" }); this.mark.visible = false;
    app.touch.add({ first: true, at: () => this.card.position, box: () => around(app.stage, this.card, this.card.position), shape: () => this.card, whole: true, move() {}, off: () => !this.card.visible || w.busy, tap: () => { app.sound.play("pop", { gain: 0.6 }); this.card.userData.hop = 1; this.tell(); } });
  }
  has(b) { return this.open && this.row.includes(b); }
  /** Did his finger just miss one of them? */
  near(p) { const { stage } = this.w.app; return this.row.some((b) => { const s = stage.spot(b.holder.position); return Math.hypot(p.x - s[0], p.y - s[1]) - b.holder.scale.x * stage.per(b.holder.position) < 40; }); }
  hints(b) { return this.open && this.extra.includes(b); }
  /* The line; until "Find Mars!" is recorded, the name alone. */
  tell() { const { w } = this, q = this.q; return !w.lines.has(q.line) && q.kind === "name" ? w.app.sound.say(nameOf(q.right)) : w.say(q.line); }

  /** Where the row stands and how big each is, on this screen now. */
  layout(i, n, id) {
    const { stage } = this.w.app, wide = stage.wide, high = stage.high, tall = high > wide, R = min(wide * (tall ? 0.13 : 0.085), high * (tall ? 0.13 : 0.155), 112);
    const item = this.q.item, how = (x) => (x === "sun" ? 30 : x === "moon" ? 0.55 : this.w.byId[x].d), d = how(id), by = item === "biggest" || item === "smallest" ? 1.12 * clamp((d / max(...this.q.choices.map(how))) ** 0.45, 0.34, 1) : clamp((d / 4) ** 0.2, 0.68, 1.12); // The biggest of the three fills its place, the others are measured by it.
    const size = by * (id === "saturn" ? 0.62 : 1);
    // Held upright, two above and one below, so that each is big. (A jump needs the sky above, so those stand in a row.)
    if (tall && n === 3 && this.q.kind !== "jump") return { x: wide * [0.27, 0.73, 0.5][i], y: high * [0.47, 0.47, 0.68][i], r: min(wide * 0.17, high * 0.11, 130) * size };
    return { x: wide * (tall ? 0.5 + (i - (n - 1) / 2) * 0.32 : 0.46 + (i - (n - 1) / 2) * 0.24), y: high * (tall ? 0.55 : 0.56), r: R * size };
  }
  stand(b, where, keep = true) {
    const { w } = this, spot = new Vector3(), depth = () => w.depth() * 0.8;
    b.pull.to = () => { const l = where(); return w.anchor(l.x, l.y, depth(), spot); }; b.pull.size = () => w.units(where().r, depth()); b.pull.k.to = 1;
    if (keep) this.row.push(b);
  }

  ask() {
    const { w } = this, { app, byId } = w, { keep, sound, film } = app;
    if (this.open || w.busy || w.mode !== "far") return;
    const kept = this.kept, q = (this.q = kept?.q || question(keep.level("know"), Math.random, this.last));
    this.task = kept?.task || new Task(app, { game: "planets", skill: "know", item: q.item }); this.kept = null; this.open = true; this.row = []; this.extra = [];
    sound.play("whoosh", { gain: 0.4 }); film.play(0.8, (t) => (w.away = max(w.away, ease.inOut(t))));
    q.choices.forEach((id, i) => this.stand(byId[id], () => this.layout(i, q.choices.length, id)));
    if (q.kind === "after") { // What comes before it, to be seen: the Sun, the one asked about, and an empty place.
      for (const [id, k, size] of [["sun", -1, 0.55], [q.x, 0, 0.75]]) { this.stand(byId[id], () => { const l = this.layout(1, 3, id), s = app.stage; return { x: s.wide * (0.5 + k * 0.26), y: s.high * 0.28, r: min(l.r, min(s.wide, s.high) * 0.09) * size * 1.2 }; }, false); this.extra.push(byId[id]); }
    }
    this.picture();
    // The question is said, and said again when he waits; after a good wait the hand shows the right one.
    this.goal = app.guide.find({ say: () => this.tell(), key: "planets:" + q.item, among: q.choices.map((id) => ({ at: () => byId[id].holder.position, hop: () => byId[id].press.kick(2.4) })), right: q.choices.indexOf(q.right), after: 0.3, off: () => w.busy || !this.open, gave: () => this.task.give() });
  }
  /** The little picture of what is asked: at once when there is no voice for it, else from the first miss on. */
  picture() {
    const { w } = this, q = this.q, S = w.app.stage.paint.solid, card = this.card;
    this.clear(); if (q.kind === "after" || (w.lines.has(q.line) && !this.task.misses)) return;
    const put = (geometry, paint = S, at = [0, 0, 0], size = 1) => { const m = new Mesh(geometry, paint); m.position.set(...at); m.scale.setScalar(size); card.add(m); return m; };
    const own = (part) => { const m = put(part.build([0, 0, 0], 0.3)); m.userData.mine = true; return m; };
    const orb = (paint, at, r) => own(new Part().add(ball(r, 24), paint, at));
    if (q.kind === "name") put(q.right === "sun" ? w.shapes.sun : w.shapes[q.right], q.right === "sun" ? w.flat : S).rotation.x = 0.2;
    else if (q.item === "rings") put(w.shapes.ring, S, [0, 0, 0], 0.55).rotation.set(0.5, 0, 0.25);
    else if (q.item === "red") orb(C.red, [0, 0, 0], 0.85);
    else if (q.item === "blue") orb(C.blue, [0, 0, 0], 0.85);
    else if (q.item === "stripes") { const p = new Part(); for (let i = 0; i < 7; i++) { const a = -PI / 2 + (i * PI) / 7, b = a + PI / 7; p.add(lathe([...Array(5)].map((_, j) => { const t = a + ((b - a) * j) / 4; return [max(0.001, cos(t) * 0.9), sin(t) * 0.9]; }), 28), i % 2 ? C.cream : C.brown); } own(p); }
    else if (q.item === "biggest" || q.item === "smallest") { const big = q.item === "biggest"; [[-0.92, 0.22], [-0.28, 0.4], [0.68, 0.66]].forEach(([x, r], i) => orb(i === (big ? 2 : 0) ? C.amber : C.stone, [x, r - 0.5, 0], r)); }
    else if (q.item === "hottest") put(w.shapes.flame, w.flat, [0, -0.7, 0], 1.6).rotation.z = PI;
    else if (q.item === "home") own(new Part().add(box(1.1, 0.8, 0.8, 0.08), C.cream, [0, -0.35, 0]).add(plate([[-0.75, 0, 0.06], [0.75, 0, 0.06], [0, 0.65, 0.12]], 0.9, 0.06), C.red, [0, 0.05, 0]).add(box(0.28, 0.45, 0.06, 0.03), C.teal, [-0.2, -0.52, 0.4]).add(box(0.24, 0.24, 0.06, 0.03), C.warm, [0.27, -0.28, 0.4]));
    else if (q.kind === "moons") { orb(C.stone, [0, 0, 0], 0.55); for (let i = 0; i < q.n; i++) orb(C.lamp, [0, 0, 0], 0.17).userData.round = i / q.n; }
    else if (q.kind === "race") put(w.shapes.flag, S, [-0.3, -0.75, 0], 1.3);
    else if (q.kind === "jump") { orb(C.stone, [0, -0.85, 0], 0.4); orb(C.amber, [0, 0, 0], 0.24).userData.jump = q.item === "jump-high" ? 1.3 : 0.25; }
    card.visible = true; card.userData.hop = 1;
  }
  clear() { for (const m of [...this.card.children]) { if (m.userData.mine) m.geometry.dispose(); m.removeFromParent(); } this.card.visible = false; }

  /** Left alone: a question; or the one that is open, once more. */
  again(n) {
    const { w } = this;
    if (w.busy) return;
    if (!this.open) return void this.ask();
    if (n > 4) return void this.close(); // Nobody there: back to all of them.
    for (const [i, b] of this.row.entries()) w.app.film.wait(i * 0.18).then(() => b.press.kick(2.4)); w.app.sound.play("tick", { gain: 0.4 });
  }
  /** Put away. unanswered: it is asked again later, with its misses. */
  close({ answered = false } = {}) {
    if (!this.open) return;
    const { w } = this;
    this.kept = answered ? null : { q: this.q, task: this.task }; if (answered) this.last = this.q.item;
    this.open = false; this.goal?.done(); this.halo.visible = false; this.mark.visible = false; this.jumpers = []; this.clear();
    for (const b of [...this.row, ...this.extra]) b.pull.k.to = 0;
    this.row = []; this.extra = [];
    const from = w.away; if (w.mode === "far") w.app.film.play(0.8, (t) => (w.away = from * (1 - ease.inOut(t))));
  }

  async choose(b) {
    const { w } = this, { app } = w, { sound, film, bits } = app, q = this.q, task = this.task;
    if (w.busy || !this.open) return;
    const right = b.id === q.right, token = (this.token = {}), on = () => this.token === token && !w.gone;
    task.pick(); w.busy = true;
    b.press.kick(3.5);
    if (q.kind === "race" || q.kind === "jump") {
      // He has said what will happen; now it does, and he sees it.
      sound.play("lock", { gain: 0.6 }); sound.say(b.name);
      const third = right ? task.hit() : (task.miss(), false);
      await (q.kind === "race" ? this.race(b) : this.jump()); if (!on()) return;
      const winner = w.byId[q.right]; sound.play("sparkle"); winner.press.kick(4); bits.spark(winner.holder.position.clone(), 14); sound.say(winner.name);
      await this.done(third, winner, false, on); return;
    }
    if (right) {
      const third = task.hit(); sound.play("sparkle"); sound.say(b.name); this.goal?.done(); w.rejoice(b); this.halo.visible = false;
      film.play(0.9, (t) => (b.turn.x = TAU * ease.inOut(t)), (t) => t).then(() => b.turn.set(0));
      await this.done(third, b, true, on); return;
    }
    // Not this one: it shows what it is, and everything stays.
    const n = task.miss(); sound.play("bloop", { gain: 0.7 }); sound.say(b.name);
    await film.play(0.9, (t) => (b.turn.x = sin(t * PI * 4) * 0.5 * (1 - t)), (t) => t); if (!on()) return; b.turn.set(0);
    await film.wait(0.5); if (!on()) return;
    this.picture(); if (n >= 2) { task.give(); this.halo.visible = true; sound.play("chime", { gain: 0.6 }); }
    this.tell(); await film.wait(1.6); if (on()) w.busy = false;
  }
  /* It is answered: the third flies into the star, and they fly there; a full star is the show. */
  async done(third, b, fly, on) {
    const { w } = this, { sound, film, bits } = w.app;
    const kind = this.q.kind, n = this.q.n;
    if (third) await w.goal.add(b.holder.position.clone()); else await film.wait(0.9);
    if (!on()) return;
    await film.wait(0.5); if (!on()) return;
    this.close({ answered: true });
    if (w.goal.n >= 3) return void (await this.star(on));
    if (!fly) { w.busy = false; return; }
    await w.fly(b, { seconds: 1.4 }); if (!on()) return;
    await w.greet(b); if (!on()) return; // The one he found says who it is.
    if (kind === "moons") { // Counted aloud, one at a time.
      for (let i = 0; i < n && on(); i++) { await film.wait(0.8); const m = b.id === "earth" ? w.moon.holder : b.moons[i].m; if (b.id === "earth") w.moon.press.kick(4); else b.moons[i].size *= 1.8; bits.spark(m.getWorldPosition(new Vector3()), 8, { size: w.units(3, w.depth()) }); sound.say(["One", "Two"][i]); await film.wait(0.6); if (b.id !== "earth") b.moons[i].size /= 1.8; }
    }
    w.busy = false;
  }
  /* The star: something stays for good, and they go down to the Moon or to Mars. */
  async star(on) {
    const { w } = this, { app, who } = w, { keep, sound, film } = app;
    keep.star(who, "planets");
    const have = keep.own("planets").gifts, gift = GIFTS.find((g) => !have.includes(g.id)); if (gift) keep.gift("planets", gift.id);
    const down = w.byId[keep.stars(who, "planets") % 2 ? "moon" : "mars"];
    await film.wait(0.3); if (!on()) return;
    await w.fly(down, { seconds: 2 }); if (!on()) return;
    w.busy = false; await w.close.land(down, { star: true }); if (w.gone) return;
    w.goal.close(); w.aim(); w.busy = false;
    if (gift) { w.close.plant(gift, true); sound.play("grow", { gain: 0.7 }); }
    await w.fly(null);
  }
  /* The three set off together from one line; the nearest to the Sun is round first. */
  async race(bet) {
    const { w } = this, { app } = w, { film, sound, bits } = app, racers = [...this.row], first = w.byId[this.q.right];
    this.clear(); this.open = false; this.goal?.done(); this.row = []; this.mark.visible = true; this.bet = bet;
    const k = { t: 0 }, speed = (b) => (ORBITS[first.i] / b.a) ** 1.5, order = [...racers].sort((a, b) => a.i - b.i);
    for (const b of racers) { const spot = new Vector3(); b.pull.to = () => w.slot((k.t * speed(b)) / TAU, 0.62 + order.indexOf(b) * 0.24, spot); b.pull.size = () => w.radius(b) * 0.68; }
    const from = w.away; await film.play(1.4, (t) => (w.away = from * (1 - ease.inOut(t))));
    sound.play("horn", { gain: 0.6 }); await film.wait(0.7);
    let tick = 0; await film.play(5.5, (t) => { k.t = TAU * t; if ((tick += 1) % 36 === 0) sound.play("tick", { gain: 0.25 }); }, (t) => t);
    sound.play("tada", { gain: 0.6 }); w.rejoice(first); await film.wait(1.6);
    for (const b of racers) b.pull.k.to = 0; this.mark.visible = false; this.open = true; // (close() tidies the rest.)
  }
  /* The same jump on each of the three: high and slow where he weighs little. */
  async jump() {
    const { w } = this, { app, mesh, shapes } = w, { film, sound } = app;
    this.clear(); this.halo.visible = false;
    this.jumpers = this.row.map((b) => ({ b, o: mesh(shapes.comet, w.flat, w.group, { name: "Jump" }), t: 0, high: HOW_HIGH[b.id] }));
    for (let i = 0; i < 3; i++) { sound.play("boing", { gain: 0.6, rate: 0.9 + i * 0.1 }); await film.wait(1.5); }
    for (const j of this.jumpers) j.o.removeFromParent(); this.jumpers = [];
  }

  step(dt, time) {
    const { w } = this, { stage } = w.app;
    const R = this.open && this.halo.visible && w.byId[this.q.right];
    if (R) { this.halo.position.copy(R.holder.position); this.halo.quaternion.copy(stage.camera.quaternion); this.halo.scale.setScalar(R.holder.scale.x * (1.28 + sin(time * 4) * 0.08)); }
    if (this.card.visible) {
      const card = this.card, hop = (card.userData.hop = max(0, (card.userData.hop || 0) - dt * 2)), d = w.depth() * 0.6, tall = stage.high > stage.wide, pts = min(stage.wide, stage.high) * 0.09;
      w.anchor(stage.wide * 0.5, stage.high * (tall ? 0.27 : 0.22), d, card.position); card.quaternion.copy(stage.camera.quaternion); card.scale.setScalar(w.units(clamp(pts, 36, 72), d) * (1 + sin(hop * PI) * 0.25));
      for (const m of card.children) {
        const u = m.userData;
        if (u.round !== undefined) { const a = time * 1.1 + u.round * TAU; m.position.set(cos(a) * 0.95, sin(a) * 0.35, sin(a) * 0.95); }
        else if (u.jump) m.position.y = -0.35 + abs(sin((time * 2.2) / sqrt(u.jump + 0.3))) * u.jump * 0.8;
        else if (this.q.kind === "name" || this.q.item === "stripes") m.rotation.y = sin(time * 0.8) * 0.5;
      }
    }
    for (const j of this.jumpers) { j.t += dt; const b = j.b.holder, r = b.scale.x, span = 1.45 * sqrt(j.high / HOW_HIGH.moon), k = (j.t % (span + 0.15)) / span, up = k < 1 ? 4 * k * (1 - k) : 0; V.set(0, 1, 0).applyQuaternion(stage.camera.quaternion); j.o.position.copy(b.position).addScaledVector(V, r * (1.18 + up * j.high)); j.o.scale.setScalar(r * 0.17); }
    if (this.mark.visible && this.bet) { const b = this.bet.holder; V.set(0, 1, 0).applyQuaternion(stage.camera.quaternion); this.mark.position.copy(b.position).addScaledVector(V, b.scale.x); this.mark.quaternion.copy(stage.camera.quaternion); this.mark.scale.setScalar(b.scale.x * 1.3); }
  }
  stop() { this.token = null; this.clear(); this.glow.dispose(); }
}
