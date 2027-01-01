/* Things that stand in a ring round him, and how he turns them: his finger pulls the ring one to one, it glides on, and comes to rest with one of them in the middle.
   His own round world (home.js) and the sky above it (space.js) both turn this way.
     const round = new Round(app, { n: 12, start: 3, per: (stage) => points on the screen for one turn of one radian, pass(i) one goes by the middle, rest(i) one stands there })
     round.i  which one is in the middle     round.off(i)  how far it is from there (−π … π, his right is +)     round.near(i)  1 in the middle … 0 one step beside it
     round.to(i)  turn it there: a promise, true when it stands     round.yaw.x  how far the ring has turned     round.tilt.x  how far he has pulled it up or down */
import { Glide, Sway } from "../engine/glide.js";
import { clamp } from "../engine/move.js";

const TAU = Math.PI * 2;
export class Round {
  constructor(app, { n, start = 0, per, pass, rest, tilt = {} }) {
    this.app = app; this.n = n; this.step_ = TAU / n; this.pass = pass; this.rest = rest; this.t = 0; this.idle = 0; this.stood = true;
    this.yaw = new Glide({ x: -start * this.step_, snap: (x) => Math.round(x / this.step_) * this.step_, round: true, slow: 1.35, stiff: 0.55, top: 8 });
    this.tilt = new Glide({ min: -0.16, max: 0.62, back: 0.4, slow: 4, stiff: 0.5, soft: 0.1, ...tilt }); // Soon level again: the names and the buttons are placed for that.
    this.sway = new Sway({ yaw: this.yaw, pitch: this.tilt, by: (s) => 1 / per(s) });
    this.i = start; app.touch.turns = this.sway;
  }
  /** Which one is in the middle at this turn. */
  at(x) { return ((Math.round(-x / this.step_) % this.n) + this.n) % this.n; }
  off(i) { const a = i * this.step_ + this.yaw.x; return a - TAU * Math.round(a / TAU); }
  near(i) { return clamp(1 - Math.abs(this.off(i)) / this.step_); }
  get still() { return this.yaw.still; }
  /** quick: 1 is as he sees it roll by itself, more is faster. */
  to(i, quick = 0.62) { this.yaw.to(-i * this.step_, quick); this.stood = false; this.bound = i; this.go?.(false); return new Promise((done) => (this.go = done)); }
  /** calm: nothing moves by itself. */
  step(dt, calm) {
    const held = this.yaw.held, before = this.i; this.t += dt; this.idle = held || !this.yaw.still ? 0 : this.idle + dt;
    this.yaw.step(dt); this.tilt.step(dt);
    if (held) { this.go?.(false); this.go = this.bound = null; this.stood = false; }
    if (Math.abs(this.yaw.v) > 0.5) this.stood = false;
    this.i = this.at(this.yaw.x); if (this.i !== before) this.pass?.(this.i, this.yaw.v);
    if (!this.stood && !held && (this.bound ?? this.i) === this.i /* On its way it does not stand yet, however slowly it sets off. */ && Math.abs(this.yaw.v) < 0.3 && Math.abs(this.off(this.i)) < 0.035) { this.stood = true; this.bound = null; this.go?.(true); this.go = null; this.rest?.(this.i); }
    // Left alone it rocks a little, like something that swims.
    this.rock = calm ? 0 : Math.sin(this.t * 0.8) * 0.028 * clamp((this.idle - 1.4) / 2.5);
  }
  close() { this.go?.(false); this.go = null; }
}
