/* How things move. Nothing starts or stops at once: springs for what he holds, curves for what we show him. No timers anywhere: everything hangs on the one clock in stage.js. */
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ramp = (x, a, b) => clamp((x - a) / (b - a));
export const ease = { inOut: (t) => t * t * (3 - 2 * t), out: (t) => 1 - (1 - t) ** 3, in: (t) => t ** 3, back: (t) => 1 + 2.6 * (t - 1) ** 3 + 1.6 * (t - 1) ** 2, drop: (t) => { const n = 7.5625, d = 2.75; return t < 1 / d ? n * t * t : t < 2 / d ? n * (t -= 1.5 / d) * t + 0.75 : t < 2.5 / d ? n * (t -= 2.25 / d) * t + 0.9375 : n * (t -= 2.625 / d) * t + 0.984375; } };

/** A value on a spring. stiff: how fast it goes (turns a second). calm: 1 stops without swinging, 0.4 wobbles. */
export class Spring {
  constructor(x = 0, stiff = 3, calm = 1) { this.x = this.to = x; this.v = 0; this.stiff = stiff; this.calm = calm; }
  step(dt) {
    const w = this.stiff * Math.PI * 2;
    for (let n = Math.max(1, Math.ceil(dt * w * 1.5)), h = dt / n, i = 0; i < n; i++) { this.v += (w * w * (this.to - this.x) - 2 * this.calm * w * this.v) * h; this.x += this.v * h; }
    if (Math.abs(this.v) < 1e-4 && Math.abs(this.to - this.x) < 1e-4) { this.x = this.to; this.v = 0; }
    return this.x;
  }
  kick(v) { this.v += v; return this; }
  set(x) { this.x = this.to = x; this.v = 0; return this; }
  get still() { return this.v === 0 && this.x === this.to; }
}

/** What happens over time, on the stage's clock. play(1.2, (t) => …) returns a promise; stop() ends them all. */
export class Film {
  constructor() { this.runs = new Set(); }
  play(seconds, show, curve = ease.inOut) {
    return new Promise((done) => { const run = { at: 0, seconds: Math.max(seconds, 1e-3), show, curve, done }; this.runs.add(run); show?.(curve(0), 0); });
  }
  wait(seconds) { return this.play(seconds, null); }
  step(dt) {
    for (const r of [...this.runs]) { if (!this.runs.has(r)) continue; r.at = Math.min(1, r.at + dt / r.seconds); r.show?.(r.curve(r.at), r.at); if (r.at >= 1) { this.runs.delete(r); r.done(true); } }
  }
  /** He goes somewhere else. What still waited for this clock never goes on: no late sound, no late word. What has to be cleaned up belongs in close(). */
  stop() { this.runs.clear(); }
}
