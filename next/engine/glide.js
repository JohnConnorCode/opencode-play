/* What he pushes with a finger and lets go: it follows one to one, glides on, slows down and comes to rest where it should. Grown from the way he turns the robots.
     const g = new Glide({ min, max, home, back, snap });   g.grab()   g.drag(by)   g.free()   g.to(x)   g.step(dt) gives where it is now (also g.x; g.v how fast)
   min, max: soft ends; behind them it gets heavy and springs back.
   snap: (x) → where it likes to rest near x: it glides there by itself, never with a jerk.
   back: so many seconds after he let go and it stands still, it goes home. 0: at once; without: never.
   round: it is an angle; to() takes the shorter way.
   Sway: a whole scene on his finger, to the side and up and down. Every place has one (stage.sway); a place that turns by itself hangs its own into touch.turns. */
import { clamp } from "./move.js";

const TURN = Math.PI * 2;
export class Glide {
  constructor({ x, home = 0, min = -Infinity, max = Infinity, back, snap, slow = 1.5, stiff = 0.42, top = 11, round = false, soft = 0.12 } = {}) { Object.assign(this, { x: x ?? home, home, min, max, back, snap, slow, stiff, top, round, soft }); this.v = 0; this.held = false; this.goal = null; this.rest = 0; this.moved = 0; }
  get still() { return !this.held && this.v === 0 && this.goal === null; }
  grab() { this.held = true; this.v = 0; this.moved = 0; this.goal = null; this.rest = 0; }
  drag(by) { const over = Math.max(0, this.min - this.x, this.x - this.max), d = by / (1 + (over / this.soft) * 2.4); this.x += d; this.moved += d; }
  free() { if (!this.held) return; this.held = false; this.v = clamp(this.v, -this.top, this.top); this.rest = 0; }
  /** By itself to x. quick: how stiff its spring is on the way. */
  to(x, quick) { this.held = false; if (this.round) x = this.x + ((((x - this.x) % TURN) + TURN * 1.5) % TURN) - Math.PI; this.goal = x; this.quick = quick; this.rest = 0; return x; }
  set(x) { this.x = x; this.v = 0; this.goal = null; this.held = false; return this; }
  step(dt) {
    if (this.held) { const now = this.moved / Math.max(dt, 1e-3); this.moved = 0; this.v += (now - this.v) * (1 - Math.exp(-dt * 22)); return this.x; }
    if (this.goal === null) {
      const out = this.x < this.min ? this.min : this.x > this.max ? this.max : null;
      if (out !== null) this.goal = out;
      else if (this.snap && Math.abs(this.v) < 0.75) this.goal = this.snap(this.x + this.v / this.slow);
      else { this.x += this.v * dt; this.v *= Math.exp(-this.slow * dt); if (Math.abs(this.v) < 0.004) this.v = 0; }
    }
    if (this.goal !== null) { // A spring without a swing takes it from here, at the speed it has.
      const w = TURN * (this.quick || this.stiff), n = Math.max(1, Math.ceil(dt * w * 1.5)), h = dt / n;
      for (let i = 0; i < n; i++) { this.v += (w * w * (this.goal - this.x) - 2 * w * this.v) * h; this.x += this.v * h; }
      if (Math.abs(this.goal - this.x) < 4e-4 && Math.abs(this.v) < 4e-3) { this.x = this.goal; this.v = 0; this.goal = null; this.quick = 0; }
    }
    if (this.back !== undefined && this.v === 0 && this.goal === null && Math.abs(this.x - this.home) > 1e-3 && (this.rest += dt) > this.back) this.goal = this.home;
    return this.x;
  }
}
export class Sway {
  /** by(points, stage): how far the scene turns for so many points of the screen: [to the side, up]. */
  constructor({ yaw, pitch, by = (s) => 1.05 / Math.min(Math.max(s.wide, 320), 760) } = {}) { this.yaw = yaw || new Glide({ min: -0.26, max: 0.26, back: 1.1, stiff: 0.55 }); this.pitch = pitch || new Glide({ min: -0.16, max: 0.08, back: 1.1, stiff: 0.55, soft: 0.06 }); this.by = by; }
  /** It still rolls so fast that a touch only means: stop. */
  get fast() { return Math.abs(this.yaw.v) > 0.7; }
  grab() { this.yaw.grab(); this.pitch.grab(); }
  drag(dx, dy, stage) { const k = this.by(stage); this.yaw.drag(dx * k); this.pitch.drag(dy * k * 0.7); }
  free() { this.yaw.free(); this.pitch.free(); }
  step(dt) { this.yaw.step(dt); this.pitch.step(dt); }
  home() { this.yaw.set(this.yaw.home); this.pitch.set(this.pitch.home); }
}
