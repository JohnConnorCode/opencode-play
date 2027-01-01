/* His stars at home. They fly from the game he comes from into the tree; ten small ones become one big one; each lights a lamp of the present, and at the third it opens: what comes out goes to its place on his world and stays for good.
     const stars = new Stars(app, world, { winter, night, pitch, look })     look(boxes, seconds): the camera goes there; look(): and back
     stars.step(dt, time, spin)     await stars.arrive(from)  what he won since he was here last     stars.half(id)  how much of a star he has at a game
     tapping: stars.onTree()  stars.onBoard()  stars.onGift()     stars.busy  the big moment is on; stars.skip() ends it */
import { Group, Mesh, Vector3 } from "../engine/three.js";
import { clamp, ease, mix } from "../engine/move.js";
import { C } from "../engine/colors.js";
import { Part } from "../engine/shape.js";
import { numbers } from "../engine/words.js";
import { board, present, puffy, starTree } from "./tree.js";

const { sin, cos, PI, max, min, floor } = Math, V = new Vector3(), bump = (t, long) => (t > 0 && t < long ? sin((t / long) * PI) : 0);
/** Soon gone: numbers() in engine/words.js says all of it. */
export const spoken = (n) => numbers(n).at(-1);
/** How many things have come out of presents: one for every three stars; old stars bring a few at the start. */
export const grown = (stars, old = 0) => min(20, min(5, floor(old / 6)) + floor(max(0, stars - old) / 3));
export const lamps = (stars, old = 0) => max(0, stars - old) % 3;
// The names a half-done star is kept under, where it is not the game's own.
const JOBS = { workshop: ["read", "spell", "count"], drive: ["fetch"] };

export class Stars {
  constructor(app, world, { winter, night, pitch, look, gifts, glad }) {
    Object.assign(this, { app, world, look, gifts, glad, k: 1 }); const { stage, keep } = app, data = keep.data, hub = (this.hub = new Group()); this.old = data.old || 0; this.count = 0; this.show = null;
    if (!Number.isFinite(data.hung)) data.hung = min(this.old, data.stars); else if (data.hung > data.stars) data.hung = data.stars;
    hub.position.y = world.high; world.still.add(hub);
    const up = (this.up = new Group()), place = (x, z, turn, size) => { const o = new Group(); o.position.set(x, 0, z); o.rotation.y = turn; o.scale.setScalar(size); hub.add(o); return o; }; hub.add(up); up.position.z = -0.35;
    this.tree = starTree(stage, up, { winter, night, pitch }); this.plateAt = place(-1.32, 1.5, -0.2, 0.86); this.giftAt = place(1.32, 1.45, 0.24, 0.92); this.plate = board(stage, this.plateAt); this.gift = present(stage, this.giftAt);
    this.flyer = new Mesh(new Part().add(puffy(0.3), C.gold).build([0, 0, 0], 0), stage.paint.solid); this.flyer.visible = false; this.flyer.castShadow = true; world.group.add(this.flyer);
    this.put();
  }
  /** How big the tree stands on this screen, and the board and the present beside its trunk. */
  size(k, small) { this.k = k; this.up.scale.setScalar(k); for (const [o, side, s] of [[this.plateAt, -1, small * 1.12], [this.giftAt, 1, small * 1.05]]) { o.scale.setScalar(s); o.position.x = side * (0.42 + 1.05 * s); } }
  get data() { return this.app.keep.data; }
  get busy() { return !!this.show || !!this.flying; }
  put() { const n = this.data.hung, lit = lamps(n, this.old); this.tree.show(n, lit); this.plate.set(n); this.gift.set(lit); }
  /** How many thirds of a star hang at this game: 0, 1 or 2. */
  half(id) { const kept = this.app.keep.own("gus").part || {}; return (JOBS[id] || [id]).map((j) => kept[j]).find((n) => n === 1 || n === 2) || 0; }
  step(dt, time, spin) { if (this.show) this.perform(dt); this.tree.step(dt, time, spin); this.gift.step(dt, time); this.plate.step(dt); }
  where(s) { return this.tree.where(s); }

  // ---------- what answers ----------
  onTree() {
    const { sound, film, bits } = this.app; this.tree.rustle(); sound.play("rustle", { gain: 0.8 }); sound.play("chime", { gain: 0.6 }); bits.spark(this.up.getWorldPosition(new Vector3()).add(V.set(0, 4.6, 1.8).multiplyScalar(this.k)), 16); this.number();
    this.tree.ringing().forEach((star, i) => film.wait(0.2 + i * 0.18).then(() => { if (!this.show) { star.hit = 0; sound.play("ting", { gain: 0.5, rate: 0.85 + i * 0.06 }); } }));
  }
  number() { const n = this.data.hung; if (n) this.app.sound.say(numbers(n)); }
  onBoard() { this.plate.hop(); this.app.sound.play("wood-tap", { gain: 0.6 }); this.number(); this.tree.ringing().forEach((star, i) => this.app.film.wait(0.1 + i * 0.12).then(() => { if (!this.show) star.hit = 0; })); }
  onGift() {
    const { sound, bits } = this.app; this.gift.peek(); sound.play("shine", { gain: 0.7 }); bits.spark(this.gift.node.getWorldPosition(new Vector3()).add(V.set(0, 1.5, 0)), 14, { size: 0.1 });
    sound.say(["One more star!", "Two more stars!", "Three more stars!"][2 - lamps(this.data.hung, this.old)]);
  }

  // ---------- coming home with stars ----------
  async fly(o, from, to, seconds, big, high) { const { film } = this.app; await film.play(seconds, (t) => { const k = ease.inOut(t); o.position.lerpVectors(from, to, k); o.position.y += sin(PI * k) * high; o.scale.setScalar(mix(big, this.k, ease.in(t))); o.rotation.set(0, (1 - k) * 7, (1 - k) * 2); }, (t) => t); }
  /** from: where the first star starts, a point of the world. */
  async arrive(from) {
    const { film, sound, keep, bits } = this.app, data = this.data, { old, tree, gift, plate } = this;
    if (keep.once("home:stars")) { sound.say("Your stars live here!"); tree.rustle(); await film.wait(2); }
    if (data.stars <= data.hung) return;
    this.flying = true; const box = this.box(); this.look([box], 0.7);
    // Many at once: all but the last three hang there already.
    while (data.stars - data.hung > 3) data.hung++;
    keep.save(); this.put(); await this.gifts?.(grown(data.hung, old));
    while (data.hung < data.stars) {
      const n = data.hung + 1, slot = tree.slot(n), to = this.where(slot);
      sound.play("whoosh", { gain: 0.6 }); this.flyer.visible = true; await this.fly(this.flyer, from(), to, 1.1, 3.2, 3.4);
      this.flyer.visible = false; data.hung = n; keep.save(); slot.visible = true; slot.hit = 0; tree.fill(slot); plate.set(n); plate.hop(); tree.rustle();
      sound.play("ting"); sound.play("chime", { gain: 0.6, rate: 1 + (n % 10) * 0.05 }); bits.spark(to, 18, { size: 0.1 });
      if (n % 10 === 0) { this.glad?.(); await film.wait(0.3); await this.gather(0, n); if (n % 100 === 0) await this.gather(1, n); }
      tree.show(n, n > old && !lamps(n, old) ? 3 : lamps(n, old)); // A full present first opens.
      if (n > old) {
        const lit = lamps(n, old); gift.set(lit || 3); sound.play("lamp", { rate: 0.9 + (lit || 3) * 0.12 });
        if (!lit) { await film.wait(0.6); this.glad?.(); gift.open(); sound.play("open"); await film.wait(0.55); await this.hatch(); gift.set(0); tree.show(n, 0); this.look([box], 0.6); }
      }
      if (n === data.stars) await sound.say(numbers(n));
      await film.wait(0.3);
    }
    this.flying = false; this.look();
  }
  /** What the camera must see while stars fly: the tree with its board and its present. */
  box() { const y = this.world.high, k = this.k; return [-3.7 * k, y - 0.3, -1.6, 3.7 * k, y + 8.4 * k, 2.2]; }
  /** The present opens: the next thing flies to its place, for good. When all have come, fireworks. */
  async hatch() {
    const { film, sound, bits } = this.app, at = this.gift.node.getWorldPosition(new Vector3()).add(V.set(0, 1.2, 0));
    if (await this.gifts?.(grown(this.data.hung, this.old), at)) return;
    for (let k = 0; k < 6; k++) { bits.spark(at.clone().add(V.set(sin(k * 2.4) * 3, 4 + (k % 3), 0)), 24, { color: ["#ffd23c", "#ff5a48", "#6fe08a", "#7ccfff"][k % 4], size: 0.14, fast: 5 }); sound.play(k % 2 ? "sparkle" : "boom", { gain: 0.4, rate: 1 + k * 0.08 }); await film.wait(0.28); }
  }
  /** Ten of one kind are one of the next: a row, counted, melted together, up into the tree. A touch skips it. */
  gather(kind, n) {
    const { tree } = this, ten = tree.kinds[kind], slot = tree.kinds[kind + 1][kind ? min(5, floor(n / 100) - 1) : (floor(n / 10) + 9) % 10]; slot.visible = false; this.app.sound.play("boing", { gain: 0.4 });
    tree.hang.updateWorldMatrix(true, false); const [a, b] = [0, 9].map((i) => tree.hang.localToWorld(new Vector3(...tree.row(i)))); this.look([[a.x - 0.5, a.y - 1.2, a.z - 0.5, b.x + 0.5, a.y + 1.6, a.z + 0.5]], 0.55);
    const hidden = [...tree.kinds.flat(), ...tree.dim].filter((s) => s.visible && !ten.includes(s)); for (const s of hidden) s.visible = false; // Nothing else in the way.
    return new Promise((done) => (this.show = { t: 0, ten, slot, hidden, said: 0, done }));
  }
  skip() { if (this.show) { this.show.said = 10; this.show.t = 4; } }
  perform(dt) {
    const { app, tree } = this, { sound, bits } = app, { ten, slot, hidden } = this.show, t = (this.show.t += dt), mid = tree.row(4.5);
    while (this.show.said < 10 && t >= 0.55 + this.show.said * 0.24) { const i = this.show.said++; sound.say(numbers(i + 1)); sound.play("ting", { gain: 0.35, rate: 0.85 + i * 0.06 }); }
    ten.forEach((s, i) => {
      const hop = ease.inOut(clamp((t - i * 0.02) / 0.45)), melt = ease.in(clamp((t - 3.0) / 0.3)), row = tree.row(i), pop = bump(max(0, t - 0.55 - i * 0.24), 0.3), v = (k) => mix(mix(s.home[k], row[k], hop), mid[k], melt), counted = t >= 0.55 + i * 0.24 ? 1 - melt : 0; // Who is counted stands higher, and bigger.
      s.visible = t < 3.3; s.position.set(v(0), v(1) + sin(PI * hop) * 0.8 + pop * 0.3 + counted * 0.75, v(2)); s.spin = melt * 4; s.big = (mix(1, (counted ? 0.54 : 0.4) / s.size, hop) + pop * 0.4) * (1 - melt * 0.7);
    });
    if (t >= 3.3) {
      if (!slot.visible) { slot.visible = true; sound.play("sparkle"); bits.paper(this.where(slot), 26); bits.spark(this.where(slot), 26, { size: 0.16 }); this.look([this.box()], 0.6); }
      const k = ease.inOut(clamp((t - 3.3) / 0.7)), at = (j) => mix(mid[j], slot.home[j], k); slot.position.set(at(0), at(1) + sin(PI * k) * 1.6, at(2)); slot.spin = (1 - k) * 6.28; slot.big = 1 + (1 - k) * 1.5;
    }
    if (t < 4) return;
    for (const s of [...ten, slot]) { s.position.set(...s.home); delete s.spin; delete s.big; } ten.forEach((s) => (s.visible = false)); for (const s of [...hidden, slot]) s.visible = true;
    const { done } = this.show; this.show = null; done();
  }
}
