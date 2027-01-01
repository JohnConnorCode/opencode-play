/* What he should do now, for a child who cannot read. Every goal of every game goes through here (STANDARD.md, part 3), and there is only ever one:
   a voice says it in one short sentence, a big hand shows it, and when he does nothing for a few seconds, or touches the wrong thing, both help again. Nobody has to read anything to find the next step.
     const goal = app.guide.do({ say: "Pull the lever!", at: () => Vector3, to: () => Vector3 })      one thing to touch, or (to) to pull from here to there
     const goal = app.guide.find({ say: "Find the fan!", among: [{ at, say: "hat", hop }, { at, say: "fan", hop }], right: 1 })      one of several: each says itself first, then the question. He never chooses between words he has not heard. The first time ever let there be only one: the hand shows it, and it cannot go wrong.
     goal.wrong(i)   he touched another one: it says itself, then the question once more and the right one hops; from the second time on the hand goes to the right one
     goal.done()     he did it: the hand goes. (The next goal ends this one by itself, and so does leaving the game.)
   at, to    a function that gives a point of the world, or of the screen as [x, y]
   say       2 to 6 words, an order; it must have a voice. Also a list of such lines, or a function that says it itself (these two need a key)
   off       while this gives true, nothing is said or shown: something moves, or the app shows something
   moves(k)  what goes along while the hand pulls: 0 … 1, and back to 0
   gave      called when the hand shows him the answer (a Task's give)
   after     seconds before it is said the first time: he may look first, and each touch of his begins them anew. due: false: it is not said unasked, only when he is quiet
   wait      quiet seconds until help comes: 5 without, 7 where he has to choose. Nobody there: it comes more and more seldom, and after eight times it waits for his next touch. hop: what a thing does while it is named or shown: a little jump. key: what counts as the same thing to show; without it the sentence. show: false never shows the hand before he was quiet or wrong; hand: true shows it the first time in any case, for where he paused in the middle of something
   His own touch always comes first: the hand is gone at once. In each visit to a game the hand shows every kind of goal once, unasked; of several things to choose from it shows the right one only after two misses, or when he was quiet.
   What the hand shows is always right: a child who only does what it shows wins his star (tests/plays/alone.mjs). */
import { Group, Mesh, Vector3 } from "./three.js";
import { Part, ball, box, can, lathe, ring } from "./shape.js";
import { C, like } from "./colors.js";
import { clamp, ease, mix } from "./move.js";

export const QUIET = 5, CHOOSE = 7;
const V = new Vector3(), W = new Vector3(), { max, min, hypot } = Math;
/* A white glove: the tip of its finger at 0, the finger along y, the back of the hand to us. more: the dark rim round it, which stands behind it, so that it is seen on snow and on sand. */
function glove(more = 0) {
  const p = new Part(), white = more ? C.ink : like(C.white, { g: 0.5 }), red = more ? C.ink : like(C.orange, { g: 0.35 });
  const rod = (r, a, b) => { const d = V.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), turn = [0, 0, (-Math.atan2(d.x, d.y) * 180) / Math.PI], mid = a.map((x, i) => (x + b[i]) / 2); r += more; p.add(ball(r, 14), white, a).add(ball(r, 14), white, b).add(lathe([[r, -l / 2], [r, l / 2]], 14), white, mid, turn); };
  rod(0.17, [0, -0.17, 0], [0, -1.05, 0]); rod(0.155, [-0.42, -1.05, 0], [-0.02, -1.52, 0]); // The finger that points, and the thumb.
  for (const [x, y, r] of [[0.3, -0.98, 0.19], [0.56, -1.02, 0.185], [0.8, -1.11, 0.165]]) rod(r, [x, y, 0.02], [x, y - 0.22, 0.02]); // The others are closed.
  p.add(box(1.02 + more * 2, 0.86 + more * 2, 0.46 + more * 2, 0.2, 3), white, [0.36, -1.44, 0]).add(can(0.5 + more, 0.28 + more * 2, 0.12, 26), white, [0.36, -1.98, 0], [0, 0, 0], [1, 1, 0.8]).add(can(0.4 + more, 0.56 + more, 0.05, 26), red, [0.36, -2.34, 0], [0, 0, 0], [1, 1, 0.8]);
  if (!more) for (const x of [0.14, 0.36, 0.58]) p.add(box(0.05, 0.26, 0.03, 0.014, 1), like(C.sky, "#b9c8dc"), [x, -1.3, 0.235]);
  return p;
}
const LONG = 2.6; // From the tip of the finger to the end of the sleeve.

export class Guide {
  constructor(app) {
    this.app = app; this.goal = this.run = this.pose = null; this.shown = new Set(); this.quiet = 0; this.k = 0; this.last = [0, 0]; this.seen = 0;
    app.stage.steps.add((dt) => this.step(dt));
  }
  do(g) { return this.set(g); }
  find(g) { return this.set(g); }
  set(g) {
    this.replay?.remove(); this.replay = null;
    this.stop(); const goal = (this.goal = { wait: g.among ? CHOOSE : QUIET, show: true, due: true, ...g, n: 0, missed: 0 }); this.quiet = -(g.after || 0); this.seen = this.app.touch.last;
    // One speaker for the current question. Replaying a prompt does not reveal the answer.
    if (g.among && this.app.ui?.repeat) this.replay = this.app.ui.repeat(() => goal.again());
    goal.done = () => { if (this.goal !== goal) return; this.replay?.remove(); this.replay = null; this.goal = null; this.stop(); };
    goal.again = () => { if (this.goal === goal) { this.stop(); goal.due = true; this.quiet = 0; } };
    goal.wrong = async (i) => {
      if (this.goal !== goal) return; this.stop(); goal.missed++; goal.n = 0; goal.due = false; this.quiet = 0; this.seen = this.app.touch.last;
      const run = (this.run = {}), c = goal.among?.[i]; if (c?.say) { await this.said(c.say); if (this.run === run) await this.app.film.wait(0.15); } if (this.run === run) await this.help(goal, 0, true);
    };
    return goal;
  }
  /** Another game: nothing of this one is said or shown any more. */
  clear() { this.replay?.remove(); this.replay = null; this.goal = null; this.stop(); this.shown.clear(); this.k = 0; if (this.group) this.group.visible = false; }
  stop() { this.pose?.moves?.(0); this.run = this.pose = null; }

  said(x) { return Promise.resolve(typeof x === "function" ? x() : this.app.sound.say(x)).catch(() => {}); }
  async help(g, n, missed) {
    const { film } = this.app, run = (this.run = {}), on = () => this.run === run, key = g.key || g.say, first = g.show && (g.hand || !this.shown.has(key)), said = (x) => this.said(x);
    this.shown.add(key);
    if (g.among) {
      const tell = g.missed > 1 || n > 0, one = g.among.length < 2; // The hand never goes to one that is wrong: he does what it shows.
      if (!tell && !missed) for (const c of g.among) { c.hop?.(); if (c.say) await said(c.say); if (!on()) return; await film.wait(0.12); if (!on()) return; }
      const word = said(g.say); await film.wait(0.25); if (!on()) return;
      if (tell || (one && (first || n || missed))) { if (tell) g.gave?.(); await this.hand(run, g.among[g.right].at, g.among[g.right].to); } else if (missed) g.among[g.right].hop?.();
      await word;
    } else { g.hop?.(); const word = said(g.say); if (n || first || missed) { await film.wait(0.25); if (on()) await this.hand(run, g.at, g.to, g.moves); } await word; }
    if (on()) { this.run = null; this.quiet = 0; }
  }
  /** Where a point is on the screen. */
  spot(at) { const p = at(); return p.isVector3 ? this.app.stage.spot(p) : p; }
  /** The hand comes, taps twice, or pulls from one place to the other, and goes. */
  async hand(run, at, to, moves) {
    const { stage, film, sound } = this.app, on = () => this.run === run, pose = (this.pose = { at, to, k: 0, out: 1, down: 0, moves }), go = async (s, f, curve) => { if (on()) await film.play(stage.calm ? s * 0.6 : s, (t) => on() && f(t), curve); };
    this.build(); await go(0.6, (t) => { pose.out = 1 - t; }, ease.out);
    const press = () => go(0.18, (t) => { pose.down = t; }), lift = () => go(0.18, (t) => { pose.down = 1 - t; });
    if (to) {
      await press(); if (on()) sound.play("tap", { gain: 0.35 }); const a = this.spot(at), b = this.spot(to), long = clamp(hypot(a[0] - b[0], a[1] - b[1]) / 330, 0.8, 1.7);
      await go(long, (t) => { pose.k = t; moves?.(t); }); await go(0.3, () => {}); await lift(); if (moves) go(0.35, (t) => moves(1 - t));
    } else for (let i = 0; i < 2; i++) { await press(); if (on()) { sound.play("tap", { gain: 0.35 }); pose.ring = 0; } await go(0.12, () => {}); await lift(); }
    await go(0.3, (t) => { pose.out = t; }, ease.in); if (this.pose === pose) this.pose = null;
  }
  build() {
    if (this.group) return; const S = this.app.stage.paint.solid, put = (p, z) => { const m = new Mesh(p.build([0, 0, 0], 0), S), o = new Group(); m.frustumCulled = false; m.userData.deaf = true; o.position.z = z; o.add(m); this.group.add(o); return o; };
    this.group = new Group(); this.rim = put(glove(0.065), -0.34); this.glove = put(glove(), 0); this.wave = put(new Part().add(ring(1, 0.86, 0.05, 0.02, 40), like(C.lamp, { g: 1.6 }), [0, 0, 0], [90, 0, 0]), -0.5); this.group.visible = false; this.app.stage.scene.add(this.group);
  }

  step(dt) {
    const { touch, sound } = this.app, g = this.goal; if (sound.awake && !this.awake) { this.awake = true; if (g) g.due = true; } // A browser says nothing before his first touch: then he hears it.
    if (this.replay) this.replay.el.hidden = !!g?.off?.();
    if (touch.held || touch.last !== this.seen) { this.seen = touch.last; this.quiet = g?.due ? -(g.after || 0) : 0; if (g) g.n = 0; if (this.run) this.stop(); } // He does it himself.
    if (g && !this.run) {
      if (touch.held || g.off?.()) this.quiet = min(0, this.quiet);
      else if ((this.quiet += dt) < 0 || sound.talking) return void this.draw(dt);
      else if (g.due) { g.due = false; this.help(g, 0).catch(() => {}); }
      else if (g.n < 8 && this.quiet > g.wait * [1, 1, 1.4, 2, 3, 5, 6, 6][g.n]) this.help(g, ++g.n).catch(() => {});
    } else if (this.run && g?.off?.()) this.stop();
    this.draw(dt);
  }
  get long() { const { wide, high } = this.app.stage; return clamp(min(wide, high) * 0.25, 112, 210); }
  /** So far down it still comes from below; further down it comes from above, over whatever stands there. */
  get low() { return this.app.stage.high - this.long * 0.45; }
  /** Close before the camera, over everything; as big on a phone as on a tablet, for the eye. */
  draw(dt) {
    if (!this.group) return; const { stage } = this.app, c = stage.camera, h = this.pose, { long } = this; this.k = clamp(this.k + (h ? dt * 7 : -dt * 9)); this.group.visible = this.k > 0; if (!this.k) return;
    let ringed = 0; if (h) {
      const a = this.spot(h.at), b = h.to ? this.spot(h.to) : a, x = mix(a[0], b[0], h.k), y = mix(a[1], b[1], h.k), side = x > stage.wide * 0.7 ? -1 : 1, up = y > this.low ? -1 : 1, far = h.out * 0.85 + (1 - h.down) * 0.1; // At the right edge it comes from the left, at the lower edge from above.
      this.last = [x + side * long * 0.62 * far, y + up * long * 0.78 * far]; this.side = side; this.up = up; this.down = h.down; if (h.ring !== undefined && (h.ring += dt * 2.6) < 1) ringed = h.ring; this.tip = [x, y];
    }
    const deep = 0.7, unit = (2 * deep * Math.tan((c.fov * Math.PI) / 360)) / stage.high, put = (o, [x, y]) => { V.set((x / stage.wide) * 2 - 1, 1 - (y / stage.high) * 2, 0.5).unproject(c).sub(c.position); c.getWorldDirection(W); return o.copy(c.position).addScaledVector(V, deep / V.dot(W)); };
    const size = ((unit * long) / LONG) * ease.out(this.k) * (1 - (this.down || 0) * 0.07); put(this.group.position, this.last); this.group.quaternion.copy(c.quaternion); this.group.scale.setScalar(size);
    for (const o of [this.rim, this.glove]) { o.rotation.set(-0.3 * (this.up || 1), 0, (this.up < 0 ? Math.PI - 0.55 : 0.55) * (this.side || 1)); o.scale.x = this.side || 1; }
    this.wave.visible = ringed > 0; if (ringed) { const s = mix(0.12, 0.62, ease.out(ringed)); this.wave.scale.set(s, s, s * (1 - ringed)); }
  }
  /** What the hand shows at this moment, for the check that plays like a child who only follows it (tests/next-child.mjs): the tip of its finger on the screen, and whether it presses. */
  get finger() { return this.pose && this.k > 0.5 ? { x: this.tip?.[0], y: this.tip?.[1], down: this.pose.down > 0.9, pulls: !!this.pose.to } : null; }
}
